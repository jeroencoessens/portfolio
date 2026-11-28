"""The meta layer every game shares: players, points, levels, streaks, badges, leaderboards.

Points are rows in `ledger`; every board is a sum over a period. Shared by all games so a player's
level, streak and badges follow them from one game to the next.
"""
from __future__ import annotations

from . import crowd
from .store import day_offset, now, today

POINTS = {
    "gold_correct": 100,   # a known site, answered right
    "kind_bonus": 50,      # … and the right kind of farm
    "streak_step": 20,     # per correct answer in a row (known sites), up to streak_cap steps
    "streak_cap": 5,
    "unsure": 10,          # honesty pays a little
    "mystery": 40,         # an unknown site: thanks for the data
    "mystery_kind": 10,    # … with a kind
    "first_finder": 20,    # nobody had looked at this site yet
    "repeat": 30,          # a site from an earlier round, answered again (same answer or not)
    "pin": 20,             # Mission Map: a farm pinned where the map has no site
    "missed_found": 150,   # … later: other players pinned it too, so it is a confirmed missed farm
    "clean_board": 50,     # Sort the Barns: every known site on a board sorted as our records say
    "confirmed": 60,       # later: the crowd settled an unknown site your way
    "round_complete": 100,
    "daily_mission": 150,  # first finished round of the day
}

LEVELS = [
    (0, "Rookie spotter"),
    (300, "Scout"),
    (800, "Tracker"),
    (1600, "Field agent"),
    (3000, "Investigator"),
    (5000, "Sharp eye"),
    (8000, "Eagle eye"),
    (12000, "Satellite sage"),
    (18000, "Atlas legend"),
]

# `icon` names an icon in web/shared/icons.js.
BADGES = [
    {"id": "first_mission", "icon": "star", "name": "First round", "desc": "Finish your first round"},
    {"id": "streak_3", "icon": "flame", "name": "3-day streak", "desc": "Play 3 days in a row"},
    {"id": "streak_7", "icon": "flame", "name": "7-day streak", "desc": "Play 7 days in a row"},
    {"id": "eagle_eye", "icon": "eye", "name": "Eagle eye", "desc": "Match our records 90 % of the time (20+ sites)"},
    {"id": "sleuth_poultry", "icon": "check", "name": "Poultry spotter", "desc": "Name 10 poultry farms from our records"},
    {"id": "sleuth_pigs", "icon": "check", "name": "Pig farm spotter", "desc": "Name 10 pig farms from our records"},
    {"id": "sleuth_cattle", "icon": "check", "name": "Cattle spotter", "desc": "Name 5 cattle farms from our records"},
    {"id": "model_checker", "icon": "flag", "name": "Model checker", "desc": "Match our records 5 times where the model was wrong"},
    {"id": "pathfinder", "icon": "compass", "name": "Pathfinder", "desc": "Be the first to check 10 sites"},
    {"id": "globetrotter", "icon": "globe", "name": "Globetrotter", "desc": "Check sites in 15 countries"},
    {"id": "century", "icon": "target", "name": "Century", "desc": "Check 100 sites"},
    {"id": "farm_finder", "icon": "pin", "name": "Farm finder", "desc": "Pin a farm the map missed, confirmed by other players"},
]
BADGE_BY_ID = {b["id"]: b for b in BADGES}


# ---------------------------------------------------------------------------------------------
# Players


def get_player(db, pid: str) -> dict | None:
    return db.one("SELECT * FROM players WHERE id = ?", (pid,))


def upsert_player(db, pid: str, name: str, community: str, is_demo: int = 0) -> dict:
    ts = now()
    db.run(
        "INSERT INTO players (id, name, community, is_demo, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?) "
        "ON CONFLICT(id) DO UPDATE SET name = excluded.name, community = excluded.community, last_seen = excluded.last_seen",
        (pid, name, community, is_demo, ts, ts),
    )
    return get_player(db, pid)


def add_points(db, pid: str, points: int, reason: str, ref: str | None = None, day: str | None = None,
               item: str | None = None):
    """A ledger row. `ref` groups rows (a round id); `item` names the one answer paid for (v12, r3)."""
    if points:
        db.run(
            "INSERT INTO ledger (player_id, points, reason, ref, day, created_at, item) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (pid, points, reason, ref, day or today(), now(), item),
        )


