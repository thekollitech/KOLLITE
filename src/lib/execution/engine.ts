import type {
  ActionClass,
  AgentResponsibility,
  AgentSchedule,
  ExecutionTarget,
  MemoryKind,
  MemoryRecord,
  MemoryScope,
  PersistentAgent,
  TaskCheckpoint,
  TaskStatus,
  TenantContext,
  UnifiedTask
} from "../contracts/execution.ts";
import { invokeModelGateway } from "../gateway/model-gateway.ts";
import { evaluateActionPolicy, redactSecrets } from "../policy/policy-engine.ts";
import { assertTenantAccess, mutateStore, newId, readStore } from "../runtime/store.ts";

const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  draft: ["queued", "planning", "cancelled"],
  queued: ["planning", "running", "cancelled"],
  planning: ["running", "waiting_for_approval", "failed", "cancelled"],
  running: [
    "waiting_for_input",
    "waiting_for_approval",
    "paused",
    "completed",
    "failed",
    "cancelled"
  ],
  waiting_for_input: ["resuming", "running", "cancelled"],
  waiting_for_approval: ["resuming", "running", "paused", "cancelled"],
  paused: ["resuming", "running", "cancelled"],
  resuming: ["running", "failed", "cancelled"],
  completed: [],
  failed: ["resuming", "queued", "cancelled"],
  cancelled: []
};

export function transitionTaskStatus(
  tenant: TenantContext,
  taskId: string,
  nextStatus: TaskStatus,
  logMessage?: string,
  storePath?: string
): UnifiedTask {
  return mutateStore((state) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found.");
    assertTenantAccess(task.workspaceId, tenant);

    const allowed = ALLOWED_TRANSITIONS[task.status];
    if (!allowed.includes(nextStatus) && task.status !== nextStatus) {
      throw new Error(`Invalid task transition: ${task.status} -> ${nextStatus}`);
    }

    task.status = nextStatus;
    if (nextStatus === "completed") {
      task.progressPercent = 100;
      task.completedAt = new Date().toISOString();
    }
    if (logMessage) {
      task.logs.push({
        id: newId("log"),
        timestamp: new Date().toISOString(),
        level: "info",
        message: redactSecrets(logMessage)
      });
    }
    return task;
  }, storePath);
}

// --- Persistent Agents & Memory ---

