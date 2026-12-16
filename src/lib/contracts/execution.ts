import { z } from "zod";

export const TaskStatusSchema = z.enum([
  "draft",
  "queued",
  "planning",
  "running",
  "waiting_for_input",
  "waiting_for_approval",
  "paused",
  "resuming",
  "completed",
  "failed",
  "cancelled"
]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const ExecutionTargetSchema = z.enum([
  "agent",
  "browser",
  "cloud_computer",
  "local_windows",
  "flow"
]);
export type ExecutionTarget = z.infer<typeof ExecutionTargetSchema>;

export const ActionClassSchema = z.enum([
  "READ",
  "LOW_RISK_WRITE",
  "EXTERNAL_SIDE_EFFECT"
]);
export type ActionClass = z.infer<typeof ActionClassSchema>;

export const MemoryScopeSchema = z.enum([
  "user",
  "workspace",
  "agent",
  "responsibility",
  "conversation",
  "research_note"
]);
export type MemoryScope = z.infer<typeof MemoryScopeSchema>;

export const MemoryKindSchema = z.enum([
  "fact",
  "preference",
  "decision",
  "temporary_context"
]);
export type MemoryKind = z.infer<typeof MemoryKindSchema>;

export interface TenantContext {
  workspaceId: string;
  userId: string;
}

export interface PersistentAgent {
  id: string;
  workspaceId: string;
  ownerUserId: string;
  name: string;
  avatarUrl?: string;
  coreInstructions: string;
  responsibilities: string[];
  goals: string[];
  behaviorSettings: {
    proactivity: "on_demand" | "event_driven" | "scheduled";
    maxConcurrentSubtasks: number;
  };
  memoryConfig: {
    inheritWorkspace: boolean;
    inheritUser: boolean;
  };
  connectedIntegrationIds: string[];
  permissionScopes: ActionClass[];
  customRules: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgentResponsibility {
  id: string;
  workspaceId: string;
  userId: string;
  agentId: string;
  title: string;
  objective: string;
  sources: string[];
  requiredIntegrations: string[];
  monitoringConditions: {
    triggerDescription: string;
    checkIntervalMinutes?: number;
  };
  wakePolicy: "agent_decided" | "scheduled" | "event_driven";
  status: "active" | "paused" | "completed";
  lastEvaluatedAt?: string;
  nextCheckAt?: string;
  findingsSummary: string;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryRecord {
  id: string;
  workspaceId: string;
  userId: string;
  agentId?: string;
  responsibilityId?: string;
  taskId?: string;
  conversationId?: string;
  scope: MemoryScope;
  kind: MemoryKind;
  content: string;
  provenance: string;
  sourceUri?: string;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgentSchedule {
  id: string;
  workspaceId: string;
  userId: string;
  agentId: string;
  responsibilityId?: string;
  scheduleType: "once" | "daily" | "weekly" | "cron" | "conditional";
  cronExpression?: string;
  timezone: string;
  nextRunAt: string;
  lastRunAt?: string;
  isEnabled: boolean;
  instruction: string;
  createdAt: string;
}

export interface TaskCheckpoint {
  stepIndex: number;
  title: string;
  status: "pending" | "running" | "completed" | "failed" | "skipped";
  sideEffectKey?: string;
  outputSummary?: string;
  completedAt?: string;
}

export interface TaskLogEntry {
  id: string;
  timestamp: string;
  level: "debug" | "info" | "warn" | "error";
  message: string;
}

export interface UnifiedTask {
  id: string;
  workspaceId: string;
  userId: string;
  parentTaskId?: string;
  responsibilityId?: string;
  assignedAgentId?: string;
  objective: string;
  instructions: string;
  executionPlan: TaskCheckpoint[];
  executionTarget: ExecutionTarget;
  toolPermissions: ActionClass[];
  status: TaskStatus;
  progressPercent: number;
  logs: TaskLogEntry[];
  approvalRequestIds: string[];
  dependsOnTaskIds: string[];
  resultSummary?: string;
  deliverableIds: string[];
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    costUsd: number;
  };
  infraUsage: {
    durationMs: number;
    computeSeconds: number;
  };
  createdAt: string;
  completedAt?: string;
}

export interface ToolConnection {
  id: string;
  workspaceId: string;
  userId: string;
  provider: string;
  accountIdentity: string;
  grantedScopes: string[];
  canRead: boolean;
  canWrite: boolean;
  accessDomain: "app_integration" | "cloud_computer" | "local_computer";
  revokedAt?: string;
  createdAt: string;
}

export interface ApprovalRequest {
  id: string;
  workspaceId: string;
  userId: string;
  taskId?: string;
  sessionId?: string;
  actionClass: ActionClass;
  actionSummary: string;
  destination?: string;
  status: "pending" | "approved" | "denied";
  decidedAt?: string;
  createdAt: string;
}

export interface ScreenAnnotation {
  id: string;
  kind: "cursor" | "highlight" | "label" | "rect";
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  width?: number;
  height?: number;
  text?: string;
}

export type ComputerAction =
  | { type: "move"; x: number; y: number }
  | { type: "click"; x: number; y: number; button?: "left" | "right" }
  | { type: "double_click"; x: number; y: number }
  | { type: "type"; text: string }
  | { type: "scroll"; deltaX: number; deltaY: number }
  | { type: "shortcut"; keys: string[] }
  | { type: "switch_app"; appName: string }
  | { type: "manage_window"; op: "focus" | "minimize" | "maximize" | "close" }
  | { type: "annotate"; annotation: ScreenAnnotation };

export interface ComputerSession {
  id: string;
  workspaceId: string;
  userId: string;
  taskId?: string;
  target: "cloud_computer" | "browser" | "local_windows";
  transportMode: "webrtc_live" | "sampled_frames_fallback";
  status: "requesting_permissions" | "active" | "paused" | "user_takeover" | "terminated";
  voiceEnabled: boolean;
  annotations: ScreenAnnotation[];
  actionHistory: Array<{
    id: string;
    action: ComputerAction;
    actionClass: ActionClass;
    status: "executed" | "blocked_by_takeover" | "awaiting_approval";
    timestamp: string;
  }>;
  startedAt: string;
  endedAt?: string;
}

export interface UsageRecord {
  id: string;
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
  status?: "success" | "failed" | "fallback";
  errorCode?: string;
  pricingVersion?: string;
  createdAt: string;
}
