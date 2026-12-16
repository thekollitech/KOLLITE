import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "../env.ts";
import type { PersistentAgent, TenantContext, UnifiedTask } from "../contracts/execution.ts";
import { readStore } from "../runtime/store.ts";

export type PersistenceBackend = "supabase_postgres" | "local_dev_json_fallback";

export function getSupabaseAdminClient(): SupabaseClient | null {
  const env = getServerEnv();
  if (!env.isSupabaseConfigured || !env.serviceRoleKey) {
    return null;
  }
  return createClient(env.supabaseUrl, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function isSupabaseProductionEnabled(): boolean {
  const env = getServerEnv();
  return Boolean(env.isSupabaseConfigured && env.serviceRoleKey);
}

export function getPersistenceStatus(): {
  backend: PersistenceBackend;
  isProductionDatabase: boolean;
  warning?: string;
} {
  if (isSupabaseProductionEnabled()) {
    return { backend: "supabase_postgres", isProductionDatabase: true };
  }
  return {
    backend: "local_dev_json_fallback",
    isProductionDatabase: false,
    warning:
      "LOCAL DEV FALLBACK ACTIVE: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured."
  };
}

function assertData<T>(data: T | null, error: { message: string } | null, op: string): T {
  if (error) {
    throw new Error(`Supabase ${op} failed: ${error.message}`);
  }
  if (data === null) {
    throw new Error(`Supabase ${op} returned null.`);
  }
  return data;
}

/**
 * Lists agents for a workspace. Fails closed if Supabase is configured and errors.
 */
export async function listAgentsFromBackend(
  tenant: TenantContext,
  userClient?: SupabaseClient
): Promise<{
  backend: PersistenceBackend;
  agents: PersistentAgent[];
}> {
  const sb = userClient ?? getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from("agents")
      .select("*")
      .eq("workspace_id", tenant.workspaceId)
      .order("created_at", { ascending: false });
    const rows = assertData(data, error, "listAgents");
    return { backend: "supabase_postgres", agents: rows as unknown as PersistentAgent[] };
  }
  const local = readStore();
  return {
    backend: "local_dev_json_fallback",
    agents: local.agents.filter((a) => a.workspaceId === tenant.workspaceId)
  };
}

export async function createAgentInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: { name: string; coreInstructions: string; goals?: string[] }
) {
  const { data, error } = await sb
    .from("agents")
    .insert({
      workspace_id: tenant.workspaceId,
      owner_user_id: tenant.userId,
      name: input.name,
      core_instructions: input.coreInstructions,
      goals: input.goals ?? []
    })
    .select("*")
    .single();
  return assertData(data, error, "createAgent");
}

export async function createConversationInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: { title: string; agentId?: string }
) {
  const { data, error } = await sb
    .from("conversations")
    .insert({
      workspace_id: tenant.workspaceId,
      user_id: tenant.userId,
      agent_id: input.agentId ?? null,
      title: input.title
    })
    .select("*")
    .single();
  return assertData(data, error, "createConversation");
}

export async function appendConversationMessageInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: {
    conversationId: string;
    role: "user" | "assistant" | "system";
    content: string;
    modelId?: string;
    responseId?: string;
  }
) {
  const { data, error } = await sb
    .from("conversation_messages")
    .insert({
      conversation_id: input.conversationId,
      workspace_id: tenant.workspaceId,
      user_id: tenant.userId,
      role: input.role,
      content: input.content,
      model_id: input.modelId ?? null,
      response_id: input.responseId ?? null
    })
    .select("*")
    .single();
  return assertData(data, error, "appendConversationMessage");
}

export async function saveMemoryInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: {
    scope: "user" | "workspace" | "agent" | "responsibility" | "conversation" | "research_note";
    kind: "fact" | "preference" | "decision" | "temporary_context";
    content: string;
    provenance: string;
    agentId?: string;
    verified?: boolean;
  }
) {
  const { data, error } = await sb
    .from("agent_memory")
    .insert({
      workspace_id: tenant.workspaceId,
      user_id: tenant.userId,
      agent_id: input.agentId ?? null,
      scope: input.scope,
      kind: input.kind,
      content: input.content,
      provenance: input.provenance,
      verified: input.verified ?? false
    })
    .select("*")
    .single();
  return assertData(data, error, "saveMemory");
}

export async function listTasksFromBackend(
  tenant: TenantContext,
  userClient?: SupabaseClient
): Promise<{
  backend: PersistenceBackend;
  tasks: UnifiedTask[];
}> {
  const sb = userClient ?? getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from("tasks")
      .select("*")
      .eq("workspace_id", tenant.workspaceId)
      .order("created_at", { ascending: false });
    const rows = assertData(data, error, "listTasks");
    return { backend: "supabase_postgres", tasks: rows as unknown as UnifiedTask[] };
  }
  const local = readStore();
  return {
    backend: "local_dev_json_fallback",
    tasks: local.tasks.filter((t) => t.workspaceId === tenant.workspaceId)
  };
}

