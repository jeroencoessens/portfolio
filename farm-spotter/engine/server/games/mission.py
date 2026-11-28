"""Mission Map: an area of satellite imagery with every site the model looked at, and the farms it missed.

Two editions, one game. "month": the area of the month (data/missions.json) that every player looks
at together. "explore": the player picks an area from a list the researchers' rule drew up
(data/explore.json): places where the model found a few farms, in regions where its building
database is thinnest, so there are probably more to find.

The map shows every site in the area, all alike until a player checks one: farm, not a farm or not
sure, scored like any answer (games/common.py). Players also hunt for farms the map has no site for
(the building was never in the model's building database): they pin it, say what kind it is, and
can send it to the model for a live prediction. A pin is recorded as a missed farm once enough
players pinned the same place on their own (missions.py). The map also reports where the player
looked closely, so the team learns which places were searched, pins or not.

A round is MISSION_MOVES moves; checking a site or pinning a farm is one move, asking the model is free.
"""
from __future__ import annotations

import json
import uuid
from collections import Counter
from datetime import date

from .. import access, config, live_model, missions
from ..cards import KINDS, taxonomy_label
from ..errors import ApiError
from ..progress import POINTS, add_points
from ..store import REAL, now, today
from . import common

GAME = "mission"
NEAR_SITE_M = 60  # a pin this close to a site on the map is that site, not a missed farm
MAX_LOOKS = 400  # look tiles one report may carry


def _today() -> date:
    return date.fromisoformat(today())


def _area(ctx, edition=None, area_id=None, dev_key=None):
    """The area a player plays: one they picked (explore), this month's, or (developer access) any one."""
    if edition == "explore":
        area = ctx.missions.get(area_id or "")
        if area.kind != "explore":
            raise ApiError(400, "that is not an explore area")
        return area
    if area_id and access.dev_allowed(dev_key):
        return ctx.missions.get(area_id)
    area = ctx.missions.current(_today())
    if not area:
        raise ApiError(409, "no mission right now")
    return area


def _progress(db, area, cards):
    """How far the community got: answers and pins so far, sites with 3+ farm / not-farm answers,
    how much of the area someone looked at closely, missed farms found, players."""
    cids = [c["cid"] for c in cards]
    marks = ",".join("?" * len(cids)) or "''"
    rows = db.all(f"SELECT cid, player_id, answer FROM votes WHERE cid IN ({marks}) AND {REAL}", cids)
    decisive = Counter(r["cid"] for r in rows if r["answer"] != "unsure")
    pins = db.all(f"SELECT player_id FROM pins WHERE mission = ? AND {REAL}", (area.id,))
    groups = missions.clusters(db, area.id)
    looks = missions.looked(db, area)
    xs, ys = area.look_range()
    return {
        "sites": len(cards),
        "votes": len(rows) + len(pins),
        "cleared": sum(1 for c in cids if decisive[c] >= 3),
        "looked": round(len(looks) / (len(xs) * len(ys)), 3),
        "found": sum(g["confirmed"] for g in groups),
        "players": len({r["player_id"] for r in rows} | {p["player_id"] for p in pins}),
    }, decisive, groups, looks


def _yours(db, pid, area, cards):
    cids = [c["cid"] for c in cards]
    marks = ",".join("?" * len(cids)) or "''"
    answered = {r["cid"]: r["answer"] for r in db.all(
        f"SELECT cid, answer FROM votes WHERE player_id = ? AND cid IN ({marks})", [pid, *cids])}
    pins = db.all("SELECT * FROM pins WHERE player_id = ? AND mission = ? ORDER BY id", (pid, area.id))
    return answered, pins


def _pin_public(area, p, groups=None) -> dict:
    g = missions.group_of(groups, p["id"]) if groups is not None else None
    return {
        "id": p["id"],
        "at": area.at(p["lat"], p["lng"]),
        "kind": p["kind"],
        "model": None if p["model_farm"] is None else {"is_farm": bool(p["model_farm"]), "source": p["model_source"]},
        "found": bool(g and g["confirmed"]),
    }


def state(ctx, player, q):
    """The start screen. Month: this month's mission, how far everyone got, the player's share, the
    next mission. Explore: every area to pick from, each with the same numbers."""
    t = _today()
    one = lambda k: (q.get(k) or [None])[0]  # noqa: E731
    shared = {"moves": config.MISSION_MOVES, "confirm_players": config.MISSED_CONFIRM_PLAYERS}

    def summary(area):
        cards = area.cards(ctx.deck)
        progress = _progress(ctx.db, area, cards)[0]
        answered, pins = _yours(ctx.db, player["id"], area, cards)
        return {"area": area.public(t, ctx.deck), "progress": progress,
                "yours": {"checked": len(answered), "pins": len(pins), "found": sum(p["credited"] for p in pins)}}

    if one("edition") == "explore":
        return {**shared, "edition": "explore", "areas": [summary(a) for a in ctx.missions.explore]}
    nxt = ctx.missions.upcoming(t)
    upcoming = {"name": nxt.name, "area": nxt.area, "start": nxt.start.isoformat()} if nxt else None
    try:
        area = _area(ctx, "month", one("area"), one("dev"))
    except ApiError:
        return {**shared, "edition": "month", "area": None, "next": upcoming, "explore_areas": len(ctx.missions.explore)}
    return {**shared, "edition": "month", **summary(area), "next": upcoming, "explore_areas": len(ctx.missions.explore)}


