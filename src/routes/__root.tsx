import type { ReactNode } from "react";
import {
  Outlet,
  createRootRoute,
  HeadContent,
  Scripts,
  Link,
} from "@tanstack/react-router";
import { Toaster } from "sonner";
import { CreatedWithGrokBanner } from "@/components/created-with-grok-banner";
import appCss from "@/styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        title: "X Context API — 링크 문맥 분석",
      },
      {
        name: "description",
        content:
          "X(Twitter) 포스트 링크를 받아 문맥·감정·의도·토픽을 구조화 분석하는 API",
      },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  component: RootComponent,
});

function RootComponent() {
  return (
    <RootDocument>
      <div className="mesh-bg min-h-dvh">
        <CreatedWithGrokBanner />
        <header className="sticky top-0 z-20 border-b border-border/80 bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-surface font-mono text-xs font-semibold tracking-tight">
                XC
              </span>
              <span className="text-sm font-semibold tracking-tight">
                X Context API
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                to="/"
                className="rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:text-foreground"
                activeProps={{ className: "active bg-muted text-foreground" }}
              >
                플레이그라운드
              </Link>
              <Link
                to="/docs"
                className="rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground [&.active]:text-foreground"
                activeProps={{ className: "active bg-muted text-foreground" }}
              >
                API 문서
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Outlet />
        </main>
        <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
          X 포스트 링크 → 문맥 분석 JSON · POST /api/analyze
        </footer>
      </div>
      <Toaster
        theme="dark"
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast: "bg-surface border border-border text-foreground",
          },
        }}
      />
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
