import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import {
  resetReplayCacheForTest,
  signInternalBackendRequest,
  verifyInternalBackendRequest
} from "../src/lib/backend/auth-hmac.ts";
import { BackendDispatchSchema } from "../src/lib/backend/internal-client.ts";
import {
  RateLimitError,
  checkAndConsumeRateLimit,
  resetDevRateLimits,
  reserveBudgetOrThrow
} from "../src/lib/gateway/rate-limiter.ts";
import { createHostedBackendServer } from "../src/backend/server.ts";

test("HOSTED BACKEND CONTRACT: HMAC signing verifies valid request and rejects replay, expiry, and tampering", () => {
  resetReplayCacheForTest();
  const secret = "test-hmac-secret-32-chars-minimum";
  const body = JSON.stringify({ taskId: "task-123", objective: "Run Beans check" });
  const now = 1_700_000_000_000;

  const headers = signInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body,
    userId: "user-1",
    workspaceId: "ws-1",
    idempotencyKey: "idem-1",
    timestampMs: now
  });

  const valid = verifyInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body,
    headers,
    nowMs: now + 1000
  });
  assert.equal(valid.ok, true);

  const replay = verifyInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body,
    headers,
    nowMs: now + 2000
  });
  assert.equal(replay.ok, false);
  if (!replay.ok) assert.equal(replay.status, 409);

  const expired = verifyInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body,
    headers,
    nowMs: now + 10 * 60_000
  });
  assert.equal(expired.ok, false);
  if (!expired.ok) assert.equal(expired.status, 401);

  const freshHeaders = signInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body,
    userId: "user-1",
    workspaceId: "ws-1",
    timestampMs: now
  });
  const tampered = verifyInternalBackendRequest({
    secret,
    method: "POST",
    path: "/internal/jobs/enqueue",
    body: JSON.stringify({ taskId: "task-999", objective: "Tampered" }),
    headers: freshHeaders,
    nowMs: now + 1000
  });
  assert.equal(tampered.ok, false);
  if (!tampered.ok) assert.equal(tampered.status, 401);

  const badPayload = BackendDispatchSchema.safeParse({
    queue: "invalidQueue",
    taskId: "t1",
    objective: "x",
    idempotencyKey: "k1234"
  });
  assert.equal(badPayload.success, false);
});

test("HTTP RATE-LIMIT BRIDGE: Worker-side rate-limiter enforces 429 & 503 fail-closed via HMAC backend", async () => {
  resetReplayCacheForTest();
  resetDevRateLimits();
  const secret = "bridge-test-hmac-secret-32-chars-ok";
  const server = createHostedBackendServer(secret);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const port = (server.address() as AddressInfo).port;

  const prevUrl = process.env.KOLLITE_BACKEND_URL;
  const prevSecret = process.env.KOLLITE_BACKEND_HMAC_SECRET;
  const prevRedis = process.env.REDIS_URL;

  try {
    // Force backend to use dev-inmemory limit without Redis inside unit test
    delete process.env.REDIS_URL;
    process.env.KOLLITE_BACKEND_URL = `http://127.0.0.1:${port}`;
    process.env.KOLLITE_BACKEND_HMAC_SECRET = secret;

    // Note: since server runs in same process, clear bridge env inside server?
    // Wait: isHostedBackendRateLimitBridgeEnabled() would recurse if called inside same process!
    // Verify direct HTTP HMAC call to /internal/ratelimit/consume instead:
    for (let i = 0; i < 2; i++) {
      const body = JSON.stringify({ maxUserPerMin: 2, maxWorkspacePerMin: 10 });
      const hdrs = signInternalBackendRequest({
        secret,
        method: "POST",
        path: "/internal/ratelimit/consume",
        body,
        userId: "http-u1",
        workspaceId: "http-ws1"
      });
      // Temporarily unset KOLLITE_BACKEND_URL during in-process server handler simulation
      delete process.env.KOLLITE_BACKEND_URL;
      const r = await fetch(`http://127.0.0.1:${port}/internal/ratelimit/consume`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...hdrs },
        body
      });
      assert.equal(r.status, 200);
    }

    const body3 = JSON.stringify({ maxUserPerMin: 2, maxWorkspacePerMin: 10 });
    const hdrs3 = signInternalBackendRequest({
      secret,
      method: "POST",
      path: "/internal/ratelimit/consume",
      body: body3,
      userId: "http-u1",
      workspaceId: "http-ws1"
    });
    const r3 = await fetch(`http://127.0.0.1:${port}/internal/ratelimit/consume`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...hdrs3 },
      body: body3
    });
    assert.equal(r3.status, 429);
    assert.ok(r3.headers.get("retry-after"));

    // Outage fail-closed check (unreachable backend -> 503 rate_limiter_unavailable)
    process.env.KOLLITE_BACKEND_URL = "http://127.0.0.1:65432";
    process.env.KOLLITE_BACKEND_HMAC_SECRET = secret;
    await assert.rejects(
      () =>
        checkAndConsumeRateLimit({
          userId: "http-u1",
          workspaceId: "http-ws1",
          maxUserPerMin: 10,
          maxWorkspacePerMin: 20
        }),
      (err: unknown) =>
        err instanceof RateLimitError &&
        err.statusCode === 503 &&
        err.code === "rate_limiter_unavailable"
    );

    // Budget reserve fail-closed check on outage
    await assert.rejects(
      () =>
        reserveBudgetOrThrow({
          workspaceId: "http-ws1",
          estimatedReserveUsd: 0.002,
          dailyWorkspaceBudgetUsd: 5.0,
          maxTaskBudgetUsd: 0.5
        }),
      (err: unknown) =>
        err instanceof RateLimitError &&
        err.statusCode === 503 &&
        err.code === "rate_limiter_unavailable"
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevUrl !== undefined) process.env.KOLLITE_BACKEND_URL = prevUrl;
    else delete process.env.KOLLITE_BACKEND_URL;
    if (prevSecret !== undefined) process.env.KOLLITE_BACKEND_HMAC_SECRET = prevSecret;
    else delete process.env.KOLLITE_BACKEND_HMAC_SECRET;
    if (prevRedis !== undefined) process.env.REDIS_URL = prevRedis;
    else delete process.env.REDIS_URL;
  }
});