def new_round(ctx, player, size, body):
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    area = _area(ctx, body.get("edition"), body.get("area"), body.get("dev_key"))
    cards = area.cards(deck)
    progress, decisive, groups, looks = _progress(db, area, cards)
    answered, pins = _yours(db, pid, area, cards)
    rid = uuid.uuid4().hex[:16]
    db.run("INSERT INTO rounds (id, player_id, game, cards, created_at, mission) VALUES (?, ?, ?, '[]', ?, ?)",
           (rid, pid, GAME, now(), area.id))

    def site(c):
        mine = answered.get(c["cid"])
        status = "yours" if mine else ("cleared" if decisive[c["cid"]] >= 3 else "open")
        return deck.public(c, at=area.at(c["lat"], c["lng"]), state=status, answer=mine)

    return {
        "round_id": rid,
        "moves": config.MISSION_MOVES,
        "confirm_players": config.MISSED_CONFIRM_PLAYERS,
        "area": area.public(_today(), deck),
        "progress": progress,
        "sites": [site(c) for c in cards],
        "pins": [_pin_public(area, p, groups) for p in pins],
        # Confirmed missed farms are on the map for everyone; unconfirmed pins stay private.
        "found": [{"at": area.at(g["lat"], g["lng"]), "kind": g["kind"], "players": g["players"]}
                  for g in groups if g["confirmed"]],
        # Where the community looked closely: zoom-16 frame tiles and how many players.
        "looked": [[tx, ty, n] for (tx, ty), n in looks.items()],
        "newcomer": not db.value("SELECT COUNT(*) FROM rounds WHERE player_id = ? AND game = ? AND finished_at IS NOT NULL",
                                 (pid, GAME), 0),
    }


def _moves_left(db, rid) -> int:
    used = db.value("SELECT COUNT(*) FROM votes WHERE round_id = ?", (rid,), 0)
    used += db.value("SELECT COUNT(*) FROM pins WHERE round_id = ?", (rid,), 0)
    return config.MISSION_MOVES - used


def _open(ctx, player, rid):
    rnd = common.get_round(ctx.db, player, rid, GAME, open_only=True)
    if _moves_left(ctx.db, rid) <= 0:
        raise ApiError(409, "no moves left in this round")
    return rnd, ctx.missions.get(rnd["mission"])


def look(ctx, player, rid, body):
    """The zoom-16 tiles the player looked at closely: [[tx, ty], …] in the area's frame. Free."""
    db = ctx.db
    rnd = common.get_round(db, player, rid, GAME)
    area = ctx.missions.get(rnd["mission"])
    xs, ys = area.look_range()
    tiles = body.get("tiles")
    if not isinstance(tiles, list) or len(tiles) > MAX_LOOKS:
        raise ApiError(400, f"tiles must be a list of at most {MAX_LOOKS} [x, y]")
    added = 0
    ts = now()
    with db.tx():
        for t in tiles:
            try:
                tx, ty = int(t[0]), int(t[1])
            except (TypeError, ValueError, IndexError):
                raise ApiError(400, "tiles must be [x, y] pairs")
            if tx in xs and ty in ys:
                added += db.run("INSERT OR IGNORE INTO looks (round_id, player_id, area, tx, ty, created_at) "
                                "VALUES (?, ?, ?, ?, ?, ?)", (rid, player["id"], area.id, tx, ty, ts)).rowcount
    return {"added": added}


def vote(ctx, player, rid, body):
    rnd, area = _open(ctx, player, rid)
    card = ctx.deck.get(body.get("cid"))
    if not card or card not in area.cards(ctx.deck):
        raise ApiError(400, "that site is not on this map")
    answer, kind, ms = common.parse_answer(body)
    out = common.record_vote(ctx.db, player["id"], rid, GAME, card, answer, kind, ms)
    out["moves_left"] = _moves_left(ctx.db, rid)
    return out


