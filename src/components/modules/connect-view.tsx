"use client";

import * as React from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const CONNECTIONS = [
  { id: "git", name: "Git provider", desc: "Repository context and code review", state: "Connected" },
  { id: "portal", name: "Team portal", desc: "Internal browser workflow destination", state: "Connected" },
  { id: "storage", name: "Project storage", desc: "Shared project files", state: "Connected" },
  { id: "email", name: "Email service", desc: "Draft and send with approval", state: "Available" },
  { id: "calendar", name: "Calendar service", desc: "Read availability and events", state: "Available" },
  { id: "webhook", name: "Incoming webhook", desc: "Trigger a Flow from an event", state: "Configure" }
];

export function ConnectView() {
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<(typeof CONNECTIONS)[number] | null>(null);

  const visible = CONNECTIONS.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.desc.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Connect</h1>
        <p className="mt-0.5 text-sm text-charja-white/75">
          Integrations with scoped, least-privilege credentials.
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charja-slate" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search integrations..."
          className="h-10 w-full rounded-[12px] border border-charja-divider bg-charja-white/85 pl-10 pr-4 text-sm text-charja-ink focus:border-charja-teal focus:outline-none"
        />
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {visible.map((conn) => (
          <button
            key={conn.id}
            type="button"
            onClick={() => setSelected(conn)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors first:rounded-t-[18px] last:rounded-b-[18px] hover:bg-charja-paper/80"
          >
            <div>
              <p className="text-sm font-semibold text-charja-navy">{conn.name}</p>
              <p className="mt-0.5 text-xs text-charja-slate">{conn.desc}</p>
            </div>
            <StatusIndicator
              label={conn.state}
              tone={conn.state === "Connected" ? "teal" : "neutral"}
            />
          </button>
        ))}
      </GlassCard>

      <GlassDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? "Integration"}
        description={selected?.desc}
      >
        {selected && (
          <div className="space-y-4 text-xs text-charja-slate">
            <p>Credentials are workspace-managed and never exposed in prompts or logs.</p>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </GlassDialog>
    </div>
  );
}
