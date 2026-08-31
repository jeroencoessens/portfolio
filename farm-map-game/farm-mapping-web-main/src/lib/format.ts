export const num = (x: number | null | undefined): string =>
  x == null ? "—" : x.toLocaleString("en-US");

export const pct = (x: number | null | undefined, dp = 1): string =>
  x == null ? "—" : `${(x * 100).toFixed(dp)}%`;

export const fixed = (x: number | null | undefined, dp = 3): string =>
  x == null ? "—" : x.toFixed(dp);

/** Google Maps satellite deep-link — mirrors training/visualize.py. */
export const googleMapsLink = (lat: number, lng: number): string =>
  `https://www.google.com/maps/@${lat},${lng},500m/data=!3m1!1e3`;

export const TIER_ORDER = ["high", "medium", "low", "very_low"] as const;

export const TIER_LABEL: Record<string, string> = {
  high: "High (≥0.90)",
  medium: "Medium (≥0.70)",
  low: "Low (≥0.40)",
  very_low: "Very low (<0.40)",
};

export const TIER_COLOR: Record<string, string> = {
  high: "#1f5d33",
  medium: "#2f8f4e",
  low: "#e0a32e",
  very_low: "#c0392b",
};

export const prettyDate = (iso: string): string => {
  // iso = YYYY-MM-DD
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
};
