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
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DATASET_DIR = ROOT.parent / "farm-mapping-web-main" / "public" / "data" / "world_v10_fourclass_v9"
OUT_DIR = ROOT.parent.parent / "data" / "asia-farms"  # the portfolio's shared data folder (data/README.md)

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

EARTH_RADIUS_KM = 6371.0


def haversine_km(lng1, lat1, lng2, lat2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def nearest_neighbor_distances(points, cell_deg=0.1):
    """For each (lng, lat) in points, find the distance in km to the closest
    *other* point in the list. Grid-bucketed brute force (no scipy/sklearn
    dependency): expands the search ring until a candidate is found, then
    checks one extra ring to be safe against cell-edge effects."""
    grid = {}
    for i, (lng, lat) in enumerate(points):
        key = (math.floor(lng / cell_deg), math.floor(lat / cell_deg))
        grid.setdefault(key, []).append(i)

    results = [None] * len(points)
    for i, (lng, lat) in enumerate(points):
        gx, gy = math.floor(lng / cell_deg), math.floor(lat / cell_deg)
        best = None
        ring = 0
        found_ring = None
        while True:
            cells = (
                [(gx + dx, gy + dy) for dx in range(-ring, ring + 1) for dy in range(-ring, ring + 1)]
                if ring == 0
                else [
                    (gx + dx, gy + dy)
                    for dx in range(-ring, ring + 1)
                    for dy in range(-ring, ring + 1)
                    if max(abs(dx), abs(dy)) == ring
                ]
            )
            for cell in cells:
                for j in grid.get(cell, ()):
                    if j == i:
                        continue
                    d = haversine_km(lng, lat, points[j][0], points[j][1])
                    if best is None or d < best:
                        best = d
            if best is not None and found_ring is None:
                found_ring = ring
            # Once found, expand one extra ring so a closer point just across
            # a cell boundary isn't missed, then stop.
            if found_ring is not None and ring >= found_ring + 1:
                break
            if ring > 360 / cell_deg:  # safety net, should never trigger
                break
            ring += 1
        results[i] = best
    return results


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

    # Nearest-neighbor distance, for the "cluster density" slider. Computed
    # only among actual farm predictions (pl != 0) -- "Not farm" points don't
    # participate and are left without a nn_dist_km (the UI never filters them
    # on distance).
    farm_indices = [i for i, f in enumerate(features) if f["properties"]["pl"] != 0]
    farm_points = [features[i]["geometry"]["coordinates"] for i in farm_indices]
    distances = nearest_neighbor_distances(farm_points)
    for idx, dist in zip(farm_indices, distances):
        features[idx]["properties"]["nn_dist_km"] = round(dist, 3) if dist is not None else None

    OUT_DIR.mkdir(exist_ok=True)
    with open(OUT_DIR / "asia_farms.geojson", "w") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f)

    farm_dists = sorted(d for d in distances if d is not None)

    def pct(p):
        if not farm_dists:
            return None
        idx = min(len(farm_dists) - 1, int(p * len(farm_dists)))
        return round(farm_dists[idx], 3)

    meta = {
        "source_dataset": src_meta["id"],
        "source_version": src_meta["version"],
        "source_date": src_meta["date"],
        "classes": src_meta["classes"],
        "n_points": len(features),
        "countries": counts,
        "nn_dist_km_range": {
            "min": farm_dists[0] if farm_dists else None,
            "p50": pct(0.5),
            "p90": pct(0.9),
            "p99": pct(0.99),
            "max": farm_dists[-1] if farm_dists else None,
        },
    }
    with open(OUT_DIR / "meta.json", "w") as f:
        json.dump(meta, f, indent=2)

    print(f"Wrote {len(features)} points across {len(counts)} countries to {OUT_DIR}")
    for name, n in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {name}: {n}")
    print(f"Nearest-neighbor distance (km) among {len(farm_dists)} farm points: {meta['nn_dist_km_range']}")


if __name__ == "__main__":
    main()
