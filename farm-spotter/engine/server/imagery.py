"""The sharp imagery behind each card, fetched tile by tile on the browser's behalf.

The browser asks for /api/img/<card>/<z>/<dx>/<dy>: a tile offset from the one holding the site,
never an absolute tile, so it cannot read the site's position from its own requests, nor use the
endpoint to browse anywhere else (offsets are capped at 3 tiles, zooms at the card's range).
Nothing is stored on the server; the browser may keep tiles for a day.
"""
from __future__ import annotations

import urllib.error
import urllib.request

from . import config
from .errors import ApiError

USER_AGENT = "farm-spotter-prototype/0.1"


def fetch_tile(z: int, x: int, y: int) -> tuple[bytes, str]:
    url = config.TILE_URL.format(z=z, x=x, y=y)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            return r.read(), r.headers.get("Content-Type", "image/jpeg")
    except (urllib.error.URLError, TimeoutError) as e:
        raise ApiError(502, f"imagery unavailable ({e.__class__.__name__})")
