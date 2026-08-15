export type SentimentLabel = "positive" | "neutral" | "negative" | "mixed";

export type AnalysisMode = "grok" | "heuristic";

export interface XAuthor {
  id: string | null;
  name: string;
  username: string;
  url: string;
  avatar_url: string | null;
  description: string | null;
  followers: number | null;
  following: number | null;
  verified: boolean;
}

export interface XMetrics {
  likes: number | null;
  retweets: number | null;
  replies: number | null;
  quotes: number | null;
  bookmarks: number | null;
  views: number | null;
}

export interface XMediaItem {
  type: string;
  url: string | null;
  preview_url: string | null;
  alt?: string | null;
  /** Vision description when available */
  description?: string | null;
}

export interface XPost {
  id: string;
  url: string;
  text: string;
  lang: string | null;
  created_at: string | null;
  created_timestamp: number | null;
  source: string | null;
  author: XAuthor;
  metrics: XMetrics;
  is_reply: boolean;
  replying_to: string | null;
  replying_to_status: string | null;
  is_quote: boolean;
  quoted_text: string | null;
  quoted_author: string | null;
  media: XMediaItem[];
  hashtags: string[];
  mentions: string[];
  urls: string[];
}

export interface SentimentResult {
  label: SentimentLabel;
  score: number;
  confidence: number;
}

export interface MediaAnalysisItem {
  index: number;
  type: string;
  description: string;
  ocr_text: string | null;
  relevance: string | null;
}

export interface ContextAnalysis {
  summary: string;
  sentiment: SentimentResult;
  tone: string[];
  topics: string[];
  intent: string;
  audience: string;
  key_points: string[];
  temporal_context: string | null;
  engagement_read: string;
  risk_flags: string[];
  entities: {
    mentions: string[];
    hashtags: string[];
    urls: string[];
  };
  language: string | null;
  analysis_mode: AnalysisMode;
  instruction: string | null;
  answer: string | null;
  /** Per-media vision analysis (X Search + vision) */
  media_analysis: MediaAnalysisItem[];
}

export interface AnalyzeSuccess {
  ok: true;
  url: string;
  post: XPost;
  context: ContextAnalysis;
  meta: {
    analyzed_at: string;
    processing_ms: number;
    source: "x_search" | "x_search_lite" | "oembed" | "url_only";
    prompt_applied: boolean;
    vision: boolean;
  };
}

export interface AnalyzeError {
  ok: false;
  error: string;
  code:
    | "invalid_url"
    | "not_found"
    | "fetch_failed"
    | "rate_limited"
    | "ai_unavailable"
    | "bad_request"
    | "unauthorized"
    | "internal";
  url?: string;
}

export type AnalyzeResult = AnalyzeSuccess | AnalyzeError;

export interface AnalyzeRequestBody {
  url?: string;
  urls?: string[];
  lang?: string;
  mode?: "auto" | "heuristic" | "grok";
  prompt?: string;
  instruction?: string;
  /** Force vision on/off; default true for grok/auto */
  vision?: boolean;
}
