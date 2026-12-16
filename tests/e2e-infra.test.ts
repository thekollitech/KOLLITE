import test from "node:test";
import assert from "node:assert/strict";
import { QueueEvents } from "bullmq";
import IORedis from "ioredis";

import { loadServerEnv } from "../src/lib/runtime/env.ts";
loadServerEnv();
import { createClient } from "@supabase/supabase-js";
import { QUEUE_NAMES, closeKolliteQueues, createKolliteQueues } from "../src/workers/queues.ts";
import { ensureUserWorkspace, getSupabaseAdminClient } from "../src/lib/persistence/supabase-repository.ts";
import { createAndPlanTask, createPersistentAgent, createResponsibility } from "../src/lib/execution/engine.ts";
import { DEFAULT_TENANT, readStore } from "../src/lib/runtime/store.ts";

test("BULLMQ E2E: independent worker executes job, schedules responsibility, and routes failures to DLQ", async () => {
  const redisUrl = process.env.REDIS_URL || "redis://localhost:6380";
  const redisParsed = new URL(redisUrl);
  const redisConn = {
    host: redisParsed.hostname,
    port: Number(redisParsed.port || 6380),
    maxRetriesPerRequest: null
  };
  process.env.REDIS_URL = redisUrl;
  const queues = createKolliteQueues();
  assert.ok(queues, "Queues must initialize with REDIS_URL");

  const qeExec = new QueueEvents(QUEUE_NAMES.agentExecution, {
    connection: redisConn
  });
  const qeDlq = new QueueEvents(QUEUE_NAMES.recoveryDlq, {
    connection: redisConn
  });
  await qeExec.waitUntilReady();
  await qeDlq.waitUntilReady();

  try {
    // 1. Create agent + responsibility + task in persistent store
    const agent = createPersistentAgent(DEFAULT_TENANT, {
      name: "Infra E2E Agent",
      coreInstructions: "Verify BullMQ execution"
    });
    createResponsibility(DEFAULT_TENANT, {
      agentId: agent.id,
      title: "BullMQ E2E check",
      objective: "Execute step 1 via BullMQ worker"
    });
    const task = await createAndPlanTask(DEFAULT_TENANT, {
      objective: "BullMQ E2E Task",
      agentId: agent.id
    });

    // 2. Enqueue real job to independent BullMQ worker
    const job = await queues.agentExecution.add("exec-step-1", {
      tenant: DEFAULT_TENANT,
      taskId: task.id,
      stepIndex: 1,
      summary: "Executed by standalone BullMQ worker"
    });

    const result = (await job.waitUntilFinished(qeExec, 15_000)) as {
      executed: boolean;
      skippedDuplicate: boolean;
    };
    assert.equal(result.executed, true);
    assert.equal(result.skippedDuplicate, false);

    // 3. Re-enqueue same step -> verify idempotency skips duplicate
    const dupJob = await queues.agentExecution.add("exec-step-1-dup", {
      tenant: DEFAULT_TENANT,
      taskId: task.id,
      stepIndex: 1,
      summary: "Duplicate retry"
    });
    const dupResult = (await dupJob.waitUntilFinished(qeExec, 15_000)) as {
      executed: boolean;
      skippedDuplicate: boolean;
    };
    assert.equal(dupResult.executed, false);
    assert.equal(dupResult.skippedDuplicate, true);

    // 4. Enqueue failing job -> verify DLQ receives dead-letter after retries
    const badJob = await queues.agentExecution.add(
      "bad-task-for-dlq",
      {
        tenant: DEFAULT_TENANT,
        taskId: "non-existent-task-id",
        stepIndex: 0,
        summary: "Should fail and move to DLQ"
      },
      { attempts: 1 }
    );
    await assert.rejects(() => badJob.waitUntilFinished(qeExec, 15_000));
    // Wait briefly for DLQ listener
    await new Promise((r) => setTimeout(r, 500));
    const dlqCount = await queues.recoveryDlq.getWaitingCount();
    assert.ok(dlqCount >= 1, "Failed job must be recorded in DLQ");

    const updatedTask = readStore().tasks.find((t) => t.id === task.id);
    assert.equal(updatedTask?.executionPlan[1]?.status, "completed");
  } finally {
    await qeExec.close();
    await qeDlq.close();
    await closeKolliteQueues(queues);
  }
});

test("CLOUD COMPUTER E2E: live Xvfb/noVNC/xdotool container executes click/type and blocks after takeover", async () => {
  const admin = getSupabaseAdminClient();
  let tempUserId: string | undefined;
  const authHeaders: Record<string, string> = { "Content-Type": "application/json" };
  if (admin) {
    const email = `kollite-comp-${Date.now()}@example.com`;
    const password = `CompTest!${Date.now()}Aa`;
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    assert.ifError(created.error);
    tempUserId = created.data.user!.id;
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } }
    );
    const signed = await anon.auth.signInWithPassword({ email, password });
    assert.ifError(signed.error);
    const token = signed.data.session!.access_token;
    const userClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } }
    );
    const ws = await ensureUserWorkspace(userClient, tempUserId);
    authHeaders.Authorization = `Bearer ${token}`;
    authHeaders["x-workspace-id"] = ws.workspaceId;
  }

  let startedSessionId: string | undefined;
  try {
    // 1. Start isolated cloud_computer session via KOLLITE API
    const startRes = await fetch("http://localhost:3000/api/computer", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ op: "start", target: "cloud_computer", transportMode: "webrtc_live" })
    });
    assert.equal(startRes.status, 200);
    const { session } = (await startRes.json()) as {
      session: { id: string; status: string; vnc_port?: number; container_id?: string };
    };
    startedSessionId = session.id;
    assert.equal(session.status, "active");

    // 2. Verify isolated per-session noVNC stream endpoint is live
    const vncPort = session.vnc_port ?? 6080;
    const vncRes = await fetch(`http://localhost:${vncPort}/vnc.html`);
    assert.equal(vncRes.status, 200);

    // 3. Dispatch real xdotool click & type to Ubuntu Xvfb container
    const clickRes = await fetch("http://localhost:3000/api/computer", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        op: "action",
        sessionId: session.id,
        action: { type: "click", x: 0.5, y: 0.5 }
      })
    });
    assert.equal(clickRes.status, 200);
    const clickJson = (await clickRes.json()) as { executed: boolean };
    assert.equal(clickJson.executed, true);

    // 4. Take over -> verify subsequent action is blocked
    const takeRes = await fetch("http://localhost:3000/api/computer", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ op: "takeover", sessionId: session.id, reason: "E2E user interrupt" })
    });
    assert.equal(takeRes.status, 200);

    const blockedRes = await fetch("http://localhost:3000/api/computer", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        op: "action",
        sessionId: session.id,
        action: { type: "type", text: "blocked" }
      })
    });
    const blockedJson = (await blockedRes.json()) as { executed: boolean };
    assert.equal(blockedJson.executed, false);

    // 5. Terminate session cleanly
    const termRes = await fetch("http://localhost:3000/api/computer", {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ op: "terminate", sessionId: session.id })
    });
    assert.equal(termRes.status, 200);
    startedSessionId = undefined;
  } finally {
    if (startedSessionId) {
      await fetch("http://localhost:3000/api/computer", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ op: "terminate", sessionId: startedSessionId })
      }).catch(() => {});
    }
    if (admin && tempUserId) {
      await admin.from("workspaces").delete().eq("owner_user_id", tempUserId);
      await admin.auth.admin.deleteUser(tempUserId);
    }
  }
});
