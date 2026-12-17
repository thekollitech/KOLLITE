# KOLLITE — Production Security & Hosted Docker Backend Audit

## 1. Hosted Docker Backend Security Review
- **Docker Daemon Access**: Never expose `/var/run/docker.sock` to the internet or inside Spirit containers; only `src/backend/server.ts` (running as a dedicated host service) invokes scoped `docker run` / `docker rm -f` commands.
- **Per-Session Spirit Isolation**: Each session gets its own ephemeral `--rm` container with `--memory 512m`, `--cpus 1.0`, `--pids-limit 128`, `--security-opt no-new-privileges:true`, and `--cap-drop=ALL` (recommended addition in prod).
- **Network Isolation**: Bind Spirit ports strictly to `127.0.0.1` (`-p 127.0.0.1:0:6080 -p 127.0.0.1:0:7070`) and use a dedicated Docker bridge network with `--icc=false` so containers cannot reach each other or host metadata endpoints.
- **VNC / noVNC & WebSocket TLS**: Never expose ports `5900`/`6080`/`7070` publicly; terminate TLS at Caddy/Nginx on the VPS and require authenticated workspace session tokens before proxying WebSocket `/vnc` traffic. Control API `:7070` requires `x-kollite-computer-token`.
- **Cloudflare ↔ Backend Auth**: All internal calls use HMAC-SHA256 (`src/lib/backend/auth-hmac.ts`) with a 5-minute timestamp window, SHA-256 body hash, and per-nonce replay rejection (`409`).
- **Redis TLS & Isolation**: Bind Redis to `127.0.0.1` (if same VPS) or require TLS (`rediss://`) + `requirepass` if separate.
- **Backups & Monitoring**: Supabase daily PITR/backups for PostgreSQL; Redis AOF persistence (`appendonly yes`); Uptime/health alerts on `/api/health` and backend `/health` + container leak cron (`kollite.managed=true` past TTL).

## 2. Classified Production Blockers

| Severity | Blocker | Status / Remediation |
| :--- | :--- | :--- |
| **HIGH** | Hosted Backend VPS + TLS Redis not yet provisioned | Provision Hetzner CX32 (`~$8–$9/mo`), run `src/backend/server.ts` + `src/workers/index.ts`, set `KOLLITE_BACKEND_URL` + `KOLLITE_BACKEND_HMAC_SECRET`. |
| **MEDIUM** | Authenticated noVNC WebSocket TLS proxy on VPS | Configure Caddy/Nginx TLS reverse proxy validating session ownership before proxying `127.0.0.1:<vncPort>`. |
| **LOW** | Cloudflare Workers Free `10 ms` CPU time ceiling | Start on Workers Free (`$0/mo`, 64 MiB limit fits ~15.2 MiB bundle); upgrade to Workers Paid (`$5/mo`) if SSR/API CPU exceeds 10 ms under load. |
