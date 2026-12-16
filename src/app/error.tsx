"use client";

import { ErrorState } from "@/components/ui/state-view";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Workspace error"
      message={error.message || "An unexpected error occurred while rendering this view."}
      onRetry={reset}
    />
  );
}
