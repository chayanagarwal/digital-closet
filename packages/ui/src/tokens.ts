/** Single source of design values (docs/DESIGN-SYSTEM.md). Nothing else may hard-code these. */
export const colors = {
  accent: "#8E2B45",
  accentSoft: "#F3D9DF",
  bg: "#F6EFEC",
  card: "rgba(255,255,255,0.85)",
  cardSolid: "#FFFFFF",
  ink: "#2A1F22",
  inkMuted: "#6F5F63",
  line: "#E6DCDA",
  onAccent: "#FFFFFF",
  success: "#3C7A5A",
  warn: "#C98A1B",
  error: "#B3261E",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { chip: 12, card: 20, pill: 999 } as const;

export const fontSizes = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28 } as const;
/** Font family names as registered by expo-font in apps/mobile/src/app/_layout.tsx. */
export const fonts = {
  display: "Fraunces_600SemiBold",
  displayItalic: "Fraunces_400Regular_Italic",
  ui: "Inter_400Regular",
  uiMedium: "Inter_500Medium",
  uiSemiBold: "Inter_600SemiBold",
} as const;

export const motion = {
  spring: { stiffness: 220, damping: 24 },
  durationFast: 150,
  durationBase: 250,
} as const;

export const tokens = { colors, spacing, radius, fontSizes, fonts, motion } as const;
export type Tokens = typeof tokens;
