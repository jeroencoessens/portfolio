import type { ClassDef, PointProps } from "../types";

type PointFeature = GeoJSON.Feature<GeoJSON.Point, PointProps>;

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function featuresToGeoJSON(features: PointFeature[]): string {
  return JSON.stringify({ type: "FeatureCollection", features });
}

// Property keys that already get a fixed, positional CSV column below --
// excluded from the generic passthrough so they aren't duplicated.
const CORE_KEYS = new Set([
  "id", "lat", "lng", "country", "pl", "score", "tier", "truth", "split", "source", "probs",
]);

/**
 * Column order: a fixed core, then every OTHER property present on any
 * feature, alphabetically. The extra columns are deliberately NOT an
 * allowlist -- any new property the backend starts sending (a new Rachel
 * provenance field, a new diagnostic flag) shows up here automatically,
 * with no code change. Mirrors export_dataset.py's write_csv(). See
 * docs/EXPERIMENTS_LOG.md 2026-07-21 -- this file used to hand-list columns
 * and quietly dropped original_label/standardized_label/final_label because
 * of it.
 */
export function featuresToCSV(features: PointFeature[], classes: ClassDef[]): string {
  const hasProbs = features.some((f) => Array.isArray(f.properties.probs));
  const extraKeys = new Set<string>();
  for (const f of features) {
    for (const k of Object.keys(f.properties)) {
      if (!CORE_KEYS.has(k)) extraKeys.add(k);
    }
  }
  const extraCols = Array.from(extraKeys).sort();
  const cols = [
    "id", "lat", "lng", "country", "predicted_label", "predicted_class",
    "predicted_score", "confidence_tier", "true_label", "split", "source",
    ...extraCols,
    ...(hasProbs ? classes.map((c) => `prob_${c.name}`) : []),
  ];
  const className = (i: number) => classes.find((c) => c.index === i)?.name ?? String(i);
  const esc = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(",")];
  for (const f of features) {
    const p = f.properties;
    const [lng, lat] = f.geometry.coordinates;
    const row: unknown[] = [
      p.id,
      lat,
      lng,
      p.country,
      p.pl,
      className(p.pl),
      p.score,
      p.tier,
      p.truth,
      p.split,
      p.source,
      ...extraCols.map((c) => p[c] ?? ""),
      ...(hasProbs ? (p.probs ?? classes.map(() => "")) : []),
    ];
    lines.push(row.map(esc).join(","));
  }
  return lines.join("\n");
}
