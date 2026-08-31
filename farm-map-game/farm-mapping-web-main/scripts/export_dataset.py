#!/usr/bin/env python3
"""Export a farm-detection prediction dataset into static web assets.

This is the *substitution mechanism* for the Global Farm Map website: point it at
any scored prediction set (or an existing prediction-map HTML) plus its metrics,
and it writes everything the React frontend needs into ``public/data/<id>/`` and
registers the release in ``public/data/registry.json``.

Two input modes (mutually exclusive):

  --parquet PATH    Canonical pipeline output (``scored_candidates.parquet``).
                    Requires geopandas/pandas/pyarrow. Use this for all future
                    datasets (world_v3, multiclass, ...).

  --from-html PATH  Bootstrap mode — extract the embedded GeoJSON out of an
                    existing ``training/visualize.py`` prediction map. Pure
                    stdlib, no geo deps. Used for world_v2, whose parquet is
                    not on local disk.

Example (world_v2, today)::

    python scripts/export_dataset.py \
        --from-html ../output/maps_world_v2/maps_world_v2.html \
        --metrics ../data/output/rachel_baseline/training_metrics.json \
        --id world_v2 --version "World v2" --date 2026-06-06 \
        --label-mode binary \
        --notes "Binary farm/not-farm ResNet-50 scored over 109 countries."

Example (a future multiclass run)::

    python scripts/export_dataset.py \
        --parquet ../data/output/world_v3_multiclass/scored_candidates.parquet \
        --metrics .../training_metrics.json \
        --per-country .../eval_metrics_per_country.json \
        --id world_v3 --version "World v3" --date 2026-06-21 --label-mode multiclass
"""

from __future__ import annotations

import argparse
import json
import math
from collections import Counter, defaultdict
from pathlib import Path

# --------------------------------------------------------------------------- #
# Class taxonomies — mirror training/visualize.py (MULTICLASS_* / PRED_COLORS).
# Kept here as a copy so this script has no dependency on the parent package.
# --------------------------------------------------------------------------- #
TAXONOMIES: dict[str, list[dict]] = {
    "binary": [
        {"index": 0, "name": "Not farm", "color": "#95a5a6"},
        {"index": 1, "name": "Farm", "color": "#2ecc71"},
    ],
    "three_class": [
        {"index": 0, "name": "Not farm", "color": "#95a5a6"},
        {"index": 1, "name": "Poultry", "color": "#e67e22"},
        {"index": 2, "name": "Other farm", "color": "#8e44ad"},
    ],
    "four_class": [
        {"index": 0, "name": "Not farm", "color": "#95a5a6"},
        {"index": 1, "name": "Poultry", "color": "#e67e22"},
        {"index": 2, "name": "Pigs", "color": "#3498db"},
        {"index": 3, "name": "Cattle", "color": "#27ae60"},
    ],
    "multiclass": [
        {"index": 0, "name": "Not farm", "color": "#95a5a6"},
        {"index": 1, "name": "Poultry: Meat", "color": "#e67e22"},
        {"index": 2, "name": "Poultry: Eggs", "color": "#f1c40f"},
        {"index": 3, "name": "Poultry: Unspecified", "color": "#e74c3c"},
        {"index": 4, "name": "Pigs", "color": "#3498db"},
        {"index": 5, "name": "Cattle", "color": "#27ae60"},
        {"index": 6, "name": "Other", "color": "#8e44ad"},
    ],
}

# Default model metrics path for the world_v2 release (rachel_baseline checkpoint).
DEFAULT_METRICS = "../data/output/rachel_baseline/training_metrics.json"

COORD_DP = 5      # ~1 m precision — plenty for a farm centroid
SCORE_DP = 4


# --------------------------------------------------------------------------- #
# Input loaders
# --------------------------------------------------------------------------- #
def _extract_balanced_json(text: str, start: int) -> tuple[str, int]:
    """Return the JSON object/array starting at ``text[start]`` (a ``{`` or ``[``)
    and the index just past it. String-aware so braces inside strings don't count.
    """
    open_ch = text[start]
    close_ch = "}" if open_ch == "{" else "]"
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(text)):
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return text[start : i + 1], i + 1
    raise ValueError("Unbalanced JSON object while parsing HTML")


