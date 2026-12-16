import { GlassCard } from "@/components/ui/glass-panel";
import { StatusIndicator } from "@/components/ui/status-badge";

const SWATCHES = [
  { name: "Brand navy", hex: "#0F294A", cls: "bg-charja-navy" },
  { name: "Brand teal", hex: "#0D9488", cls: "bg-charja-teal" },
  { name: "White", hex: "#FFFFFF", cls: "bg-charja-white" },
  { name: "Paper", hex: "#F8FAFC", cls: "bg-charja-paper" },
  { name: "Mist", hex: "#F1F5F9", cls: "bg-charja-mist" },
  { name: "Divider", hex: "#E2E8F0", cls: "bg-charja-divider" },
  { name: "Edge", hex: "#CBD5E1", cls: "bg-charja-edge" },
  { name: "Ink", hex: "#1E293B", cls: "bg-charja-ink" },
  { name: "Slate", hex: "#475569", cls: "bg-charja-slate" }
];

export function DesignSystemView() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kollite-label text-charja-white/70">DESIGN SYSTEM / KOLLITE BY THEKOLLI TECH</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-charja-white">Liquid Glass</h1>
          <p className="mt-1 text-sm text-charja-white/75">
            Source colors, surface treatments, type and states used across the KOLLITE concept.
          </p>
        </div>
        <span className="rounded-[10px] bg-charja-navy px-3.5 py-2 text-xs font-semibold text-charja-white">
          DESIGN REFERENCE
        </span>
      </div>

      <GlassCard className="rounded-glass p-6">
        <h2 className="text-[20px] font-semibold text-charja-navy">Blueprint palette</h2>
        <p className="mt-0.5 text-xs text-charja-slate">
          Only sampled blueprint colors and transparency-derived variations are used.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {SWATCHES.map((s) => (
            <div key={s.name}>
              <div className={`h-11 rounded-[12px] border border-charja-divider ${s.cls}`} />
              <p className="mt-1.5 text-xs font-medium text-charja-navy">{s.name}</p>
              <p className="text-[11px] text-charja-slate">{s.hex}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="kollite-hero-gradient rounded-glass-lg p-6 text-charja-white lg:col-span-8">
          <p className="kollite-label text-charja-white/75">MATERIAL STUDY / DISPERSION 0</p>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="kollite-label text-charja-white/75">01 / NATIVE GLASS</p>
              <h3 className="mt-1.5 text-2xl font-bold">Floating chrome</h3>
              <p className="mt-1.5 text-sm text-charja-white/85">
                Refractive edges and a translucent surface.
              </p>
            </div>
            <div>
              <p className="kollite-label text-charja-white/75">02 / FROSTED GLASS</p>
              <h3 className="mt-1.5 text-2xl font-bold">Content surfaces</h3>
              <p className="mt-1.5 text-sm text-charja-white/85">
                Soft backdrop blur with higher text contrast.
              </p>
            </div>
          </div>
        </div>

        <GlassCard className="rounded-glass p-6 lg:col-span-4">
          <h2 className="text-[20px] font-semibold text-charja-navy">Inter type scale</h2>
          <p className="mt-0.5 text-xs text-charja-slate">
            Optical hierarchy across the workspace
          </p>
          <div className="mt-5 space-y-2.5">
            <p className="text-4xl font-bold tracking-tight text-charja-navy">Display 47</p>
            <p className="text-[22px] font-semibold text-charja-navy">Panel title / 22</p>
            <p className="text-[15px] text-charja-ink">Body / 15</p>
            <p className="kollite-label text-charja-slate">LABEL / 10 + TRACKING</p>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="rounded-glass p-6">
        <h2 className="text-[20px] font-semibold text-charja-navy">Controls and states</h2>
        <p className="mt-0.5 text-xs text-charja-slate">
          Navy for primary actions, teal for selected or active states, and plain language for
          status.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="rounded-[10px] bg-charja-navy px-4 py-2 text-xs font-semibold text-charja-white">
            Primary action →
          </span>
          <span className="rounded-[10px] border border-charja-divider bg-charja-paper px-4 py-2 text-xs font-medium text-charja-ink">
            Secondary action
          </span>
          <StatusIndicator label="In progress" tone="teal" />
          <StatusIndicator label="Needs approval" tone="teal" />
          <StatusIndicator label="Completed" tone="neutral" />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-charja-divider pt-3 text-xs text-charja-slate">
          <span>Spacing: 8 / 12 / 16 / 20 / 24 / 32</span>
          <span>Radii: 10 for controls · 20 for cards · 26–28 for floating chrome and hero</span>
        </div>
      </GlassCard>
    </div>
  );
}
