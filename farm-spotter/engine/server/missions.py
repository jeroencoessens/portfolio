"""Mission Map areas: this month's mission, the areas players pick to explore, their maps, the places
players looked at closely, and the farms players found there.

Two kinds of area share one game. Monthly missions (data/missions.json, written by the team) have
dates: the server plays the one whose dates hold today. Explore areas (data/explore.json, written by
scripts/extract_dataset.py) have none: players pick one from a list, grouped by world region.

The browser never gets a coordinate. An area's map is a frame of its own: pixels at zoom 18 counted
from the corner of the imagery tile that holds the area's north-west corner at the frame's lowest zoom.
Tiles are asked for by their place in that frame (/api/missions/<id>/tiles/<z>/<x>/<y>, capped to the
area), sites and pins travel as frame pixels, and only the server turns a pin back into a position.

Where players looked: the map reports the zoom-16 tiles a player looked at closely (zoom 16 or closer,
for a moment). That is how much of an area has been searched, and where players searched and pinned
nothing: absence data, which pins alone cannot give (scripts/export_votes.py → looked.csv).

A missed farm is a place several players pinned on their own: other players' pins are never shown,
and once MISSED_CONFIRM_PLAYERS different players pinned within MISSED_RADIUS_M of each other, the
place is recorded (for the team: scripts/export_votes.py → missed_farms.csv) and shows on the map.
"""
from __future__ import annotations

import json
import math
from collections import Counter
from datetime import date

from . import config
from .cards import _merc, flag
from .errors import ApiError
from .progress import POINTS, add_points
from .store import REAL

ZMAX = 18
FIT_PX = 400  # the frame's lowest zoom is the highest at which the whole area fits in this many pixels
MARGIN = 0.3  # the map shows this much around the area (a share of its size); web/games/mission keeps it too
LOOK_Z = 16  # "looked at closely": a tile of this zoom was on screen at this zoom or closer
LOOK_PX = 256 * 2 ** (ZMAX - LOOK_Z)  # … its size in frame pixels


def haversine_m(lat1, lng1, lat2, lng2) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2
    return 2 * 6371008.8 * math.asin(math.sqrt(a))


def _px(lat, lng, z):
    x, y = _merc(lat, lng, z)
    return x * 256, y * 256


def _unpx(px, py, z):
    n = 256 * 2 ** z
    lng = px / n * 360.0 - 180.0
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / n))))
    return lat, lng