def load_from_html(path: Path) -> list[dict]:
    """Extract all features from the ``L.geoJSON({...})`` blocks in a prediction map."""
    text = path.read_text(encoding="utf-8")
    needle = "L.geoJSON("
    features: list[dict] = []
    idx = 0
    while True:
        hit = text.find(needle, idx)
        if hit == -1:
            break
        brace = text.find("{", hit)
        raw, nxt = _extract_balanced_json(text, brace)
        fc = json.loads(raw)
        features.extend(fc.get("features", []))
        idx = nxt
    if not features:
        raise SystemExit(f"No GeoJSON features found in {path}")
    return features


def load_from_parquet(path: Path) -> list[dict]:
    """Read a scored_candidates parquet into GeoJSON-style feature dicts."""
    import geopandas as gpd  # lazy — only needed for parquet mode

    gdf = gpd.read_parquet(path)
    features: list[dict] = []
    for _, row in gdf.iterrows():
        props = {k: _py(v) for k, v in row.items() if k != "geometry"}
        if row.geometry is not None and not row.geometry.is_empty:
            coords = [row.geometry.x, row.geometry.y]
        else:
            coords = [props.get("lng"), props.get("lat")]
        features.append(
            {"type": "Feature", "geometry": {"type": "Point", "coordinates": coords}, "properties": props}
        )
    return features


def _py(v):
    """Coerce numpy / pandas scalars to plain JSON-friendly Python types."""
    if v is None:
        return None
    try:
        import numpy as np

        if isinstance(v, (np.integer,)):
            return int(v)
        if isinstance(v, (np.floating,)):
            f = float(v)
            return None if math.isnan(f) else f
        if isinstance(v, (np.bool_,)):
            return bool(v)
    except ImportError:
        pass
    if isinstance(v, float) and math.isnan(v):
        return None
    return v


# --------------------------------------------------------------------------- #
# Normalisation
# --------------------------------------------------------------------------- #
def _as_int(v):
    if v is None:
        return None
    try:
        return int(v)
    except (TypeError, ValueError):
        return None


def _round(v, dp):
    return round(float(v), dp) if isinstance(v, (int, float)) else None


# Keys every feature keeps even when null, so the property shape is stable for
# the frontend. `truth` in particular is meaningfully null (= unlabeled).
_CORE_PROP_KEYS = {"id", "country", "pl", "score", "tier", "truth", "split", "source"}

# Raw parquet columns that get an explicit, renamed/typed slot in `properties`
# below -- excluded from the generic passthrough so they aren't duplicated
# under their raw name too.
_EXPLICIT_RAW_COLS = {
    "candidate_id", "country", "predicted_label", "predicted_score",
    "confidence_tier", "true_label", "split", "source",
    "cnn_split_assigned", "if_split_assigned", "label_source",
    "visual_label", "viz_status", "eval_set", "random_sample",
}


