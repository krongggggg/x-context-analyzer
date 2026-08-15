import { createFileRoute } from "@tanstack/react-router";
import { apiCorsHeaders, requireApiKey } from "@/lib/x/api-auth.server";
import { handleAnalyzeBody } from "@/lib/x/pipeline";
import type { AnalyzeRequestBody } from "@/lib/x/types";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      ...apiCorsHeaders,
      "Cache-Control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: apiCorsHeaders,
        }),

      GET: async ({ request }) => {
        const auth = requireApiKey(request);
        if (!auth.ok) return auth.response;

        const url = new URL(request.url);
        const target = url.searchParams.get("url");
        const lang = url.searchParams.get("lang") ?? "ko";
        const mode = (url.searchParams.get("mode") ?? "auto") as
          | "auto"
          | "heuristic"
          | "grok";
        const prompt =
          url.searchParams.get("prompt") ??
          url.searchParams.get("instruction") ??
          undefined;

        if (!target) {
          return json(
            {
              ok: false,
              error:
                "url 쿼리 파라미터가 필요합니다. 예: /api/analyze?url=https://x.com/user/status/123",
              code: "bad_request",
              usage: {
                auth: "X-API-Key: jack",
                post: {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "X-API-Key": "jack",
                  },
                  body: {
                    url: "https://x.com/user/status/123",
                    lang: "ko",
                    mode: "auto",
                    prompt: "이 트윗의 마케팅 관점 리스크를 3줄로 정리해줘",
                  },
                },
                get: "/api/analyze?url=https://x.com/user/status/123&lang=ko&prompt=요약해줘",
              },
            },
            400,
          );
        }

        const result = await handleAnalyzeBody({
          url: target,
          lang,
          mode,
          prompt,
        });
        if (!result.ok && "code" in result && result.code === "bad_request") {
          return json(result, 400);
        }
        if ("ok" in result && result.ok === false) {
          const status =
            result.code === "invalid_url"
              ? 400
              : result.code === "not_found"
                ? 404
                : result.code === "rate_limited"
                  ? 429
                  : 502;
          return json(result, status);
        }
        return json(result);
      },

      POST: async ({ request }) => {
        const auth = requireApiKey(request);
        if (!auth.ok) return auth.response;

        let body: AnalyzeRequestBody;
        try {
          body = (await request.json()) as AnalyzeRequestBody;
        } catch {
          return json(
            {
              ok: false,
              error: "JSON body가 필요합니다.",
              code: "bad_request",
            },
            400,
          );
        }

        const result = await handleAnalyzeBody(body);

        if (!result.ok) {
          const code = "code" in result ? result.code : "internal";
          const status =
            code === "bad_request" || code === "invalid_url"
              ? 400
              : code === "not_found"
                ? 404
                : code === "rate_limited"
                  ? 429
                  : 502;
          return json(result, status);
        }

        if ("results" in result) {
          return json(result);
        }

        return json(result);
      },
    },
  },
});
