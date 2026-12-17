# KOLLITE — Cloudflare Deployment Guide (`@opennextjs/cloudflare`)

## 1. Target Architecture & Bundle-Size Verification
- **Frontend & Edge/SSR Runtime**: Cloudflare Workers via `@opennextjs/cloudflare`.
- **Target Account**: `Genemaxitsolution@gmail.com` (`0e032875b2f086ae0a73e347b0f5c1c0`)
- **Proposed Workers Subdomain**: `kollite.genemaxitsolution.workers.dev`
- **GitHub Repository**: `thekollitech/KOLLITE` (`main` branch)
- **Worker Size Limit (Updated Sept 4, 2026)**: **64 MiB uncompressed** on **both** Free and Paid plans (legacy 3 MB / 10 MB compressed limits were removed). KOLLITE's measured OpenNext bundle (~15.2 MiB uncompressed) is well within the 64 MiB Free & Paid limit — **no Paid upgrade is required for bundle size**.

## 2. Cloudflare Free vs Paid Evaluation (Workload-Based)
| Criterion | Workers Free ($0/mo) | Workers Paid ($5/mo) | KOLLITE Impact |
| :--- | :--- | :--- | :--- |
| **Bundle Limit** | 64 MiB uncompressed | 64 MiB uncompressed | Both fit KOLLITE (~15.2 MiB) |
| **CPU Time / Request** | **10 ms** | **30s default (up to 5m)** |SSR + Supabase JWT + OpenAI fetch orchestration is mostly I/O wait, but heavy React SSR / Zod / JSON parsing can approach 10 ms under load; **Free is sufficient for initial staging/testing**, **Paid ($5/mo)** recommended for production headroom. |
| **Request Volume** | 100,000 / day | 10M / month included | Free covers initial testing |
| **Observability** | Basic | Extended logs & analytics | Paid recommended for production |

## 3. Build & Dry-Run Validation (Local)
```bash
npm run cf:build
npx wrangler deploy --dry-run
```

## 4. Production Secrets (Cloudflare Worker — NO `SUPABASE_SERVICE_ROLE_KEY`)
Only user-scoped RLS (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `OPENAI_API_KEY`, and `KOLLITE_BACKEND_HMAC_SECRET` belong on the Worker:
```bash
npx wrangler login
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put KOLLITE_BACKEND_HMAC_SECRET
npx wrangler deploy
```
