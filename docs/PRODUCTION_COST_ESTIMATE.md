# KOLLITE — Updated Production Cost Estimate

> Verified against December 2026 Cloudflare Workers (64 MiB uncompressed limit on Free & Paid) and Hetzner / DigitalOcean pricing.

## 1. Monthly Infrastructure Estimate

| Component | Recommended Option | Cost (Initial / Staging) | Cost (Production Scale) |
| :--- | :--- | :--- | :--- |
| **Cloudflare Workers** | Free (64 MiB limit, 100k req/day, 10 ms CPU) → Paid (10M req/mo, 30s+ CPU) | **$0 / mo** | **$5 / mo** |
| **Hosted Persistent Backend** | Hetzner CX32 (4 vCPU, 8 GB RAM, 80 GB NVMe, 20 TB) → CX42 (8 vCPU, 16 GB) | **~$8.50 / mo (€7.50–€8.49)** | **~$18 / mo (€16.40)** |
| *(Alternative Backend)* | *DigitalOcean Basic (4 vCPU/8 GB → 8 vCPU/16 GB)* | *($48 / mo)* | *($96 / mo)* |
| **Supabase** | Free (500 MB DB) → Pro | **$0 / mo** | **$25 / mo** |
| **Total Fixed Monthly** | **Cloudflare + Hetzner + Supabase** | **~$8.50 / mo** | **~$48 / mo** |

## 2. Variable AI Costs
- **`gpt-4.1-mini` (Default)**: `$0.40 / 1M` input tokens, `$1.60 / 1M` output tokens (observed live test: `~$0.000025` per turn), guarded by `OPENAI_DAILY_WORKSPACE_BUDGET_USD` and `OPENAI_MAX_TASK_BUDGET_USD`.
