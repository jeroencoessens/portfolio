"""The HTTP server: the JSON API under /api/, everything else as static files from web/.

Standard library only (http.server, sqlite3, urllib), so `python3 -m server` runs anywhere with
Python 3.9+. The handlers are thin; the rules live in server/games/ and server/progress.py.

Identity is a prototype's: the browser sends its player id with every call and the server believes
it. A platform integration replaces that with a signed id (docs/GAME_IDEAS.md).
"""
from __future__ import annotations

import json
import mimetypes
from datetime import date
import re
import sys
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

from . import access, config, demo, imagery, missions, progress, regions, review
from .cards import ZOOMS, Deck, center_tile
from .errors import ApiError
from .games import GAMES
from .stats import stats
from .store import Store, now, today

for ext, ctype in ((".js", "text/javascript"), (".mjs", "text/javascript"), (".css", "text/css"),
                   (".json", "application/json"), (".webp", "image/webp"), (".svg", "image/svg+xml"),
                   (".md", "text/markdown")):
    mimetypes.add_type(ctype, ext)

PLAYER_ID = re.compile(r"^[A-Za-z0-9_-]{6,64}$")


class Raw:
    def __init__(self, data: bytes, ctype: str, cache: str = "no-cache"):
        self.data, self.ctype, self.cache = data, ctype, cache


class Ctx:
    def __init__(self):
        self.db = Store(config.DB_PATH)
        self.deck = Deck(config.DATA_DIR)
        self.registry = json.loads((config.WEB_DIR / "games" / "registry.json").read_text())
        self.missions = missions.Areas(config.MISSIONS_PATH, config.EXPLORE_PATH)


# ------------------------------------------------------------------------------------------------
# Helpers


def _player(ctx, pid) -> dict:
    if not isinstance(pid, str) or not PLAYER_ID.match(pid):
        raise ApiError(400, "player_id missing or malformed")
    player = progress.get_player(ctx.db, pid)
    if not player:
        raise ApiError(404, "unknown player: create it with POST /api/players")
    return player


def _game(name):
    if name not in GAMES:
        raise ApiError(404, f"no game {name!r}")
    return GAMES[name]


def _text(value, field, lo, hi) -> str:
    value = " ".join(str(value or "").split())
    if not lo <= len(value) <= hi:
        raise ApiError(400, f"{field} must be {lo} to {hi} characters")
    return value


def _q(query, key, default=None):
    return query.get(key, [default])[0]


def _dev(ctx, b) -> dict:
    """Developer access: the body carries dev_key (the page's ?dev=). Returns the player, marked as a tester."""
    if not access.dev_allowed((b or {}).get("dev_key")):
        raise ApiError(403, "developer access is off")
    player = _player(ctx, b.get("player_id"))
    progress.mark_tester(ctx.db, player["id"])
    return progress.get_player(ctx.db, player["id"])


# ------------------------------------------------------------------------------------------------
# Handlers: (ctx, path params, query, json body) -> dict | list | Raw


def h_health(ctx, p, q, b):
    return {"ok": True, "cards": len(ctx.deck.cards), "release": ctx.deck.meta.get("release")}


def h_config(ctx, p, q, b):
    m = ctx.deck.meta
    return {
        "attribution": config.TILE_ATTRIBUTION,
        "round_size": config.ROUND_SIZE,
        "release": {"id": m.get("release"), "version": m.get("version"), "date": m.get("release_date"), "model": m.get("model")},
        "patch": m.get("patch"),
        "demo": config.DEMO,
    }


def h_games(ctx, p, q, b):
    """The registry, with the focus region ({focus}) and this month's mission ({mission}) filled in."""
    focus = regions.find(ctx.deck, config.FOCUS_REGION)
    mission = ctx.missions.current(date.fromisoformat(today()))
    names = {"{focus}": focus["name"] if focus else config.FOCUS_REGION,
             "{mission}": f"{mission.name}, {mission.area.split(',')[0]}" if mission else "no mission right now"}

    def fill(v):
        for key, name in names.items():
            v = v.replace(key, name) if isinstance(v, str) else v
        return v

    return [{k: fill(v) for k, v in g.items()} for g in ctx.registry]


