# KOLLITE — Hosted Persistent Backend Architecture

## 1. Separation of Concerns
Cloudflare Workers handle Next.js 15 SSR, `@supabase/ssr` Auth, and OpenAI Responses API calls, while `src/backend/server.ts` + `src/workers/index.ts` run on a persistent Docker VPS for:
- Atomic Redis rate limiting & budget enforcement (`/internal/ratelimit/*`, bridged over HMAC-SHA256 HTTP so Cloudflare Workers never open raw TCP `ioredis` sockets)
- BullMQ workers (`kollite-agent-execution`, `kollite-scheduled-responsibilities`, `kollite-background-delegation`, `kollite-notifications`, `kollite-recovery-dlq`)
- Playwright isolated browser contexts
- Spirit per-session Docker containers (`charja-cloud-computer`)

## 2. Hetzner vs DigitalOcean Provider Comparison

| Provider / Plan | vCPU / RAM / Storage | Bandwidth | Monthly Price | Verdict for KOLLITE |
| :--- | :--- | :--- | :--- | :--- |
| **Hetzner CX32** | 4 Shared vCPU, 8 GB RAM, 80 GB NVMe | 20 TB | **€6.80–€8.49 net (~$7.50–$9.20)** | **Recommended for Initial Production & Testing**: supports OS + Redis + BullMQ + Playwright + ~6–8 concurrent 512 MB Spirit containers comfortably. |
| **Hetzner CX42** | 8 Shared vCPU, 16 GB RAM, 160 GB NVMe | 20 TB | **€16.40 net (~$18.00)** | Recommended scale-up when Spirit concurrency exceeds ~8 active sessions. |
| **DigitalOcean Basic 4vCPU/8GB** | 4 Shared vCPU, 8 GB RAM, 160 GB SSD | 5 TB | **$48.00 USD** | Good US/global alternative, ~5–6x higher monthly cost than Hetzner CX32. |
| **DigitalOcean Basic 8vCPU/16GB** | 8 Shared vCPU, 16 GB RAM, 320 GB SSD | 6 TB | **$96.00 USD** | Global scale-up alternative. |

## 3. Realistic Resource Sizing (Single VPS Adequacy)
- **Base OS + Docker + TLS Proxy**: ~0.8 GB RAM
- **Redis + BullMQ Worker + Backend API (`src/backend/server.ts`)**: ~0.6 GB RAM
- **Playwright Chromium Pool (4–6 contexts)**: ~1.2 GB RAM
- **Spirit Containers (`512 MB` RAM, `1.0` CPU, `128` PIDs each)**: 6 concurrent = ~3.0 GB RAM
- **Total on 8 GB VPS**: ~5.6 GB peak (2.4 GB headroom). One Hetzner CX32 (8 GB) is adequate for initial production/testing; move Spirit container pools to dedicated worker nodes when concurrent Spirit sessions exceed 8–10.