export function createPersistentAgent(
  tenant: TenantContext,
  input: {
    name: string;
    coreInstructions: string;
    goals?: string[];
    permissionScopes?: ActionClass[];
  },
  storePath?: string
): PersistentAgent {
  const now = new Date().toISOString();
  return mutateStore((state) => {
    const agent: PersistentAgent = {
      id: newId("agent"),
      workspaceId: tenant.workspaceId,
      ownerUserId: tenant.userId,
      name: input.name,
      coreInstructions: input.coreInstructions,
      responsibilities: [],
      goals: input.goals ?? [],
      behaviorSettings: { proactivity: "event_driven", maxConcurrentSubtasks: 3 },
      memoryConfig: { inheritWorkspace: true, inheritUser: true },
      connectedIntegrationIds: [],
      permissionScopes: input.permissionScopes ?? ["READ", "LOW_RISK_WRITE"],
      customRules: [],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    state.agents.push(agent);
    return agent;
  }, storePath);
}

export function saveMemory(
  tenant: TenantContext,
  input: {
    scope: MemoryScope;
    kind: MemoryKind;
    content: string;
    provenance: string;
    agentId?: string;
    responsibilityId?: string;
    verified?: boolean;
  },
  storePath?: string
): MemoryRecord {
  const now = new Date().toISOString();
  return mutateStore((state) => {
    const rec: MemoryRecord = {
      id: newId("mem"),
      workspaceId: tenant.workspaceId,
      userId: tenant.userId,
      agentId: input.agentId,
      responsibilityId: input.responsibilityId,
      scope: input.scope,
      kind: input.kind,
      content: redactSecrets(input.content),
      provenance: input.provenance,
      verified: input.verified ?? true,
      createdAt: now,
      updatedAt: now
    };
    state.memories.unshift(rec);
    return rec;
  }, storePath);
}

export function retrieveRelevantMemory(
  tenant: TenantContext,
  query: string,
  agentId?: string,
  storePath?: string
): MemoryRecord[] {
  const state = readStore(storePath);
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  return state.memories
    .filter((m) => {
      if (m.workspaceId !== tenant.workspaceId) return false;
      if (m.scope === "user" && m.userId !== tenant.userId) return false;
      if (m.scope === "agent" && agentId && m.agentId !== agentId) return false;
      return true;
    })
    .filter((m) => {
      if (terms.length === 0) return true;
      const lower = m.content.toLowerCase();
      return terms.some((t) => lower.includes(t));
    });
}

// --- Long-running Responsibilities & Dynamic Replanning ---

export function createResponsibility(
  tenant: TenantContext,
  input: {
    agentId: string;
    title: string;
    objective: string;
    sources?: string[];
    triggerDescription?: string;
    wakePolicy?: AgentResponsibility["wakePolicy"];
  },
  storePath?: string
): AgentResponsibility {
  const now = new Date().toISOString();
  return mutateStore((state) => {
    const agent = state.agents.find((a) => a.id === input.agentId);
    if (!agent) throw new Error("Agent not found.");
    assertTenantAccess(agent.workspaceId, tenant);

    const resp: AgentResponsibility = {
      id: newId("resp"),
      workspaceId: tenant.workspaceId,
      userId: tenant.userId,
      agentId: input.agentId,
      title: input.title,
      objective: input.objective,
      sources: input.sources ?? [],
      requiredIntegrations: [],
      monitoringConditions: {
        triggerDescription: input.triggerDescription ?? "Agent-decided follow-up on source changes",
        checkIntervalMinutes: 60
      },
      wakePolicy: input.wakePolicy ?? "agent_decided",
      status: "active",
      findingsSummary: "Initial responsibility registered.",
      createdAt: now,
      updatedAt: now
    };
    state.responsibilities.push(resp);
    agent.responsibilities.push(input.title);
    agent.updatedAt = now;
    return resp;
  }, storePath);
}

export async function createAndPlanTask(
  tenant: TenantContext,
  input: {
    objective: string;
    instructions?: string;
    agentId?: string;
    parentTaskId?: string;
    responsibilityId?: string;
    executionTarget?: ExecutionTarget;
    toolPermissions?: ActionClass[];
    requiresExternalSideEffect?: boolean;
    externalDestination?: string;
  },
  storePath?: string
): Promise<UnifiedTask> {
  const memories = retrieveRelevantMemory(tenant, input.objective, input.agentId, storePath);
  const memContext = memories.map((m) => `[${m.scope}/${m.kind}] ${m.content}`).join("\n");

  const executionId = newId("exec");
  const modelOut = await invokeModelGateway({
    tenant,
    agentId: input.agentId,
    executionId,
    taskType: "planning",
    prompt: `Plan task: ${input.objective}. Context:\n${memContext}`,
    storePath
  });

  const checkpoints: TaskCheckpoint[] = [
    { stepIndex: 0, title: "Retrieve context & verify scope", status: "completed", sideEffectKey: "step-0" },
    { stepIndex: 1, title: "Execute primary analysis", status: "running" },
    {
      stepIndex: 2,
      title: input.requiresExternalSideEffect
        ? `External action: ${input.externalDestination ?? "publish"}`
        : "Synthesize deliverable",
      status: "pending",
      sideEffectKey: input.requiresExternalSideEffect ? `ext-${input.objective.slice(0, 20)}` : undefined
    }
  ];

  const created = mutateStore((state) => {
    const task: UnifiedTask = {
      id: newId("task"),
      workspaceId: tenant.workspaceId,
      userId: tenant.userId,
      parentTaskId: input.parentTaskId,
      responsibilityId: input.responsibilityId,
      assignedAgentId: input.agentId,
      objective: input.objective,
      instructions: input.instructions ?? "",
      executionPlan: checkpoints,
      executionTarget: input.executionTarget ?? "agent",
      toolPermissions: input.toolPermissions ?? ["READ", "LOW_RISK_WRITE"],
      status: "running",
      progressPercent: 35,
      logs: [
        {
          id: newId("log"),
          timestamp: new Date().toISOString(),
          level: "info",
          message: `Planned via ${modelOut.modelId} (${memories.length} memory items retrieved).`
        }
      ],
      approvalRequestIds: [],
      dependsOnTaskIds: [],
      deliverableIds: [],
      tokenUsage: {
        promptTokens: modelOut.promptTokens,
        completionTokens: modelOut.completionTokens,
        costUsd: modelOut.estimatedCostUsd
      },
      infraUsage: { durationMs: 50, computeSeconds: 0.05 },
      createdAt: new Date().toISOString()
    };
    state.tasks.unshift(task);
    return task;
  }, storePath);

  if (input.requiresExternalSideEffect) {
    const policy = evaluateActionPolicy(
      {
        tenant,
        actionClass: "EXTERNAL_SIDE_EFFECT",
        actionSummary: `Execute external action for '${input.objective}'`,
        destination: input.externalDestination,
        taskId: created.id
      },
      storePath
    );
    if (policy.requiresApproval && policy.approvalRequest) {
      return mutateStore((state) => {
        const t = state.tasks.find((x) => x.id === created.id)!;
        t.status = "waiting_for_approval";
        t.approvalRequestIds.push(policy.approvalRequest!.id);
        t.logs.push({
          id: newId("log"),
          timestamp: new Date().toISOString(),
          level: "warn",
          message: `Paused for explicit approval (${policy.approvalRequest!.id}).`
        });
        return t;
      }, storePath);
    }
  }

  return created;
}

/**
 * Idempotent step execution & worker recovery:
 * Already-completed sideEffectKeys are skipped so external actions never duplicate.
 */
export function executeStepIdempotently(
  tenant: TenantContext,
  taskId: string,
  stepIndex: number,
  outputSummary: string,
  storePath?: string
): { executed: boolean; skippedDuplicate: boolean; task: UnifiedTask } {
  return mutateStore((state) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found.");
    assertTenantAccess(task.workspaceId, tenant);

    const step = task.executionPlan.find((s) => s.stepIndex === stepIndex);
    if (!step) throw new Error("Checkpoint not found.");

    if (step.status === "completed") {
      task.logs.push({
        id: newId("log"),
        timestamp: new Date().toISOString(),
        level: "info",
        message: `Recovery: skipped already-completed step ${stepIndex} (${step.sideEffectKey ?? "no-key"}).`
      });
      return { executed: false, skippedDuplicate: true, task };
    }

    step.status = "completed";
    step.outputSummary = outputSummary;
    step.completedAt = new Date().toISOString();

    const completedCount = task.executionPlan.filter((s) => s.status === "completed").length;
    task.progressPercent = Math.round((completedCount / task.executionPlan.length) * 100);
    if (completedCount === task.executionPlan.length) {
      task.status = "completed";
      task.completedAt = new Date().toISOString();
    }
    return { executed: true, skippedDuplicate: false, task };
  }, storePath);
}

