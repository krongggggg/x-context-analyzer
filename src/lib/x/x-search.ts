/**
 * X post analysis via xAI Responses API + x_search tool (+ vision).
 * Replaces fxtwitter scraping.
 */
import { resolveXaiBearerToken, isXaiAvailable } from "./credentials.server";
import { parseXStatusUrl } from "./parse-url";
import type {
  ContextAnalysis,
  MediaAnalysisItem,
  SentimentLabel,
  XPost,
} from "./types";

export interface XSearchAnalyzeResult {
  ok: true;
  post: XPost;
  context: ContextAnalysis;
  source: "x_search" | "x_search_lite";
  vision: boolean;
  raw_text?: string;
}

export interface XSearchAnalyzeError {
  ok: false;
  error: string;
  code:
    | "invalid_url"
    | "not_found"
    | "fetch_failed"
    | "rate_limited"
    | "ai_unavailable"
    | "internal";
}

type GrokBundle = {
  post?: Record<string, unknown>;
  context?: Record<string, unknown>;
  media_analysis?: unknown[];
};

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNum(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() && !Number.isNaN(Number(v)))
    return Number(v);
  return null;
}

function asBool(v: unknown): boolean {
  return Boolean(v);
}

function asStringArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x)).filter(Boolean);
}

function normalizeTone(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v === "string" && v.trim()) {
    return v.split(/[,/|]/).map((s) => s.trim()).filter(Boolean);
  }
  return ["statement"];
}

function extractOutputText(body: {
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string | null {
  const chunks: string[] = [];
  for (const item of body.output ?? []) {
    if (item.type !== "message") continue;
    for (const c of item.content ?? []) {
      if (c.type === "output_text" && c.text) chunks.push(c.text);
    }
  }
  if (!chunks.length) return null;
  return chunks[chunks.length - 1] ?? null;
}

function parseJsonLoose(text: string): GrokBundle | null {
  try {
    return JSON.parse(text) as GrokBundle;
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]) as GrokBundle;
    } catch {
      return null;
    }
  }
}

function mapPost(
  raw: Record<string, unknown> | undefined,
  fallbackUrl: string,
  statusId: string,
): XPost {
  const authorRaw = (raw?.author ?? {}) as Record<string, unknown>;
  const metricsRaw = (raw?.metrics ?? {}) as Record<string, unknown>;
  const username = asString(authorRaw.username, "unknown");
  const mediaRaw = Array.isArray(raw?.media) ? raw!.media : [];

  const media = mediaRaw.map((m) => {
    const item = (m ?? {}) as Record<string, unknown>;
    return {
      type: asString(item.type, "unknown"),
      url: asString(item.url) || null,
      preview_url: asString(item.preview_url) || null,
      alt: asString(item.alt) || null,
      description: asString(item.description) || null,
    };
  });

  const id = asString(raw?.id, statusId);
  const url = asString(raw?.url, fallbackUrl);
  const text = asString(raw?.text);

  return {
    id,
    url,
    text,
    lang: asString(raw?.lang) || null,
    created_at: asString(raw?.created_at) || null,
    created_timestamp: asNum(raw?.created_timestamp),
    source: "x_search",
    author: {
      id: asString(authorRaw.id) || null,
      name: asString(authorRaw.name, username),
      username,
      url: `https://x.com/${username}`,
      avatar_url: asString(authorRaw.avatar_url) || null,
      description: asString(authorRaw.description) || null,
      followers: asNum(authorRaw.followers),
      following: asNum(authorRaw.following),
      verified: asBool(authorRaw.verified),
    },
    metrics: {
      likes: asNum(metricsRaw.likes),
      retweets: asNum(metricsRaw.retweets),
      replies: asNum(metricsRaw.replies),
      quotes: asNum(metricsRaw.quotes),
      bookmarks: asNum(metricsRaw.bookmarks),
      views: asNum(metricsRaw.views),
    },
    is_reply: asBool(raw?.is_reply),
    replying_to: asString(raw?.replying_to) || null,
    replying_to_status: asString(raw?.replying_to_status) || null,
    is_quote: asBool(raw?.is_quote),
    quoted_text: asString(raw?.quoted_text) || null,
    quoted_author: asString(raw?.quoted_author) || null,
    media,
    hashtags: asStringArr(raw?.hashtags),
    mentions: asStringArr(raw?.mentions),
    urls: asStringArr(raw?.urls),
  };
}