def normalize(features: list[dict], n_classes: int) -> list[dict]:
    """Trim to a compact, stable property schema the frontend consumes.

    A handful of well-known columns get explicit, renamed/typed keys (id, pl,
    score, ...). Everything else on the source row is forwarded verbatim
    under its own name -- deliberately NOT an allowlist, so any new column
    upstream (a new Rachel provenance field, a new diagnostic column) reaches
    the site automatically with no code change here. See
    docs/EXPERIMENTS_LOG.md 2026-07-21 -- original_label/standardized_label/
    final_label went unpublished for months because every layer of this
    pipeline used to be a hand-maintained allowlist.
    """
    out = []
    prob_cols = {f"prob_class{i}" for i in range(n_classes)}
    for f in features:
        p = f.get("properties", {})
        coords = f["geometry"]["coordinates"]
        lng = _round(coords[0], COORD_DP)
        lat = _round(coords[1], COORD_DP)
        if lng is None or lat is None:
            continue
        truth = _as_int(p.get("true_label"))
        if truth == -1:
            truth = None
        probs = None
        if any(c in p for c in prob_cols):
            probs = [_round(p.get(f"prob_class{i}", 0.0) or 0.0, SCORE_DP) for i in range(n_classes)]

        props = {
            "id": p.get("candidate_id"),
            "country": p.get("country"),
            "pl": _as_int(p.get("predicted_label")),
            "score": _round(p.get("predicted_score"), SCORE_DP),
            "tier": p.get("confidence_tier"),
            "truth": truth,
            "split": p.get("split"),
            "source": p.get("source"),
            # Rachel's raw provenance/split columns -- kept verbatim so the
            # site is a full audit trail, not just the derived `split`.
            "cnn_split_assigned": p.get("cnn_split_assigned") or None,
            "if_split_assigned": p.get("if_split_assigned") or None,
            "label_source": p.get("label_source") or None,
            "visual_label": p.get("visual_label") or None,
            "viz_status": p.get("viz_status") or None,
            "eval_set": bool(p.get("eval_set")) if p.get("eval_set") is not None else None,
            "random_sample": bool(p.get("random_sample")) if p.get("random_sample") is not None else None,
        }
        if probs is not None:
            props["probs"] = probs

        # Generic passthrough: anything else on the row, verbatim.
        for k, v in p.items():
            if k in _EXPLICIT_RAW_COLS or k in prob_cols or k in props:
                continue
            props[k] = (v or None) if isinstance(v, str) else _py(v)

        # Drop null-valued OPTIONAL keys. On a full-world scoring pass most rows
        # are unlabeled, so ~14 provenance keys per point would serialise as
        # `"key":null` -- tens of MB of nothing. Readers already treat absent and
        # null identically (`p.truth == null` in filters.ts / DetailPanel.tsx
        # matches undefined too, and the CSV writers use `.get(c)`/`?? ""`).
        # _CORE_PROP_KEYS always survive so the shape stays predictable.
        props = {k: v for k, v in props.items() if v is not None or k in _CORE_PROP_KEYS}

        out.append(
            {
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [lng, lat]},
                "properties": props,
            }
        )
    return out


def dedup_features(features: list[dict]) -> list[dict]:
    """Keep one feature per candidate id (first occurrence).

    The patch store can hold more than one patch row per candidate (multiple
    extractions); for the map and the metrics a site should count once.
    Deduplicating removes the ~0.03 macro-F1 inflation the validity audit found
    on the labelled slices. Features without an id are kept as-is.
    """
    seen: set = set()
    out = []
    for f in features:
        fid = f["properties"].get("id")
        if fid is not None and fid in seen:
            continue
        if fid is not None:
            seen.add(fid)
        out.append(f)
    return out


def load_label_provenance(path: Path) -> dict:
    """Map cluster_id -> {every other column} from Rachel's master parquet.
    Point ``id`` == candidate_id == cluster_id, so this joins exactly.

    Forwards every column in the file except cluster_id (the join key) and
    geometry (can't survive JSON) -- deliberately not an allowlist, so a
    column Rachel adds to her master parquet reaches the site without a code
    change here. NaN/None become ``None``. The caller only uses this to
    backfill keys the primary scored_candidates.parquet pipeline doesn't
    already carry (see main()) -- as of 2026-07-21 that pipeline forwards
    every candidate column itself, so this is now mainly a safety net for
    older cached parquets."""
    import pandas as pd

    df = pd.read_parquet(path)
    cols = [c for c in df.columns if c not in ("cluster_id", "geometry")]
    prov: dict[str, dict] = {}
    for row in df.itertuples(index=False):
        cid = getattr(row, "cluster_id", None)
        if cid is None or (isinstance(cid, float) and math.isnan(cid)):
            continue
        rec = {}
        for c in cols:
            v = getattr(row, c, None)
            if v is None or (isinstance(v, float) and math.isnan(v)):
                rec[c] = None
            elif isinstance(v, (int, float, bool)):
                rec[c] = _py(v)
            else:
                rec[c] = str(v)
        prov[str(cid)] = rec
    return prov