def pin(ctx, player, rid, body):
    """A farm the map has no site for, where the player tapped (frame pixels at zoom 18)."""
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    rnd, area = _open(ctx, player, rid)
    try:
        x, y = (float(v) for v in body.get("at"))
    except (TypeError, ValueError):
        raise ApiError(400, "at must be [x, y]")
    kind = body.get("kind") or "unsure"
    if kind not in KINDS:
        raise ApiError(400, "unknown kind")
    lat, lng = area.position(x, y)
    if not area.inside(lat, lng):
        raise ApiError(400, "that is outside this area")
    if any(missions.haversine_m(lat, lng, c["lat"], c["lng"]) < NEAR_SITE_M for c in area.cards(deck)):
        raise ApiError(409, "there is a site on the map here already")
    for p in db.all("SELECT lat, lng FROM pins WHERE player_id = ? AND mission = ?", (pid, area.id)):
        if missions.haversine_m(lat, lng, p["lat"], p["lng"]) < config.MISSED_RADIUS_M:
            raise ApiError(409, "you pinned a farm here already")
    with db.tx():
        pin_id = db.run(
            "INSERT INTO pins (round_id, player_id, mission, lat, lng, kind, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (rid, pid, area.id, lat, lng, kind, taxonomy_label("farm", kind), now()),
        ).lastrowid
        add_points(db, pid, POINTS["pin"], f"{GAME}:pin", rid, item=f"p{pin_id}")
    group = missions.group_of(missions.clusters(db, area.id), pin_id)
    players = group["players"] if group else 1  # a tester's pin joins no group
    found = missions.claim_found(db, pid, ref=rid)  # this pin may be the one that confirms the farm
    return {
        "pin": _pin_public(area, db.one("SELECT * FROM pins WHERE id = ?", (pin_id,)),
                           [group] if group else None),
        "points": POINTS["pin"] + found["points"],
        "parts": [["Farm pinned", POINTS["pin"]]] + ([["Missed farm confirmed", found["points"]]] if found["count"] else []),
        "cluster": {"players": players, "needed": config.MISSED_CONFIRM_PLAYERS,
                    "confirmed": players >= config.MISSED_CONFIRM_PLAYERS},
        "round_points": common.round_points(db, pid, rid),
        "moves_left": _moves_left(db, rid),
        "streak": common.streak(db, rid),
    }


def check(ctx, player, rid, body):
    """Send a pinned farm to the model for a live prediction. Free, once per pin."""
    db = ctx.db
    common.get_round(db, player, rid, GAME)
    p = db.one("SELECT * FROM pins WHERE id = ? AND player_id = ?", (body.get("pin_id"), player["id"]))
    if not p:
        raise ApiError(404, "no such pin")
    if p["model_at"] is None:
        out = live_model.predict(p["lat"], p["lng"])
        db.run("UPDATE pins SET model_farm = ?, model_kind = ?, model_conf = ?, model_source = ?, model_at = ? WHERE id = ?",
               (int(out["is_farm"]), out["kind"], out["conf"], out["source"], now(), p["id"]))
        p = db.one("SELECT * FROM pins WHERE id = ?", (p["id"],))
    # As everywhere: farm or not, never the model's confidence (nor, while it is rarely sure, its kind).
    return {"pin_id": p["id"], "model": {"is_farm": bool(p["model_farm"]), "source": p["model_source"]}}


def undo(ctx, player, rid, body):
    """Developer access only: take back a check (cid) or a pin (pin_id) in this round, points included."""
    db = ctx.db
    pid = player["id"]
    common.get_round(db, player, rid, GAME, open_only=True)
    with db.tx():
        if body.get("pin_id") is not None:
            p = db.one("SELECT id FROM pins WHERE id = ? AND round_id = ? AND player_id = ?", (body["pin_id"], rid, pid))
            if not p:
                raise ApiError(404, "no pin to take back")
            db.run("DELETE FROM ledger WHERE item = ?", (f"p{p['id']}",))
            db.run("DELETE FROM pins WHERE id = ?", (p["id"],))
        else:
            common.take_back_vote(db, pid, rid, body.get("cid"))
        return {"round_points": common.round_points(db, pid, rid), "streak": common.streak(db, rid),
                "moves_left": _moves_left(db, rid)}


def finish(ctx, player, rid, body=None):
    db, deck = ctx.db, ctx.deck
    rnd = common.get_round(db, player, rid, GAME)
    if rnd["finished_at"]:
        return json.loads(rnd["summary"])
    votes = db.all("SELECT * FROM votes WHERE round_id = ? ORDER BY id", (rid,))
    pins = db.all("SELECT * FROM pins WHERE round_id = ?", (rid,))
    if not votes and not pins:
        raise ApiError(400, "check a site or pin a farm first")
    area = ctx.missions.get(rnd["mission"])
    progress = _progress(db, area, area.cards(deck))[0]
    answers = Counter(v["answer"] for v in votes)
    summary = {
        **common.close_round(ctx, player, rid, GAME),
        **common.vote_summary(deck, votes),
        "area": area.public(_today(), deck),
        "progress": progress,
        "looked": db.value("SELECT COUNT(*) FROM looks WHERE round_id = ?", (rid,), 0),
        "sites": len(votes),
        "farms": answers["farm"],
        "pins": len(pins),
        "model_checks": sum(p["model_at"] is not None for p in pins),
    }
    db.run("UPDATE rounds SET summary = ? WHERE id = ?", (json.dumps(summary), rid))
    return summary


ACTIONS = {"pins": pin, "checks": check, "looks": look}