export async function createTaskInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: {
    objective: string;
    instructions?: string;
    agentId?: string;
    parentTaskId?: string;
    executionTarget?: "agent" | "browser" | "cloud_computer" | "local_windows" | "flow";
    status?: string;
    executionPlan?: unknown[];
  }
) {
  const { data, error } = await sb
    .from("tasks")
    .insert({
      workspace_id: tenant.workspaceId,
      user_id: tenant.userId,
      assigned_agent_id: input.agentId ?? null,
      parent_task_id: input.parentTaskId ?? null,
      objective: input.objective,
      instructions: input.instructions ?? "",
      execution_target: input.executionTarget ?? "agent",
      status: input.status ?? "running",
      progress_percent: 25,
      execution_plan: input.executionPlan ?? []
    })
    .select("*")
    .single();
  return assertData(data, error, "createTask");
}

export async function updateTaskStateInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  taskId: string,
  patch: {
    status?: string;
    progressPercent?: number;
    resultSummary?: unknown;
    completedAt?: string;
  }
) {
  const { data, error } = await sb
    .from("tasks")
    .update({
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.progressPercent !== undefined ? { progress_percent: patch.progressPercent } : {}),
      ...(patch.resultSummary !== undefined ? { result_summary: patch.resultSummary } : {}),
      ...(patch.completedAt !== undefined ? { completed_at: patch.completedAt } : {})
    })
    .eq("id", taskId)
    .eq("workspace_id", tenant.workspaceId)
    .select("*")
    .single();
  return assertData(data, error, "updateTaskState");
}

export async function recordUsageInSupabase(
  sb: SupabaseClient,
  input: {
    workspaceId: string;
    userId: string;
    agentId?: string;
    taskId?: string;
    executionId?: string;
    provider: string;
    modelId: string;
    responseId?: string;
    taskType: string;
    promptTokens: number;
    completionTokens: number;
    cachedInputTokens?: number;
    computeMs: number;
    estimatedCostUsd: number;
    status: string;
    errorCode?: string;
    pricingVersion?: string;
  }
) {
  const { error } = await sb.from("usage_records").insert({
    workspace_id: input.workspaceId,
    user_id: input.userId,
    agent_id: input.agentId ?? null,
    task_id: input.taskId ?? null,
    execution_id: input.executionId ?? null,
    provider: input.provider,
    model_id: input.modelId,
    response_id: input.responseId ?? null,
    task_type: input.taskType,
    prompt_tokens: input.promptTokens,
    completion_tokens: input.completionTokens,
    cached_input_tokens: input.cachedInputTokens ?? 0,
    compute_ms: input.computeMs,
    estimated_cost_usd: input.estimatedCostUsd,
    status: input.status,
    error_code: input.errorCode ?? null,
    pricing_version: input.pricingVersion ?? null
  });
  if (error) {
    throw new Error(`Supabase recordUsage failed: ${error.message}`);
  }
}

export async function ensureUserWorkspace(
  supabase: SupabaseClient,
  userId: string,
  requestedWorkspaceId?: string | null
): Promise<{ workspaceId: string; role: "owner" | "editor" | "reviewer" }> {
  const { data: memberships, error: memErr } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", userId);

  if (memErr) {
    throw new Error(`Failed to verify workspace membership: ${memErr.message}`);
  }

  if (memberships && memberships.length > 0) {
    if (requestedWorkspaceId) {
      const match = memberships.find((m) => m.workspace_id === requestedWorkspaceId);
      if (!match) {
        throw new Error("Forbidden: not a member of the requested workspace.");
      }
      return {
        workspaceId: match.workspace_id,
        role: match.role as "owner" | "editor" | "reviewer"
      };
    }
    return {
      workspaceId: memberships[0]!.workspace_id,
      role: memberships[0]!.role as "owner" | "editor" | "reviewer"
    };
  }

  const { data: ws, error: wsErr } = await supabase
    .from("workspaces")
    .insert({ name: "Personal Workspace", owner_user_id: userId })
    .select("id")
    .single();

  if (wsErr || !ws) {
    throw new Error(`Failed to create initial workspace: ${wsErr?.message ?? "unknown error"}`);
  }

  const { error: joinErr } = await supabase
    .from("workspace_members")
    .insert({ workspace_id: ws.id, user_id: userId, role: "owner" });

  if (joinErr) {
    throw new Error(`Failed to assign workspace owner role: ${joinErr.message}`);
  }

  return { workspaceId: ws.id, role: "owner" };
}

export async function writeAuditLogInSupabase(
  sb: SupabaseClient,
  tenant: TenantContext,
  input: { action: string; resourceType: string; resourceId?: string; metadata?: Record<string, unknown> }
) {
  const { error } = await sb.from("audit_logs").insert({
    workspace_id: tenant.workspaceId,
    user_id: tenant.userId,
    action: input.action,
    resource_type: input.resourceType,
    resource_id: input.resourceId ?? null,
    metadata: input.metadata ?? {}
  });
  if (error) {
    throw new Error(`Supabase writeAuditLog failed: ${error.message}`);
  }
}
