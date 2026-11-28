"""Regions a round can stay inside: one country for now.

Farm or Not? has two editions. "local" plays the community's own country, which the platform passes
(?region=BR or BRA) or the player picks; "focus" always plays config.FOCUS_REGION. A country is
playable once the deck holds config.REGION_MIN_SITES of its play cards; the extraction's --regions
gives a country a deep deck.
"""
from __future__ import annotations

from collections import Counter

from . import config
from .cards import flag
from .errors import ApiError


_cache: dict = {}


def playable(deck) -> list[dict]:
    """Every playable country, the focus region first, then by size."""
    key = (id(deck), config.FOCUS_REGION, config.REGION_MIN_SITES)
    if key not in _cache:
        _cache[key] = _playable(deck)
    return _cache[key]


def _playable(deck) -> list[dict]:
    sizes = Counter(c["iso3"] for c in deck.cards.values() if c["pool"] in ("gold", "mystery") and c["focus"] != "mission")
    first = {}
    for c in deck.cards.values():
        first.setdefault(c["iso3"], c)
    out = [
        {"iso3": iso, "iso2": first[iso]["iso2"], "name": first[iso]["country"], "flag": flag(first[iso]["iso2"]),
         "sites": n, "focus": iso == config.FOCUS_REGION}
        for iso, n in sizes.items()
        if n >= config.REGION_MIN_SITES or iso == config.FOCUS_REGION
    ]
    out.sort(key=lambda r: (not r["focus"], -r["sites"]))
    return out


def find(deck, code: str | None) -> dict | None:
    """A playable region by ISO3 or ISO2 code, or None."""
    code = (code or "").strip().upper()
    return next((r for r in playable(deck) if code in (r["iso3"], r["iso2"])), None) if code else None


def for_round(deck, edition: str | None, code: str | None) -> dict | None:
    """The region a new round plays: the focus region, a playable country, or None for the world."""
    if edition == "focus":
        region = find(deck, config.FOCUS_REGION)
        if not region:
            raise ApiError(500, f"the focus region {config.FOCUS_REGION} has no sites in this deck")
        return region
    if code in (None, "", "world"):
        return None
    region = find(deck, code)
    if not region:
        raise ApiError(400, f"no playable region {code!r}")
    return region
