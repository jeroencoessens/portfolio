"""The game server without the server: the same routes and rules, called from worker.js.

server/ is an unmodified copy of farm-mapping-games/server (tools/build_farm_spotter.py copies it).
Instead of http.server handing requests to the routes, the worker calls dispatch() with the method,
path and JSON body the page's api() was given, and gets back [status, data] as JSON.

Hand-written; the build script never touches this file.
"""
from __future__ import annotations

import json
import sys
import traceback
from urllib.parse import parse_qs, unquote, urlsplit

sys.path.insert(0, "/app")

from server import app, config, demo  # noqa: E402  (config reads the environment the worker set)
from server.errors import ApiError  # noqa: E402

CTX = app.Ctx()
# A single page owns the database at a time and the worker copies it to IndexedDB after each write:
# a plain rollback journal keeps everything in the one file.
CTX.db.conn.execute("PRAGMA journal_mode=DELETE")
if config.DEMO:
    demo.seed(CTX.db, config.DEFAULT_COMMUNITIES)


def dispatch(method: str, url: str, body: str | None) -> str:
    parts = urlsplit(url)
    path = unquote(parts.path)
    for m, rx, fn in app.ROUTES:
        match = rx.match(path)
        if m != method or not match:
            continue
        try:
            data = json.loads(body) if body else ({} if method == "POST" else None)
            if method == "POST" and not isinstance(data, dict):
                raise ApiError(400, "body must be a JSON object")
            out = fn(CTX, match.groupdict(), parse_qs(parts.query), data)
        except ApiError as e:
            return json.dumps([e.status, {"error": e.message}])
        except Exception:
            traceback.print_exc()
            return json.dumps([500, {"error": "server error"}])
        if isinstance(out, app.Raw):  # imagery: the page loads it straight from the tile server (client.js)
            return json.dumps([404, {"error": "imagery is not served by the engine"}])
        return json.dumps([200, out], ensure_ascii=False)
    return json.dumps([404, {"error": "not found"}])


def geo() -> str:
    """What client.js needs to build image URLs itself: where each card is and each area's frame.

    The real server keeps these to itself (the browser only ever sees opaque ids). This test copy is
    built from an Atlas release that is already public in this repository, so the page may know them.
    """
    areas = {}
    for a in CTX.missions.by_id.values():
        areas[a.id] = {"zmin": a.zmin, "tile0": list(a.tile0), "bounds": [list(p) for p in a.bounds]}
    return json.dumps({
        "tile_url": config.TILE_URL,
        "cards": {cid: [c["lat"], c["lng"]] for cid, c in CTX.deck.cards.items()},
        "areas": areas,
    })
