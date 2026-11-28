"""What the games tell us about the model: the numbers behind /api/stats and /stats/.

Demo players never vote, testers' votes are left out; nothing below names a site or a place.
"""
from __future__ import annotations

from collections import Counter, defaultdict

from . import crowd, missions, review


def stats(db, deck) -> dict:
    votes = db.all(
        "SELECT v.cid, v.pool, v.answer, v.kind, v.correct, v.kind_correct, v.ms FROM votes v "
        "JOIN players p ON p.id = v.player_id WHERE p.is_demo = 0"
    )
    gold = [v for v in votes if v["pool"] == "gold"]
    decided = [v for v in gold if v["correct"] is not None]

    # Players and the model on the same known sites.
    by_kind = defaultdict(lambda: {"answered": 0, "players_right": 0, "model_right": 0, "kind_named": 0, "kind_right": 0})
    for v in decided:
        card = deck.get(v["cid"])
        if not card:
            continue
        t, m = card["truth"], card["model"]
        row = by_kind[t["kind"]]
        row["answered"] += 1
        row["players_right"] += v["correct"]
        row["model_right"] += int((m["cls"] != 0) == (t["cls"] != 0))
        if v["kind_correct"] is not None:
            row["kind_named"] += 1
            row["kind_right"] += v["kind_correct"]

    # Unknown sites, by why they were picked.
    sites = crowd.all_sites(db)
    by_focus = defaultdict(lambda: Counter())
    for cid, t in sites.items():
        card = deck.get(cid)
        if not card:
            continue
        f = by_focus[card["focus"]]
        f["sites"] += 1
        f["votes"] += t["voters"]
        f[t["status"]] += 1
        if t["status"] == "settled":
            crowd_farm = t["verdict"] == "farm"
            f["crowd_says_farm"] += int(crowd_farm)
            f["agrees_with_model"] += int(crowd_farm == (card["model"]["cls"] != 0))
            if card["focus"] == "disputed" and card.get("truth"):
                f["agrees_with_record"] += int(crowd_farm == (card["truth"]["cls"] != 0))
    available = Counter(c["focus"] for c in deck.pool("mystery"))

    flagged = review.queue(db, deck)
    reps = db.one(
        "SELECT COUNT(*) n, SUM(r.same) same, SUM(r.same_kind IS NOT NULL) kinds, SUM(r.same_kind) same_kind "
        "FROM repeats r JOIN players p ON p.id = r.player_id WHERE p.is_demo = 0"
    )
    times = sorted(v["ms"] for v in votes if v["ms"])
    pins = db.all("SELECT x.mission, x.model_at FROM pins x JOIN players p ON p.id = x.player_id WHERE p.is_demo = 0")
    return {
        "release": deck.meta.get("release"),
        "players": db.value("SELECT COUNT(*) FROM players WHERE is_demo = 0", (), 0),
        "rounds": db.value(
            "SELECT COUNT(*) FROM rounds r JOIN players p ON p.id = r.player_id "
            "WHERE p.is_demo = 0 AND r.finished_at IS NOT NULL", (), 0),
        "votes": len(votes),
        "answers": dict(Counter(v["answer"] for v in votes)),
        "median_ms": times[len(times) // 2] if times else None,
        "known_sites": {
            "answered": len(decided),
            "unsure": len(gold) - len(decided),
            "players_right": sum(v["correct"] for v in decided),
            "by_kind": dict(by_kind),
        },
        "unknown_sites": {
            focus: dict(by_focus.get(focus, Counter()), available=n) for focus, n in sorted(available.items())
        },
        "review_queue": {
            "sites": len(flagged),
            "high_priority": sum(r["priority"] == "high" for r in flagged),
            "model_said_farm": sum(r["model_class"] != 0 for r in flagged),
        },
        "repeats": {
            "checked": reps["n"],
            "same": reps["same"] or 0,
            "kind_checked": reps["kinds"] or 0,
            "same_kind": reps["same_kind"] or 0,
        },
        "missions": {
            "pins": len(pins),
            "model_checks": sum(x["model_at"] is not None for x in pins),
            "missed_found": sum(g["confirmed"] for m in {x["mission"] for x in pins} for g in missions.clusters(db, m)),
        },
        "settle_rule": {
            "min_voters": crowd.MIN_VOTERS,
            "min_weight": crowd.MIN_WEIGHT,
            "share": crowd.SETTLE_SHARE,
        },
    }