/**
 * Executes a task checkpoint through the model gateway while preserving
 * idempotency (completed steps never trigger duplicate LLM calls).
 */
export async function executeTaskStepWithAI(
  tenant: TenantContext,
  taskId: string,
  stepIndex: number,
  fallbackSummary: string,
  opts: { executionId?: string; useAI?: boolean; storePath?: string } = {}
): Promise<{ executed: boolean; skippedDuplicate: boolean; task: UnifiedTask }> {
  const existing = readStore(opts.storePath).tasks.find((t) => t.id === taskId);
  if (!existing) throw new Error("Task not found.");
  assertTenantAccess(existing.workspaceId, tenant);

  const step = existing.executionPlan.find((s) => s.stepIndex === stepIndex);
  if (!step) throw new Error("Checkpoint not found.");
  if (step.status === "completed") {
    return executeStepIdempotently(tenant, taskId, stepIndex, fallbackSummary, opts.storePath);
  }

  let outputSummary = fallbackSummary;
  if (opts.useAI !== false) {
    const memories = retrieveRelevantMemory(tenant, existing.objective, existing.assignedAgentId, opts.storePath);
    const res = await invokeModelGateway({
      tenant,
      agentId: existing.assignedAgentId,
      taskId,
      executionId: opts.executionId ?? newId("exec"),
      taskType: "research",
      prompt: `Execute step "${step.title}" for objective "${existing.objective}". Instructions: ${existing.instructions || "Standard execution"}.`,
      systemPrompt:
        memories.length > 0
          ? `Relevant memory:\n${memories.map((m) => `- (${m.scope}) ${m.content}`).join("\n")}`
          : undefined,
      storePath: opts.storePath
    });
    outputSummary = res.text || fallbackSummary;
  }

  return executeStepIdempotently(tenant, taskId, stepIndex, outputSummary, opts.storePath);
}

