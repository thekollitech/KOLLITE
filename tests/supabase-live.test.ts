import test from "node:test";
import assert from "node:assert/strict";
import { QueueEvents } from "bullmq";
import { loadServerEnv } from "../src/lib/runtime/env.ts";

loadServerEnv();

import { createClient } from "@supabase/supabase-js";
import { QUEUE_NAMES, closeKolliteQueues, createKolliteQueues } from "../src/workers/queues.ts";
import { closeRateLimiterRedis } from "../src/lib/gateway/rate-limiter.ts";
import {
  createAgentInSupabase,
  createTaskInSupabase,
  ensureUserWorkspace,
  getSupabaseAdminClient
} from "../src/lib/persistence/supabase-repository.ts";

const hasSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

test(
  "PHASE F LIVE: Auth, two-user RLS isolation, API protection, OpenAI chat persistence & BullMQ Supabase worker",
  { skip: !hasSupabase ? "BLOCKED: Supabase env vars not set" : false },
  async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const admin = getSupabaseAdminClient()!;
    assert.ok(admin, "Admin client must initialize");

    // 1. Unauthenticated API access must return 401
    const unauthAgents = await fetch("http://localhost:3000/api/agents");
    assert.equal(unauthAgents.status, 401, "Unauthenticated /api/agents must return 401");
    const unauthWork = await fetch("http://localhost:3000/api/work");
    assert.equal(unauthWork.status, 401, "Unauthenticated /api/work must return 401");

    const ts = Date.now();
    const emailA = `kollite-test-a-${ts}@example.com`;
    const emailB = `kollite-test-b-${ts}@example.com`;
    const password = `TestPass!${ts}Ab`;

    const { data: createdA, error: errA } = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true
    });
    assert.ifError(errA);
    const { data: createdB, error: errB } = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true
    });
    assert.ifError(errB);

    const userAId = createdA.user!.id;
    const userBId = createdB.user!.id;

    try {
      // 2. Sign in as User A and User B via anon client (real JWT sessions)
      const anonA = createClient(url, anonKey, { auth: { persistSession: false } });
      const signInA = await anonA.auth.signInWithPassword({ email: emailA, password });
      assert.ifError(signInA.error);
      const tokenA = signInA.data.session!.access_token;

      const anonB = createClient(url, anonKey, { auth: { persistSession: false } });
      const signInB = await anonB.auth.signInWithPassword({ email: emailB, password });
      assert.ifError(signInB.error);
      const tokenB = signInB.data.session!.access_token;

      const clientA = createClient(url, anonKey, {
        auth: { persistSession: false },
        global: { headers: { Authorization: `Bearer ${tokenA}` } }
      });
      const clientB = createClient(url, anonKey, {
        auth: { persistSession: false },
        global: { headers: { Authorization: `Bearer ${tokenB}` } }
      });

      const wsA = await ensureUserWorkspace(clientA, userAId);
      const wsB = await ensureUserWorkspace(clientB, userBId);
      assert.notEqual(wsA.workspaceId, wsB.workspaceId);

      // 3. User A creates agent, memory, and task under RLS
      const agentA = await createAgentInSupabase(
        clientA,
        { workspaceId: wsA.workspaceId, userId: userAId },
        { name: "Tenant A Secret Agent", coreInstructions: "Private to A" }
      );
      const taskA = await createTaskInSupabase(
        clientA,
        { workspaceId: wsA.workspaceId, userId: userAId },
        { objective: "Reply with 3 words: Tenant A OK", agentId: agentA.id }
      );

      // 4. User B attempts to read or mutate User A's records under RLS -> must see 0 rows / be denied
      const bReadAgents = await clientB.from("agents").select("*").eq("id", agentA.id);
      assert.equal(bReadAgents.data?.length ?? 0, 0, "User B must not see User A's agent");

      const bReadTasks = await clientB.from("tasks").select("*").eq("id", taskA.id);
      assert.equal(bReadTasks.data?.length ?? 0, 0, "User B must not see User A's task");

      const bInsertIntoA = await clientB
        .from("agents")
        .insert({ workspace_id: wsA.workspaceId, owner_user_id: userBId, name: "Intruder" });
      assert.ok(bInsertIntoA.error, "RLS must block User B from inserting into Workspace A");

      // API route cross-workspace check -> 403 Forbidden
      const crossApiRes = await fetch("http://localhost:3000/api/agents", {
        headers: {
          Authorization: `Bearer ${tokenB}`,
          "x-workspace-id": wsA.workspaceId
        }
      });
      assert.equal(crossApiRes.status, 403, "API must reject cross-workspace header with 403");

      // 4b. Negative security: invalid/expired JWT must return 401
      const expiredRes = await fetch("http://localhost:3000/api/auth/me", {
        headers: { Authorization: "Bearer invalid.expired.jwt.token" }
      });
      assert.equal(expiredRes.status, 401, "Expired/invalid JWT must return 401");

      // 4c. Negative security: reviewer role in Workspace A cannot mutate agents or tasks (403)
      await admin
        .from("workspace_members")
        .insert({ workspace_id: wsA.workspaceId, user_id: userBId, role: "reviewer" });
      const reviewerCreateAgent = await fetch("http://localhost:3000/api/agents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenB}`,
          "x-workspace-id": wsA.workspaceId
        },
        body: JSON.stringify({ action: "create_agent", name: "Escalated Agent" })
      });
      assert.equal(
        reviewerCreateAgent.status,
        403,
        "Reviewer role must be blocked from creating agents (403)"
      );
      await admin
        .from("workspace_members")
        .delete()
        .eq("workspace_id", wsA.workspaceId)
        .eq("user_id", userBId);

      // 5. User A executes live OpenAI chat -> persisted in Supabase conversations & messages
      const chatRes = await fetch("http://localhost:3000/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenA}`,
          "x-workspace-id": wsA.workspaceId
        },
        body: JSON.stringify({
          prompt: "Reply with exactly: SUPABASE_OPENAI_OK",
          modelPreference: "Fast"
        })
      });
      assert.equal(chatRes.status, 200);
      const chatJson = (await chatRes.json()) as {
        mode: string;
        conversationId?: string;
        responseId?: string;
        modelId: string;
      };
      assert.equal(chatJson.mode, "live_api");
      assert.ok(chatJson.conversationId, "Chat must persist conversationId in Supabase");

      const convMsgs = await clientA
        .from("conversation_messages")
        .select("*")
        .eq("conversation_id", chatJson.conversationId!);
      assert.equal(convMsgs.data?.length, 2, "User + Assistant messages must persist");

      // User B cannot read User A's conversation messages
      const bReadMsgs = await clientB
        .from("conversation_messages")
        .select("*")
        .eq("conversation_id", chatJson.conversationId!);
      assert.equal(bReadMsgs.data?.length ?? 0, 0, "User B must not read User A's messages");

      // 6. BullMQ background worker executes User A's UUID task and persists result in Supabase
      const redisUrl = process.env.REDIS_URL || "redis://localhost:6380";
      const rp = new URL(redisUrl);
      const queues = createKolliteQueues()!;
      const qe = new QueueEvents(QUEUE_NAMES.agentExecution, {
        connection: { host: rp.hostname, port: Number(rp.port || 6380), maxRetriesPerRequest: null }
      });
      await qe.waitUntilReady();

      const job = await queues.agentExecution.add("sb-task", {
        tenant: { workspaceId: wsA.workspaceId, userId: userAId },
        taskId: taskA.id,
        stepIndex: 0,
        summary: "Supabase task",
        objective: taskA.objective
      });
      const jobOut = (await job.waitUntilFinished(qe, 20_000)) as { executed: boolean };
      assert.equal(jobOut.executed, true);

      const persistedTask = await clientA.from("tasks").select("*").eq("id", taskA.id).single();
      assert.equal(persistedTask.data?.status, "completed");
      assert.equal(persistedTask.data?.progress_percent, 100);

      await qe.close();
      await closeKolliteQueues(queues);
      await closeRateLimiterRedis();
    } finally {
      // Clean up test workspaces & users
      await admin.from("workspaces").delete().in("owner_user_id", [userAId, userBId]);
      await admin.auth.admin.deleteUser(userAId);
      await admin.auth.admin.deleteUser(userBId);
    }
  }
);
