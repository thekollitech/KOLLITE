import * as React from "react";
import { AlertCircle, Inbox, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ label = "Loading workspace..." }: { label?: string }) {
  return (
    <div
      className="liquid-glass-card flex flex-col items-center justify-center gap-3 rounded-glass p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-charja-edge border-t-charja-teal" />
      <p className="text-sm font-medium text-charja-slate">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="liquid-glass-card flex flex-col items-center justify-center gap-2 rounded-glass p-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-charja-mist text-charja-slate">
        <Inbox className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-1 text-sm font-semibold text-charja-navy">{title}</h3>
      <p className="max-w-sm text-xs text-charja-slate">{description}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="liquid-glass-card flex flex-col items-center justify-center gap-2 rounded-glass border-charja-navy/25 p-8 text-center"
      role="alert"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-charja-navy/10 text-charja-navy">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-1 text-sm font-semibold text-charja-navy">{title}</h3>
      <p className="max-w-sm text-xs text-charja-slate">{message}</p>
      {onRetry && (
        <Button variant="primary" size="sm" onClick={onRetry} className="mt-2">
          Retry
        </Button>
      )}
    </div>
  );
}

export function DisabledBanner({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-charja-divider bg-charja-mist/80 p-3.5 text-left">
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-charja-slate" aria-hidden="true" />
      <div>
        <p className="text-xs font-semibold text-charja-ink">{title}</p>
        <p className="mt-0.5 text-xs text-charja-slate">{description}</p>
      </div>
    </div>
  );
}
