import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AgentResponsibility,
  AgentSchedule,
  ApprovalRequest,
  ComputerSession,
  MemoryRecord,
  PersistentAgent,
  TenantContext,
  ToolConnection,
  UnifiedTask,
  UsageRecord
} from "../contracts/execution.ts";

export interface StoreState {
  agents: PersistentAgent[];
  responsibilities: AgentResponsibility[];
  memories: MemoryRecord[];
  schedules: AgentSchedule[];
  tasks: UnifiedTask[];
  connections: ToolConnection[];
  approvals: ApprovalRequest[];
  computerSessions: ComputerSession[];
  usageRecords: UsageRecord[];
}

export const DEFAULT_TENANT: TenantContext = {
  workspaceId: "ws-thekolli-default",
  userId: "user-avery-patel"
};

const DATA_DIR = path.join(process.cwd(), ".kollite-data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

function buildSeedState(): StoreState {
  const now = new Date().toISOString();
  return {
    agents: [
      {
        id: "agent-research",
        workspaceId: DEFAULT_TENANT.workspaceId,
        ownerUserId: DEFAULT_TENANT.userId,
        name: "Research agent",
        coreInstructions: "Compare like-for-like using public sources and cite every finding.",
        responsibilities: ["Monitor workspace platforms and track pricing/feature changes"],
        goals: ["Maintain accurate competitive matrix"],
        behaviorSettings: { proactivity: "event_driven", maxConcurrentSubtasks: 3 },
        memoryConfig: { inheritWorkspace: true, inheritUser: true },
        connectedIntegrationIds: ["conn-storage"],
        permissionScopes: ["READ", "LOW_RISK_WRITE"],
        customRules: ["Never access authenticated portals without explicit approval."],
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "agent-analysis",
        workspaceId: DEFAULT_TENANT.workspaceId,
        ownerUserId: DEFAULT_TENANT.userId,
        name: "Analysis agent",
        coreInstructions: "Classify evidence, compare criteria and flag unverified values.",
        responsibilities: ["Cross-check extracted metrics"],
        goals: ["Zero unverified claims"],
        behaviorSettings: { proactivity: "on_demand", maxConcurrentSubtasks: 2 },
        memoryConfig: { inheritWorkspace: true, inheritUser: false },
        connectedIntegrationIds: ["conn-storage"],
        permissionScopes: ["READ", "LOW_RISK_WRITE"],
        customRules: ["Mark missing values as unverified."],
        isActive: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "agent-reporting",
        workspaceId: DEFAULT_TENANT.workspaceId,
        ownerUserId: DEFAULT_TENANT.userId,
        name: "Reporting agent",
        coreInstructions: "Turn reviewed evidence into concise reports and spreadsheets.",
        responsibilities: ["Prepare weekly operations summary draft"],
        goals: ["Clear executive deliverables"],
        behaviorSettings: { proactivity: "scheduled", maxConcurrentSubtasks: 2 },
        memoryConfig: { inheritWorkspace: true, inheritUser: true },
        connectedIntegrationIds: ["conn-portal"],
        permissionScopes: ["READ", "LOW_RISK_WRITE"],
        customRules: ["Pause for owner approval before publishing externally."],
        isActive: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    responsibilities: [
      {
        id: "resp-competitors",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        agentId: "agent-research",
        title: "Monitor workspace platforms",
        objective: "Track significant pricing or capability updates and prepare weekly brief.",
        sources: ["public product documentation", "release notes"],
        requiredIntegrations: ["conn-storage"],
        monitoringConditions: {
          triggerDescription: "Wake when source inventory changes or weekly cadence arrives",
          checkIntervalMinutes: 60
        },
        wakePolicy: "agent_decided",
        status: "active",
        findingsSummary: "Initial 3-platform comparison drafted; pricing costs marked unverified.",
        createdAt: now,
        updatedAt: now
      }
    ],
    memories: [
      {
        id: "mem-1",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        scope: "workspace",
        kind: "decision",
        content: "Approved sources: public pages only",
        provenance: "Workspace owner instructions",
        verified: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "mem-2",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        agentId: "agent-research",
        scope: "agent",
        kind: "preference",
        content: "Compare equivalent criteria and cite every finding",
        provenance: "Research brief",
        verified: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    schedules: [
      {
        id: "sched-weekly",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        agentId: "agent-research",
        responsibilityId: "resp-competitors",
        scheduleType: "weekly",
        cronExpression: "0 9 * * 1",
        timezone: "Asia/Kolkata",
        nextRunAt: new Date(Date.now() + 86400_000).toISOString(),
        isEnabled: true,
        instruction: "Refresh source inventory and check for pricing updates.",
        createdAt: now
      }
    ],
    tasks: [
      {
        id: "mr-024",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        responsibilityId: "resp-competitors",
        assignedAgentId: "agent-research",
        objective: "Market research report",
        instructions: "Compare three workspace platforms using public sources.",
        executionPlan: [
          { stepIndex: 0, title: "Confirm the scope", status: "completed", sideEffectKey: "mr-024-step-0" },
          { stepIndex: 1, title: "Gather public sources", status: "completed", sideEffectKey: "mr-024-step-1" },
          { stepIndex: 2, title: "Compare and classify findings", status: "running" },
          { stepIndex: 3, title: "Prepare report and spreadsheet", status: "pending" },
          { stepIndex: 4, title: "Review deliverables", status: "pending" }
        ],
        executionTarget: "agent",
        toolPermissions: ["READ", "LOW_RISK_WRITE"],
        status: "running",
        progressPercent: 60,
        logs: [
          { id: "log-1", timestamp: now, level: "info", message: "Sources saved for 3 platforms." },
          { id: "log-2", timestamp: now, level: "info", message: "Analysis agent comparing criteria." }
        ],
        approvalRequestIds: [],
        dependsOnTaskIds: [],
        deliverableIds: [],
        tokenUsage: { promptTokens: 420, completionTokens: 190, costUsd: 0.0008 },
        infraUsage: { durationMs: 2400, computeSeconds: 2.4 },
        createdAt: now
      }
    ],
    connections: [
      {
        id: "conn-storage",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        provider: "Project storage",
        accountIdentity: "workspace-files@thekolli.tech",
        grantedScopes: ["files:read", "files:write_draft"],
        canRead: true,
        canWrite: true,
        accessDomain: "app_integration",
        createdAt: now
      },
      {
        id: "conn-portal",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        provider: "Team portal",
        accountIdentity: "team-portal.example",
        grantedScopes: ["posts:read_draft"],
        canRead: true,
        canWrite: false,
        accessDomain: "app_integration",
        createdAt: now
      }
    ],
    approvals: [
      {
        id: "apr-bs-019",
        workspaceId: DEFAULT_TENANT.workspaceId,
        userId: DEFAULT_TENANT.userId,
        actionClass: "EXTERNAL_SIDE_EFFECT",
        actionSummary: "Publish weekly operations summary to team-portal.example",
        destination: "team-portal.example / Weekly reporting",
        status: "pending",
        createdAt: now
      }
    ],
    computerSessions: [],
    usageRecords: []
  };
}

let inMemoryCache: StoreState | null = null;

function isEdgeWorkerRuntime(): boolean {
  return typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !== "undefined";
}

export function readStore(customPath?: string): StoreState {
  if (isEdgeWorkerRuntime()) {
    if (!inMemoryCache) inMemoryCache = buildSeedState();
    return inMemoryCache;
  }
  const filePath = customPath ?? STORE_FILE;
  if (!fs.existsSync(filePath)) {
    const seed = buildSeedState();
    writeStore(seed, filePath);
    return seed;
  }
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw) as StoreState;
  if (!customPath) inMemoryCache = parsed;
  return parsed;
}

export function writeStore(state: StoreState, customPath?: string): void {
  if (isEdgeWorkerRuntime()) {
    inMemoryCache = state;
    return;
  }
  const filePath = customPath ?? STORE_FILE;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
  if (!customPath) inMemoryCache = state;
}

export function mutateStore<T>(
  mutator: (state: StoreState) => T,
  customPath?: string
): T {
  const state = readStore(customPath);
  const result = mutator(state);
  writeStore(state, customPath);
  return result;
}

export function assertTenantAccess(
  recordWorkspaceId: string,
  callerTenant: TenantContext
): void {
  if (recordWorkspaceId !== callerTenant.workspaceId) {
    throw new Error("TENANT_ISOLATION_VIOLATION: Cross-workspace access denied.");
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
