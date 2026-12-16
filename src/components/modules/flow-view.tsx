"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const NODES = [
  { id: "01", label: "Schedule", title: "Every Monday 09:00", detail: "Cron trigger · Weekly" },
  { id: "02", label: "Research agent", title: "Read approved sources", detail: "Browser · Read-only public pages" },
  { id: "03", label: "Condition", title: "Evidence complete?", detail: "Branches to Draft or Retry" },
  { id: "04A", label: "Action", title: "Draft spreadsheet", detail: "Create · Evidence matrix" },
  { id: "04B", label: "Recovery", title: "Retry, then escalate", detail: "Approval inbox alert" }
];

export function FlowView() {
  const [selectedNode, setSelectedNode] = React.useState<(typeof NODES)[number] | null>(null);
  const [saved, setSaved] = React.useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Flow</h1>
          <p className="mt-0.5 text-sm text-charja-white/75">
            Source inventory refresh · Click any step to inspect.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSaved(true)}>
          {saved ? "Saved" : "Save workflow"}
        </Button>
      </div>

      <GlassCard className="rounded-[20px] p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {NODES.slice(0, 3).map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNode(node)}
              className="rounded-[14px] border border-charja-divider bg-charja-paper p-4 text-left transition-colors hover:border-charja-teal/50"
            >
              <p className="kollite-label text-charja-slate">{node.id} / {node.label}</p>
              <p className="mt-1 text-sm font-semibold text-charja-navy">{node.title}</p>
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:pl-12">
          {NODES.slice(3).map((node) => (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedNode(node)}
              className="rounded-[14px] border border-charja-divider bg-charja-paper p-4 text-left transition-colors hover:border-charja-teal/50"
            >
              <p className="kollite-label text-charja-slate">{node.id} / {node.label}</p>
              <p className="mt-1 text-sm font-semibold text-charja-navy">{node.title}</p>
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-charja-divider pt-3 text-xs text-charja-slate">
          <span>Last run: Mon 14 Dec · 09:00</span>
          <StatusIndicator label="Completed" tone="neutral" />
        </div>
      </GlassCard>

      <GlassDialog
        open={Boolean(selectedNode)}
        onClose={() => setSelectedNode(null)}
        title={selectedNode ? `${selectedNode.id}: ${selectedNode.title}` : "Step"}
        description={selectedNode?.label}
      >
        {selectedNode && (
          <div className="space-y-4 text-sm text-charja-slate">
            <p>{selectedNode.detail}</p>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setSelectedNode(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </GlassDialog>
    </div>
  );
}
