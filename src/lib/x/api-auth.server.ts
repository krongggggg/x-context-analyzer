/**
 * Simple API key auth for published analyze endpoints.
 * Default key: "jack" (override with X_CONTEXT_API_KEY env).
 */
export const DEFAULT_API_KEY = "jack";

export function getPublishedApiKey(): string {
  const fromEnv = process.env.X_CONTEXT_API_KEY?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_API_KEY;
}

export function extractApiKey(request: Request): string | null {
  const headerKey =
    request.headers.get("x-api-key") ??
    request.headers.get("X-API-Key") ??
    request.headers.get("api-key");
  if (headerKey?.trim()) return headerKey.trim();

  const auth = request.headers.get("authorization") ?? request.headers.get("Authorization");
  if (auth) {
    const m = auth.match(/^\s*Bearer\s+(.+?)\s*$/i);
    if (m?.[1]) return m[1].trim();
    // Also accept raw "Authorization: jack"
    if (!auth.includes(" ")) return auth.trim();
  }

  // Optional query param for GET demos
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("api_key") ?? url.searchParams.get("key");
    if (q?.trim()) return q.trim();
  } catch {
    /* ignore */
  }

  return null;
}

export function requireApiKey(request: Request):
  | { ok: true }
  | { ok: false; response: Response } {
  const expected = getPublishedApiKey();
  const provided = extractApiKey(request);

  if (!provided || provided !== expected) {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          error:
            "API 키가 필요합니다. Header: X-API-Key: jack 또는 Authorization: Bearer jack",
          code: "unauthorized",
          auth: {
            headers: ["X-API-Key: <key>", "Authorization: Bearer <key>"],
            query: ["api_key=<key>", "key=<key>"],
            docs: "/docs",
          },
        },
        {
          status: 401,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers":
              "Content-Type, Authorization, X-API-Key",
            "WWW-Authenticate": 'ApiKey realm="x-context-api"',
            "Cache-Control": "no-store",
          },
        },
      ),
    };
  }
  return { ok: true };
}

export const apiCorsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key",
  "Access-Control-Expose-Headers": "X-Request-Id",
};