def h_regions(ctx, p, q, b):
    """Where a round can stay: the focus region and every playable country."""
    playable = regions.playable(ctx.deck)
    return {"focus": next((r for r in playable if r["focus"]), None), "regions": playable}


def h_model(ctx, p, q, b):
    """The model players are helping: its version, the next one, and the votes collected for it."""
    real = "JOIN players p ON p.id = v.player_id WHERE p.is_demo = 0"
    return {
        **review.model_info(ctx.deck.meta),
        "votes": ctx.db.value(f"SELECT COUNT(*) FROM votes v {real}", (), 0),
        "flagged": len(review.queue(ctx.db, ctx.deck)),
        "players": ctx.db.value(f"SELECT COUNT(DISTINCT v.player_id) FROM votes v {real}", (), 0),
    }


def h_communities(ctx, p, q, b):
    counts = {r["community"]: r["n"] for r in ctx.db.all("SELECT community, COUNT(*) n FROM players GROUP BY community")}
    names = list(dict.fromkeys(config.DEFAULT_COMMUNITIES + sorted(counts)))
    return [{"name": n, "players": counts.get(n, 0)} for n in names]


def h_player_upsert(ctx, p, q, b):
    pid = (b or {}).get("player_id")
    if not isinstance(pid, str) or not PLAYER_ID.match(pid) or pid.startswith("demo-"):
        raise ApiError(400, "player_id must be 6 to 64 letters, digits, - or _")
    name = _text(b.get("name"), "name", 1, 24)
    community = _text(b.get("community"), "community", 1, 40)
    progress.upsert_player(ctx.db, pid, name, community)
    confirmations = progress.claim_confirmations(ctx.db, pid)
    confirmations["missed"] = missions.claim_found(ctx.db, pid)
    return {"player": progress.profile(ctx.db, ctx.deck, pid), "confirmations": confirmations}


def h_player(ctx, p, q, b):
    out = progress.profile(ctx.db, ctx.deck, p["pid"])
    if not out:
        raise ApiError(404, "unknown player")
    return out


def h_leaderboard(ctx, p, q, b):
    period = _q(q, "period", "day")
    if period not in ("day", "week", "all"):
        raise ApiError(400, "period must be day, week or all")
    community = _q(q, "community") or None
    return progress.leaderboard(ctx.db, period, community, _q(q, "player"), limit=int(_q(q, "limit", "10")))


def h_guide(ctx, p, q, b):
    return ctx.deck.guide()


def h_stats(ctx, p, q, b):
    return stats(ctx.db, ctx.deck)


def h_round_new(ctx, p, q, b):
    game = _game(p["game"])
    player = _player(ctx, (b or {}).get("player_id"))
    size = int(b.get("size") or config.ROUND_SIZE)
    return game.new_round(ctx, player, max(3, min(size, 40)), b)


def h_round_action(ctx, p, q, b):
    """votes, finish, undo (developer access), and whatever else a game offers in a round (ACTIONS)."""
    game = _game(p["game"])
    action = p["action"]
    fn = {"votes": game.vote, "finish": game.finish, "undo": getattr(game, "undo", None),
          **getattr(game, "ACTIONS", {})}.get(action)
    if fn is None:
        raise ApiError(404, f"{p['game']} has no {action}")
    player = _dev(ctx, b) if action == "undo" else _player(ctx, (b or {}).get("player_id"))
    return fn(ctx, player, p["rid"], b)


def h_game_state(ctx, p, q, b):
    """A game's own start-screen state, for games that have one (the mission's progress)."""
    game = _game(p["game"])
    if not hasattr(game, "state"):
        raise ApiError(404, f"{p['game']} has no state")
    return game.state(ctx, _player(ctx, _q(q, "player")), q)


def h_dev_session(ctx, p, q, b):
    player = _dev(ctx, b)
    return {"ok": True, "tester": player["is_demo"] == 2}


