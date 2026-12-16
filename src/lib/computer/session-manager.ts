import type {
  ActionClass,
  ComputerAction,
  ComputerSession,
  ScreenAnnotation,
  TenantContext
} from "../contracts/execution.ts";
import { evaluateActionPolicy } from "../policy/policy-engine.ts";
import { assertTenantAccess, mutateStore, newId, readStore } from "../runtime/store.ts";
import { invokeModelGateway } from "../gateway/model-gateway.ts";

/**
 * Plans the next browser or cloud computer action through the shared Model Gateway.
 */
export async function planSessionActionWithAI(
  tenant: TenantContext,
  target: "browser" | "cloud_computer",
  objective: string,
  currentContext?: string,
  storePath?: string
) {
  return invokeModelGateway({
    tenant,
    taskType: "planning",
    responseFormat: "json",
    prompt: `Plan next ${target} action as JSON for objective: ${objective}. Context: ${currentContext ?? "none"}`,
    systemPrompt: `Return a JSON object with keys: actionType, target, reasoning.`,
    storePath
  });
}

export interface PlatformAdapterSpec {
  target: ComputerSession["target"];
  captureMethod: string;
  inputMethod: string;
  permissionModel: string;
  availableInBrowserRuntime: boolean;
}

export const PLATFORM_ADAPTERS: Record<ComputerSession["target"], PlatformAdapterSpec> = {
  browser: {
    target: "browser",
    captureMethod: "WebRTC MediaStream / getDisplayMedia tab capture (fallback: sampled DOM/viewport frames)",
    inputMethod: "Scoped browser DOM & pointer events",
    permissionModel: "Origin allowlist + explicit approval before form submit or publish",
    availableInBrowserRuntime: true
  },
  cloud_computer: {
    target: "cloud_computer",
    captureMethod: "WebRTC H.264/VP8 desktop stream from isolated container (requires cloud sandbox worker)",
    inputMethod: "Virtual X11/Wayland pointer & keyboard events",
    permissionModel: "Isolated VM/container per workspace; no host network access",
    availableInBrowserRuntime: false
  },
  local_windows: {
    target: "local_windows",
    captureMethod: "Windows Desktop Duplication API (DXGI) via signed local Windows connector",
    inputMethod: "Windows SendInput + UI Automation accessibility tree",
    permissionModel: "Explicit user pairing + physical mouse/keyboard/Escape×2 hardware interrupt",
    availableInBrowserRuntime: false
  }
};

function classifyComputerAction(action: ComputerAction): ActionClass {
  switch (action.type) {
    case "move":
    case "scroll":
    case "annotate":
      return "READ";
    case "click":
    case "double_click":
    case "type":
    case "shortcut":
    case "switch_app":
    case "manage_window":
      return "LOW_RISK_WRITE";
  }
}

export function startComputerSession(
  tenant: TenantContext,
  input: {
    target: ComputerSession["target"];
    transportMode?: ComputerSession["transportMode"];
    voiceEnabled?: boolean;
    taskId?: string;
  },
  storePath?: string
): ComputerSession {
  return mutateStore((state) => {
    const session: ComputerSession = {
      id: newId("cs"),
      workspaceId: tenant.workspaceId,
      userId: tenant.userId,
      taskId: input.taskId,
      target: input.target,
      transportMode: input.transportMode ?? "webrtc_live",
      status: "active",
      voiceEnabled: input.voiceEnabled ?? false,
      annotations: [],
      actionHistory: [],
      startedAt: new Date().toISOString()
    };
    state.computerSessions.unshift(session);
    return session;
  }, storePath);
}

