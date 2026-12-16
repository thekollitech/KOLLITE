export const CHARJA_PALETTE = {
  navy: "#0F294A",
  teal: "#0D9488",
  white: "#FFFFFF",
  paper: "#F8FAFC",
  mist: "#F1F5F9",
  divider: "#E2E8F0",
  edge: "#CBD5E1",
  ink: "#1E293B",
  slate: "#475569"
} as const;

export const CHARJA_SURFACES = {
  appCanvas: "bg-charja-paper text-charja-ink",
  glassPanel:
    "bg-charja-white/75 backdrop-blur-md border border-charja-edge/80 shadow-glass",
  glassCard:
    "bg-charja-white/80 backdrop-blur-sm border border-charja-divider shadow-glass-sm",
  glassMuted:
    "bg-charja-mist/80 backdrop-blur-sm border border-charja-divider"
} as const;