def h_dev_peek(ctx, p, q, b):
    """What the model predicted for a site (and our record, if any), before the developer answers."""
    _dev(ctx, b)
    card = ctx.deck.get(b.get("cid"))
    if not card:
        raise ApiError(404, "unknown site")
    m, t = card["model"], card.get("truth")
    return {
        "pool": card["pool"],
        "focus": card["focus"],
        "model": {"is_farm": m["cls"] != 0, "kind": m["kind"], "conf": m["conf"], "p": m["p"],
                  "priority": review.priority(card)},
        "record": {"is_farm": t["cls"] != 0, "kind": t["kind"], "what": t["what"]} if t else None,
    }


def h_flag(ctx, p, q, b):
    player = _player(ctx, (b or {}).get("player_id"))
    card = ctx.deck.get(b.get("cid"))
    if not card:
        raise ApiError(404, "unknown site")
    note = " ".join(str(b.get("note") or "").split())[:500]
    ctx.db.run(
        "INSERT INTO flags (player_id, cid, src, note, created_at) VALUES (?, ?, ?, ?, ?)",
        (player["id"], card["cid"], card["src"], note, now()),
    )
    return {"ok": True}


def h_tile(ctx, p, q, b):
    card = ctx.deck.get(p["cid"])
    z, dx, dy = int(p["z"]), int(p["dx"]), int(p["dy"])
    if not card or z not in ZOOMS or abs(dx) > 3 or abs(dy) > 3:
        raise ApiError(404, "no such tile")
    x0, y0 = center_tile(card, z)
    n = 2 ** z
    y = y0 + dy
    if not 0 <= y < n:
        raise ApiError(404, "no such tile")
    data, ctype = imagery.fetch_tile(z, (x0 + dx) % n, y)
    return Raw(data, ctype, cache="private, max-age=86400")


def h_mission_tile(ctx, p, q, b):
    """Imagery for a mission's map, by the tile's place in the mission's frame (never an absolute tile)."""
    mission = ctx.missions.get(p["mid"])
    z = int(p["z"])
    tile = mission.tile(z, int(p["x"]), int(p["y"]))
    if tile is None:
        raise ApiError(404, "no such tile")
    data, ctype = imagery.fetch_tile(z, *tile)
    return Raw(data, ctype, cache="private, max-age=86400")


def h_patch(ctx, p, q, b):
    card = ctx.deck.get(p["cid"])
    path = ctx.deck.patch_dir / f"{p['cid']}.webp"
    if not card or not path.exists():
        raise ApiError(404, "no patch for this site")
    return Raw(path.read_bytes(), "image/webp", cache="private, max-age=86400")


CID = r"(?P<cid>c[0-9a-f]{11})"
ROUTES = [
    ("GET", r"/api/health", h_health),
    ("GET", r"/api/config", h_config),
    ("GET", r"/api/games", h_games),
    ("GET", r"/api/model", h_model),
    ("GET", r"/api/regions", h_regions),
    ("GET", r"/api/communities", h_communities),
    ("POST", r"/api/players", h_player_upsert),
    ("GET", r"/api/players/(?P<pid>[A-Za-z0-9_-]{6,64})", h_player),
    ("GET", r"/api/leaderboard", h_leaderboard),
    ("GET", r"/api/guide", h_guide),
    ("GET", r"/api/stats", h_stats),
    ("POST", r"/api/flags", h_flag),
    ("POST", r"/api/games/(?P<game>[a-z_]+)/rounds", h_round_new),
    ("POST", r"/api/games/(?P<game>[a-z_]+)/rounds/(?P<rid>[0-9a-f]{16})/(?P<action>[a-z_]+)", h_round_action),
    ("GET", r"/api/games/(?P<game>[a-z_]+)/state", h_game_state),
    ("POST", r"/api/dev/session", h_dev_session),
    ("POST", r"/api/dev/peek", h_dev_peek),
    ("GET", r"/api/img/" + CID + r"/(?P<z>\d{1,2})/(?P<dx>-?\d)/(?P<dy>-?\d)", h_tile),
    ("GET", r"/api/patch/" + CID, h_patch),
    ("GET", r"/api/missions/(?P<mid>[a-z0-9-]{1,64})/tiles/(?P<z>\d{1,2})/(?P<x>-?\d{1,7})/(?P<y>-?\d{1,7})", h_mission_tile),
]
ROUTES = [(m, re.compile("^" + rx + "$"), fn) for m, rx, fn in ROUTES]


