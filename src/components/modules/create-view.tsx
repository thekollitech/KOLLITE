"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUp, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const DELIVERABLES = [
  { title: "Market research report", kind: "Report", status: "Draft for review" },
  { title: "Evidence matrix", kind: "Spreadsheet", status: "Draft for review" },
  { title: "Weekly performance brief", kind: "Document", status: "Ready" },
  { title: "Research findings deck", kind: "Presentation", status: "Draft" }
];

export function CreateView() {
  const [prompt, setPrompt] = React.useState("");
  const [items, setItems] = React.useState(DELIVERABLES);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setItems((prev) => [
      { title: prompt.trim(), kind: "Draft", status: "Draft" },
      ...prev
    ]);
    setPrompt("");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-2">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Create</h1>
        <p className="mt-0.5 text-sm text-charja-white/75">
          Describe what you want to generate from project context.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="liquid-glass-panel flex items-center gap-2 rounded-[20px] px-4 py-2.5"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-charja-teal" />
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Create a report, spreadsheet, or presentation..."
          className="h-9 flex-1 bg-transparent text-sm text-charja-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={!prompt.trim()}
          aria-label="Generate draft"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-charja-navy text-charja-white disabled:opacity-40"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Link key={item.title} href="/work/mr-024/deliverables">
            <GlassCard interactive className="flex items-center justify-between rounded-[16px] p-4">
              <div>
                <p className="text-sm font-semibold text-charja-navy">{item.title}</p>
                <p className="mt-0.5 text-xs text-charja-slate">{item.kind}</p>
              </div>
              <StatusIndicator label={item.status} tone="neutral" />
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
