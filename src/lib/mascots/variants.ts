import { z } from "zod";

export const BEANS_VARIANTS = [
  { id: "original-teal", label: "Original Teal", swatch: "#0D9488", image: "/mascots/beans/original-teal.png" },
  { id: "emerald-green", label: "Emerald Green", swatch: "#10B981", image: "/mascots/beans/emerald-green.png" },
  { id: "ocean-blue", label: "Ocean Blue", swatch: "#2563EB", image: "/mascots/beans/ocean-blue.png" },
  { id: "royal-purple", label: "Royal Purple", swatch: "#7C3AED", image: "/mascots/beans/royal-purple.png" },
  { id: "amber-gold", label: "Amber Gold", swatch: "#F59E0B", image: "/mascots/beans/amber-gold.png" },
  { id: "rose-pink", label: "Rose Pink", swatch: "#EC4899", image: "/mascots/beans/rose-pink.png" },
  { id: "lavender", label: "Lavender", swatch: "#8B5CF6", image: "/mascots/beans/lavender.png" },
  { id: "midnight-graphite", label: "Midnight Graphite", swatch: "#334155", image: "/mascots/beans/midnight-graphite.png" }
] as const;

export const SPIRIT_VARIANTS = [
  { id: "aqua-cyan", label: "Aqua Cyan", swatch: "#06B6D4", image: "/mascots/spirit/aqua-cyan.png" },
  { id: "ocean-blue", label: "Ocean Blue", swatch: "#2563EB", image: "/mascots/spirit/ocean-blue.png" },
  { id: "royal-purple", label: "Royal Purple", swatch: "#7C3AED", image: "/mascots/spirit/royal-purple.png" },
  { id: "mint-teal", label: "Mint Teal", swatch: "#14B8A6", image: "/mascots/spirit/mint-teal.png" },
  { id: "rose-pink", label: "Rose Pink", swatch: "#EC4899", image: "/mascots/spirit/rose-pink.png" },
  { id: "golden-yellow", label: "Golden Yellow", swatch: "#FACC15", image: "/mascots/spirit/golden-yellow.png" }
] as const;

export type BeansVariantId = (typeof BEANS_VARIANTS)[number]["id"];
export type SpiritVariantId = (typeof SPIRIT_VARIANTS)[number]["id"];

export const DEFAULT_BEANS_VARIANT: BeansVariantId = "original-teal";
export const DEFAULT_SPIRIT_VARIANT: SpiritVariantId = "aqua-cyan";

export const BeansVariantSchema = z.enum([
  "original-teal",
  "emerald-green",
  "ocean-blue",
  "royal-purple",
  "amber-gold",
  "rose-pink",
  "lavender",
  "midnight-graphite"
]);

export const SpiritVariantSchema = z.enum([
  "aqua-cyan",
  "ocean-blue",
  "royal-purple",
  "mint-teal",
  "rose-pink",
  "golden-yellow"
]);

export function getBeansVariant(id?: string | null) {
  return BEANS_VARIANTS.find((v) => v.id === id) ?? BEANS_VARIANTS[0];
}

export function getSpiritVariant(id?: string | null) {
  return SPIRIT_VARIANTS.find((v) => v.id === id) ?? SPIRIT_VARIANTS[0];
}
