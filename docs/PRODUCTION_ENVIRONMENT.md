# KOLLITE — Production Environment & Secret Placement Matrix

> **Least-Privilege Rule**: `SUPABASE_SERVICE_ROLE_KEY` is **NEVER** placed in Cloudflare Workers or browser code. Cloudflare Workers enforce user-scoped Supabase RLS via `NEXT_PUBLIC_SUPABASE_ANON_KEY` + user SSR/JWT sessions. Only the trusted Hosted Persistent Backend holds `SUPABASE_SERVICE_ROLE_KEY` for background BullMQ worker persistence.

| Variable | Purpose | Cloudflare Worker | Hosted Backend | Visibility | Local `.env.local` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes | Yes | Public | **SET** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (RLS enforced) | Yes | Optional | Public | **SET** |
| `SUPABASE_SERVICE_ROLE_KEY` | Background BullMQ worker persistence | **NO** | **Yes** | **SECRET** | **SET** |
| `OPENAI_API_KEY` | OpenAI Responses API | **Yes (Secret)** | **Yes (Secret)** | **SECRET** | **SET** |
| `OPENAI_ENABLED` | Enable live OpenAI gateway | Yes (`"true"`) | Yes (`"true"`) | Config | **SET** |
| `OPENAI_DEFAULT_MODEL` | Default model (`gpt-4.1-mini`) | Yes | Yes | Config | **SET** |
| `REDIS_URL` | Dedicated Redis (`6380` local, `rediss://` prod) | **NO** | **Yes (Secret)** | **SECRET** | **SET** |
| `KOLLITE_BACKEND_URL` | Internal Hosted Backend HTTPS URL | Yes | N/A | Config | **NOT_SET** |
| `KOLLITE_BACKEND_HMAC_SECRET` | HMAC-SHA256 signing + replay protection | **Yes (Secret)** | **Yes (Secret)** | **SECRET** | **NOT_SET** |
