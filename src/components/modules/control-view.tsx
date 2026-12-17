"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MascotPersonalizationPanel } from "@/components/mascots/mascot-personalization";
import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

const TABS = ["Approval policies", "Appearance", "Usage", "Audit log", "Data"] as const;

export function ControlView() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "Appearance" ? "Appearance" : "Approval policies";
  const [tab, setTab] = React.useState<(typeof TABS)[number]>(initialTab);

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charja-white">Settings & Control</h1>
          <p className="mt-0.5 text-sm text-charja-white/75">
            Approval gates, usage, audit records, and workspace preferences.
          </p>
        </div>
        <Link
          href="/control/plans"
          className="rounded-[10px] border border-charja-divider bg-charja-white/85 px-3.5 py-1.5 text-xs font-medium text-charja-ink shadow-glass-sm hover:bg-charja-mist"
        >
          Plans & pricing →
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors",
              tab === t
                ? "bg-charja-navy text-charja-white"
                : "bg-charja-mist text-charja-slate hover:text-charja-ink"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Appearance" && <MascotPersonalizationPanel />}

      {tab === "Approval policies" && (
        <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
          {[
            { t: "Publishing and sending", d: "Pause and require explicit approval before either action." },
            { t: "Purchases and payments", d: "Explicit approval required before spending." },
            { t: "Deletion and account changes", d: "Explicit approval required before destructive changes." }
          ].map((pol) => (
            <div key={pol.t} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-charja-navy">{pol.t}</p>
                <p className="mt-0.5 text-xs text-charja-slate">{pol.d}</p>
              </div>
              <StatusIndicator label="Required" tone="teal" />
            </div>
          ))}
        </GlassCard>
      )}

      {tab === "Usage" && (
        <GlassCard className="space-y-4 rounded-[18px] p-5">
          {[
            { label: "Conversational AI", pct: 58 },
            { label: "Agent execution", pct: 76 },
            { label: "Browser & Computer", pct: 42 },
            { label: "Studio", pct: 30 }
          ].map((bar) => (
            <div key={bar.label} className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-charja-navy">
                <span>{bar.label}</span>
                <span>{bar.pct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-charja-mist">
                <div className="h-full rounded-full bg-charja-teal" style={{ width: `${bar.pct}%` }} />
              </div>
            </div>
          ))}
        </GlassCard>
      )}

      {tab === "Audit log" && (
        <GlassCard className="divide-y divide-charja-divider rounded-[18px] p-0">
          {[
            { t: "Publish request created", d: "Browser session BS-019 · Waiting for review", s: "Pending" },
            { t: "Browser access scoped", d: "Research run MR-024 · Public sources only", s: "Recorded" },
            { t: "Test evidence attached", d: "Studio · Isolated reporting branch", s: "Recorded" }
          ].map((ev) => (
            <div key={ev.t} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-charja-navy">{ev.t}</p>
                <p className="mt-0.5 text-xs text-charja-slate">{ev.d}</p>
              </div>
              <StatusIndicator label={ev.s} tone="neutral" />
            </div>
          ))}
        </GlassCard>
      )}

      {tab === "Data" && (
        <GlassCard className="space-y-2 rounded-[18px] p-5 text-xs text-charja-slate">
          <p className="text-sm font-semibold text-charja-navy">Data lifecycle</p>
          <p>Retention, exports, and workspace deletion controls connect to Supabase in Phase 2.</p>
        </GlassCard>
      )}
    </div>
  );
}
