import * as React from "react";
import { cn } from "@/lib/utils";

interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function GlassPanel({
  className,
  interactive = false,
  children,
  ...props
}: GlassSurfaceProps) {
  return (
    <div
      className={cn(
        "liquid-glass-panel rounded-glass-lg",
        interactive && "transition-all duration-200 hover:shadow-glass-hover hover:border-charja-edge",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function GlassCard({
  className,
  interactive = false,
  children,
  ...props
}: GlassSurfaceProps) {
  return (
    <div
      className={cn(
        "liquid-glass-card rounded-glass p-5",
        interactive && "transition-all duration-200 hover:shadow-glass-hover hover:border-charja-edge",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