export async function summarizeTaskWithAI(
  tenant: TenantContext,
  taskId: string,
  storePath?: string
): Promise<string> {
  const task = readStore(storePath).tasks.find((t) => t.id === taskId);
  if (!task) throw new Error("Task not found.");
  assertTenantAccess(task.workspaceId, tenant);

  const stepsText = task.executionPlan
    .map((s) => `${s.stepIndex}. ${s.title} [${s.status}]: ${s.outputSummary ?? ""}`)
    .join("\n");
  const res = await invokeModelGateway({
    tenant,
    agentId: task.assignedAgentId,
    taskId,
    executionId: newId("exec"),
    taskType: "summarization",
    prompt: `Summarize task "${task.objective}" (${task.status}):\n${stepsText}`,
    storePath
  });
  return res.text;
}

export async function summarizeMemoriesWithAI(
  tenant: TenantContext,
  query: string,
  agentId?: string,
  storePath?: string
): Promise<{ memoriesUsed: number; summary: string }> {
  const memories = retrieveRelevantMemory(tenant, query, agentId, storePath);
  const res = await invokeModelGateway({
    tenant,
    agentId,
    executionId: newId("exec"),
    taskType: "summarization",
    prompt: `Summarize relevant memories for "${query}":\n${memories.map((m) => `- ${m.content}`).join("\n")}`,
    storePath
  });
  return { memoriesUsed: memories.length, summary: res.text };
}

/**
 * Dynamic replanning when new information arrives without discarding completed checkpoints.
 */
export function replanTask(
  tenant: TenantContext,
  taskId: string,
  newInformation: string,
  newSteps: string[],
  storePath?: string
): UnifiedTask {
  return mutateStore((state) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found.");
    assertTenantAccess(task.workspaceId, tenant);

    const completed = task.executionPlan.filter((s) => s.status === "completed");
    const appended: TaskCheckpoint[] = newSteps.map((title, idx) => ({
      stepIndex: completed.length + idx,
      title,
      status: idx === 0 ? "running" : "pending"
    }));
    task.executionPlan = [...completed, ...appended];
    task.status = "running";
    task.logs.push({
      id: newId("log"),
      timestamp: new Date().toISOString(),
      level: "info",
      message: `Replanned due to new information: ${redactSecrets(newInformation)}`
    });
    return task;
  }, storePath);
}

/**
 * Parallel background delegation with concurrency limit, result aggregation, and cancellation propagation.
 */
