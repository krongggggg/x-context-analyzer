import { createFileRoute } from "@tanstack/react-router";
import { AnalyzerForm } from "@/components/analyzer-form";
import { getAnalyzerStatus } from "@/lib/x/status";

export const Route = createFileRoute("/")({
  loader: () => getAnalyzerStatus(),
  component: HomePage,
});

function HomePage() {
  const { grokAvailable } = Route.useLoaderData();

  return (
    <div className="space-y-8">
      <section className="max-w-2xl space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          X Search + Vision · Context API
        </p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          X 링크를 넣으면
          <br />
          본문·미디어까지 분석합니다
        </h1>
        <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
          fxtwitter 없이 Grok X Search로 포스트를 가져오고, 사진·영상은 vision으로
          읽습니다. 감정·의도·토픽·리스크와 지시어 답변을 JSON으로 반환합니다.
          {grokAvailable ? " Grok 연결됨." : " Grok 인증이 필요합니다."}
        </p>
      </section>

      <AnalyzerForm grokAvailable={grokAvailable} />
    </div>
  );
}