function mapMediaAnalysis(raw: unknown[] | undefined): MediaAnalysisItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    const m = (item ?? {}) as Record<string, unknown>;
    return {
      index: asNum(m.index) ?? i,
      type: asString(m.type, "unknown"),
      description: asString(m.description, ""),
      ocr_text: asString(m.ocr_text) || null,
      relevance: asString(m.relevance) || null,
    };
  });
}

function mapContext(
  raw: Record<string, unknown> | undefined,
  post: XPost,
  instruction: string | null,
  mediaAnalysis: MediaAnalysisItem[],
  mode: "grok" | "heuristic",
): ContextAnalysis {
  const sentimentRaw = (raw?.sentiment ?? {}) as Record<string, unknown>;
  const labelRaw = asString(sentimentRaw.label, "neutral") as SentimentLabel;
  const valid: SentimentLabel[] = ["positive", "neutral", "negative", "mixed"];
  const label = valid.includes(labelRaw) ? labelRaw : "neutral";

  return {
    summary: asString(raw?.summary, post.text.slice(0, 200)),
    sentiment: {
      label,
      score: Math.max(0, Math.min(1, asNum(sentimentRaw.score) ?? 0.5)),
      confidence: Math.max(
        0,
        Math.min(1, asNum(sentimentRaw.confidence) ?? 0.7),
      ),
    },
    tone: normalizeTone(raw?.tone),
    topics: asStringArr(raw?.topics).slice(0, 10),
    intent: asString(raw?.intent, "share"),
    audience: asString(raw?.audience, ""),
    key_points: asStringArr(raw?.key_points).slice(0, 8),
    temporal_context: asString(raw?.temporal_context) || null,
    engagement_read: asString(raw?.engagement_read, ""),
    risk_flags: asStringArr(raw?.risk_flags),
    entities: {
      mentions: post.mentions,
      hashtags: post.hashtags,
      urls: post.urls,
    },
    language: post.lang,
    analysis_mode: mode,
    instruction,
    answer:
      typeof raw?.answer === "string" && raw.answer.trim()
        ? raw.answer.trim()
        : instruction
          ? asString(raw?.summary)
          : null,
    media_analysis: mediaAnalysis,
  };
}

function buildPrompt(opts: {
  url: string;
  lang: string;
  instruction: string | null;
  vision: boolean;
}): string {
  const langName = opts.lang === "en" ? "English" : "Korean";
  return [
    `Analyze this X (Twitter) post URL using x_search tools.`,
    opts.vision
      ? `If the post has images or videos, enable and USE image/video understanding (vision). Describe each media item in detail.`
      : `Do not deeply analyze media pixels; text/metadata is enough.`,
    `Return ONLY a single JSON object (no markdown) with this schema:`,
    `{`,
    `  "post": {`,
    `    "id","url","text","lang","created_at",`,
    `    "author":{"name","username","verified","followers","description","avatar_url"},`,
    `    "metrics":{"likes","retweets","replies","quotes","bookmarks","views"},`,
    `    "is_reply","replying_to","is_quote","quoted_text","quoted_author",`,
    `    "media":[{"type","url","preview_url","alt","description"}],`,
    `    "hashtags":[],"mentions":[],"urls":[]`,
    `  },`,
    `  "context": {`,
    `    "summary","sentiment":{"label":"positive|neutral|negative|mixed","score":0-1,"confidence":0-1},`,
    `    "tone":[],"topics":[],"intent","audience","key_points":[],`,
    `    "temporal_context","engagement_read","risk_flags":[],`,
    `    "instruction","answer"`,
    `  },`,
    `  "media_analysis":[{"index":0,"type","description","ocr_text","relevance"}]`,
    `}`,
    `Write summary, key_points, audience, engagement_read, answer in ${langName}.`,
    `tone/topics/intent may be short labels.`,
    opts.instruction
      ? `USER INSTRUCTION (must follow in context.answer and bias summary/key_points):\n"""${opts.instruction}"""`
      : `No special user instruction; set context.instruction null and answer null or brief summary.`,
    `URL: ${opts.url}`,
  ].join("\n");
}

