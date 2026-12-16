# KOLLITE Redis Configuration
# Local Development (dedicated KOLLITE Docker container on port 6380):
#   REDIS_URL=redis://localhost:6380
#
# Production (managed TLS Redis, e.g. Upstash / Redis Cloud):
#   REDIS_URL=rediss://default:<token>@<host>:6379

## Local Dev vs Production Redis
1. **Local Development**: `docker compose up -d redis` starts `charja-redis-1` on `localhost:6380` with AOF persistence (`kollite_redis_data` volume) and a `redis-cli ping` healthcheck, avoiding conflict with any unrelated Redis on `6379`.
2. **Production**: Set `REDIS_URL` to your managed TLS Redis endpoint (`rediss://...`). Both the Next.js server (distributed rate limiting + BullMQ job enqueueing) and standalone BullMQ workers (`src/workers/index.ts`) read `process.env.REDIS_URL`.
3. **Fail-Safe Outage Handling**: If `REDIS_URL` is configured and Redis is unreachable during rate-limited AI requests, the gateway fails closed with HTTP `503` (`rate_limiter_unavailable`) rather than allowing unlimited unthrottled requests.
