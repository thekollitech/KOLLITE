import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { loadServerEnv } from "../src/lib/runtime/env.ts";

loadServerEnv();

import {
  clearInMemoryBrowserHandlesForTest,
  closePlaywrightSession,
  launchPlaywrightSession,
  navigatePlaywrightSession,
  shutdownPlaywrightPool
} from "../src/lib/browser/playwright-service.ts";
import {
  isContainerRunning,
  provisionIsolatedContainer,
  terminateIsolatedContainer
} from "../src/lib/computer/container-orchestrator.ts";
import {
  RateLimitError,
  checkAndConsumeRateLimit,
  closeRateLimiterRedis,
  reserveBudgetOrThrow
} from "../src/lib/gateway/rate-limiter.ts";
import { ensureUserWorkspace, getSupabaseAdminClient } from "../src/lib/persistence/supabase-repository.ts";

const execFileAsync = promisify(execFile);

test("PHASE 1: Browser session persists to Supabase, blocks cross-user access, and detects orphan after restart", async () => {
  const admin = getSupabaseAdminClient();
  assert.ok(admin, "Supabase admin client required");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const ts = Date.now();
  const pw = `BrTest!${ts}Aa`;

  const uA = await admin.auth.admin.createUser({ email: `br-a-${ts}@example.com`, password: pw, email_confirm: true });
  const uB = await admin.auth.admin.createUser({ email: `br-b-${ts}@example.com`, password: pw, email_confirm: true });
  assert.ifError(uA.error);
  assert.ifError(uB.error);

  try {
    const anonA = createClient(url, anonKey, { auth: { persistSession: false } });
    const sA = await anonA.auth.signInWithPassword({ email: uA.data.user!.email!, password: pw });
    const cA = createClient(url, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${sA.data.session!.access_token}` } }
    });
    const wsA = await ensureUserWorkspace(cA, uA.data.user!.id);

    const anonB = createClient(url, anonKey, { auth: { persistSession: false } });
    const sB = await anonB.auth.signInWithPassword({ email: uB.data.user!.email!, password: pw });
    const cB = createClient(url, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${sB.data.session!.access_token}` } }
    });
    const wsB = await ensureUserWorkspace(cB, uB.data.user!.id);

    const tenantA = { workspaceId: wsA.workspaceId, userId: uA.data.user!.id };
    const tenantB = { workspaceId: wsB.workspaceId, userId: uB.data.user!.id };

    const launched = await launchPlaywrightSession(tenantA, "http://localhost:3000/", { supabase: cA });
    assert.equal(launched.status, "active");

    // Cross-user isolation check
    await assert.rejects(() => navigatePlaywrightSession(tenantB, launched.id, "http://localhost:3000/login", cB));

    // Simulate server restart (clear in-memory handles) -> must mark orphaned, never fake live recovery
    clearInMemoryBrowserHandlesForTest();
    await assert.rejects(
      () => navigatePlaywrightSession(tenantA, launched.id, "http://localhost:3000/login", cA),
      /orphaned/i
    );

    const row = await cA.from("browser_sessions").select("status").eq("id", launched.id).single();
    assert.equal(row.data?.status, "orphaned");

    await shutdownPlaywrightPool();
  } finally {
    await admin.from("workspaces").delete().in("owner_user_id", [uA.data.user!.id, uB.data.user!.id]);
    await admin.auth.admin.deleteUser(uA.data.user!.id);
    await admin.auth.admin.deleteUser(uB.data.user!.id);
  }
});

test("PHASE 2: Isolated per-session Cloud Computer containers enforce distinct ports, resource limits, token auth & cleanup", async () => {
  const c1 = await provisionIsolatedContainer({ workspaceId: "ws-iso-1", userId: "u-iso-1" });
  const c2 = await provisionIsolatedContainer({ workspaceId: "ws-iso-2", userId: "u-iso-2" });

  try {
    assert.notEqual(c1.containerId, c2.containerId);
    assert.notEqual(c1.vncPort, c2.vncPort);
    assert.notEqual(c1.controlPort, c2.controlPort);

    // Verify Docker resource limits (512MB, 1 CPU, 128 PIDs)
    const { stdout } = await execFileAsync("docker", [
      "inspect",
      "-f",
      "{{.HostConfig.Memory}}:{{.HostConfig.NanoCpus}}:{{.HostConfig.PidsLimit}}",
      c1.containerId
    ]);
    assert.equal(stdout.trim(), `${512 * 1024 * 1024}:1000000000:128`);

    // Unauthenticated internal /action must be rejected (401)
    const unauth = await fetch(`http://127.0.0.1:${c1.controlPort}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "click", x: 0.5, y: 0.5 })
    });
    assert.equal(unauth.status, 401);
  } finally {
    await terminateIsolatedContainer(c1.containerId);
    await terminateIsolatedContainer(c2.containerId);
    assert.equal(await isContainerRunning(c1.containerId), false);
    assert.equal(await isContainerRunning(c2.containerId), false);
  }
});

test("PHASE 3 & 4: Redis distributed rate limiter enforces atomic limits, budgets, and fails closed on Redis outage", async () => {
  const prevRedisUrl = process.env.REDIS_URL;
  process.env.REDIS_URL = prevRedisUrl || "redis://localhost:6380";
  const uid = `rl-u-${Date.now()}`;
  const wid = `rl-ws-${Date.now()}`;

  try {
    // 1. Concurrent burst of 5 with limit 3 -> exactly 3 succeed, 2 get 429
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        checkAndConsumeRateLimit({
          userId: uid,
          workspaceId: wid,
          maxUserPerMin: 3,
          maxWorkspacePerMin: 10
        })
      )
    );
    const okCount = results.filter((r) => r.status === "fulfilled").length;
    const rejected = results.filter((r) => r.status === "rejected");
    assert.equal(okCount, 3);
    assert.equal(rejected.length, 2);
    for (const r of rejected) {
      assert.ok(r.reason instanceof RateLimitError);
      assert.equal(r.reason.statusCode, 429);
      assert.ok((r.reason.retryAfterSeconds ?? 0) >= 1);
    }

    // 2. Concurrent budget enforcement
    const taskBudgetResults = await Promise.allSettled(
      Array.from({ length: 4 }, () =>
        reserveBudgetOrThrow({
          workspaceId: wid,
          taskId: `t-${uid}`,
          estimatedReserveUsd: 0.002,
          dailyWorkspaceBudgetUsd: 1.0,
          maxTaskBudgetUsd: 0.004
        })
      )
    );
    assert.equal(taskBudgetResults.filter((r) => r.status === "fulfilled").length, 2);

    // 3. Redis outage -> fail closed (503 rate_limiter_unavailable)
    await closeRateLimiterRedis();
    process.env.REDIS_URL = "redis://127.0.0.1:6399";
    await assert.rejects(
      () =>
        checkAndConsumeRateLimit({
          userId: uid,
          workspaceId: wid,
          maxUserPerMin: 10,
          maxWorkspacePerMin: 20
        }),
      (err: unknown) =>
        err instanceof RateLimitError &&
        err.statusCode === 503 &&
        err.code === "rate_limiter_unavailable"
    );
  } finally {
    await closeRateLimiterRedis();
    if (prevRedisUrl !== undefined) process.env.REDIS_URL = prevRedisUrl;
  }
});
