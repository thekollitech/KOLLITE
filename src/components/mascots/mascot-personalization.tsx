"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { BeansMascot, SpiritMascot, useMascots } from "@/components/mascots/mascot-provider";
import { ThemePreferenceControl } from "@/components/theme/theme-switcher";
import { GlassCard } from "@/components/ui/glass-panel";
import {
  BEANS_VARIANTS,
  DEFAULT_BEANS_VARIANT,
  DEFAULT_SPIRIT_VARIANT,
  SPIRIT_VARIANTS,
  getBeansVariant,
  getSpiritVariant
} from "@/lib/mascots/variants";
import { cn } from "@/lib/utils";

export function MascotPersonalizationPanel() {
  const { beansVariant, spiritVariant, setBeansVariant, setSpiritVariant } = useMascots();
  const activeBeans = getBeansVariant(beansVariant);
  const activeSpirit = getSpiritVariant(spiritVariant);

  return (
    <div className="space-y-5">
      <GlassCard className="rounded-[18px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-charja-navy">Theme Preference</p>
            <p className="mt-0.5 text-xs text-charja-slate">
              Choose Light, Dark, or System appearance for KOLLITE.
            </p>
          </div>
          <div className="w-60 rounded-[12px] bg-charja-navy p-1">
            <ThemePreferenceControl />
          </div>
        </div>
      </GlassCard>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Beans Customization */}
        <GlassCard className="rounded-[20px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-charja-navy">Beans Customization</h2>
              <p className="text-xs text-charja-slate">Your Intelligent Companion (8 variants)</p>
            </div>
            <button
              type="button"
              onClick={() => setBeansVariant(DEFAULT_BEANS_VARIANT)}
              className="inline-flex items-center gap-1 rounded-[10px] border border-charja-divider bg-charja-paper px-2.5 py-1 text-[11px] font-medium text-charja-ink hover:bg-charja-mist"
            >
              <RotateCcw className="h-3 w-3" />
              Reset to Default
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4 rounded-[16px] border border-charja-divider bg-charja-paper/80 p-4">
            <BeansMascot size={88} className="h-22 w-22 shrink-0 object-contain" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-charja-teal">
                Selected Variant
              </p>
              <p className="mt-0.5 text-sm font-semibold text-charja-navy">{activeBeans.label}</p>
              <p className="mt-1 text-xs text-charja-slate">
                Reflected across Beans, Agents, and Memory screens.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {BEANS_VARIANTS.map((v) => {
              const selected = v.id === beansVariant;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setBeansVariant(v.id)}
                  aria-pressed={selected}
                  className={cn(
                    "flex flex-col items-center rounded-[14px] border p-2.5 text-center transition-all",
                    selected
                      ? "border-charja-teal bg-charja-teal/10 ring-2 ring-charja-teal/40"
                      : "border-charja-divider bg-charja-white hover:border-charja-teal/50"
                  )}
                >
                  <img
                    src={v.image}
                    alt={v.label}
                    width={48}
                    height={48}
                    className="h-12 w-12 object-contain"
                  />
                  <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-charja-ink">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: v.swatch }}
                    />
                    <span className="truncate">{v.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </GlassCard>

        {/* Spirit Customization */}
        <GlassCard className="rounded-[20px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-charja-navy">Spirit Customization</h2>
              <p className="text-xs text-charja-slate">Your Digital Operator (6 variants)</p>
            </div>
            <button
              type="button"
              onClick={() => setSpiritVariant(DEFAULT_SPIRIT_VARIANT)}
              className="inline-flex items-center gap-1 rounded-[10px] border border-charja-divider bg-charja-paper px-2.5 py-1 text-[11px] font-medium text-charja-ink hover:bg-charja-mist"
            >
              <RotateCcw className="h-3 w-3" />
              Reset to Default
            </button>
          </div>

          <div className="mt-4 flex items-center gap-4 rounded-[16px] border border-charja-divider bg-charja-paper/80 p-4">
            <SpiritMascot size={88} className="h-22 w-22 shrink-0 object-contain" />
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-charja-teal">
                Selected Variant
              </p>
              <p className="mt-0.5 text-sm font-semibold text-charja-navy">{activeSpirit.label}</p>
              <p className="mt-1 text-xs text-charja-slate">
                Reflected on the persistent companion and Spirit Computer view.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {SPIRIT_VARIANTS.map((v) => {
              const selected = v.id === spiritVariant;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSpiritVariant(v.id)}
                  aria-pressed={selected}
                  className={cn(
                    "flex flex-col items-center rounded-[14px] border p-2.5 text-center transition-all",
                    selected
                      ? "border-charja-teal bg-charja-teal/10 ring-2 ring-charja-teal/40"
                      : "border-charja-divider bg-charja-white hover:border-charja-teal/50"
                  )}
                >
                  <img
                    src={v.image}
                    alt={v.label}
                    width={48}
                    height={48}
                    className="h-12 w-12 object-contain"
                  />
                  <span className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-charja-ink">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: v.swatch }}
                    />
                    <span className="truncate">{v.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
