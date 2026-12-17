"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { BeansMascot } from "@/components/mascots/mascot-provider";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

interface AgentSpec {
  id: string;
  name: string;
  role: string;
  scope: string;
  instructions: string;
  model: string;
}

const INITIAL_AGENTS: AgentSpec[] = [
  {
    id: "research",
    name: "Research agent",
    role: "Collects public sources and records references.",
    scope: "Browser · Read only",
    instructions: "Compare like-for-like and record a reference for each finding.",
    model: "Auto"
  },
  {
    id: "analysis",
    name: "Analysis agent",
    role: "Classifies evidence and flags uncertain findings.",
    scope: "Files · Project only",
    instructions: "Cross-check extracted metrics and flag unverified values explicitly.",
    model: "Reasoning"
  },
  {
    id: "reporting",
    name: "Reporting agent",
    role: "Turns reviewed evidence into reports and spreadsheets.",
    scope: "Create · Draft only",
    instructions: "Format concise summaries with inline citations and evidence gaps.",
    model: "Auto"
  }
];

export function AgentsView() {
  const [agents, setAgents] = React.useState(INITIAL_AGENTS);
  const [query, setQuery] = React.useState("");
  const [activeAgent, setActiveAgent] = React.useState<AgentSpec | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [newRole, setNewRole] = React.useState("");

  const filtered = agents.filter(
    (a) =>
      a.name.toLowerCase().includes(query.toLowerCase()) ||
      a.role.toLowerCase().includes(query.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAgents((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        name: newName.trim(),
        role: newRole.trim() || "Custom specialist agent.",
        scope: "Project scoped",
        instructions: "Follow workspace approval policies.",
        model: "Auto"
      }
    ]);
    setNewName("");
    setNewRole("");
    setCreateOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BeansMascot size={44} className="h-11 w-11 shrink-0 object-contain" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Agents</h1>
              <StatusIndicator label="BEANS" tone="teal" />
            </div>
            <p className="mt-0.5 text-sm text-charja-white/75">
              Beans — persistent, always-on KOLLITE assistants you can invoke in chat or workflows.
            </p>
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New agent
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charja-slate" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search agents..."
          className="h-10 w-full rounded-[12px] border border-charja-divider bg-charja-white/85 pl-10 pr-4 text-sm text-charja-ink focus:border-charja-teal focus:outline-none"
        />
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {filtered.map((agent) => (
          <button
            key={agent.id}
            type="button"
            onClick={() => setActiveAgent(agent)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors first:rounded-t-[18px] last:rounded-b-[18px] hover:bg-charja-paper/80"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-charja-navy">{agent.name}</p>
              <p className="mt-0.5 truncate text-xs text-charja-slate">{agent.role}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StatusIndicator label={agent.scope} tone="neutral" />
              <span className="text-xs font-medium text-charja-teal">Configure</span>
            </div>
          </button>
        ))}
      </GlassCard>

      <GlassDialog
        open={Boolean(activeAgent)}
        onClose={() => setActiveAgent(null)}
        title={activeAgent?.name ?? "Agent configuration"}
        description={activeAgent?.role}
      >
        {activeAgent && (
          <div className="space-y-4 text-xs">
            <div className="rounded-[12px] border border-charja-divider bg-charja-paper p-3.5">
              <p className="font-semibold text-charja-navy">Instructions</p>
              <p className="mt-1 text-charja-slate">{activeAgent.instructions}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[12px] border border-charja-divider bg-charja-paper p-3">
                <p className="font-semibold text-charja-navy">Model routing</p>
                <p className="mt-1 text-charja-slate">{activeAgent.model}</p>
              </div>
              <div className="rounded-[12px] border border-charja-divider bg-charja-paper p-3">
                <p className="font-semibold text-charja-navy">Tool access</p>
                <p className="mt-1 text-charja-slate">{activeAgent.scope}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setActiveAgent(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </GlassDialog>

      <GlassDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create agent"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Agent name"
            className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink"
          />
          <input
            type="text"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="What should it do?"
            className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Create
            </Button>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}