def headline_from_metrics(m: dict) -> dict:
    """Flatten a compute_metrics() result into the flat release-headline schema."""
    if not m or m.get("n_labeled", 0) == 0:
        return {}
    macro = m.get("macro") or {}
    out = {
        "accuracy": m.get("accuracy"),
        "precision": macro.get("precision"),
        "recall": macro.get("recall"),
        "f1": macro.get("f1"),
    }
    for c, pc in (m.get("per_class") or {}).items():
        if pc.get("f1") is not None:
            out[f"f1_class{c}"] = pc["f1"]
    return out


# --------------------------------------------------------------------------- #
# Metrics
# --------------------------------------------------------------------------- #
def _prf(tp: int, fp: int, fn: int) -> dict:
    prec = tp / (tp + fp) if (tp + fp) else None
    rec = tp / (tp + fn) if (tp + fn) else None
    f1 = (2 * prec * rec / (prec + rec)) if (prec and rec) else None
    return {"precision": prec, "recall": rec, "f1": f1}


def compute_metrics(rows: list[dict], n_classes: int) -> dict:
    """Per-class precision/recall/F1 + accuracy + confusion matrix from labeled points."""
    labeled = [r for r in rows if r["truth"] is not None and r["pl"] is not None]
    if not labeled:
        return {"n_labeled": 0}
    cm = [[0] * n_classes for _ in range(n_classes)]
    correct = 0
    for r in labeled:
        t, pr = r["truth"], r["pl"]
        if 0 <= t < n_classes and 0 <= pr < n_classes:
            cm[t][pr] += 1
            if t == pr:
                correct += 1
    per_class = {}
    macro = {"precision": [], "recall": [], "f1": []}
    for c in range(n_classes):
        tp = cm[c][c]
        fp = sum(cm[t][c] for t in range(n_classes)) - tp
        fn = sum(cm[c][p] for p in range(n_classes)) - tp
        prf = _prf(tp, fp, fn)
        per_class[c] = {**prf, "support": sum(cm[c])}
        for k in macro:
            if prf[k] is not None:
                macro[k].append(prf[k])
    return {
        "n_labeled": len(labeled),
        "accuracy": correct / len(labeled),
        "macro": {k: (sum(v) / len(v) if v else None) for k, v in macro.items()},
        "per_class": per_class,
        "confusion": cm,
    }


# --------------------------------------------------------------------------- #
# Collapsed (farm vs not-farm) + per-split views
# --------------------------------------------------------------------------- #
# Splits worth reporting as evaluation slices, in display order. `eval` is the
# deployment-representative sample (training countries); `qual_eval` is Rachel's
# qualitative-evaluation pool spanning ~150 countries, scored but never trained
# on -- by far the broadest out-of-distribution measurement available;
# `generalization` is the held-out countries (BGD, NGA); `test` is the
# in-distribution held-out set. train/val/predict/unlabeled are excluded —
# they are not eval slices.
EVAL_SPLITS = ["eval", "qual_eval", "generalization", "test", "inspected"]

COLLAPSED_LABELS = ["Not farm", "Farm"]


def _collapse_row(r: dict) -> dict:
    """Map a row's predicted/true label to binary farm(1)/not-farm(0).

    Class 0 stays 0 (not-farm); any positive class (poultry, other farm, …)
    collapses to 1 (farm). Mirrors the docs' `isin([1, 2])` binary rollup.
    """
    def _c(v):
        return None if v is None else (1 if v >= 1 else 0)
    return {**r, "pl": _c(r["pl"]), "truth": _c(r["truth"])}