class Area:
    def __init__(self, raw: dict, kind: str):
        self.kind = kind  # "month" | "explore"
        self.id = raw["id"]
        self.name = raw["name"]
        self.area = raw.get("area", "")
        self.iso3 = raw.get("iso3", "")
        self.region = raw.get("region", "")
        self.source = raw.get("source", "team")
        why = raw.get("why", [])
        self.why = [why] if isinstance(why, str) else list(why)
        self.start = date.fromisoformat(raw["start"]) if raw.get("start") else None
        self.end = date.fromisoformat(raw["end"]) if raw.get("end") else None
        self.west, self.south, self.east, self.north = raw["bbox"]
        self.zmin = next(z for z in range(15, 5, -1) if self._span(z) <= FIT_PX)
        ox, oy = _px(self.north, self.west, self.zmin)
        self.tile0 = (int(ox // 256), int(oy // 256))  # the frame's origin tile at zmin
        k = 2 ** (ZMAX - self.zmin)
        self.origin = (self.tile0[0] * 256 * k, self.tile0[1] * 256 * k)  # … in pixels at ZMAX
        nw, se = self.at(self.north, self.west), self.at(self.south, self.east)
        self.bounds = (nw, se)
        lat = (self.north + self.south) / 2
        self.mpp = 156543.03392 * math.cos(math.radians(lat)) / 2 ** ZMAX
        self._cards = None

    def _span(self, z):
        x0, y0 = _px(self.north, self.west, z)
        x1, y1 = _px(self.south, self.east, z)
        return max(x1 - x0, y1 - y0)

    def at(self, lat, lng) -> tuple[float, float]:
        """A position as frame pixels at ZMAX."""
        x, y = _px(lat, lng, ZMAX)
        return round(x - self.origin[0], 1), round(y - self.origin[1], 1)

    def position(self, x, y) -> tuple[float, float]:
        """Frame pixels back to (lat, lng)."""
        return _unpx(x + self.origin[0], y + self.origin[1], ZMAX)

    def inside(self, lat, lng) -> bool:
        return self.south <= lat <= self.north and self.west <= lng <= self.east

    def tile(self, z: int, tx: int, ty: int) -> tuple[int, int] | None:
        """The imagery tile at frame tile (tx, ty), or None beyond the area and MARGIN around it."""
        if not self.zmin <= z <= ZMAX:
            return None
        k = 2 ** (ZMAX - z) * 256  # frame pixels per tile at this zoom
        (x0, y0), (x1, y1) = self.bounds
        mx, my = (x1 - x0) * MARGIN, (y1 - y0) * MARGIN
        if not ((x0 - mx) // k <= tx <= (x1 + mx) // k and (y0 - my) // k <= ty <= (y1 + my) // k):
            return None
        m = 2 ** (z - self.zmin)
        return self.tile0[0] * m + tx, self.tile0[1] * m + ty

    def look_range(self) -> tuple[range, range]:
        """The zoom-16 frame tiles that cover the area (the unit of "looked at closely")."""
        (x0, y0), (x1, y1) = self.bounds
        return range(int(x0 // LOOK_PX), int(x1 // LOOK_PX) + 1), range(int(y0 // LOOK_PX), int(y1 // LOOK_PX) + 1)

    def look_box(self, tx, ty) -> tuple[float, float, float, float]:
        """A look tile as (south, west, north, east), for the team's export."""
        north, west = self.position(tx * LOOK_PX, ty * LOOK_PX)
        south, east = self.position((tx + 1) * LOOK_PX, (ty + 1) * LOOK_PX)
        return south, west, north, east

    def cards(self, deck) -> list[dict]:
        """Every deck site inside the area: the map's candidates."""
        if self._cards is None:
            self._cards = [c for c in deck.cards.values() if self.inside(c["lat"], c["lng"])]
        return self._cards

    def days_left(self, today: date) -> int | None:
        return (self.end - today).days + 1 if self.end else None

    def public(self, today: date, deck) -> dict:
        iso2 = next((c["iso2"] for c in self.cards(deck) if c.get("iso2")), "")
        if not iso2:  # an area with no sites yet (a density hotspot): any card from its country
            iso2 = next((c["iso2"] for c in deck.cards.values() if c["iso3"] == self.iso3 and c.get("iso2")), "")
        return {
            "id": self.id,
            "kind": self.kind,
            "name": self.name,
            "area": self.area,
            "iso3": self.iso3,
            "region": self.region,
            "flag": flag(iso2),
            "why": self.why,
            "start": self.start.isoformat() if self.start else None,
            "end": self.end.isoformat() if self.end else None,
            "days_left": self.days_left(today),
            "frame": {"zmin": self.zmin, "zmax": ZMAX, "bounds": self.bounds, "mpp": round(self.mpp, 4), "look_z": LOOK_Z},
        }


class Areas:
    """Every area: the monthly missions and the explore areas."""

    def __init__(self, missions_path, explore_path):
        months = json.loads(missions_path.read_text())["missions"] if missions_path.exists() else []
        explore = json.loads(explore_path.read_text())["areas"] if explore_path.exists() else []
        self.months = [Area(m, "month") for m in months]
        self.explore = [Area(a, "explore") for a in explore]
        self.by_id = {a.id: a for a in self.months + self.explore}

    def get(self, area_id: str) -> Area:
        if area_id not in self.by_id:
            raise ApiError(404, "no such area")
        return self.by_id[area_id]

    def current(self, today: date) -> Area | None:
        return next((m for m in self.months if m.start <= today <= m.end), None)

    def upcoming(self, today: date) -> Area | None:
        later = sorted((m for m in self.months if m.start > today), key=lambda m: m.start)
        return later[0] if later else None


def looked(db, area: Area) -> dict[tuple[int, int], int]:
    """Players (real ones) who looked closely at each zoom-16 tile of an area."""
    return {(r["tx"], r["ty"]): r["n"] for r in db.all(
        f"SELECT tx, ty, COUNT(DISTINCT player_id) n FROM looks WHERE area = ? AND {REAL} GROUP BY tx, ty", (area.id,))}


# ------------------------------------------------------------------------------------------------
# Missed farms: pins that several players placed on their own


def clusters(db, mission_id: str) -> list[dict]:
    """Real players' pins in an area, grouped: a pin joins the first group whose centre is within
    MISSED_RADIUS_M. A group with MISSED_CONFIRM_PLAYERS different players is a confirmed missed farm."""
    groups: list[dict] = []
    for p in db.all(f"SELECT id, player_id, lat, lng, kind, model_farm FROM pins WHERE mission = ? AND {REAL} ORDER BY id",
                    (mission_id,)):
        g = next((g for g in groups if haversine_m(g["lat"], g["lng"], p["lat"], p["lng"]) <= config.MISSED_RADIUS_M), None)
        if g is None:
            g = {"pins": [], "lat": p["lat"], "lng": p["lng"]}
            groups.append(g)
        g["pins"].append(p)
        g["lat"] = sum(q["lat"] for q in g["pins"]) / len(g["pins"])
        g["lng"] = sum(q["lng"] for q in g["pins"]) / len(g["pins"])
    for g in groups:
        g["players"] = len({p["player_id"] for p in g["pins"]})
        g["confirmed"] = g["players"] >= config.MISSED_CONFIRM_PLAYERS
        kinds = Counter(p["kind"] for p in g["pins"] if p["kind"] not in (None, "unsure"))
        g["kind"] = kinds.most_common(1)[0][0] if kinds else None
        checks = [p["model_farm"] for p in g["pins"] if p["model_farm"] is not None]
        g["model_farm"] = None if not checks else Counter(checks).most_common(1)[0][0]
    return groups


def group_of(groups: list[dict], pin_id: int) -> dict | None:
    return next((g for g in groups if any(p["id"] == pin_id for p in g["pins"])), None)


def claim_found(db, pid: str, ref: str | None = None) -> dict:
    """Pay the player's pins that are part of a confirmed missed farm (once each). `ref` is the round
    when the player's own pin just confirmed it; otherwise the payout belongs to the mission."""
    open_pins = db.all("SELECT id, mission FROM pins WHERE player_id = ? AND credited = 0", (pid,))
    paid = 0
    for mission_id in {p["mission"] for p in open_pins}:
        groups = clusters(db, mission_id)
        for p in open_pins:
            g = group_of(groups, p["id"]) if p["mission"] == mission_id else None
            if g and g["confirmed"]:
                with db.tx():
                    db.run("UPDATE pins SET credited = 1 WHERE id = ? AND credited = 0", (p["id"],))
                    add_points(db, pid, POINTS["missed_found"], "missed_found", ref or p["mission"], item=f"p{p['id']}f")
                paid += 1
    return {"count": paid, "points": paid * POINTS["missed_found"]}
