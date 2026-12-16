"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, PanelRight, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

export function BrowserView() {
  const [inspectorOpen, setInspectorOpen] = React.useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-semibold text-charja-white">Browser</h1>
          <StatusIndicator label="Paused for approval" tone="teal" />
        </div>
        <Button variant="outline" size="sm" onClick={() => setInspectorOpen(true)}>
          <PanelRight className="h-3.5 w-3.5" />
          Session details
        </Button>
      </div>

      <GlassCard className="rounded-[20px] p-3">
        <div className="flex items-center gap-3 px-2 pb-3 text-xs text-charja-slate">
          <span className="inline-flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" />
            <ArrowRight className="h-3.5 w-3.5" />
            <RotateCw className="h-3.5 w-3.5" />
          </span>
          <div className="flex-1 rounded-[10px] border border-charja-divider bg-charja-paper px-3 py-1.5 text-charja-ink">
            team-portal.example / Weekly reporting / Draft
          </div>
        </div>

        <div className="overflow-hidden rounded-[14px] border border-charja-divider bg-charja-white">
          <div className="flex items-center justify-between bg-charja-navy px-4 py-2.5 text-xs text-charja-white">
            <span className="font-semibold">Team portal</span>
            <span className="text-charja-white/80">Weekly reporting</span>
          </div>
          <div className="p-6">
            <h2 className="text-lg font-semibold text-charja-navy">Weekly operations summary</h2>
            <p className="mt-2 text-sm leading-relaxed text-charja-slate">
              Draft prepared from reviewed project files. Nothing is visible to readers until
              approved and published.
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-charja-teal/20 bg-charja-teal/10 px-4 py-2.5">
          <p className="text-xs font-medium text-charja-navy">
            Session BS-019 paused before publishing.
          </p>
          <Link
            href="/browser/approval"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-charja-navy px-3.5 py-1.5 text-xs font-semibold text-charja-white"
          >
            Review request
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </GlassCard>

      <GlassDialog
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        title="Browser session BS-019"
        description="Isolated session · Read-only unless approved"
      >
        <div className="space-y-2.5 text-xs text-charja-slate">
          <p><strong className="text-charja-navy">Allowed destination:</strong> team-portal.example</p>
          <p><strong className="text-charja-navy">Trace:</strong> Draft opened → Content reviewed → Publish requested</p>
        </div>
      </GlassDialog>
    </div>
  );
}