def farm_stats(rows: list[dict]) -> dict:
    """Binary farm-vs-not-farm stats. Farm (class 1) is the positive class."""
    m = compute_metrics([_collapse_row(r) for r in rows], 2)
    if m.get("n_labeled", 0) == 0:
        return {"n_labeled": 0}
    farm = (m.get("per_class") or {}).get(1, {})
    return {
        "n_labeled": m["n_labeled"],
        "accuracy": m["accuracy"],
        "precision": farm.get("precision"),
        "recall": farm.get("recall"),
        "f1": farm.get("f1"),
        "support": farm.get("support"),
        "confusion": m.get("confusion"),  # [[tn, fp], [fn, tp]]
    }


def _per_country(rows: list[dict], n_classes: int, collapse: bool) -> list[dict]:
    countries = defaultdict(list)
    for r in rows:
        countries[r["country"] or "Unknown"].append(r)
    out = []
    for country, crows in sorted(countries.items()):
        m = compute_metrics(crows, n_classes)
        row = {
            "country": country,
            "n": len(crows),
            "by_class": {str(k): v for k, v in Counter(r["pl"] for r in crows if r["pl"] is not None).items()},
            "n_labeled": m.get("n_labeled", 0),
            "accuracy": m.get("accuracy"),
            "f1": (m.get("macro") or {}).get("f1"),
            "precision": (m.get("macro") or {}).get("precision"),
            "recall": (m.get("macro") or {}).get("recall"),
        }
        if collapse:
            fb = farm_stats(crows)
            row["farm"] = {
                "accuracy": fb.get("accuracy"),
                "precision": fb.get("precision"),
                "recall": fb.get("recall"),
                "f1": fb.get("f1"),
                "n_labeled": fb.get("n_labeled", 0),
            }
        out.append(row)
    out.sort(key=lambda c: c["n"], reverse=True)
    return out


def build_by_split(rows: list[dict], n_classes: int, collapse: bool) -> dict:
    """Metrics broken out per split (eval / generalization / test / inspected).

    Each slice carries native macro metrics, the collapsed farm/not-farm view,
    and a per-country breakdown — so the frontend can show how the model does on
    the deployment-representative sample vs the out-of-distribution countries.
    """
    buckets = defaultdict(list)
    for r in rows:
        buckets[r.get("split") or "unknown"].append(r)
    out = {}
    for split in EVAL_SPLITS:
        srows = buckets.get(split)
        if not srows:
            continue
        n_labeled = sum(1 for r in srows if r["truth"] is not None and r["pl"] is not None)
        if n_labeled == 0:
            continue
        entry = {
            "n": len(srows),
            "n_labeled": n_labeled,
            "metrics": compute_metrics(srows, n_classes),
            "per_country": _per_country(srows, n_classes, collapse),
        }
        if collapse:
            entry["collapsed"] = farm_stats(srows)
        out[split] = entry
    return out


def build_summary(rows: list[dict], n_classes: int) -> dict:
    countries = defaultdict(list)
    for r in rows:
        countries[r["country"] or "Unknown"].append(r)

    by_class = Counter(r["pl"] for r in rows if r["pl"] is not None)
    by_tier = Counter(r["tier"] for r in rows if r["tier"])

    collapse = n_classes > 2
    per_country = _per_country(rows, n_classes, collapse)

    summary = {
        "n_points": len(rows),
        "n_countries": len(countries),
        "labeled_count": sum(1 for r in rows if r["truth"] is not None),
        "by_class": {str(k): v for k, v in by_class.items()},
        "by_confidence": dict(by_tier),
        "overall_metrics": compute_metrics(rows, n_classes),
        "per_country": per_country,
        "by_split": build_by_split(rows, n_classes, collapse),
    }
    if collapse:
        summary["collapsed_labels"] = COLLAPSED_LABELS
        summary["collapsed_overall"] = farm_stats(rows)
    return summary


# --------------------------------------------------------------------------- #
# Writers
# --------------------------------------------------------------------------- #
# Properties the map itself needs: rendering (pl/score/tier), filtering
# (country/tier/pl/truth/score -- see src/lib/filters.ts), the per-slice
# dashboards (split), and the detail panel (probs + the human-readable label
# provenance). Everything else is audit-trail data that belongs in the full
# CSV sidecar, not in a payload every visitor downloads and parses.
SLIM_GEOJSON_KEYS = {
    "id", "country", "pl", "score", "tier", "truth", "split", "source",
    "probs", "original_label", "final_label",
}


