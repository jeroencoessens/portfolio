#!/usr/bin/env python3
"""Build GeoSpotter's list of factory farms (data/geospotter-farms/farms.json).

Source: the Animal Farming Atlas release already published in this repository
(farm-map-game/farm-mapping-web-main/public/data/), so nothing new becomes public.

What goes in:
  - only the verified sites (their final label says "Farm: …": from official registers and permits, farm-transparency
    lists or a look at the satellite image), never a model prediction on its own;
  - only a position (4 decimals, about 10 m) and a type letter. The source's notes can hold the name of
    a farm or a company: those stay out, because the game doesn't point at businesses by name;
  - no site whose notes say it is disused, closed, or used to be a farm.

Format (read by GeoSpotter/js/core/farms.js and the Unity app's Core/Rescue/Farms.cs): farms are grouped by
whole degree, "lat_lng" rounded down, as flat triplets [lat, lng, type, …], where lat and lng are the
rest of the degree in 1/10 000. The type letters are the keys of CONFIG.FARMS.TYPES in GeoSpotter/js/config.js.

  python3 tools/build_geospotter_farms.py
  python3 tools/build_geospotter_farms.py --release world_v10_fourclass_r4_c_s44

Standard library only, Python 3.9+.
"""
from __future__ import annotations

import argparse
import csv
import gzip
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / "farm-map-game" / "farm-mapping-web-main" / "public" / "data"
OUT = ROOT / "data" / "geospotter-farms"
RELEASE = "world_v10_fourclass_r4_c_s44"
SCALE = 10_000

TYPES = {
    "Farm: Poultry: Eggs": "e",
    "Farm: Poultry: Meat Chickens": "c",
    "Farm: Poultry: Unspecified/Other": "p",
    "Farm: Pigs": "s",
    "Farm: Cattle": "b",
}  # every other "Farm: …" label (unknown, mixed, pigs or poultry, other) is "u"
GONE = re.compile(r"\b(disused|abandoned|closed|demolished|former|inactive|defunct)\b", re.I)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--release", default=RELEASE)
    args = ap.parse_args()

    cells: dict[str, dict[tuple[int, int], str]] = defaultdict(dict)
    count, skipped = Counter(), 0
    with gzip.open(ATLAS / args.release / "points.csv.gz", "rt", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            if not row["final_label"].startswith("Farm"):
                continue
            if GONE.search(row["notes"] or ""):
                skipped += 1
                continue
            lat, lng = round(float(row["lat"]) * SCALE), round(float(row["lng"]) * SCALE)
            cy, cx = math.floor(lat / SCALE), math.floor(lng / SCALE)
            kind = TYPES.get(row["final_label"], "u")
            cells[f"{cy}_{cx}"][(lat - cy * SCALE, lng - cx * SCALE)] = kind  # one farm per position
            count[kind] += 1

    packed = {key: [v for (y, x), kind in sorted(cells[key].items()) for v in (y, x, kind)] for key in sorted(cells)}
    n = sum(len(v) // 3 for v in packed.values())
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "farms.json").write_text(json.dumps({"release": args.release, "count": n, "cells": packed}, separators=(",", ":")) + "\n")
    size = (OUT / "farms.json").stat().st_size / 1024
    print(f"{n:,} farms in {len(packed):,} degree cells, {size:.0f} KB; {skipped} disused or closed left out")
    print("by type:", dict(count.most_common()))


if __name__ == "__main__":
    main()
