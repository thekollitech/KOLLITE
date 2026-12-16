import IORedis from "ioredis";

export class RateLimitError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;
  readonly retryable: boolean;

  constructor(
    message: string,
    opts: { statusCode: number; code: string; retryAfterSeconds?: number; retryable?: boolean }
  ) {
    super(message);
    this.name = "RateLimitError";
    this.statusCode = opts.statusCode;
    this.code = opts.code;
    this.retryAfterSeconds = opts.retryAfterSeconds;
    this.retryable = opts.retryable ?? false;
  }
}

const ATOMIC_RATE_LIMIT_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[2])
end
local ttl = redis.call("PTTL", KEYS[1])
if current > tonumber(ARGV[1]) then
  return {0, current, ttl}
end
return {1, current, ttl}
`;

const ATOMIC_BUDGET_RESERVE_LUA = `
local cur = tonumber(redis.call("GET", KEYS[1]) or "0")
local limit = tonumber(ARGV[1])
local delta = tonumber(ARGV[2])
if cur + delta > limit then
  return {0, cur}
end
local nextVal = redis.call("INCRBY", KEYS[1], delta)
if tonumber(ARGV[3]) > 0 and nextVal == delta then
  redis.call("EXPIRE", KEYS[1], ARGV[3])
end
return {1, nextVal}
`;

let rlRedis: IORedis | null = null;
let rlRedisUrl: string | null = null;

function getRateLimitRedis(): IORedis | null {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return null;
  if (rlRedis && rlRedisUrl === url) return rlRedis;
  if (rlRedis) {
    rlRedis.disconnect();
  }
  rlRedisUrl = url;
  rlRedis = new IORedis(url, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    connectTimeout: 2500,
    lazyConnect: true
  });
  return rlRedis;
}

export async function closeRateLimiterRedis(): Promise<void> {
  if (rlRedis) {
    const c = rlRedis;
    rlRedis = null;
    rlRedisUrl = null;
    await c.quit().catch(() => c.disconnect());
  }
}

// Local dev fallback only when REDIS_URL is unset
const devRateWindow = new Map<string, number[]>();
const devBudgetMap = new Map<string, number>();

export function resetDevRateLimits(): void {
  devRateWindow.clear();
  devBudgetMap.clear();
}

export async function checkAndConsumeRateLimit(params: {
  userId: string;
  workspaceId: string;
  maxUserPerMin: number;
  maxWorkspacePerMin: number;
}): Promise<void> {
  const redis = getRateLimitRedis();
  if (!redis) {
    const now = Date.now();
    const cutoff = now - 60_000;
    for (const [k, limit] of [
      [`user:${params.userId}`, params.maxUserPerMin],
      [`ws:${params.workspaceId}`, params.maxWorkspacePerMin]
    ] as const) {
      const list = (devRateWindow.get(k) ?? []).filter((t) => t > cutoff);
      if (list.length >= limit) {
        throw new RateLimitError(`Rate limit exceeded for ${k}.`, {
          statusCode: 429,
          code: "rate_limit_exceeded",
          retryAfterSeconds: 60,
          retryable: true
        });
      }
      list.push(now);
      devRateWindow.set(k, list);
    }
    return;
  }

  try {
    if (redis.status === "wait") await redis.connect();
    const bucket = Math.floor(Date.now() / 60_000);
    const checks: Array<[string, number, string]> = [
      [`kollite:rl:user:${params.userId}:${bucket}`, params.maxUserPerMin, "user"],
      [`kollite:rl:ws:${params.workspaceId}:${bucket}`, params.maxWorkspacePerMin, "workspace"]
    ];
    for (const [key, limit, label] of checks) {
      const res = (await redis.eval(ATOMIC_RATE_LIMIT_LUA, 1, key, limit, 60_000)) as [
        number,
        number,
        number
      ];
      if (res[0] === 0) {
        const retrySec = Math.max(1, Math.ceil((res[2] > 0 ? res[2] : 60_000) / 1000));
        throw new RateLimitError(
          `Rate limit exceeded for ${label}. Retry in ${retrySec}s.`,
          {
            statusCode: 429,
            code: "rate_limit_exceeded",
            retryAfterSeconds: retrySec,
            retryable: true
          }
        );
      }
    }
  } catch (err) {
    if (err instanceof RateLimitError) throw err;
    throw new RateLimitError(
      "Distributed rate limiter unavailable (Redis outage). Request blocked safely.",
      { statusCode: 503, code: "rate_limiter_unavailable", retryAfterSeconds: 10, retryable: true }
    );
  }
}

export async function reserveBudgetOrThrow(params: {
  workspaceId: string;
  taskId?: string;
  estimatedReserveUsd: number;
  dailyWorkspaceBudgetUsd: number;
  maxTaskBudgetUsd: number;
}): Promise<void> {
  const microReserve = Math.max(1, Math.round(params.estimatedReserveUsd * 1_000_000));
  const wsLimitMicro = Math.round(params.dailyWorkspaceBudgetUsd * 1_000_000);
  const taskLimitMicro = Math.round(params.maxTaskBudgetUsd * 1_000_000);
  const today = new Date().toISOString().slice(0, 10);

  const redis = getRateLimitRedis();
  if (!redis) {
    const wsKey = `ws:${params.workspaceId}:${today}`;
    const curWs = devBudgetMap.get(wsKey) ?? 0;
    if (curWs + microReserve > wsLimitMicro) {
      throw new RateLimitError(
        `Daily workspace usage budget ($${params.dailyWorkspaceBudgetUsd.toFixed(2)}) reached.`,
        { statusCode: 429, code: "workspace_budget_exceeded" }
      );
    }
    devBudgetMap.set(wsKey, curWs + microReserve);

    if (params.taskId) {
      const tKey = `task:${params.taskId}`;
      const curTask = devBudgetMap.get(tKey) ?? 0;
      if (curTask + microReserve > taskLimitMicro) {
        throw new RateLimitError(
          `Maximum task execution budget ($${params.maxTaskBudgetUsd.toFixed(2)}) reached.`,
          { statusCode: 429, code: "task_budget_exceeded" }
        );
      }
      devBudgetMap.set(tKey, curTask + microReserve);
    }
    return;
  }

  try {
    if (redis.status === "wait") await redis.connect();
    const wsRes = (await redis.eval(
      ATOMIC_BUDGET_RESERVE_LUA,
      1,
      `kollite:budget:ws:${params.workspaceId}:${today}`,
      wsLimitMicro,
      microReserve,
      86_400
    )) as [number, number];
    if (wsRes[0] === 0) {
      throw new RateLimitError(
        `Daily workspace usage budget ($${params.dailyWorkspaceBudgetUsd.toFixed(2)}) reached.`,
        { statusCode: 429, code: "workspace_budget_exceeded" }
      );
    }

    if (params.taskId) {
      const tRes = (await redis.eval(
        ATOMIC_BUDGET_RESERVE_LUA,
        1,
        `kollite:budget:task:${params.taskId}`,
        taskLimitMicro,
        microReserve,
        86_400
      )) as [number, number];
      if (tRes[0] === 0) {
        throw new RateLimitError(
          `Maximum task execution budget ($${params.maxTaskBudgetUsd.toFixed(2)}) reached.`,
          { statusCode: 429, code: "task_budget_exceeded" }
        );
      }
    }
  } catch (err) {
    if (err instanceof RateLimitError) throw err;
    throw new RateLimitError(
      "Distributed budget guard unavailable (Redis outage). Request blocked safely.",
      { statusCode: 503, code: "rate_limiter_unavailable", retryAfterSeconds: 10, retryable: true }
    );
  }
}

export async function reconcileBudgetDelta(params: {
  workspaceId: string;
  taskId?: string;
  reservedUsd: number;
  actualUsd: number;
}): Promise<void> {
  const deltaMicro = Math.round((params.actualUsd - params.reservedUsd) * 1_000_000);
  if (deltaMicro === 0) return;
  const today = new Date().toISOString().slice(0, 10);
  const redis = getRateLimitRedis();
  if (!redis) return;
  try {
    if (redis.status === "wait") await redis.connect();
    await redis.incrby(`kollite:budget:ws:${params.workspaceId}:${today}`, deltaMicro);
    if (params.taskId) {
      await redis.incrby(`kollite:budget:task:${params.taskId}`, deltaMicro);
    }
  } catch {
    // Non-fatal reconciliation
  }
}
