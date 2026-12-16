"use client";

import * as React from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";
import { quickStartPromptSchema } from "@/lib/validation/workspace";

interface QuickStartCardProps {
  supabaseConfigured: boolean;
}

export function QuickStartCard({ supabaseConfigured }: QuickStartCardProps) {
  const [prompt, setPrompt] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const parsed = quickStartPromptSchema.safeParse({ prompt });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid prompt");
      return;
    }

    setIsSubmitting(true);
    try {
      // TODO(Phase 2): Dispatch validated prompt to KOLLITE AI / Agent Orchestrator API route.
      await new Promise((resolve) => setTimeout(resolve, 250));
      setNotice(
        `Validated prompt ("${parsed.data.prompt.slice(0, 60)}${
          parsed.data.prompt.length > 60 ? "..." : ""
        }"). Live AI execution will connect in Phase 2.`
      );
      setPrompt("");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <GlassPanel className="p-6 sm:p-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusIndicator label="KOLLITE Workforce" tone="navy" />
            <StatusIndicator
              label={supabaseConfigured ? "Supabase Configured" : "Sample Preview Data"}
              tone={supabaseConfigured ? "teal" : "neutral"}
              pulse={supabaseConfigured}
            />
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-charja-navy sm:text-3xl">
            Welcome to KOLLITE
          </h1>
          <p className="mt-1 text-sm text-charja-slate">
            Your intelligence. Your way. Unified workspace by{" "}
            <span className="font-medium text-charja-ink">THEKOLLI TECH</span>.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5" noValidate>
        <label htmlFor="charja-quick-start" className="sr-only">
          Quick-start AI input
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Sparkles
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charja-teal"
              aria-hidden="true"
            />
            <input
              id="charja-quick-start"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Delegate a task, ask KOLLITE AI, or draft a workflow..."
              className="h-11 w-full rounded-xl border border-charja-edge bg-charja-white/90 pl-10 pr-4 text-sm text-charja-ink placeholder:text-charja-slate/70 focus:border-charja-teal focus:outline-none focus:ring-2 focus:ring-charja-teal/20"
            />
          </div>
          <Button type="submit" variant="accent" size="lg" isLoading={isSubmitting}>
            Route Request
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        {error && (
          <p className="mt-2 text-xs font-medium text-charja-navy" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="mt-2 rounded-lg border border-charja-teal/25 bg-charja-teal/5 px-3 py-2 text-xs text-charja-ink">
            {notice}
          </p>
        )}
      </form>
    </GlassPanel>
  );
}
