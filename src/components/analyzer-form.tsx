import { useMemo, useState } from "react";
import { Loader2, Link2, Wand2, Brain, KeyRound, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AnalysisPanel } from "@/components/analysis-panel";
import { PUBLIC_API_KEY } from "@/lib/x/public-key";
import type { AnalyzeResult, AnalyzeSuccess } from "@/lib/x/types";

const EXAMPLES = [
  {
    label: "첫 트윗 (jack)",
    url: "https://x.com/jack/status/20",
  },
  {
    label: "사진×3 예시",
    url: "https://x.com/hmmmmmm1458/status/2083873888858218522",
  },
];

const PROMPT_PRESETS = [
  "미디어 내용까지 포함해 요약해줘",
  "사진/영상에 뭐가 보이는지 알려줘",
  "마케팅 관점 리스크를 3줄로",
  "한국어로 핵심만 불릿 5개",
];

type Mode = "auto" | "grok" | "heuristic";

export function AnalyzerForm({ grokAvailable }: { grokAvailable: boolean }) {
  const [url, setUrl] = useState(EXAMPLES[0]!.url);
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<Mode>(grokAvailable ? "auto" : "heuristic");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeSuccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rawJson, setRawJson] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);

  const canSubmit = useMemo(
    () => url.trim().length > 10 && !loading,
    [url, loading],
  );

  async function runAnalyze(target?: string, overrideMode?: Mode) {
    const u = (target ?? url).trim();
    if (!u) return;
    const m = overrideMode ?? mode;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": PUBLIC_API_KEY,
        },
        body: JSON.stringify({
          url: u,
          lang: "ko",
          mode: m,
          ...(prompt.trim() ? { prompt: prompt.trim() } : {}),
        }),
      });
      const data = (await res.json()) as AnalyzeResult;
      setRawJson(JSON.stringify(data, null, 2));
      if (!data.ok) {
        setResult(null);
        setError(data.error);
        toast.error(data.error);
        return;
      }
      setResult(data);
      toast.success(
        data.meta.vision
          ? "X Search + Vision 분석 완료"
          : "X Search 분석 완료",
      );
    } catch {
      setError("요청에 실패했습니다. 잠시 후 다시 시도하세요.");
      toast.error("네트워크 오류");
    } finally {
      setLoading(false);
    }
  }

  function copyKey() {
    void navigator.clipboard.writeText(PUBLIC_API_KEY);
    toast.success("API 키 복사됨");
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/80 bg-muted/15">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4" />
            Published API · X Search + Vision
          </CardTitle>
          <CardDescription>
            fxtwitter 없이 Grok X Search로 포스트·미디어를 분석합니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <code className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm">
            X-API-Key: {PUBLIC_API_KEY}
          </code>
          <Button type="button" size="sm" variant="secondary" onClick={copyKey}>
            <Copy className="size-3.5" />
            키 복사
          </Button>
          <Badge variant="positive">pipeline v1.3</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Link2 className="size-4" />
            X 링크 분석
          </CardTitle>
          <CardDescription>
            Auto/Grok 모드는 이미지·영상 vision을 켭니다. Heuristic은 텍스트·메타
            위주(더 빠름).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              X 링크
            </label>
            <Textarea
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://x.com/username/status/1234567890"
              className="min-h-[88px] font-mono text-[13px]"
              spellCheck={false}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                프롬프트 지시어 (선택)
              </label>
              <span className="font-mono text-[11px] text-muted-foreground">
                {prompt.length}/2000
              </span>
            </div>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value.slice(0, 2000))}
              placeholder="예: 사진 속 메뉴와 가격을 정리해줘"
              className="min-h-[88px] text-[13px]"
            />
            <div className="flex flex-wrap gap-2">
              {PROMPT_PRESETS.map((p) => (
                <Button
                  key={p}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setPrompt(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "auto" as const, label: "Auto+Vision" },
                { id: "grok" as const, label: "Grok+Vision" },
                { id: "heuristic" as const, label: "Lite" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                size="sm"
                variant={mode === opt.id ? "default" : "secondary"}
                disabled={opt.id !== "heuristic" && !grokAvailable}
                onClick={() => setMode(opt.id)}
              >
                {opt.id !== "heuristic" && <Brain className="size-3.5" />}
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              type="button"
              size="lg"
              disabled={!canSubmit}
              onClick={() => void runAnalyze()}
              className="w-full sm:w-auto"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  분석 중… (최대 ~2분)
                </>
              ) : (
                <>
                  <Wand2 className="size-4" />
                  분석하기
                </>
              )}
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              {EXAMPLES.map((ex) => (
                <Button
                  key={ex.url}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setUrl(ex.url);
                    void runAnalyze(ex.url);
                  }}
                >
                  {ex.label}
                </Button>
              ))}
              <Badge variant={grokAvailable ? "positive" : "muted"}>
                {grokAvailable ? "Grok 연결됨" : "Grok 없음"}
              </Badge>
            </div>
          </div>
          {error && (
            <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {result ? (
        <AnalysisPanel result={result} />
      ) : (
        <Card className="flex min-h-[220px] items-center justify-center border-dashed">
          <CardContent className="py-12 text-center">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-border bg-muted">
              <Wand2 className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              링크를 넣으면 X Search로 본문·미디어 vision 분석이 표시됩니다.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">API 호출 예시</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
{`POST /api/analyze
X-API-Key: ${PUBLIC_API_KEY}

{
  "url": "https://x.com/.../status/...",
  "mode": "auto",
  "vision": true,
  "prompt": "미디어 포함 요약"
}`}
            </pre>
            <div className="mt-3 flex flex-wrap gap-3">
              <a
                href="/docs"
                className="text-sm text-accent underline-offset-4 hover:underline"
              >
                API 문서
              </a>
              <button
                type="button"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                onClick={() => setShowJson((v) => !v)}
                disabled={!rawJson}
              >
                {showJson ? "JSON 숨기기" : "응답 JSON 보기"}
              </button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">엔드포인트</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 font-mono text-xs text-muted-foreground">
            <div className="rounded-lg border border-border bg-background px-3 py-2">
              GET /api — 카탈로그
            </div>
            <div className="rounded-lg border border-border bg-background px-3 py-2">
              POST /api/analyze — X Search+Vision
            </div>
            <div className="rounded-lg border border-border bg-background px-3 py-2">
              GET /api/health
            </div>
          </CardContent>
        </Card>
      </div>

      {showJson && rawJson && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">응답 JSON</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-80 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {rawJson}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
