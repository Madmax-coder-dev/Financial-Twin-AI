export const theme = {
  surface: "#09090B",
  onSurface: "#FAFAFA",
  surfaceSecondary: "#18181B",
  onSurfaceSecondary: "#A1A1AA",
  surfaceTertiary: "#27272A",
  onSurfaceTertiary: "#D4D4D8",
  brand: "#059669",
  brandPrimary: "#10B981",
  onBrandPrimary: "#022C22",
  brandSecondary: "#34D399",
  brandTertiary: "rgba(16, 185, 129, 0.15)",
  onBrandTertiary: "#10B981",
  success: "#10B981",
  warning: "#F59E0B",
  error: "#EF4444",
  info: "#E4E4E7",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.15)",
  divider: "rgba(255, 255, 255, 0.06)",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, "2xl": 32, "3xl": 48 } as const;
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;

export const font = {
  display: "System",
  text: "System",
};

export function formatINR(value: number, compact = true): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (compact) {
    if (abs >= 1_00_00_000) return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
    if (abs >= 1_00_000) return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
    if (abs >= 1_000) return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}
