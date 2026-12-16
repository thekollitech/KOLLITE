"use client";

import * as React from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

interface MemoryItem {
  id: string;
  title: string;
  scope: "Project" | "Personal" | "Workspace" | "Agent";
  provenance: string;
  status: "Verified" | "Review";
}

const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: "m1",
    title: "Approved sources: public pages only",
    scope: "Project",
    provenance: "Project instructions · Workspace owner",
    status: "Verified"
  },
  {
    id: "m2",
    title: "Compare equivalent criteria",
    scope: "Project",
    provenance: "Research brief · Workspace owner",
    status: "Verified"
  },
  {
    id: "m3",
    title: "Flag gaps rather than infer missing values",
    scope: "Agent",
    provenance: "Research agent suggestion",
    status: "Review"
  },
  {
    id: "m4",
    title: "Exclude authenticated sources",
    scope: "Personal",
    provenance: "Workspace owner preference",
    status: "Verified"
  }
];

export function MemoryView() {
  const [memories, setMemories] = React.useState(INITIAL_MEMORIES);
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<MemoryItem | null>(null);
  const [addOpen, setAddOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState("");

  const filtered = memories.filter((m) =>
    m.title.toLowerCase().includes(query.toLowerCase())
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setMemories((prev) => [
      {
        id: `m-${Date.now()}`,
        title: newTitle.trim(),
        scope: "Project",
        provenance: "Added manually",
        status: "Verified"
      },
      ...prev
    ]);
    setNewTitle("");
    setAddOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Memory</h1>
          <p className="mt-0.5 text-sm text-charja-white/75">
            Context retained across conversations and agents.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add memory
        </Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charja-slate" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search retained memory..."
          className="h-10 w-full rounded-[12px] border border-charja-divider bg-charja-white/85 pl-10 pr-4 text-sm text-charja-ink focus:border-charja-teal focus:outline-none"
        />
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors first:rounded-t-[18px] last:rounded-b-[18px] hover:bg-charja-paper/80"
          >
            <div>
              <p className="text-sm font-medium text-charja-navy">{item.title}</p>
              <p className="mt-0.5 text-xs text-charja-slate">{item.provenance}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StatusIndicator label={item.scope} tone="neutral" />
              <StatusIndicator
                label={item.status}
                tone={item.status === "Verified" ? "teal" : "neutral"}
              />
            </div>
          </button>
        ))}
      </GlassCard>

      <GlassDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Memory details"
        description={selected?.provenance}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <p className="rounded-[12px] border border-charja-teal/20 bg-charja-teal/10 p-3.5 font-medium text-charja-navy">
              {selected.title}
            </p>
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMemories((prev) => prev.filter((m) => m.id !== selected.id));
                  setSelected(null);
                }}
              >
                Delete
              </Button>
              <Button variant="primary" size="sm" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </GlassDialog>

      <GlassDialog open={addOpen} onClose={() => setAddOpen(false)} title="Add memory">
        <form onSubmit={handleAdd} className="space-y-3">
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Always cite public source URLs"
            className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save
            </Button>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}
