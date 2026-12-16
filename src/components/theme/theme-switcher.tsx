"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggleButton({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
      title={isLight ? "Switch to Dark Theme" : "Switch to Light Theme"}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-full border border-charja-white/20 bg-charja-white/10 text-charja-white backdrop-blur-md transition-all duration-200 hover:bg-charja-white/20",
        className
      )}
    >
      {isLight ? (
        <Moon className="h-4 w-4 text-charja-navy" />
      ) : (
        <Sun className="h-4 w-4 text-charja-teal" />
      )}
    </button>
  );
}

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor }
];

export function ThemePreferenceControl({ className }: { className?: string }) {
  const { preference, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Theme preference"
      className={cn(
        "grid grid-cols-3 gap-1 rounded-[10px] border border-charja-white/15 bg-charja-white/5 p-1",
        className
      )}
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            aria-pressed={active}
            className={cn(
              "inline-flex items-center justify-center gap-1 rounded-[8px] px-2 py-1.5 text-[11px] font-medium transition-all duration-150",
              active
                ? "bg-charja-teal text-charja-white shadow-sm"
                : "text-charja-white/75 hover:bg-charja-white/10 hover:text-charja-white"
            )}
          >
            <Icon className="h-3 w-3" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
