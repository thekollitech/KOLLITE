"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassDialog } from "@/components/ui/dialog";
import { GlassCard } from "@/components/ui/glass-panel";

const INDIVIDUAL_PLANS = [
  {
    name: "Starter",
    price: "₹99",
    subtitle: "For light personal use.",
    features: [
      "Conversational AI",
      "Limited file analysis",
      "Basic personal memory",
      "Limited agent usage"
    ]
  },
  {
    name: "Plus",
    price: "₹199",
    subtitle: "For regular individual use.",
    features: [
      "Custom AI agents",
      "Expanded personal memory",
      "Research and content tools",
      "Limited background tasks"
    ]
  },
  {
    name: "Professional",
    price: "₹399",
    subtitle: "For professionals and builders.",
    features: [
      "Advanced model access",
      "Browser automation",
      "Coding assistance",
      "Project-based memory"
    ]
  },
  {
    name: "Power",
    price: "₹699",
    subtitle: "For heavier AI workloads.",
    features: [
      "More concurrent agents",
      "Advanced browser and computer",
      "Expanded Studio usage",
      "Advanced workflows"
    ]
  }
];

export function PlansView() {
  const [selectedPlan, setSelectedPlan] = React.useState<(typeof INDIVIDUAL_PLANS)[number] | null>(
    null
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kollite-label text-charja-white/70">12 / CONTROL · PROPOSED INDIA PRICING</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-charja-white">
            Plans and usage
          </h1>
          <p className="mt-1 text-sm text-charja-white/75">
            Subscriptions separate everyday AI assistance from metered execution workloads.
          </p>
        </div>
        <Link
          href="/control"
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-charja-navy px-4 py-2 text-xs font-semibold text-charja-white hover:bg-charja-navy/90"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Control
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {INDIVIDUAL_PLANS.map((plan) => (
          <GlassCard key={plan.name} interactive className="flex flex-col justify-between rounded-glass p-5">
            <div>
              <p className="kollite-label text-charja-slate">INDIVIDUAL</p>
              <h2 className="mt-1 text-xl font-bold text-charja-navy">{plan.name}</h2>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold tracking-tight text-charja-navy">
                  {plan.price}
                </span>
                <span className="text-xs text-charja-slate">/ month</span>
              </div>
              <p className="mt-2 text-xs font-semibold text-charja-navy">{plan.subtitle}</p>
              <ul className="mt-4 space-y-2 border-t border-charja-divider pt-4 text-xs text-charja-slate">
                {plan.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedPlan(plan)}
              className="mt-5 w-fit"
            >
              View plan details
            </Button>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="rounded-glass p-6">
        <h2 className="text-[20px] font-semibold text-charja-navy">Business and Enterprise</h2>
        <p className="mt-0.5 text-xs text-charja-slate">
          Proposed annual contracts for Business plans / Prices before applicable taxes
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="kollite-label border-b border-charja-divider text-charja-slate">
                <th className="pb-2.5">PLAN</th>
                <th className="pb-2.5">PRICE PER USER / MONTH</th>
                <th className="pb-2.5">MINIMUM SEATS</th>
                <th className="pb-2.5">POSITIONING</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charja-divider text-xs">
              {[
                {
                  plan: "Business",
                  price: "₹1,499",
                  seats: "25",
                  pos: "Shared agents, projects and administration"
                },
                {
                  plan: "Business Plus",
                  price: "₹2,499",
                  seats: "50",
                  pos: "Higher execution allowances and orchestration"
                },
                {
                  plan: "Enterprise",
                  price: "Custom",
                  seats: "Custom",
                  pos: "Negotiated infrastructure, support and deployment"
                }
              ].map((row) => (
                <tr key={row.plan}>
                  <td className="py-3.5 text-sm font-semibold text-charja-navy">{row.plan}</td>
                  <td className="py-3.5 font-semibold text-charja-navy">{row.price}</td>
                  <td className="py-3.5 text-charja-ink">{row.seats}</td>
                  <td className="py-3.5 font-semibold text-charja-navy">{row.pos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <div className="rounded-[14px] border border-charja-divider bg-charja-mist/70 px-4 py-3">
        <p className="kollite-label text-charja-slate">INDICATIVE PRICING ONLY</p>
        <p className="mt-1 text-xs font-semibold text-charja-navy">
          These prices are hypotheses, not commercial offers. Intensive execution may use metered
          credits; plan limits are not yet finalized.
        </p>
      </div>

      <GlassDialog
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
        title={selectedPlan ? `${selectedPlan.name} (${selectedPlan.price}/mo)` : "Plan details"}
        description={selectedPlan?.subtitle}
      >
        {selectedPlan && (
          <div className="space-y-4">
            <ul className="space-y-2 text-sm text-charja-ink">
              {selectedPlan.features.map((f) => (
                <li key={f}>✓ {f}</li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setSelectedPlan(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </GlassDialog>
    </div>
  );
}
