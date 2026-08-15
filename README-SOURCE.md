# X Context Analyzer — Source

## Stack
- TanStack Start + React + Vite + Tailwind
- Pipeline: xAI Responses API + x_search + vision (no fxtwitter)

## Setup
```bash
npm install
# set XAI_API_KEY for Grok / X Search
export XAI_API_KEY=...
npm run dev   # 0.0.0.0:8080
```

## Auth for your published API
- Client API key default: `jack` (X-API-Key header)
- Override with env `X_CONTEXT_API_KEY`

## Analyze
POST /api/analyze
Header: X-API-Key: jack
Body: { "url": "https://x.com/.../status/...", "lang": "ko", "mode": "auto" }

## Notes
- `src/lib/x/packaged-session.server.ts` is a placeholder in this zip (secrets omitted).
- Use platform-injected XAI_API_KEY or re-package OIDC session after `grok login`.