def slim_properties(rows: list[dict]) -> list[dict]:
    """Strip audit-trail properties from map features (see SLIM_GEOJSON_KEYS).

    A full-world scoring pass carries ~33 columns over ~134k points; as GeoJSON
    that is ~94 MB, because JSON repeats every key name on every point. Most of
    it is never rendered -- and several columns are pure duplicates of data the
    feature already carries (cluster_id == id, country_key == country
    lowercased, lat/lng == geometry.coordinates). The complete set still ships
    as points.csv.gz, which is ~4 MB because CSV writes each key once.
    """
    out = []
    for f in rows:
        out.append({
            **f,
            "properties": {k: v for k, v in f["properties"].items() if k in SLIM_GEOJSON_KEYS},
        })
    return out


def write_geojson(rows: list[dict], path: Path) -> None:
    fc = {"type": "FeatureCollection", "features": rows}
    with path.open("w", encoding="utf-8") as fh:
        json.dump(fc, fh, separators=(",", ":"))


def write_csv_gz(rows: list[dict], path: Path, n_classes: int) -> None:
    """Gzipped twin of the full CSV -- this is the committed/served artifact for
    the complete column set (the plain .csv stays a local preview)."""
    import gzip
    import shutil
    import tempfile

    with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        write_csv(rows, tmp_path, n_classes)
        with tmp_path.open("rb") as src, gzip.open(path, "wb", compresslevel=9) as dst:
            shutil.copyfileobj(src, dst)
    finally:
        tmp_path.unlink(missing_ok=True)


