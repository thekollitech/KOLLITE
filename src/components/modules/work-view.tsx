"use client";

import * as React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

const INITIAL_TASKS = [
  {
    id: "mr-024",
    title: "Market research report",
    agent: "Research agent",
    status: "In progress" as const,
    meta: "03 / 05",
    href: "/work/mr-024"
  },
  {
    id: "bs-019",
    title: "Publish weekly summary",
    agent: "Browser session",
    status: "Needs approval" as const,
    meta: "Paused",
    href: "/browser/approval"
  },
  {
    id: "wpb-01",
    title: "Weekly performance brief",
    agent: "Reporting agent",
    status: "Completed" as const,
    meta: "2 files",
    href: "/work/mr-024/deliverables"
  },
  {
    id: "sir-01",
    title: "Source inventory refresh",
    agent: "Scheduled Flow",
    status: "Scheduled" as const,
    meta: "Mon 09:00",
    href: "/flow"
  }
];

export function WorkView() {
  const [filter, setFilter] = React.useState("All");
  const [tasks, setTasks] = React.useState(INITIAL_TASKS);
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");

  const visible = tasks.filter((t) => filter === "All" || t.status === filter);

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Work</h1>
          <p className="mt-0.5 text-sm text-charja-white/75">Delegated tasks and scheduled runs.</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New task
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {["All", "In progress", "Needs approval", "Completed", "Scheduled"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors",
              filter === tab
                ? "bg-charja-navy text-charja-white"
                : "bg-charja-mist text-charja-slate hover:text-charja-ink"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {visible.map((task) => (
          <Link
            key={task.id}
            href={task.href}
            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors first:rounded-t-[18px] last:rounded-b-[18px] hover:bg-charja-paper/80"
          >
            <div>
              <p className="text-sm font-semibold text-charja-navy">{task.title}</p>
              <p className="mt-0.5 text-xs text-charja-slate">{task.agent}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusIndicator
                label={task.status}
                tone={
                  task.status === "In progress" || task.status === "Needs approval"
                    ? "teal"
                    : "neutral"
                }
              />
              <span className="text-xs text-charja-slate">{task.meta}</span>
            </div>
          </Link>
        ))}
      </GlassCard>

      <GlassDialog open={open} onClose={() => setOpen(false)} title="Delegate task">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            setTasks((prev) => [
              {
                id: `t-${Date.now()}`,
                title: title.trim(),
                agent: "Research agent",
                status: "In progress",
                meta: "01 / 05",
                href: "/work/mr-024"
              },
              ...prev
            ]);
            setTitle("");
            setOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Describe the task..."
            className="h-10 w-full rounded-[10px] border border-charja-edge bg-charja-white px-3 text-sm text-charja-ink"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Start
            </Button>
          </div>
        </form>
      </GlassDialog>
    </div>
  );
}
