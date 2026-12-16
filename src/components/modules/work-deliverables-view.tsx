"use client";

import * as React from "react";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-panel";

export function WorkDeliverablesView() {
  const [showMeta, setShowMeta] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">
            Workspace platforms
          </h1>
          <p className="mt-0.5 text-xs text-charja-white/75">
            Market research report · Draft for review
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setNotice("Exported report & spreadsheet.")}>
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
      </div>

      {notice && (
        <p className="rounded-[10px] border border-charja-teal/25 bg-charja-teal/10 px-3.5 py-2 text-xs text-charja-navy">
          {notice}
        </p>
      )}

      <GlassCard className="space-y-4 rounded-[20px] p-6 sm:p-8">
        <div>
          <h2 className="text-sm font-semibold text-charja-navy">Executive summary</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-charja-ink">
            The comparison focuses on delegation, execution visibility and user controls. Findings
            reflect documentation reviewed for this run, not verified performance in production.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-charja-navy">Key findings</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-charja-ink">
            Documented approval controls vary by platform. Published usage limits are not directly
            comparable, and execution history is clearest where checkpoints are exposed.
          </p>
        </div>
        <div className="rounded-[12px] border border-charja-teal/20 bg-charja-teal/10 p-3.5 text-xs text-charja-ink">
          <strong className="text-charja-teal">Evidence gap:</strong> Comparable execution costs
          were not published across all three profiles and are marked unverified.
        </div>
      </GlassCard>

      <div>
        <button
          type="button"
          onClick={() => setShowMeta((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-charja-slate hover:text-charja-navy"
        >
          {showMeta ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          Artifacts & review checklist (2 files)
        </button>

        {showMeta && (
          <GlassCard className="mt-3 space-y-2 rounded-[16px] p-4 text-xs text-charja-slate">
            <p>• <strong className="text-charja-navy">Market research report</strong> — Cited summary</p>
            <p>• <strong className="text-charja-navy">Evidence spreadsheet</strong> — Comparison matrix</p>
            <p>• 05 / 05 checkpoints complete · No external actions taken</p>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
