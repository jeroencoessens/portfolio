"""The card deck built by scripts/extract_dataset.py, and what a player may see of it.

A card's coordinates and answer stay on the server. The browser gets an opaque id, the country,
and where the site sits inside the imagery tile at each zoom (a fraction of 256 px), so it can
centre the proxied tiles without ever knowing the location.
"""
from __future__ import annotations

import json
import math
from collections import defaultdict
from pathlib import Path

ZOOMS = (15, 16, 17, 18)
DEFAULT_ZOOM = 17

# Game answer -> label id in farm-mapping-api's taxonomy.yaml, so votes can travel back unchanged.
KINDS = ("poultry", "pigs", "cattle", "fish", "other", "unsure")
FARM_LABEL = {
    "poultry": "Farm: Poultry: Unspecified/Other",
    "pigs": "Farm: Pigs",
    "cattle": "Farm: Cattle",
    "fish": "Aquaculture",
    "other": "Farm: Other",
    "unsure": "Farm: Unknown",
    None: "Farm: Unknown",
}


def taxonomy_label(answer: str, kind: str | None) -> str:
    if answer == "farm":
        return FARM_LABEL[kind]
    return "NotFarm" if answer == "not_farm" else "Ambiguous"


KIND_NAMES = {
    "not_farm": "not a farm",
    "poultry": "chickens & other birds",
    "pigs": "pigs",
    "cattle": "cows",
    "fish": "fish & shrimp",
    "other": "other animals",
    "unsure": "not sure",
}

# The field guide's words, after the Atlas field guide (farm-mapping-web content/field-guide) and the
# label descriptions in taxonomy.yaml, shortened for a phone screen.
GUIDE_KINDS = [
    {
        "kind": "poultry",
        "title": "Poultry",
        "tips": [
            "Long, narrow sheds side by side, often 4 to 12 of them",
            "Every shed the same size and shape; some widen at one end",
            "Small feed silos at the end of the sheds (zoom in!)",
            "Usually no manure ponds",
        ],
    },
    {
        "kind": "pigs",
        "title": "Pigs",
        "tips": [
            "Sheds are often shorter and wider than poultry sheds",
            "Sheds of different sizes, one per stage of the pigs' lives",
            "Dark or brown manure ponds (lagoons) beside the sheds",
            "Round biogas domes are a strong sign",
        ],
    },
    {
        "kind": "cattle",
        "title": "Cows",
        "tips": [
            "Feedlots: open pens on bare dirt with long white shade roofs",
            "Dairies: large square barns, big silos and manure ponds",
            "You can often see the animals as dots in the pens",
        ],
    },
]
GUIDE_GENERAL = [
    "Farms are rural: fields around, few houses",
    "Where there is one farm there are often more: zoom out",
    "Feed silos and manure ponds are rare anywhere else",
]
LOOKALIKES = [
    {"group": "greenhouses", "title": "Greenhouses",
     "tip": "Bright white or glassy roofs in big blocks with no gaps between them, and no silos."},
    {"group": "solar", "title": "Solar parks",
     "tip": "Dark blue-grey panels in neat stripes: no roofs, no buildings."},
    {"group": "warehouses", "title": "Warehouses & garages",
     "tip": "Big boxy buildings by roads, with parking, lorries and loading docks; usually near a town."},
    {"group": "housing", "title": "Housing",
     "tip": "Rows of buildings with streets, gardens and cars between them."},
    {"group": "institutions", "title": "Schools & bases",
     "tip": "Sports fields and running tracks, or a fenced compound with buildings of mixed shapes."},
]


def flag(iso2: str) -> str:
    if len(iso2 or "") != 2:
        return "🏳️"
    return "".join(chr(0x1F1E6 + ord(c) - ord("A")) for c in iso2.upper())


def _merc(lat: float, lng: float, z: int):
    n = 2 ** z
    lat = max(min(lat, 85.05112878), -85.05112878)
    r = math.radians(lat)
    x = (lng + 180.0) / 360.0 * n
    y = (1.0 - math.log(math.tan(r) + 1.0 / math.cos(r)) / math.pi) / 2.0 * n
    return x, y


def center_tile(card: dict, z: int):
    x, y = _merc(card["lat"], card["lng"], z)
    return int(x), int(y)


def view(card: dict) -> dict:
    frac = {}
    for z in ZOOMS:
        x, y = _merc(card["lat"], card["lng"], z)
        frac[str(z)] = [round((x - int(x)) * 256, 1), round((y - int(y)) * 256, 1)]
    mpp17 = 156543.03392 * math.cos(math.radians(card["lat"])) / 2 ** 17
    return {"frac": frac, "mpp17": round(mpp17, 4), "z": DEFAULT_ZOOM, "zmin": ZOOMS[0], "zmax": ZOOMS[-1]}


class Deck:
    def __init__(self, data_dir: Path):
        path = data_dir / "cards.json"
        if not path.exists():
            raise SystemExit(f"{path} is missing: run  python3 scripts/extract_dataset.py  first")
        raw = json.loads(path.read_text())
        self.meta = raw["meta"]
        self.cards = {c["cid"]: c for c in raw["cards"]}
        self.pools = defaultdict(list)
        for c in raw["cards"]:
            self.pools[c["pool"]].append(c)
        self.patch_dir = data_dir / "patches"

    def get(self, cid: str) -> dict | None:
        return self.cards.get(cid)

    def pool(self, name: str) -> list[dict]:
        return self.pools.get(name, [])

    def public(self, card: dict, **extra) -> dict:
        out = {
            "cid": card["cid"],
            "country": card["country"],
            "flag": flag(card.get("iso2", "")),
            "view": view(card),
            "patch": bool(card.get("patch")),
        }
        out.update(extra)
        return out

    def guide(self) -> dict:
        examples = defaultdict(list)
        for c in self.pool("guide"):
            caption = c["truth"]["what"][0].upper() + c["truth"]["what"][1:] if c.get("truth") else ""
            examples[c["focus"]].append(self.public(c, caption=caption))
        return {
            "general": GUIDE_GENERAL,
            "kinds": [dict(k, examples=examples.get(k["kind"], [])) for k in GUIDE_KINDS],
            "lookalikes": [dict(l, examples=examples.get("lookalike:" + l["group"], [])) for l in LOOKALIKES],
        }