def mark_tester(db, pid: str):
    """A player who used developer access: their votes leave the crowd, the stats and the exports."""
    db.run("UPDATE players SET is_demo = 2 WHERE id = ? AND is_demo = 0", (pid,))


def level_of(total: int) -> dict:
    idx = max(i for i, (threshold, _) in enumerate(LEVELS) if total >= threshold)
    floor, title = LEVELS[idx]
    nxt = LEVELS[idx + 1][0] if idx + 1 < len(LEVELS) else None
    return {"level": idx + 1, "title": title, "floor": floor, "next": nxt}


def record_play_day(db, player: dict) -> dict:
    """Advance the day streak when a round finishes. Returns {streak, extended}."""
    t = today()
    if player["last_play_day"] == t:
        return {"streak": player["streak"], "extended": False}
    streak = player["streak"] + 1 if player["last_play_day"] == day_offset(-1) else 1
    db.run(
        "UPDATE players SET streak = ?, best_streak = MAX(best_streak, ?), last_play_day = ? WHERE id = ?",
        (streak, streak, t, player["id"]),
    )
    return {"streak": streak, "extended": True}


def live_streak(player: dict) -> int:
    """The streak as the player sees it: gone once a whole day was missed."""
    if player["last_play_day"] in (today(), day_offset(-1)):
        return player["streak"]
    return 0


# ---------------------------------------------------------------------------------------------
# Delayed rewards: votes on unknown sites pay out once the crowd settles them


def claim_confirmations(db, pid: str) -> dict:
    pending = db.all(
        "SELECT id, cid, answer FROM votes WHERE player_id = ? AND pool = 'mystery' AND credited = 0 "
        "AND answer IN ('farm', 'not_farm')",
        (pid,),
    )
    if not pending:
        return {"count": 0, "points": 0, "settled": 0}
    trusts = crowd.trust_by_player(db)
    confirmed = settled = 0
    with db.tx():
        for v in pending:
            t = crowd.site(db, v["cid"], trusts)
            if t["status"] != "settled":
                continue
            settled += 1
            if t["verdict"] == v["answer"]:
                confirmed += 1
                add_points(db, pid, POINTS["confirmed"], "confirmed", str(v["id"]))
                db.run("UPDATE votes SET credited = 1 WHERE id = ?", (v["id"],))
            else:
                db.run("UPDATE votes SET credited = 2 WHERE id = ?", (v["id"],))
    return {"count": confirmed, "points": confirmed * POINTS["confirmed"], "settled": settled}


# ---------------------------------------------------------------------------------------------
# Stats, badges, profile


def player_stats(db, deck, pid: str) -> dict:
    votes = db.all(
        "SELECT cid, pool, correct, kind_correct, beat_bot, first FROM votes WHERE player_id = ?", (pid,)
    )
    gold = [v for v in votes if v["pool"] == "gold" and v["correct"] is not None]
    gold_right = sum(v["correct"] for v in gold)
    kinds_named = {"poultry": 0, "pigs": 0, "cattle": 0}
    countries = set()
    for v in votes:
        card = deck.get(v["cid"])
        if not card:
            continue
        countries.add(card["iso3"])
        if v["pool"] == "gold" and v["kind_correct"] == 1:
            k = card["truth"]["kind"]
            if k in kinds_named:
                kinds_named[k] += 1
    return {
        "sites": len(votes),
        "gold_answered": len(gold),
        "gold_right": gold_right,
        "accuracy": round(gold_right / len(gold), 3) if gold else None,
        "trust": round(crowd.trust(gold_right, len(gold)), 3),
        "model_missed": sum(v["beat_bot"] for v in votes),
        "first_finds": sum(v["first"] for v in votes),
        "countries": len(countries),
        "kinds_named": kinds_named,
        "rounds": db.value(
            "SELECT COUNT(*) FROM rounds WHERE player_id = ? AND finished_at IS NOT NULL", (pid,), 0
        ),
        "pins": db.value("SELECT COUNT(*) FROM pins WHERE player_id = ?", (pid,), 0),
        "missed_found": db.value("SELECT COUNT(*) FROM pins WHERE player_id = ? AND credited = 1", (pid,), 0),
    }


