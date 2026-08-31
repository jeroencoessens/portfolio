export type LabelMode = "binary" | "three_class" | "four_class" | "multiclass";

export interface ClassDef {
  index: number;
  name: string;
  color: string;
}

export interface RegistryEntry {
  id: string;
  version: string;
  date: string;
  label_mode: LabelMode;
  n_points: number;
  n_countries: number;
  headline: { accuracy?: number; precision?: number; recall?: number; f1?: number };
  dir: string;
}

export interface Registry {
  datasets: RegistryEntry[];
}

export interface PerClassMetric {
  precision: number | null;
  recall: number | null;
  f1: number | null;
  support: number;
}

export interface Metrics {
  n_labeled: number;
  accuracy?: number;
  macro?: { precision: number | null; recall: number | null; f1: number | null };
  per_class?: Record<string, PerClassMetric>;
  confusion?: number[][];
}

/** Collapsed farm-vs-not-farm stats. Farm (class 1) is the positive class. */
export interface FarmStats {
  n_labeled: number;
  accuracy?: number | null;
  precision?: number | null;
  recall?: number | null;
  f1?: number | null;
  support?: number;
  confusion?: number[][]; // [[tn, fp], [fn, tp]]
}

export interface CountryRow {
  country: string;
  n: number;
  by_class: Record<string, number>;
  n_labeled: number;
  accuracy: number | null;
  f1: number | null;
  precision: number | null;
  recall: number | null;
  /** Collapsed farm-vs-not-farm metrics for this country (three_class+ only). */
  farm?: {
    accuracy: number | null;
    precision: number | null;
    recall: number | null;
    f1: number | null;
    n_labeled: number;
  };
}

/** One evaluation slice (eval / generalization / test / inspected). */
export interface SplitBlock {
  n: number;
  n_labeled: number;
  metrics: Metrics;
  collapsed?: FarmStats;
  per_country: CountryRow[];
}

export interface Summary {
  n_points: number;
  n_countries: number;
  labeled_count: number;
  by_class: Record<string, number>;
  by_confidence: Record<string, number>;
  overall_metrics: Metrics;
  per_country: CountryRow[];
  /** Per-slice breakdown, keyed by split name. Present on v9+ releases. */
  by_split?: Record<string, SplitBlock>;
  collapsed_labels?: string[];
  collapsed_overall?: FarmStats;
}

export interface Meta {
  id: string;
  version: string;
  date: string;
  label_mode: LabelMode;
  classes: ClassDef[];
  model: string;
  notes: string;
  n_points: number;
  n_countries: number;
  labeled_count: number;
  headline_metrics: Record<string, number>;
  headline_source?: string | null;
  per_country_metrics: unknown;
  source_kind: string;
  generated_from: string;
  /** imagery_config_hash the run's patches were extracted under -- lets the
   * frontend build a model-input-patch preview URL for each point. Absent on
   * releases exported before this was tracked, or where previews were never
   * generated; the panel simply omits the preview in that case. */
  patch_imagery_hash?: string | null;
  data: {
    points: string;
    format: string;
    /** Gzipped CSV with every source column for every row. On releases where
     * geojson_is_slim is true this is the only copy of the full column set. */
    full_csv?: string;
    geojson_is_slim?: boolean;
  };
}

/** Compact per-point properties emitted by export_dataset.py. */
export interface PointProps {
  id: string;
  country: string;
  pl: number; // predicted label
  score: number; // predicted score (max-class softmax)
  tier: string; // confidence tier
  truth: number | null; // ground-truth label (null if unlabeled)
  split: string;
  source: string;
  probs?: number[]; // per-class probabilities (multiclass only)
  // Rachel's original label provenance (present on v9+ releases; null where unlabeled).
  original_label?: string | null;
  standardized_label?: string | null;
  final_label?: string | null;
  // Rachel's v10 explicit split columns, forwarded verbatim (cnn_split_assigned mirrors
  // `split` above exactly; if_split_assigned is the Isolation Forest model's own split
  // and can differ). Null outside the 7 countries Rachel's rebuild covers.
  cnn_split_assigned?: string | null;
  if_split_assigned?: string | null;
  label_source?: string | null;
  visual_label?: string | null;
  viz_status?: string | null;
  eval_set?: boolean | null;
  random_sample?: boolean | null;
  // The backend forwards every upstream column, not just the ones listed
  // above (see export_dataset.py normalize() / docs/EXPERIMENTS_LOG.md
  // 2026-07-21) -- this index signature lets code read a field that isn't
  // one of the known ones yet without an unsafe cast.
  [key: string]: unknown;
}

export interface SelectedPoint {
  props: PointProps;
  lng: number;
  lat: number;
}
