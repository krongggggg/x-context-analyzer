# X Context Analyzer

X/Twitter 포스트 URL을 넣으면 본문·미디어까지 읽고, 감정·의도·토픽·리스크를 JSON으로 돌려주는 분석기입니다.

fxtwitter 없이 Grok X Search로 포스트를 가져오고, 사진·영상은 vision으로 읽습니다.

## Stack

- TanStack Start + React + Vite + Tailwind
- Pipeline: xAI Responses API + `x_search` + vision

## Setup

```bash
npm install
export XAI_API_KEY=...
npm run dev
```

## Auth (published API)

- Client API key default: `jack` (`X-API-Key` header)
- Override with env `X_CONTEXT_API_KEY`

## Analyze

```http
POST /api/analyze
X-API-Key: jack

{
  "url": "https://x.com/.../status/...",
  "lang": "ko",
  "mode": "auto"
}
```

## Notes

- `src/lib/x/packaged-session.server.ts` is a placeholder (secrets omitted).
- Use `XAI_API_KEY` or re-package an OIDC session after `grok login`.
