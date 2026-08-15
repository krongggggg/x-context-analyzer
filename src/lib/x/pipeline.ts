import { isGrokAvailable, normalizePrompt, MAX_PROMPT_CHARS } from "./analyze";
import { parseXStatusUrl } from "./parse-url";
import { analyzeWithXSearch } from "./x-search";
import type { AnalyzeRequestBody, AnalyzeResult } from "./types";

const MAX_BATCH = 5;

function extractPrompt(body: AnalyzeRequestBody): string | null {
  return normalizePrompt(body.prompt ?? body.instruction ?? null);
}

export async function analyzeUrl(
  url: string,
  options: {
    lang?: string;
    mode?: "auto" | "heuristic" | "grok";
    prompt?: string | null;
    vision?: boolean;
  } = {},
): Promise<AnalyzeResult> {
  const started = Date.now();
  const prompt = normalizePrompt(options.prompt ?? null);
  const mode = options.mode ?? "auto";

  const parsed = parseXStatusUrl(url);
  if (!parsed) {
    return {
      ok: false,
      error: "유효한 X 포스트 URL이 아닙니다. 예: https://x.com/user/status/123",
      code: "invalid_url",
      url,
    };
  }

  // X Search is the only fetch path (no fxtwitter).
  // heuristic = lite (no vision), grok/auto = vision on by default
  const wantVision =
    options.vision !== undefined
      ? options.vision
      : mode === "heuristic"
        ? false
        : true;

  const result = await analyzeWithXSearch(parsed.canonicalUrl, {
    lang: options.lang,
    instruction: prompt,
    vision: wantVision,
    mode: mode === "heuristic" ? "heuristic" : "grok",
  });

  if (!result.ok) {
    return {
      ok: false,
      error: result.error,
      code: result.code,
      url: parsed.canonicalUrl,
    };
  }

  return {
    ok: true,
    url: result.post.url,
    post: result.post,
    context: result.context,
    meta: {
      analyzed_at: new Date().toISOString(),
      processing_ms: Date.now() - started,
      source: result.source,
      prompt_applied: Boolean(prompt),
      vision: result.vision,
    },
  };
}

export async function handleAnalyzeBody(
  body: AnalyzeRequestBody,
): Promise<
  | AnalyzeResult
  | { ok: true; results: AnalyzeResult[]; meta: { count: number; grok: boolean } }
  | { ok: false; error: string; code: "bad_request" }
> {
  const lang = body.lang === "en" ? "en" : "ko";
  const mode = body.mode ?? "auto";
  const prompt = extractPrompt(body);
  const vision = body.vision;

  const rawLen = (body.prompt ?? body.instruction ?? "").length;
  if (rawLen > MAX_PROMPT_CHARS) {
    return {
      ok: false,
      error: `prompt/instruction은 최대 ${MAX_PROMPT_CHARS}자까지입니다.`,
      code: "bad_request",
    };
  }

  if (body.urls && Array.isArray(body.urls)) {
    if (body.urls.length === 0) {
      return {
        ok: false,
        error: "urls 배열이 비어 있습니다.",
        code: "bad_request",
      };
    }
    if (body.urls.length > MAX_BATCH) {
      return {
        ok: false,
        error: `한 번에 최대 ${MAX_BATCH}개까지 분석할 수 있습니다.`,
        code: "bad_request",
      };
    }
    const results: AnalyzeResult[] = [];
    for (const u of body.urls) {
      results.push(
        await analyzeUrl(String(u), { lang, mode, prompt, vision }),
      );
    }
    return {
      ok: true,
      results,
      meta: { count: results.length, grok: isGrokAvailable() },
    };
  }

  if (!body.url || typeof body.url !== "string") {
    return {
      ok: false,
      error: "url 또는 urls 필드가 필요합니다.",
      code: "bad_request",
    };
  }

  return analyzeUrl(body.url, { lang, mode, prompt, vision });
}

export { isGrokAvailable };
