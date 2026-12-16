"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-panel";

export function BrowserApprovalView() {
  const [decision, setDecision] = React.useState<"pending" | "approved" | "denied">("pending");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kollite-label text-charja-white/70">05 / BROWSER · APPROVAL GATE</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-charja-white">
            Review publishing request
          </h1>
          <p className="mt-1 text-sm text-charja-white/75">
            Publish weekly summary / Browser session BS-019
          </p>
        </div>
        <Link
          href="/browser"
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-charja-navy px-4 py-2 text-xs font-semibold text-charja-white hover:bg-charja-navy/90"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to session
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <GlassCard className="rounded-glass p-6 lg:col-span-8">
          <div className="rounded-[16px] bg-charja-navy p-5 text-charja-white">
            <p className="kollite-label text-charja-white/75">EXPLICIT APPROVAL REQUIRED</p>
            <h2 className="mt-1 text-2xl font-bold">Publish weekly operations summary?</h2>
            <p className="mt-1 text-xs text-charja-white/80">
              {decision === "pending"
                ? "The browser agent is paused. Nothing has been published."
                : decision === "approved"
                ? "Approved for this single post. Decision logged."
                : "Request denied. Post remains a draft."}
            </p>
          </div>

          <p className="kollite-label mt-5 text-charja-slate">ACTION DETAILS</p>
          <div className="mt-2 divide-y divide-charja-divider">
            {[
              { k: "Action", v: "Publish one existing draft post." },
              { k: "Destination", v: "team-portal.example / Weekly reporting" },
              { k: "Visibility", v: "Members with access to the Weekly reporting space." },
              { k: "Scope", v: "This approval applies only to this post and this destination." }
            ].map((row) => (
              <div key={row.k} className="py-3">
                <p className="text-sm font-semibold text-charja-navy">{row.k}</p>
                <p className="mt-0.5 text-xs text-charja-slate">{row.v}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-[12px] border border-charja-teal/20 bg-charja-teal/10 p-4">
            <p className="kollite-label text-charja-teal">WHAT HAPPENS NEXT</p>
            <p className="mt-1 text-xs leading-relaxed text-charja-ink">
              If approved, the agent publishes this draft and records the result in the audit log.
              If denied, the post stays a draft and the publish step does not run.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => setDecision("denied")}
              disabled={decision !== "pending"}
            >
              Deny request
            </Button>
            <Button
              variant="primary"
              onClick={() => setDecision("approved")}
              disabled={decision !== "pending"}
            >
              Approve one action
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between rounded-glass p-6 lg:col-span-4">
          <div>
            <h2 className="text-[20px] font-semibold text-charja-navy">Evidence</h2>
            <p className="mt-0.5 text-xs text-charja-slate">Captured before the sensitive action</p>

            <div className="mt-4 rounded-[14px] border border-charja-divider bg-charja-paper p-4">
              <p className="kollite-label text-charja-slate">PREVIEW / DRAFT</p>
              <p className="mt-1 text-sm font-bold text-charja-navy">Weekly operations summary</p>
              <p className="mt-2 text-xs leading-relaxed text-charja-slate">
                Source inventory reviewed. Open evidence gaps logged. Weekly performance brief
                prepared.
              </p>
              <p className="mt-3 border-t border-charja-divider pt-2 text-[11px] text-charja-slate">
                No attachment or account changes.
              </p>
            </div>

            <div className="mt-4 divide-y divide-charja-divider text-xs">
              <div className="py-3">
                <p className="font-semibold text-charja-navy">Requested by</p>
                <p className="text-charja-slate">Browser agent · Weekly reporting</p>
              </div>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold text-charja-navy">Applicable policy</p>
                  <p className="text-charja-slate">Require approval before publishing</p>
                </div>
                <Link
                  href="/control"
                  className="rounded-[10px] border border-charja-divider bg-charja-paper px-2.5 py-1 font-medium text-charja-ink"
                >
                  View
                </Link>
              </div>
              <div className="py-3">
                <p className="font-semibold text-charja-navy">Audit record</p>
                <p className="text-charja-slate">Decision and result will be recorded</p>
              </div>
            </div>
          </div>

          <Link
            href="/browser"
            className="mt-4 inline-flex items-center justify-center rounded-[10px] border border-charja-divider bg-charja-mist/70 px-3.5 py-2 text-xs font-medium text-charja-ink hover:bg-charja-mist"
          >
            View original draft ↗
          </Link>
        </GlassCard>
      </div>
    </div>
  );
}
