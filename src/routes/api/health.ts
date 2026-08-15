import { createFileRoute } from "@tanstack/react-router";
import { apiCorsHeaders, DEFAULT_API_KEY } from "@/lib/x/api-auth.server";
import { getGrokAuthSource, isXaiAvailable } from "@/lib/x/credentials.server";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, { status: 204, headers: apiCorsHeaders }),

      GET: async () => {
        return Response.json(
          {
            ok: true,
            service: "x-context-analyzer",
            version: "1.3.0",
            status: "published",
            pipeline: "x_search+vision",
            fxtwitter: false,
            grok: isXaiAvailable(),
            grok_auth_source: getGrokAuthSource(),
            auth: {
              required_for: ["/api/analyze"],
              header: "X-API-Key",
              api_key: DEFAULT_API_KEY,
            },
            endpoints: {
              catalog: "GET /api",
              analyze: "POST /api/analyze",
              analyze_get: "GET /api/analyze?url=",
              health: "GET /api/health",
              docs: "GET /docs",
            },
            ts: new Date().toISOString(),
          },
          {
            headers: {
              ...apiCorsHeaders,
              "Cache-Control": "no-store",
            },
          },
        );
      },
    },
  },
});
