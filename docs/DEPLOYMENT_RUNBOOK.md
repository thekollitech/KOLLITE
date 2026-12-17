# KOLLITE — Production Deployment Runbook

## 1. Pre-Deployment Verification (Local)
```bash
npm run typecheck
npm run build
npm run cf:build
npx wrangler deploy --dry-run
node --test tests/backend-contract.test.ts tests/acceptance.test.ts tests/openai.test.ts
```

## 2. Provisioning & Deployment Sequence (Requires Explicit Approval)
1. **Hosted Docker VPS (Hetzner CX32)**: Install Docker Engine, start Redis (`appendonly yes` on `127.0.0.1:6380`), `src/backend/server.ts`, and `src/workers/index.ts` behind TLS reverse proxy. Set `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `REDIS_URL`, and `KOLLITE_BACKEND_HMAC_SECRET` on the VPS only.
2. **Cloudflare Worker (`kollite`)**: Run `npx wrangler login`, set `OPENAI_API_KEY` and `KOLLITE_BACKEND_HMAC_SECRET` via `wrangler secret put` (do **not** add `SUPABASE_SERVICE_ROLE_KEY`), set `KOLLITE_BACKEND_URL`, and run `npx wrangler deploy`.
3. **Verify Live**: Check `GET https://kollite.genemaxitsolution.workers.dev/api/health`, Auth login, Chat OpenAI + rate limit, Beans task, and Spirit session.

## 3. Rollback
- Cloudflare Worker: `npx wrangler rollback`
- Hosted Backend: Revert container/process tag and restart `server.ts` + `src/workers/index.ts`.
