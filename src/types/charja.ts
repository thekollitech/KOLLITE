export type DataSource = "sample" | "supabase";

export type NavSectionId =
  | "overview"
  | "ai"
  | "agents"
  | "memory"
  | "work"
  | "browser"
  | "computer"
  | "studio"
  | "flow"
  | "create"
  | "connect"
  | "teams"
  | "control";

export interface NavItem {
  id: NavSectionId;
  label: string;
  href: string;
  group: "Core" | "Execution" | "Workspace";
  description: string;
}

export type WorkStatus = "running" | "queued" | "completed" | "paused";

export interface WorkTask {
  id: string;
  title: string;
  assignedAgent: string;
  status: WorkStatus;
  progressPercent: number;
  updatedAt: string;
}

export type AgentStatus = "active" | "idle" | "disabled";

export interface AgentSummary {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  activeTasks: number;
}

export interface ConversationPreview {
  id: string;
  title: string;
  agentName: string;
  lastMessage: string;
  timestamp: string;
}

export type ApprovalStatus = "pending" | "approved" | "declined";

export interface ApprovalItem {
  id: string;
  title: string;
  requestedBy: string;
  scope: string;
  requestedAt: string;
  status: ApprovalStatus;
}

export interface DeliverableItem {
  id: string;
  title: string;
  format: string;
  producedBy: string;
  completedAt: string;
}

export interface UsageMetric {
  label: string;
  value: string;
  detail: string;
}

export interface WorkspaceOverviewData {
  source: DataSource;
  supabaseConfigured: boolean;
  workTasks: WorkTask[];
  agents: AgentSummary[];
  conversations: ConversationPreview[];
  approvals: ApprovalItem[];
  deliverables: DeliverableItem[];
  usage: UsageMetric[];
}