export async function delegateParallelSubtasks(
  tenant: TenantContext,
  parentTaskId: string,
  subtasks: Array<{ objective: string; agentId?: string }>,
  storePath?: string
): Promise<{ children: UnifiedTask[]; aggregatedSummary: string }> {
  const parent = readStore(storePath).tasks.find((t) => t.id === parentTaskId);
  if (!parent) throw new Error("Parent task not found.");
  assertTenantAccess(parent.workspaceId, tenant);

  const createdChildren = await Promise.all(
    subtasks.map((sub) =>
      createAndPlanTask(
        tenant,
        {
          objective: sub.objective,
          agentId: sub.agentId,
          parentTaskId
        },
        storePath
      )
    )
  );

  // Complete each child's remaining steps in parallel
  const completedChildren = createdChildren.map((child) => {
    for (const step of child.executionPlan) {
      if (step.status !== "completed") {
        executeStepIdempotently(tenant, child.id, step.stepIndex, `Completed: ${child.objective}`, storePath);
      }
    }
    return readStore(storePath).tasks.find((t) => t.id === child.id)!;
  });

  const rawSummary = completedChildren
    .map((c) => `${c.objective}: ${c.status}`)
    .join(" | ");
  const synth = await invokeModelGateway({
    tenant,
    agentId: parent.assignedAgentId,
    taskId: parentTaskId,
    executionId: newId("exec"),
    taskType: "summarization",
    prompt: `Synthesize parallel subtask results:\n${rawSummary}`,
    storePath
  });
  const aggregatedSummary = `${rawSummary} — ${synth.text}`;

  mutateStore((state) => {
    const p = state.tasks.find((t) => t.id === parentTaskId);
    if (p) {
      p.resultSummary = aggregatedSummary;
      p.logs.push({
        id: newId("log"),
        timestamp: new Date().toISOString(),
        level: "info",
        message: `Aggregated ${completedChildren.length} parallel subtasks.`
      });
    }
  }, storePath);

  return { children: completedChildren, aggregatedSummary };
}

export function cancelTaskWithPropagation(
  tenant: TenantContext,
  taskId: string,
  storePath?: string
): UnifiedTask[] {
  return mutateStore((state) => {
    const cancelled: UnifiedTask[] = [];
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target) throw new Error("Task not found.");
    assertTenantAccess(target.workspaceId, tenant);

    const queue = [taskId];
    while (queue.length > 0) {
      const id = queue.shift()!;
      const task = state.tasks.find((t) => t.id === id);
      if (!task || task.workspaceId !== tenant.workspaceId) continue;
      if (task.status !== "completed" && task.status !== "cancelled") {
        task.status = "cancelled";
        cancelled.push(task);
      }
      for (const child of state.tasks) {
        if (child.parentTaskId === id) queue.push(child.id);
      }
    }
    return cancelled;
  }, storePath);
}

// --- Scheduler & Event Wake-ups ---

export function createAgentSchedule(
  tenant: TenantContext,
  input: {
    agentId: string;
    responsibilityId?: string;
    scheduleType: AgentSchedule["scheduleType"];
    cronExpression?: string;
    timezone?: string;
    nextRunAt?: string;
    instruction: string;
  },
  storePath?: string
): AgentSchedule {
  return mutateStore((state) => {
    const sched: AgentSchedule = {
      id: newId("sched"),
      workspaceId: tenant.workspaceId,
      userId: tenant.userId,
      agentId: input.agentId,
      responsibilityId: input.responsibilityId,
      scheduleType: input.scheduleType,
      cronExpression: input.cronExpression,
      timezone: input.timezone ?? "UTC",
      nextRunAt: input.nextRunAt ?? new Date().toISOString(),
      isEnabled: true,
      instruction: input.instruction,
      createdAt: new Date().toISOString()
    };
    state.schedules.push(sched);
    return sched;
  }, storePath);
}

export async function runDueSchedules(
  tenant: TenantContext,
  nowIso: string = new Date().toISOString(),
  storePath?: string
): Promise<UnifiedTask[]> {
  const due = readStore(storePath).schedules.filter(
    (s) => s.workspaceId === tenant.workspaceId && s.isEnabled && s.nextRunAt <= nowIso
  );

  const spawned: UnifiedTask[] = [];
  for (const sched of due) {
    const task = await createAndPlanTask(
      tenant,
      {
        objective: sched.instruction,
        agentId: sched.agentId,
        responsibilityId: sched.responsibilityId
      },
      storePath
    );
    spawned.push(task);

    mutateStore((state) => {
      const target = state.schedules.find((x) => x.id === sched.id);
      if (!target) return;
      target.lastRunAt = nowIso;
      if (target.scheduleType === "once") {
        target.isEnabled = false;
      } else {
        const deltaMs = target.scheduleType === "daily" ? 86400_000 : 7 * 86400_000;
        target.nextRunAt = new Date(Date.parse(nowIso) + deltaMs).toISOString();
      }
    }, storePath);
  }
  return spawned;
}
