"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Cpu, Minimize2, Sparkles } from "lucide-react";
import { SpiritMascot, useMascots } from "@/components/mascots/mascot-provider";
import { getSpiritVariant } from "@/lib/mascots/variants";
import { cn } from "@/lib/utils";

export type SpiritCompanionState = "idle" | "thinking" | "active" | "waiting" | "paused";

const STATE_LABELS: Record<SpiritCompanionState, string> = {
  idle: "Idle",
  thinking: "Thinking",
  active: "Active",
  waiting: "Waiting for user",
  paused: "Paused"
};

export function SpiritCompanion() {
  const pathname = usePathname();
  const { spiritVariant } = useMascots();
  const variant = getSpiritVariant(spiritVariant);

  const [minimized, setMinimized] = React.useState(false);
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [state, setState] = React.useState<SpiritCompanionState>("idle");

  React.useEffect(() => {
    setState(pathname.startsWith("/computer") ? "waiting" : "idle");
  }, [pathname]);

  if (pathname === "/login" || pathname.startsWith("/auth/")) {
    return null;
  }

  return (
    <div className="fixed bottom-24 right-4 z-30 sm:right-6">
      <AnimatePresence>
        {panelOpen && !minimized && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            className="liquid-glass-dark mb-3 w-64 rounded-[20px] p-3.5 text-charja-white"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <SpiritMascot size={36} className="h-9 w-9 object-contain" />
                <div>
                  <p className="text-xs font-semibold text-charja-white">Spirit</p>
                  <p className="text-[11px] text-charja-white/65">
                    {variant.label} · {STATE_LABELS[state]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPanelOpen(false);
                  setMinimized(true);
                }}
                title="Minimize Spirit"
                aria-label="Minimize Spirit"
                className="rounded-[10px] p-1.5 text-charja-white/65 hover:bg-charja-white/10 hover:text-charja-white"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-charja-white/75">
              Spirit is ready to assist with supervised computer tasks. Sessions start only when you
              explicitly launch them.
            </p>

            <div className="mt-3 flex items-center gap-2">
              <Link
                href="/computer"
                onClick={() => setPanelOpen(false)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-charja-teal px-3 py-1.5 text-xs font-medium text-white shadow-[0_6px_16px_rgba(13,148,136,0.35)] transition hover:bg-charja-teal/90"
              >
                <Cpu className="h-3.5 w-3.5" />
                Open Spirit
              </Link>
              <Link
                href="/control?tab=Appearance"
                onClick={() => setPanelOpen(false)}
                className="inline-flex items-center justify-center rounded-[12px] border border-charja-white/20 bg-charja-white/10 px-2.5 py-1.5 text-[11px] font-medium text-charja-white hover:bg-charja-white/15"
                title="Customize Spirit Color"
              >
                <Sparkles className="h-3.5 w-3.5 text-charja-teal" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {minimized ? (
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Restore Spirit companion"
          title="Restore Spirit"
          className="liquid-glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-charja-white transition hover:scale-105"
        >
          <SpiritMascot size={20} className="h-5 w-5 object-contain" />
          <span>Spirit</span>
        </button>
      ) : (
        <motion.button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          aria-label={`Spirit companion (${STATE_LABELS[state]})`}
          title={`Spirit · ${STATE_LABELS[state]}`}
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          className={cn(
            "liquid-glass-dark group relative flex h-14 w-14 items-center justify-center rounded-full p-2 transition-shadow",
            panelOpen && "ring-2 ring-charja-teal"
          )}
        >
          <SpiritMascot size={40} className="h-10 w-10 object-contain drop-shadow-sm" />
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-charja-navy",
              state === "active"
                ? "bg-emerald-400"
                : state === "waiting"
                ? "bg-amber-400"
                : state === "paused"
                ? "bg-slate-400"
                : "bg-charja-teal"
            )}
          />
        </motion.button>
      )}
    </div>
  );
}