# ------------------------------------------------------------------------------------------------


class Handler(BaseHTTPRequestHandler):
    server_version = "FarmSpotter/0.1"
    protocol_version = "HTTP/1.1"
    ctx: Ctx = None  # set in serve()

    def do_GET(self):
        self._dispatch("GET")

    def do_HEAD(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def log_message(self, fmt, *args):
        if "/api/img/" in self.path or "/api/patch/" in self.path or "/tiles/" in self.path:
            return  # tiles would drown the log
        sys.stderr.write("%s %s\n" % (self.log_date_time_string(), fmt % args))

    # -- plumbing

    def _send(self, status: int, body: bytes, ctype: str, cache: str = "no-cache", extra=None):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, obj, status=200):
        self._send(status, json.dumps(obj, ensure_ascii=False).encode(), "application/json; charset=utf-8")

    def _body(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length > 64 * 1024:
            raise ApiError(413, "request too large")
        if not length:
            return {}
        try:
            body = json.loads(self.rfile.read(length))
        except ValueError:
            raise ApiError(400, "body must be JSON")
        if not isinstance(body, dict):
            raise ApiError(400, "body must be a JSON object")
        return body

    def _dispatch(self, method):
        url = urlsplit(self.path)
        path = unquote(url.path)
        if path.startswith("/api/"):
            for m, rx, fn in ROUTES:
                match = rx.match(path)
                if m == method and match:
                    try:
                        body = self._body() if method == "POST" else None
                        out = fn(self.ctx, match.groupdict(), parse_qs(url.query), body)
                    except ApiError as e:
                        return self._json({"error": e.message}, e.status)
                    except Exception:
                        traceback.print_exc()
                        return self._json({"error": "server error"}, 500)
                    if isinstance(out, Raw):
                        return self._send(200, out.data, out.ctype, out.cache)
                    return self._json(out)
            return self._json({"error": "not found"}, 404)
        if method != "GET":
            return self._json({"error": "method not allowed"}, 405)
        self._static(path, url.query)

    def _static(self, path, query):
        root = config.WEB_DIR.resolve()
        target = (root / path.lstrip("/")).resolve()
        if target != root and root not in target.parents:
            return self._send(404, b"not found", "text/plain")
        if target.is_dir():
            if not path.endswith("/"):
                loc = path + "/" + ("?" + query if query else "")
                return self._send(301, b"", "text/plain", extra={"Location": loc})
            target = target / "index.html"
        if not target.is_file():
            return self._send(404, b"not found", "text/plain")
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/json",):
            ctype += "; charset=utf-8"
        self._send(200, target.read_bytes(), ctype)


def serve(host=None, port=None, with_demo=None):
    ctx = Ctx()
    config.DEMO = config.DEMO if with_demo is None else with_demo
    if config.DEMO:
        n = demo.seed(ctx.db, config.DEFAULT_COMMUNITIES)
        if n:
            print(f"demo: added {n} made-up players to the boards")
    Handler.ctx = ctx
    host, port = host or config.HOST, port or config.PORT
    httpd = ThreadingHTTPServer((host, port), Handler)
    httpd.daemon_threads = True
    m = ctx.deck.meta
    print(f"Farm Spotter on http://{'localhost' if host in ('127.0.0.1', '0.0.0.0') else host}:{port}/")
    print(f"  deck: {len(ctx.deck.cards):,} cards from {m.get('release')} (built {m.get('built')})")
    print(f"  state: {config.DB_PATH}")
    if config.DEV_OPEN or config.DEV_KEY:
        print(f"  developer access: on ({'any ?dev=' if config.DEV_OPEN else '?dev=<DEV_KEY>'})")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
