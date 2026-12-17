import type { NavItem } from "@/types/charja";

export const CHARJA_NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/",
    group: "Core",
    description: "Unified KOLLITE workspace summary, tasks, and approvals."
  },
  {
    id: "ai",
    label: "KOLLITE AI",
    href: "/ai",
    group: "Core",
    description: "Ask a question, work with files, or turn a conversation into delegated work."
  },
  {
    id: "agents",
    label: "Agents",
    href: "/agents",
    group: "Core",
    description: "Beans — KOLLITE's persistent, always-on AI agents with long-term memory, schedules, and delegated work."
  },
  {
    id: "memory",
    label: "Memory",
    href: "/memory",
    group: "Core",
    description: "See what KOLLITE retains, where each item came from, and who can use it."
  },
  {
    id: "work",
    label: "Work",
    href: "/work",
    group: "Execution",
    description: "Plan, schedule and supervise delegated tasks, from first checkpoint to final output."
  },
  {
    id: "browser",
    label: "Browser",
    href: "/browser",
    group: "Execution",
    description: "Watch web work in an isolated session with scoped access and explicit approval gates."
  },
  {
    id: "computer",
    label: "Computer",
    href: "/computer",
    group: "Execution",
    description: "Spirit — KOLLITE's real-time computer-use capability with live screen viewing, annotations, and instant user takeover."
  },
  {
    id: "studio",
    label: "Studio",
    href: "/studio",
    group: "Execution",
    description: "Work with repository context, an isolated branch and test evidence before approving changes."
  },
  {
    id: "flow",
    label: "Flow",
    href: "/flow",
    group: "Execution",
    description: "Build a recurring process with triggers, conditions, agents and governed actions."
  },
  {
    id: "create",
    label: "Create",
    href: "/create",
    group: "Workspace",
    description: "Turn approved context and completed runs into editable, exportable deliverables."
  },
  {
    id: "connect",
    label: "Connect",
    href: "/connect",
    group: "Workspace",
    description: "Link external tools, scope credentials and control which agents can use each connection."
  },
  {
    id: "teams",
    label: "Teams",
    href: "/teams",
    group: "Workspace",
    description: "Manage shared projects, agents and knowledge with workspace-level roles."
  },
  {
    id: "control",
    label: "Control",
    href: "/control",
    group: "Workspace",
    description: "Manage permissions, approvals, usage, billing, audit records and data lifecycle."
  }
];