def write_csv(rows: list[dict], path: Path, n_classes: int) -> None:
    """Write the download CSV. Core columns are fixed/positional; every other
    property present on ANY row is appended alphabetically -- deliberately
    not an allowlist, so a newly-added upstream column (a new Rachel
    provenance field, a new diagnostic flag) is picked up automatically with
    no code change here. See docs/EXPERIMENTS_LOG.md 2026-07-21."""
    import csv

    has_probs = any("probs" in r["properties"] for r in rows)
    core = ["id", "lat", "lng", "country", "predicted_label", "predicted_score",
            "confidence_tier", "true_label", "split", "source"]
    core_keys = {"id", "lat", "lng", "country", "pl", "score", "tier", "truth", "split", "source", "probs"}
    extra_keys: set = set()
    for r in rows:
        extra_keys.update(r["properties"].keys())
    extra_cols = sorted(extra_keys - core_keys)

    cols = core + extra_cols
    if has_probs:
        cols += [f"prob_class{i}" for i in range(n_classes)]
    with path.open("w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(cols)
        for r in rows:
            p = r["properties"]
            lng, lat = r["geometry"]["coordinates"]
            base = [p["id"], lat, lng, p["country"], p["pl"], p["score"], p["tier"], p["truth"], p["split"], p["source"]]
            base += [p.get(c) for c in extra_cols]
            if has_probs:
                base += p.get("probs") or [None] * n_classes
            w.writerow(base)


def update_registry(registry_path: Path, entry: dict) -> None:
    items = []
    if registry_path.exists():
        items = json.loads(registry_path.read_text()).get("datasets", [])
    items = [d for d in items if d["id"] != entry["id"]]
    items.append(entry)
    items.sort(key=lambda d: d.get("date", ""), reverse=True)
    registry_path.write_text(json.dumps({"datasets": items}, indent=2))


# --------------------------------------------------------------------------- #
# Main
# --------------------------------------------------------------------------- #
def infer_label_mode(raw: list[dict]) -> str:
    """Cheaply scan raw features for the largest class index seen."""
    mx = 0
    for f in raw:
        p = f.get("properties", {})
        for v in (_as_int(p.get("predicted_label")), _as_int(p.get("true_label"))):
            if isinstance(v, int):
                mx = max(mx, v)
    if mx <= 1:
        return "binary"
    if mx <= 2:
        return "three_class"
    return "multiclass"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    src = ap.add_mutually_exclusive_group(required=True)
    src.add_argument("--parquet", type=Path, help="Path to scored_candidates.parquet")
    src.add_argument("--from-html", type=Path, help="Path to an existing prediction_map.html")
    ap.add_argument("--metrics", type=Path, default=Path(DEFAULT_METRICS), help="training_metrics.json (release headline)")
    ap.add_argument("--per-country", type=Path, help="eval_metrics_per_country.json (optional)")
    ap.add_argument("--id", required=True, help="Dataset id / folder slug, e.g. world_v2")
    ap.add_argument("--version", required=True, help="Display name, e.g. 'World v2'")
    ap.add_argument("--date", required=True, help="Release date YYYY-MM-DD")
    ap.add_argument("--label-mode", choices=list(TAXONOMIES), help="binary|three_class|multiclass (else inferred)")
    ap.add_argument("--model", default="ResNet-50 (Sentinel-2, 10 m)", help="Model description")
    ap.add_argument("--notes", default="", help="Changelog / release notes")
    ap.add_argument("--out", type=Path, default=Path(__file__).resolve().parent.parent / "public" / "data",
                    help="Output data root (default: ../public/data)")
    ap.add_argument("--no-dedup", action="store_true",
                    help="Keep every patch row (default: dedup to one point per candidate id)")
    ap.add_argument("--labels-parquet", type=Path,
                    help="Rachel's master parquet; forwards original_label/"
                         "standardized_label/final_label joined on cluster_id.")
    ap.add_argument("--slim-geojson", action="store_true",
                     help="Keep only map-rendered properties in points.geojson "
                          "(SLIM_GEOJSON_KEYS). The complete column set still ships in "
                          "points.csv.gz. Use for large full-world releases, where the "
                          "audit-trail columns would otherwise dominate the payload the "
                          "browser must download and parse.")
    ap.add_argument("--config", type=Path,
                     help="Path to the run's archived config.yaml (training/run_pipeline.py "
                          "snapshots one per run under runs/{stem}/pipeline/{run}/config.yaml). "
                          "Copied verbatim into the release dir so the site can show exactly how "
                          "the published model was trained.")
    ap.add_argument("--patch-imagery-hash",
                    help="imagery_config_hash the run's patches were extracted under "
                         "(training.config.imagery_config_hash for the run's config). "
                         "Written to meta.json so the frontend can build "
                         "_patches/{id}_{hash}.jpg preview URLs -- keeping the hash in "
                         "the filename means a future imagery-config change 404s instead "
                         "of silently serving a stale preview.")
    args = ap.parse_args()

    print(f"[export] loading {'HTML' if args.from_html else 'parquet'} ...")
    raw = load_from_html(args.from_html) if args.from_html else load_from_parquet(args.parquet)
    print(f"[export] {len(raw):,} raw features")

    # Determine taxonomy, then normalise once into compact GeoJSON features.
    label_mode = args.label_mode or infer_label_mode(raw)
    classes = TAXONOMIES[label_mode]
    n_classes = len(classes)
    flat = normalize(raw, n_classes)
    if not args.no_dedup:
        before = len(flat)
        flat = dedup_features(flat)
        if before != len(flat):
            print(f"[export] deduped {before:,} -> {len(flat):,} features (one per candidate id)")

    # Backfill from Rachel's master parquet (join on cluster_id == point id)
    # any column the primary scored_candidates.parquet pipeline doesn't
    # already carry for this point. Never overwrites -- the primary pipeline
    # (rachel_to_candidates.py -> inference.py -> normalize() above) is the
    # authoritative, correctly-typed source when it has a value.
    if args.labels_parquet and args.labels_parquet.exists():
        prov = load_label_provenance(args.labels_parquet)
        n_enriched = 0
        for f in flat:
            rec = prov.get(f["properties"].get("id"))
            if not rec:
                continue
            added = False
            for k, v in rec.items():
                if f["properties"].get(k) is None:
                    f["properties"][k] = v
                    added = added or v is not None
            if added:
                n_enriched += 1
        print(f"[export] backfilled provenance for {n_enriched:,} points "
              f"from {args.labels_parquet.name}")

    prop_rows = [f["properties"] for f in flat]
    print(f"[export] label_mode={label_mode} ({n_classes} classes)")

    out_dir: Path = args.out / args.id
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1) points.geojson (map layer) -- optionally without the audit-trail
    #    columns, which the map never renders and which dominate the byte size
    #    on a full-world release.
    map_features = slim_properties(flat) if args.slim_geojson else flat
    write_geojson(map_features, out_dir / "points.geojson")
    # 2) full column set: points.csv is a local preview (gitignored); the .gz
    #    twin is what gets committed and linked as the complete download.
    write_csv(flat, out_dir / "points.csv", n_classes)
    write_csv_gz(flat, out_dir / "points.csv.gz", n_classes)
    # 3) summary.json (dashboard)
    summary = build_summary(prop_rows, n_classes)
    (out_dir / "summary.json").write_text(json.dumps(summary, separators=(",", ":")))

    # 4) headline metrics + per-country override.
    # Prefer the deduplicated `eval` slice (deployment-representative) computed
    # from the points themselves, so the headline is honest and internally
    # consistent with the per-split breakdown. Fall back to the --metrics JSON
    # (e.g. HTML-mode releases with no split column).
    eval_slice = (summary.get("by_split") or {}).get("eval")
    if eval_slice:
        headline = headline_from_metrics(eval_slice["metrics"])
        headline_source = "eval slice (deduplicated points)"
    elif args.metrics and args.metrics.exists():
        headline = json.loads(args.metrics.read_text())
        headline_source = args.metrics.name
    else:
        headline = {}
        headline_source = None
    per_country_override = None
    if args.per_country and args.per_country.exists():
        per_country_override = json.loads(args.per_country.read_text())

    meta = {
        "id": args.id,
        "version": args.version,
        "date": args.date,
        "label_mode": label_mode,
        "classes": classes,
        "model": args.model,
        "notes": args.notes,
        "n_points": summary["n_points"],
        "n_countries": summary["n_countries"],
        "labeled_count": summary["labeled_count"],
        "headline_metrics": headline,
        "headline_source": headline_source,
        "per_country_metrics": per_country_override,
        "source_kind": "html" if args.from_html else "parquet",
        "generated_from": str((args.from_html or args.parquet).name),
        "patch_imagery_hash": args.patch_imagery_hash,
        "data": {
            "points": "points.geojson",
            "format": "geojson",
            # Complete column set (every upstream column, all rows). Present
            # regardless of --slim-geojson; it is the only place the full audit
            # trail lives when the map payload has been slimmed.
            "full_csv": "points.csv.gz",
            "geojson_is_slim": bool(args.slim_geojson),
        },
    }
    (out_dir / "meta.json").write_text(json.dumps(meta, indent=2))

    if args.config and args.config.exists():
        (out_dir / "config.yaml").write_text(args.config.read_text())
        print(f"[export] archived config from {args.config}")

    # 5) registry
    update_registry(
        args.out / "registry.json",
        {
            "id": args.id,
            "version": args.version,
            "date": args.date,
            "label_mode": label_mode,
            "n_points": summary["n_points"],
            "n_countries": summary["n_countries"],
            "headline": {k: headline.get(k) for k in ("accuracy", "precision", "recall", "f1")},
            "dir": args.id,
        },
    )

    gj = out_dir / "points.geojson"
    print(f"[export] wrote {out_dir}/ (points.geojson {gj.stat().st_size/1e6:.1f} MB, "
          f"{summary['n_points']:,} pts, {summary['n_countries']} countries)")
    print(f"[export] updated {args.out / 'registry.json'}")


if __name__ == "__main__":
    main()
