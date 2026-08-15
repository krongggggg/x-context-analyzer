import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PUBLIC_API_KEY } from "@/lib/x/public-key";

export const Route = createFileRoute("/docs")({
  component: DocsPage,
});

function CodeBlock({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-[12px] leading-relaxed text-muted-foreground">
      {children}
    </pre>
  );
}

function DocsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Developer Docs · v1.3
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">API 문서</h1>
        <p className="text-muted-foreground">
          파이프라인: <strong>xAI X Search + Vision</strong>. fxtwitter 미사용.
          포스트 본문·지표·미디어 내용을 Grok이 직접 가져와 분석합니다.
        </p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">인증</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              API Key
            </div>
            <code className="font-mono text-lg font-semibold">{PUBLIC_API_KEY}</code>
          </div>
          <CodeBlock>{`X-API-Key: ${PUBLIC_API_KEY}
# 또는 Authorization: Bearer ${PUBLIC_API_KEY}`}</CodeBlock>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>POST</Badge>
            <CardTitle className="font-mono text-sm">/api/analyze</CardTitle>
          </div>
          <CardDescription>
            X Search로 포스트 fetch · vision으로 미디어 분석
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CodeBlock>{`curl -X POST /api/analyze \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${PUBLIC_API_KEY}" \\
  -d '{
    "url": "https://x.com/user/status/123",
    "lang": "ko",
    "mode": "auto",
    "vision": true,
    "prompt": "사진에 나온 가게 이름 알려줘"
  }'`}</CodeBlock>
          <div>
            <h3 className="mb-2 text-sm font-medium">mode</h3>
            <CodeBlock>{`auto / grok  → X Search + image/video understanding
heuristic   → X Search lite (vision off, 더 빠름)
vision      → true|false (선택, mode 기본값을 덮어씀)`}</CodeBlock>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">응답 하이라이트</h3>
            <CodeBlock>{`{
  "ok": true,
  "post": { "text": "...", "media": [...], "metrics": {...} },
  "context": {
    "summary": "...",
    "media_analysis": [
      { "index": 0, "type": "photo", "description": "...", "ocr_text": "..." }
    ],
    "answer": "지시어 답변",
    "analysis_mode": "grok"
  },
  "meta": {
    "source": "x_search",
    "vision": true,
    "processing_ms": 25000
  }
}`}</CodeBlock>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">파이프라인 변경 (v1.3)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>이전: fxtwitter 스냅샷 → chat completions (텍스트만)</p>
          <p>현재: Responses API + x_search (+ enable_image/video_understanding)</p>
          <p>Grok 웹과 동일하게 포스트·미디어를 도구로 조회·vision 분석합니다.</p>
        </CardContent>
      </Card>
    </div>
  );
}
