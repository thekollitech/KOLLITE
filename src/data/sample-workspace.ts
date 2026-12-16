import type { WorkspaceOverviewData } from "@/types/charja";

/**
 * Isolated sample dataset for Phase 1 UI verification when Supabase is not yet connected.
 * Every consumer receives `source: "sample"` so it is never confused with live backend data.
 */
export const SAMPLE_WORKSPACE_OVERVIEW: Omit<WorkspaceOverviewData, "supabaseConfigured"> = {
  source: "sample",
  workTasks: [
    {
      id: "task-1",
      title: "Q4 Competitor Pricing Synthesis",
      assignedAgent: "Research Analyst",
      status: "running",
      progressPercent: 68,
      updatedAt: "2m ago"
    },
    {
      id: "task-2",
      title: "Weekly Product Brief Formatting",
      assignedAgent: "Editorial Agent",
      status: "queued",
      progressPercent: 15,
      updatedAt: "9m ago"
    },
    {
      id: "task-3",
      title: "Supabase Schema Audit Draft",
      assignedAgent: "Systems Architect",
      status: "completed",
      progressPercent: 100,
      updatedAt: "1h ago"
    }
  ],
  agents: [
    {
      id: "agent-1",
      name: "Research Analyst",
      role: "Web synthesis & structured briefs",
      status: "active",
      activeTasks: 2
    },
    {
      id: "agent-2",
      name: "Systems Architect",
      role: "Code review & technical specs",
      status: "idle",
      activeTasks: 0
    },
    {
      id: "agent-3",
      name: "Editorial Agent",
      role: "Executive summaries & reports",
      status: "active",
      activeTasks: 1
    },
    {
      id: "agent-4",
      name: "Browser Operator",
      role: "Web automation (Phase 2)",
      status: "disabled",
      activeTasks: 0
    }
  ],
  conversations: [
    {
      id: "conv-1",
      title: "Enterprise Onboarding Checklist",
      agentName: "Systems Architect",
      lastMessage: "Prepared 6-step rollout checklist with RBAC verification gates.",
      timestamp: "14m ago"
    },
    {
      id: "conv-2",
      title: "Market Entry Memo — APAC",
      agentName: "Research Analyst",
      lastMessage: "Drafted regional pricing table; awaiting your approval to export.",
      timestamp: "1h ago"
    }
  ],
  approvals: [
    {
      id: "apr-1",
      title: "Publish Market Entry Memo to Team Space",
      requestedBy: "Research Analyst",
      scope: "Workspace Share",
      requestedAt: "12m ago",
      status: "pending"
    },
    {
      id: "apr-2",
      title: "Archive 4 Stale Memory Entries",
      requestedBy: "Memory Steward",
      scope: "Memory Cleanup",
      requestedAt: "45m ago",
      status: "pending"
    }
  ],
  deliverables: [
    {
      id: "del-1",
      title: "Supabase Schema Audit Draft",
      format: "Markdown Spec",
      producedBy: "Systems Architect",
      completedAt: "1h ago"
    },
    {
      id: "del-2",
      title: "Customer Feedback Digest (Nov)",
      format: "Executive Brief",
      producedBy: "Editorial Agent",
      completedAt: "Yesterday"
    }
  ],
  usage: [
    { label: "Active Agents", value: "3 / 4", detail: "Sample workforce quota" },
    { label: "Tasks Completed", value: "18", detail: "Last 7 days (sample)" },
    { label: "Memory Vectors", value: "0", detail: "Pending pgvector setup" },
    { label: "Background Queue", value: "Idle", detail: "Pending Redis + BullMQ" }
  ]
};