export function executeComputerAction(
  tenant: TenantContext,
  sessionId: string,
  action: ComputerAction,
  storePath?: string
): { executed: boolean; reason: string; session: ComputerSession } {
  const existing = readStore(storePath).computerSessions.find((s) => s.id === sessionId);
  if (!existing) throw new Error("Computer session not found.");
  assertTenantAccess(existing.workspaceId, tenant);

  // Critical safety rule: Agent can NEVER act during user_takeover, pause, or termination
  if (existing.status === "user_takeover") {
    return mutateStore((state) => {
      const s = state.computerSessions.find((x) => x.id === sessionId)!;
      s.actionHistory.push({
        id: newId("act"),
        action,
        actionClass: classifyComputerAction(action),
        status: "blocked_by_takeover",
        timestamp: new Date().toISOString()
      });
      return {
        executed: false,
        reason: "Blocked: User has control (user_takeover). Agent cannot regain control silently.",
        session: s
      };
    }, storePath);
  }

  if (existing.status !== "active") {
    return {
      executed: false,
      reason: `Blocked: Session status is '${existing.status}'.`,
      session: existing
    };
  }

  const actionClass = classifyComputerAction(action);
  const policy = evaluateActionPolicy(
    {
      tenant,
      actionClass,
      actionSummary: `Computer action: ${action.type}`,
      sessionId
    },
    storePath
  );

  if (!policy.allowed) {
    return mutateStore((state) => {
      const s = state.computerSessions.find((x) => x.id === sessionId)!;
      s.status = "paused";
      s.actionHistory.push({
        id: newId("act"),
        action,
        actionClass,
        status: "awaiting_approval",
        timestamp: new Date().toISOString()
      });
      return { executed: false, reason: policy.reason, session: s };
    }, storePath);
  }

  if (action.type === "annotate") {
    return mutateStore((state) => {
      const s = state.computerSessions.find((x) => x.id === sessionId)!;
      s.annotations.push(action.annotation);
      s.actionHistory.push({
        id: newId("act"),
        action,
        actionClass,
        status: "executed",
        timestamp: new Date().toISOString()
      });
      return { executed: true, reason: "Executed", session: s };
    }, storePath);
  }

  return mutateStore((state) => {
    const s = state.computerSessions.find((x) => x.id === sessionId)!;
    s.actionHistory.push({
      id: newId("act"),
      action,
      actionClass,
      status: "executed",
      timestamp: new Date().toISOString()
    });
    return { executed: true, reason: "Executed", session: s };
  }, storePath);
}

export async function dispatchToCloudComputerRuntime(
  action: ComputerAction,
  baseUrl: string = process.env.CLOUD_COMPUTER_URL || "http://localhost:7070"
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${baseUrl}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action)
    });
    if (!res.ok) {
      return { ok: false, error: `Cloud computer returned HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Cloud computer unreachable" };
  }
}

export function interruptAndTakeOver(
  tenant: TenantContext,
  sessionId: string,
  _reason: string = "User input detected",
  storePath?: string
): ComputerSession {
  return mutateStore((state) => {
    const s = state.computerSessions.find((x) => x.id === sessionId);
    if (!s) throw new Error("Computer session not found.");
    assertTenantAccess(s.workspaceId, tenant);
    s.status = "user_takeover";
    return s;
  }, storePath);
}

export function returnControl(
  tenant: TenantContext,
  sessionId: string,
  storePath?: string
): ComputerSession {
  return mutateStore((state) => {
    const s = state.computerSessions.find((x) => x.id === sessionId);
    if (!s) throw new Error("Computer session not found.");
    assertTenantAccess(s.workspaceId, tenant);
    if (s.status === "terminated") throw new Error("Cannot resume terminated session.");
    s.status = "active";
    return s;
  }, storePath);
}

export function terminateComputerSession(
  tenant: TenantContext,
  sessionId: string,
  storePath?: string
): ComputerSession {
  return mutateStore((state) => {
    const s = state.computerSessions.find((x) => x.id === sessionId);
    if (!s) throw new Error("Computer session not found.");
    assertTenantAccess(s.workspaceId, tenant);
    s.status = "terminated";
    s.endedAt = new Date().toISOString();
    return s;
  }, storePath);
}

export function addScreenAnnotation(
  tenant: TenantContext,
  sessionId: string,
  annotation: ScreenAnnotation,
  storePath?: string
): ComputerSession {
  return mutateStore((state) => {
    const s = state.computerSessions.find((x) => x.id === sessionId);
    if (!s) throw new Error("Computer session not found.");
    assertTenantAccess(s.workspaceId, tenant);
    s.annotations.push(annotation);
    return s;
  }, storePath);
}
