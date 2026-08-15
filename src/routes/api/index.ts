import { createFileRoute } from "@tanstack/react-router";
import {
  apiCorsHeaders,
  DEFAULT_API_KEY,
  getPublishedApiKey,
} from "@/lib/x/api-auth.server";
import { getGrokAuthSource, isXaiAvailable } from "@/lib/x/credentials.server";

export const Route = createFileRoute("/api/")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, { status: 204, headers: apiCorsHeaders }),

      GET: async () => {
        const key = getPublishedApiKey();
        const isDefault = key === DEFAULT_API_KEY;

        return Response.json(
          {
            ok: true,
            name: "X Context Analyzer API",
            version: "1.3.0",
            status: "published",
            description:
              "X 포스트 URL을 xAI X Search(+vision)로 가져와 문맥·미디어를 분석합니다. fxtwitter 미사용.",
            authentication: {
              type: "api_key",
              header: "X-API-Key",
              alternatives: [
                "Authorization: Bearer <key>",
                "Query: ?api_key=<key>",
              ],
              api_key: isDefault ? DEFAULT_API_KEY : "<set via X_CONTEXT_API_KEY>",
              example: isDefault ? DEFAULT_API_KEY : undefined,
            },
            capabilities: {
              grok: isXaiAvailable(),
              grok_auth_source: getGrokAuthSource(),
              pipeline: "x_search+vision",
              fxtwitter: false,
              vision: true,
              batch_max: 5,
              prompt_max_chars: 2000,
              languages: ["ko", "en"],
              modes: ["auto", "heuristic", "grok"],
              note: "auto/grok = X Search + image/video understanding. heuristic = X Search lite (no vision).",
            },
            endpoints: [
              {
                method: "GET",
                path: "/api",
                auth: false,
                description: "이 카탈로그 (공개)",
              },
              {
                method: "GET",
                path: "/api/health",
                auth: false,
                description: "헬스체크 (공개)",
              },
              {
                method: "POST",
                path: "/api/analyze",
                auth: true,
                description: "X Search 기반 문맥+미디어 분석",
                body: {
                  url: "string",
                  urls: "string[] (max 5)",
                  lang: "ko | en",
                  mode: "auto | heuristic | grok",
                  prompt: "string (optional)",
                  vision: "boolean (optional)",
                },
              },
            ],
            examples: {
              curl: `curl -X POST /api/analyze \\\n  -H "Content-Type: application/json" \\\n  -H "X-API-Key: ${isDefault ? DEFAULT_API_KEY : "<key>"}" \\\n  -d '{"url":"https://x.com/jack/status/20","lang":"ko","prompt":"핵심만 요약"}'`,
            },
            docs: "/docs",
            playground: "/",
            ts: new Date().toISOString(),
          },
          {
            headers: {
              ...apiCorsHeaders,
              "Cache-Control": "public, max-age=30",
            },
          },
        );
      },
    },
  },
});
