import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GlassCard, GlassPanel } from "@/components/ui/glass-panel";
import { DisabledBanner, EmptyState } from "@/components/ui/state-view";
import { StatusIndicator } from "@/components/ui/status-badge";
import type { NavItem } from "@/types/charja";

interface ModuleFoundationViewProps {
  item: NavItem;
  supabaseConfigured: boolean;
  todoItems: string[];
}

export function ModuleFoundationView({
  item,
  supabaseConfigured,
  todoItems
}: ModuleFoundationViewProps) {
  return (
    <div className="space-y-6">
      <GlassPanel className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <StatusIndicator label={item.group} tone="navy" />
              <StatusIndicator label="Phase 1 Foundation" tone="neutral" />
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-charja-navy">
              {item.label}
            </h1>
            <p className="mt-1 text-sm text-charja-slate">{item.description}</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-charja-edge bg-charja-white/80 px-3.5 py-2 text-xs font-medium text-charja-ink transition-colors hover:bg-charja-mist"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Overview
          </Link>
        </div>
      </GlassPanel>

      <DisabledBanner
        title={
          supabaseConfigured
            ? "Module Backend Scheduled for Phase 2"
            : "Supabase & Worker Services Not Yet Configured"
        }
        description="No fake integrations are wired here. This route is registered in the App Router shell and ready for Phase 2 implementation."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <EmptyState
            title={`${item.label} workspace is ready`}
            description="Phase 1 establishes the navigation, layout, and design system. Functional workflows will populate here once backend services are connected."
          />
        </div>

        <GlassCard className="lg:col-span-5">
          <h2 className="text-sm font-semibold text-charja-navy">Phase 2+ Implementation TODOs</h2>
          <ul className="mt-3 space-y-2.5 text-xs text-charja-slate">
            {todoItems.map((todo) => (
              <li
                key={todo}
                className="rounded-xl border border-charja-divider bg-charja-paper/80 px-3 py-2"
              >
                <span className="font-semibold text-charja-teal">TODO:</span> {todo}
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </div>
  );
}
