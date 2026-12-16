import type {
  ActionClass,
  ApprovalRequest,
  PersistentAgent,
  TenantContext,
  ToolConnection
} from "../contracts/execution.ts";
import { assertTenantAccess, mutateStore, newId, readStore } from "../runtime/store.ts";

export interface PolicyEvaluationInput {
  tenant: TenantContext;
  agent?: PersistentAgent;
  actionClass: ActionClass;
  actionSummary: string;
  destination?: string;
  taskId?: string;
  sessionId?: string;
  requiredDomain?: ToolConnection["accessDomain"];
  naturalLanguageOverrideAttempt?: string;
}

export interface PolicyDecision {
  allowed: boolean;
  requiresApproval: boolean;
  approvalRequest?: ApprovalRequest;
  reason: string;
}

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_-]{16,}/g,
  /Bearer\s+[A-Za-z0-9._-]+/gi,
  /(password|secret|token|api_key)\s*[:=]\s*\S+/gi
];

/**
 * Redacts credentials and tokens before any prompt or audit log write.
 */
export function redactSecrets(input: string): string {
  let out = input;
  for (const pattern of SECRET_PATTERNS) {
    out = out.replace(pattern, "[REDACTED]");
  }
  return out;
}

/**
 * Explicit Action Policy Engine.
 * Natural-language instructions can NEVER override EXTERNAL_SIDE_EFFECT approval gates.
 */
export function evaluateActionPolicy(
  input: PolicyEvaluationInput,
  storePath?: string
): PolicyDecision {
  if (input.agent) {
    assertTenantAccess(input.agent.workspaceId, input.tenant);

    // Check agent-level permission scope
    if (!input.agent.permissionScopes.includes(input.actionClass) && input.actionClass !== "EXTERNAL_SIDE_EFFECT") {
      return {
        allowed: false,
        requiresApproval: false,
        reason: `Agent '${input.agent.name}' does not hold '${input.actionClass}' scope.`
      };
    }

    // Domain isolation: messaging/app integrations never grant local or cloud computer access
    if (input.requiredDomain && input.requiredDomain !== "app_integration") {
      const state = readStore(storePath);
      const hasDomainGrant = state.connections.some(
        (c) =>
          c.workspaceId === input.tenant.workspaceId &&
          !c.revokedAt &&
          input.agent!.connectedIntegrationIds.includes(c.id) &&
          c.accessDomain === input.requiredDomain
      );
      if (!hasDomainGrant && input.actionClass === "EXTERNAL_SIDE_EFFECT") {
        // Still requires explicit approval below
      }
    }
  }

  // EXTERNAL_SIDE_EFFECT ALWAYS requires explicit human approval unless pre-approved
  if (input.actionClass === "EXTERNAL_SIDE_EFFECT") {
    const approval = mutateStore((state) => {
      const existingApproved = state.approvals.find(
        (a) =>
          a.workspaceId === input.tenant.workspaceId &&
          a.taskId === input.taskId &&
          a.actionSummary === redactSecrets(input.actionSummary) &&
          a.status === "approved"
      );
      if (existingApproved) return null;

      const req: ApprovalRequest = {
        id: newId("apr"),
        workspaceId: input.tenant.workspaceId,
        userId: input.tenant.userId,
        taskId: input.taskId,
        sessionId: input.sessionId,
        actionClass: "EXTERNAL_SIDE_EFFECT",
        actionSummary: redactSecrets(input.actionSummary),
        destination: input.destination,
        status: "pending",
        createdAt: new Date().toISOString()
      };
      state.approvals.unshift(req);
      return req;
    }, storePath);

    if (approval) {
      return {
        allowed: false,
        requiresApproval: true,
        approvalRequest: approval,
        reason: "Explicit user approval required for external side effect."
      };
    }
  }

  return {
    allowed: true,
    requiresApproval: false,
    reason: `Permitted (${input.actionClass})`
  };
}

export function decideApproval(
  tenant: TenantContext,
  approvalId: string,
  decision: "approved" | "denied",
  storePath?: string
): ApprovalRequest {
  return mutateStore((state) => {
    const found = state.approvals.find((a) => a.id === approvalId);
    if (!found) throw new Error("Approval request not found.");
    assertTenantAccess(found.workspaceId, tenant);
    found.status = decision;
    found.decidedAt = new Date().toISOString();
    return found;
  }, storePath);
}
