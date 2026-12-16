/**
 * Standalone BullMQ Worker Process for KOLLITE
 * Runs independently of the Next.js request lifecycle:
 *   REDIS_URL=redis://localhost:6379 node src/workers/index.ts
 */
import { loadServerEnv } from "../lib/runtime/env.ts";
loadServerEnv();

import { Worker } from "bullmq";
import { QUEUE_NAMES, closeKolliteQueues, createKolliteQueues, getRedisConnection } from "./queues.ts";
import {
  delegateParallelSubtasks,
  executeTaskStepWithAI,
  runDueSchedules
} from "../lib/execution/engine.ts";
import { invokeModelGateway } from "../lib/gateway/model-gateway.ts";
import {
  getSupabaseAdminClient,
  recordUsageInSupabase,
  updateTaskStateInSupabase
} from "../lib/persistence/supabase-repository.ts";
import type { TenantContext } from "../lib/contracts/execution.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const connection = getRedisConnection();
if (!connection) {
  console.error("[KOLLITE Worker] REDIS_URL is not set. Exiting worker process.");
  process.exit(1);
}

const queues = createKolliteQueues();

const agentWorker = new Worker(
  QUEUE_NAMES.agentExecution,
  async (job) => {
    const { tenant, taskId, stepIndex, summary, useAI, objective } = job.data as {
      tenant: TenantContext;
      taskId: string;
      stepIndex: number;
      summary: string;
      useAI?: boolean;
      objective?: string;
    };

    if (UUID_RE.test(taskId)) {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        throw new Error("Supabase admin client unavailable for UUID task persistence.");
      }
      // Idempotency check against Supabase task status
      const { data: existing, error: fetchErr } = await sb
        .from("tasks")
        .select("id, status, objective, assigned_agent_id")
        .eq("id", taskId)
        .eq("workspace_id", tenant.workspaceId)
        .single();
      if (fetchErr || !existing) {
        throw new Error(`Supabase task ${taskId} not found or workspace mismatch.`);
      }
      if (existing.status === "completed") {
        return { executed: false, skippedDuplicate: true, taskId };
      }

      const aiRes = await invokeModelGateway({
        tenant,
        agentId: existing.assigned_agent_id ?? undefined,
        taskId,
        executionId: String(job.id ?? ""),
        taskType: "research",
        prompt: `Complete background task: ${objective ?? existing.objective}`
      });

      await recordUsageInSupabase(sb, {
        workspaceId: tenant.workspaceId,
        userId: tenant.userId,
        agentId: existing.assigned_agent_id ?? undefined,
        taskId,
        executionId: String(job.id ?? ""),
        provider: aiRes.provider,
        modelId: aiRes.modelId,
        responseId: aiRes.responseId,
        taskType: "research",
        promptTokens: aiRes.promptTokens,
        completionTokens: aiRes.completionTokens,
        cachedInputTokens: aiRes.cachedInputTokens ?? 0,
        computeMs: aiRes.latencyMs,
        estimatedCostUsd: aiRes.estimatedCostUsd,
        status: aiRes.mode === "live_api" ? "success" : "fallback"
      });

      const updated = await updateTaskStateInSupabase(sb, tenant, taskId, {
        status: "completed",
        progressPercent: 100,
        resultSummary: { summary: aiRes.text, responseId: aiRes.responseId },
        completedAt: new Date().toISOString()
      });
      return { executed: true, skippedDuplicate: false, task: updated };
    }

    return executeTaskStepWithAI(tenant, taskId, stepIndex, summary, {
      executionId: String(job.id ?? ""),
      useAI
    });
  },
  { connection, concurrency: 4, lockDuration: 30_000 }
);

const scheduleWorker = new Worker(
  QUEUE_NAMES.scheduledResponsibilities,
  async (job) => {
    const { tenant } = job.data as { tenant: TenantContext };
    return runDueSchedules(tenant);
  },
  { connection, concurrency: 2, lockDuration: 30_000 }
);

const delegationWorker = new Worker(
  QUEUE_NAMES.backgroundDelegation,
  async (job) => {
    const { tenant, parentTaskId, subtasks } = job.data as {
      tenant: TenantContext;
      parentTaskId: string;
      subtasks: Array<{ objective: string; agentId?: string }>;
    };
    return delegateParallelSubtasks(tenant, parentTaskId, subtasks);
  },
  { connection, concurrency: 3, lockDuration: 60_000 }
);

const notificationWorker = new Worker(
  QUEUE_NAMES.notifications,
  async (job) => {
    console.log(`[KOLLITE Notification]`, job.data);
    return { delivered: true };
  },
  { connection, concurrency: 5 }
);

for (const w of [agentWorker, scheduleWorker, delegationWorker, notificationWorker]) {
  w.on("failed", async (job, err) => {
    console.error(`[KOLLITE Worker] Job ${job?.id} failed:`, err.message);
    if (job && job.attemptsMade >= (job.opts.attempts ?? 3) && queues) {
      await queues.recoveryDlq.add("dead-letter", {
        sourceQueue: w.name,
        jobId: job.id,
        data: job.data,
        error: err.message,
        failedAt: new Date().toISOString()
      });
    }
  });
}

console.log("[KOLLITE Worker] All 4 BullMQ workers + DLQ listener started.");

async function shutdown(signal: string) {
  console.log(`[KOLLITE Worker] Received ${signal}, shutting down gracefully...`);
  await Promise.all([
    agentWorker.close(),
    scheduleWorker.close(),
    delegationWorker.close(),
    notificationWorker.close()
  ]);
  await closeKolliteQueues(queues);
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
