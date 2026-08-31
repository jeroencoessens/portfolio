import type { PointProps } from "../types";
import type { Filters } from "../store/useAppStore";

/** True if a point passes the active filter set. */
export function matchesFilters(p: PointProps, f: Filters): boolean {
  if (f.country !== "all" && p.country !== f.country) return false;
  if (f.tier !== "all" && p.tier !== f.tier) return false;
  if (f.cls !== "all" && String(p.pl) !== f.cls) return false;
  if (f.labeled === "labeled" && p.truth == null) return false;
  if (f.labeled === "unlabeled" && p.truth != null) return false;
  if (f.minScore > 0 && (p.score ?? 0) < f.minScore) return false;
  return true;
}

export const isDefault = (f: Filters): boolean =>
  f.country === "all" && f.tier === "all" && f.cls === "all" && f.labeled === "all" && f.minScore === 0;
