"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const STEPS = [
  { id: "01", title: "Confirm the scope", state: "Complete" as const },
  { id: "02", title: "Gather public sources", state: "Complete" as const },
  { id: "03", title: "Compare and classify findings", state: "Running" as const },
  { id: "04", title: "Prepare report and spreadsheet", state: "Queued" as const },
  { id: "05", title: "Review deliverables", state: "Queued" as const }
];

export function WorkRunView() {
  const [paused, setPaused] = React.useState(false);
  const [showDetails, setShowDetails] = React.useState(false);

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">
            Market research report
          </h1>
          <p className="mt-0.5 text-xs text-charja-white/75">Run MR-024 · 60% complete</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPaused((v) => !v)}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </Button>
          <Link
            href="/work/mr-024/deliverables"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-charja-navy px-3.5 py-2 text-xs font-medium text-charja-white"
          >
            Deliverables
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-charja-mist">
        <div className="h-full w-[60%] rounded-full bg-charja-teal" />
      </div>

      <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
        {STEPS.map((s) => (
          <div key={s.id} className="flex items-center justify-between px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-charja-slate">{s.id}</span>
              <span className="text-sm font-medium text-charja-navy">{s.title}</span>
            </div>
            <StatusIndicator
              label={s.state}
              tone={s.state === "Running" ? "teal" : "neutral"}
            />
          </div>
        ))}
      </GlassCard>

      {/* Progressive Disclosure: Technical Trace */}
      <div>
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-charja-slate hover:text-charja-navy"
        >
          {showDetails ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          Execution details & logs
        </button>

        {showDetails && (
          <GlassCard className="mt-3 space-y-2 rounded-[16px] p-4 text-xs text-charja-slate">
            <p><strong className="text-charja-navy">Browser access:</strong> Isolated · Read-only public pages</p>
            <p><strong className="text-charja-navy">External writes:</strong> Blocked</p>
            <p><strong className="text-charja-navy">10:42:</strong> Analysis started — evidence mapped to criteria</p>
            <p><strong className="text-charja-navy">10:40:</strong> Retry succeeded on temporary source timeout</p>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