def award_badges(db, deck, player: dict) -> list[dict]:
    s = player_stats(db, deck, player["id"])
    have = {r["badge"] for r in db.all("SELECT badge FROM badges WHERE player_id = ?", (player["id"],))}
    earned = {
        "first_mission": s["rounds"] >= 1,
        "streak_3": player["streak"] >= 3,
        "streak_7": player["streak"] >= 7,
        "eagle_eye": s["gold_answered"] >= 20 and (s["accuracy"] or 0) >= 0.9,
        "sleuth_poultry": s["kinds_named"]["poultry"] >= 10,
        "sleuth_pigs": s["kinds_named"]["pigs"] >= 10,
        "sleuth_cattle": s["kinds_named"]["cattle"] >= 5,
        "model_checker": s["model_missed"] >= 5,
        "pathfinder": s["first_finds"] >= 10,
        "globetrotter": s["countries"] >= 15,
        "century": s["sites"] >= 100,
        "farm_finder": s["missed_found"] >= 1,
    }
    new = [b for b, ok in earned.items() if ok and b not in have]
    for b in new:
        db.run("INSERT OR IGNORE INTO badges (player_id, badge, earned_at) VALUES (?, ?, ?)", (player["id"], b, now()))
    return [BADGE_BY_ID[b] for b in new]


def profile(db, deck, pid: str) -> dict | None:
    player = get_player(db, pid)
    if not player:
        return None
    total = db.value("SELECT SUM(points) FROM ledger WHERE player_id = ?", (pid,), 0)
    today_pts = db.value("SELECT SUM(points) FROM ledger WHERE player_id = ? AND day = ?", (pid, today()), 0)
    have = {r["badge"]: r["earned_at"] for r in db.all("SELECT badge, earned_at FROM badges WHERE player_id = ?", (pid,))}
    return {
        "id": player["id"],
        "name": player["name"],
        "community": player["community"],
        "points": total,
        "today": today_pts,
        "level": level_of(total),
        "streak": live_streak(player),
        "best_streak": player["best_streak"],
        "played_today": player["last_play_day"] == today(),
        "stats": player_stats(db, deck, pid),
        "badges": [dict(b, earned=b["id"] in have, earned_at=have.get(b["id"])) for b in BADGES],
    }


# ---------------------------------------------------------------------------------------------
# Leaderboards


def _since(period: str) -> str | None:
    return {"day": today(), "week": day_offset(-6)}.get(period)


def leaderboard(db, period: str = "day", community: str | None = None, pid: str | None = None, limit: int = 10) -> dict:
    since = _since(period)
    where, args = [], []
    if since:
        where.append("l.day >= ?")
        args.append(since)
    if community:
        where.append("p.community = ?")
        args.append(community)
    sql = (
        "SELECT p.id, p.name, p.community, p.is_demo, SUM(l.points) AS points FROM ledger l "
        "JOIN players p ON p.id = l.player_id "
        + ("WHERE " + " AND ".join(where) + " " if where else "")
        + "GROUP BY p.id ORDER BY points DESC, MIN(l.id) ASC"
    )
    rows = db.all(sql, args)
    entries = [
        {"rank": i + 1, "name": r["name"], "community": r["community"], "points": r["points"],
         "you": r["id"] == pid, "demo": r["is_demo"] == 1, "tester": r["is_demo"] == 2}
        for i, r in enumerate(rows)
    ]
    you = next((e for e in entries if e["you"]), None)

    cwhere, cargs = ("WHERE l.day >= ? " if since else ""), ([since] if since else [])
    communities = db.all(
        "SELECT p.community, SUM(l.points) AS points, COUNT(DISTINCT p.id) AS players FROM ledger l "
        "JOIN players p ON p.id = l.player_id " + cwhere + "GROUP BY p.community ORDER BY points DESC",
        cargs,
    )
    return {
        "period": period,
        "community": community,
        "entries": entries[:limit],
        "you": you,
        "players": len(entries),
        "communities": [dict(c, rank=i + 1) for i, c in enumerate(communities)],
    }
