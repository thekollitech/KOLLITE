import * as React from "react";
import { cn } from "@/lib/utils";

export type StatusTone = "teal" | "navy" | "neutral" | "muted";

const toneStyles: Record<StatusTone, { wrapper: string; dot: string }> = {
  teal: {
    wrapper: "bg-charja-teal/10 text-charja-teal border-charja-teal/25",
    dot: "bg-charja-teal"
  },
  navy: {
    wrapper: "bg-charja-navy/10 text-charja-navy border-charja-navy/20",
    dot: "bg-charja-navy"
  },
  neutral: {
    wrapper: "bg-charja-mist text-charja-ink border-charja-edge",
    dot: "bg-charja-slate"
  },
  muted: {
    wrapper: "bg-charja-paper text-charja-slate border-charja-divider",
    dot: "bg-charja-edge"
  }
};

interface StatusIndicatorProps {
  label: string;
  tone?: StatusTone;
  pulse?: boolean;
  className?: string;
}

export function StatusIndicator({
  label,
  tone = "neutral",
  pulse = false,
  className
}: StatusIndicatorProps) {
  const style = toneStyles[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        style.wrapper,
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          style.dot,
          pulse && "animate-pulse"
        )}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
