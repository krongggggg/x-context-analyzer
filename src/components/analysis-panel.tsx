import type { ComponentType } from "react";
import {
  AlertTriangle,
  Clock3,
  ExternalLink,
  Hash,
  MessageCircle,
  Repeat2,
  Heart,
  Eye,
  Bookmark,
  Quote,
  User,
  Sparkles,
  Target,
  Users,
  ListChecks,
  MessageSquareText,
  ImageIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatNumber, cn } from "@/lib/utils";
import type { AnalyzeSuccess, SentimentLabel } from "@/lib/x/types";

function sentimentVariant(
  label: SentimentLabel,
): "positive" | "negative" | "warning" | "muted" {
  switch (label) {
    case "positive":
      return "positive";
    case "negative":
      return "negative";
    case "mixed":
      return "warning";
    default:
      return "muted";
  }
}

function sentimentKo(label: SentimentLabel): string {
  switch (label) {
    case "positive":
      return "긍정";
    case "negative":
      return "부정";
    case "mixed":
      return "복합";
    default:
      return "중립";
  }
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: number | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2">
      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="font-mono text-sm tabular-nums">{formatNumber(value)}</div>
      </div>
    </div>
  );
}

export function AnalysisPanel({ result }: { result: AnalyzeSuccess }) {
  const { post, context, meta } = result;
  const mediaAnalysis = context.media_analysis ?? [];

  return (
    <div className="flex flex-col gap-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
      <Card>
        <CardHeader className="gap-3 space-y-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {post.author.avatar_url ? (
                <img
                  src={post.author.avatar_url}
                  alt=""
                  className="size-11 shrink-0 rounded-full border border-border object-cover"
                  crossOrigin="anonymous"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-muted">
                  <User className="size-5 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{post.author.name}</span>
                  {post.author.verified && (
                    <Badge variant="secondary">verified</Badge>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">
                  @{post.author.username}
                  {post.author.followers != null && (
                    <span className="ml-2">
                      · 팔로워 {formatNumber(post.author.followers)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <a
              href={post.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              원문 보기
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
            {post.text}
          </p>
          {(post.is_reply || post.is_quote) && (
            <div className="flex flex-wrap gap-2">
              {post.is_reply && (
                <Badge variant="outline">
                  reply → @{post.replying_to ?? "…"}
                </Badge>
              )}
              {post.is_quote && (
                <Badge variant="outline">
                  quote {post.quoted_author ? `@${post.quoted_author}` : ""}
                </Badge>
              )}
            </div>
          )}
          {post.media.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.media.map((m, i) => (
                <Badge key={i} variant="secondary">
                  {m.type}
                  {m.description ? " · vision" : ""}
                </Badge>
              ))}
            </div>
          )}
          {post.quoted_text && (
            <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 text-xs uppercase tracking-wide">
                <Quote className="size-3" /> 인용
              </div>
              {post.quoted_text}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Metric icon={Heart} label="Likes" value={post.metrics.likes} />
            <Metric icon={Repeat2} label="RTs" value={post.metrics.retweets} />
            <Metric
              icon={MessageCircle}
              label="Replies"
              value={post.metrics.replies}
            />
            <Metric icon={Quote} label="Quotes" value={post.metrics.quotes} />
            <Metric
              icon={Bookmark}
              label="Bookmarks"
              value={post.metrics.bookmarks}
            />
            <Metric icon={Eye} label="Views" value={post.metrics.views} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{meta.processing_ms}ms</span>
            <span>·</span>
            <span>source: {meta.source}</span>
            <span>·</span>
            <span>mode: {context.analysis_mode}</span>
            {meta.vision && (
              <>
                <span>·</span>
                <span>vision on</span>
              </>
            )}
            {meta.prompt_applied && (
              <>
                <span>·</span>
                <span>prompt applied</span>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {context.answer && (
        <Card className="border-border/80 bg-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquareText className="size-4 text-accent" />
              지시어 응답
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {context.instruction && (
              <div className="rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-muted-foreground">
                <span className="mr-2 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
                  Prompt
                </span>
                {context.instruction}
              </div>
            )}
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
              {context.answer}
            </p>
          </CardContent>
        </Card>
      )}

      {mediaAnalysis.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="size-4 text-accent" />
              미디어 Vision 분석
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {mediaAnalysis.map((m) => (
              <div
                key={m.index}
                className="rounded-xl border border-border bg-muted/30 p-4"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    #{m.index} · {m.type}
                  </Badge>
                  {m.relevance && (
                    <span className="text-xs text-muted-foreground">
                      {m.relevance}
                    </span>
                  )}
                </div>
                <p className="text-sm leading-relaxed">{m.description}</p>
                {m.ocr_text && (
                  <p className="mt-2 rounded-lg bg-background/60 px-2 py-1 font-mono text-xs text-muted-foreground">
                    OCR: {m.ocr_text}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-accent" />
            문맥 분석
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-[15px] leading-relaxed text-foreground/95">
            {context.summary}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={sentimentVariant(context.sentiment.label)}>
              감정 · {sentimentKo(context.sentiment.label)} (
              {context.sentiment.score.toFixed(2)})
            </Badge>
            <Badge variant="outline">의도 · {context.intent}</Badge>
            {context.tone.map((t) => (
              <Badge key={t} variant="secondary">
                {t}
              </Badge>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Hash className="size-3.5" /> 토픽
              </div>
              <div className="flex flex-wrap gap-1.5">
                {context.topics.length ? (
                  context.topics.map((t) => (
                    <Badge key={t} variant="outline">
                      {t}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">없음</span>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Users className="size-3.5" /> 예상 독자
              </div>
              <p className="text-sm leading-relaxed">{context.audience}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <ListChecks className="size-3.5" /> 핵심 포인트
            </div>
            <ul className="space-y-2">
              {context.key_points.map((p, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed">
                  <span className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Target className="size-3.5" /> 참여 해석
              </div>
              <p className="text-sm leading-relaxed">{context.engagement_read}</p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <Clock3 className="size-3.5" /> 시간 맥락
              </div>
              <p className="text-sm leading-relaxed">
                {context.temporal_context ?? "시간 정보 없음"}
              </p>
            </div>
          </div>

          {context.risk_flags.length > 0 && (
            <div className="rounded-xl border border-danger/30 bg-danger/10 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-danger">
                <AlertTriangle className="size-3.5" /> 리스크 플래그
              </div>
              <div className="flex flex-wrap gap-1.5">
                {context.risk_flags.map((f) => (
                  <Badge key={f} variant="negative">
                    {f}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {(context.entities.mentions.length > 0 ||
            context.entities.hashtags.length > 0) && (
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {context.entities.mentions.map((m) => (
                <span key={m} className={cn("rounded-md bg-muted px-2 py-1")}>
                  @{m}
                </span>
              ))}
              {context.entities.hashtags.map((h) => (
                <span key={h} className="rounded-md bg-muted px-2 py-1">
                  #{h}
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