export async function analyzeWithXSearch(
  rawUrl: string,
  options: {
    lang?: string;
    instruction?: string | null;
    vision?: boolean;
    mode?: "grok" | "heuristic";
  } = {},
): Promise<XSearchAnalyzeResult | XSearchAnalyzeError> {
  const parsed = parseXStatusUrl(rawUrl);
  if (!parsed) {
    return {
      ok: false,
      error: "유효한 X 포스트 URL이 아닙니다.",
      code: "invalid_url",
    };
  }

  if (!isXaiAvailable()) {
    return {
      ok: false,
      error: "Grok/X Search 인증이 없습니다. 배포 세션 또는 XAI_API_KEY가 필요합니다.",
      code: "ai_unavailable",
    };
  }

  const apiKey = await resolveXaiBearerToken();
  if (!apiKey) {
    return {
      ok: false,
      error: "Grok 토큰을 가져오지 못했습니다.",
      code: "ai_unavailable",
    };
  }

  const lang = options.lang === "en" ? "en" : "ko";
  const instruction = options.instruction ?? null;
  const vision = options.vision !== false;
  const mode = options.mode ?? "grok";

  const tools = [
    {
      type: "x_search",
      enable_image_understanding: vision,
      enable_video_understanding: vision,
    },
  ];

  try {
    const res = await fetch("https://api.x.ai/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4.5",
        temperature: 0.2,
        tools,
        tool_choice: "auto",
        text: { format: { type: "json_object" } },
        input: buildPrompt({
          url: parsed.canonicalUrl,
          lang,
          instruction,
          vision,
        }),
      }),
      signal: AbortSignal.timeout(120_000),
    });

    if (res.status === 429) {
      return {
        ok: false,
        error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.",
        code: "rate_limited",
      };
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      if (res.status === 404) {
        return {
          ok: false,
          error: "포스트를 찾을 수 없습니다.",
          code: "not_found",
        };
      }
      return {
        ok: false,
        error: `X Search 분석 실패 (${res.status}). ${errText.slice(0, 200)}`,
        code: "fetch_failed",
      };
    }

    const body = (await res.json()) as {
      status?: string;
      error?: unknown;
      output?: Array<{
        type?: string;
        content?: Array<{ type?: string; text?: string }>;
      }>;
    };

    if (body.status && body.status !== "completed") {
      return {
        ok: false,
        error: `분석이 완료되지 않았습니다: ${body.status}`,
        code: "fetch_failed",
      };
    }

    const text = extractOutputText(body);
    if (!text) {
      return {
        ok: false,
        error: "분석 응답이 비어 있습니다.",
        code: "fetch_failed",
      };
    }

    const bundle = parseJsonLoose(text);
    if (!bundle?.post && !bundle?.context) {
      return {
        ok: false,
        error: "분석 JSON을 파싱하지 못했습니다.",
        code: "fetch_failed",
      };
    }

    const post = mapPost(
      bundle.post as Record<string, unknown> | undefined,
      parsed.canonicalUrl,
      parsed.statusId,
    );
    if (!post.text && !post.id) {
      return {
        ok: false,
        error: "포스트 본문을 가져오지 못했습니다.",
        code: "not_found",
      };
    }

    const mediaAnalysis = mapMediaAnalysis(bundle.media_analysis);
    // merge media descriptions from media_analysis
    if (mediaAnalysis.length && post.media.length) {
      for (const ma of mediaAnalysis) {
        const target = post.media[ma.index];
        if (target && !target.description) {
          target.description = ma.description;
        }
      }
    }

    const context = mapContext(
      bundle.context as Record<string, unknown> | undefined,
      post,
      instruction,
      mediaAnalysis,
      mode === "heuristic" ? "heuristic" : "grok",
    );

    return {
      ok: true,
      post,
      context,
      source: vision ? "x_search" : "x_search_lite",
      vision,
      raw_text: text,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("abort") || msg.includes("timeout")) {
      return {
        ok: false,
        error: "분석 시간이 초과되었습니다.",
        code: "fetch_failed",
      };
    }
    return {
      ok: false,
      error: `X Search 호출 오류: ${msg}`,
      code: "internal",
    };
  }
}

export { isXaiAvailable };
