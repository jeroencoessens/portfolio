#!/usr/bin/env python3
"""Extract South-East Asia farm predictions from the farm-mapping-web-main
reference dataset into a small, self-contained GeoJSON + meta.json pair for
the asia-farms mini-game.

Source: farm-map-game/farm-mapping-web-main/public/data/<dataset>/points.geojson
(the dataset that ships as registry.datasets[0], i.e. the frontend's default).

Usage (run from the repo, no third-party deps required):
    python3 scripts/extract_data.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DATASET_DIR = ROOT.parent / "farm-mapping-web-main" / "public" / "data" / "world_v10_fourclass_v9"
OUT_DIR = ROOT / "data"

# South-East Asia countries as they appear in the source dataset (mix of
# full names for "training" countries and ISO3 codes for "inference" ones).
SEA_COUNTRIES = {
    "Thailand": "Thailand",
    "IDN": "Indonesia",
    "VNM": "Vietnam",
    "MYS": "Malaysia",
    "PHL": "Philippines",
    "MMR": "Myanmar",
    "LAO": "Laos",
    "BRN": "Brunei",
    "SGP": "Singapore",
    "TLS": "Timor-Leste",
}


def main():
    with open(SOURCE_DATASET_DIR / "points.geojson") as f:
        src = json.load(f)
    with open(SOURCE_DATASET_DIR / "meta.json") as f:
        src_meta = json.load(f)

    features = []
    counts = {}
    for feat in src["features"]:
        props = feat["properties"]
        country_code = props.get("country")
        country_name = SEA_COUNTRIES.get(country_code)
        if not country_name:
            continue
        counts[country_name] = counts.get(country_name, 0) + 1
        features.append({
            "type": "Feature",
            "geometry": feat["geometry"],
            "properties": {
                "id": props.get("id"),
                "country": country_name,
                "pl": props.get("pl"),
                "score": props.get("score"),
                "tier": props.get("tier"),
                "final_label": props.get("final_label"),
                "original_label": props.get("original_label"),
                "split": props.get("split"),
            },
        })

    OUT_DIR.mkdir(exist_ok=True)
    with open(OUT_DIR / "asia_farms.geojson", "w") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f)

    meta = {
        "source_dataset": src_meta["id"],
        "source_version": src_meta["version"],
        "source_date": src_meta["date"],
        "classes": src_meta["classes"],
        "n_points": len(features),
        "countries": counts,
    }
    with open(OUT_DIR / "meta.json", "w") as f:
        json.dump(meta, f, indent=2)

    print(f"Wrote {len(features)} points across {len(counts)} countries to {OUT_DIR}")
    for name, n in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {name}: {n}")


if __name__ == "__main__":
    main()
