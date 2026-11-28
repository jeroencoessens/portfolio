"""What every game's rounds share: the round row, answers on deck sites, their points, the end of a round.

A game module decides which sites a round shows and what else a player can do in it. Answering a
site, scoring the answer and closing the round work the same in every game, so a vote, a streak and a
player's weight in the crowd mean one thing whichever game they come from. A player answers a site
once, in whichever game shows it first (a repeat in Farm or Not? is stored apart, in `repeats`).
"""
from __future__ import annotations

from collections import Counter

from .. import animals, progress, review
from ..cards import KINDS, taxonomy_label
from ..errors import ApiError
from ..progress import POINTS, add_points
from ..store import REAL, now, today


def get_round(db, player, rid, game, open_only=False) -> dict:
    rnd = db.one("SELECT * FROM rounds WHERE id = ? AND game = ?", (rid, game))
    if not rnd or rnd["player_id"] != player["id"]:
        raise ApiError(404, "round not found")
    if open_only and rnd["finished_at"]:
        raise ApiError(409, "this round is finished")
    return rnd


def round_points(db, pid, rid) -> int:
    return db.value("SELECT SUM(points) FROM ledger WHERE player_id = ? AND ref = ?", (pid, rid), 0)


def streak(db, rid) -> int:
    """Known sites matched in a row, up to now, in this round."""
    run = 0
    for v in db.all("SELECT correct FROM votes WHERE round_id = ? AND pool = 'gold' ORDER BY id", (rid,)):
        if v["correct"] == 1:
            run += 1
        elif v["correct"] == 0:
            run = 0
    return run


def parse_answer(body) -> tuple[str, str | None, int]:
    answer = body.get("answer")
    if answer not in ("farm", "not_farm", "unsure"):
        raise ApiError(400, "answer must be farm, not_farm or unsure")
    kind = body.get("kind") if answer == "farm" else None
    if kind is not None and kind not in KINDS:
        raise ApiError(400, "unknown kind")
    try:
        ms = max(0, min(int(body.get("ms") or 0), 600_000))
    except (TypeError, ValueError):
        ms = 0
    return answer, kind, ms


def first_answer(db, pid, cid) -> dict | None:
    """The player's answer on a site, from any game."""
    return db.one("SELECT id, answer, kind FROM votes WHERE player_id = ? AND cid = ?", (pid, cid))


def record_vote(db, pid, rid, game, card, answer, kind, ms) -> dict:
    """Store an answer on a deck site, pay it, and return what the player learns.

    Only the model's farm / not-farm call goes back: its kind is rarely sure yet, and its confidence
    never leaves the server (it only makes a flag high priority).
    """
    model_farm = card["model"]["cls"] != 0
    known = card["pool"] in ("gold", "guide")  # a guide example inside a mission area is a known site too
    correct = kind_correct = None
    beat_bot = 0
    if known:
        truth = card["truth"]
        truth_farm = truth["cls"] != 0
        if answer != "unsure":
            correct = int((answer == "farm") == truth_farm)
        if correct == 1 and truth_farm and kind not in (None, "unsure"):
            kind_correct = int(kind == truth["kind"])
        model_wrong_kind = truth_farm and model_farm and card["model"]["kind"] != truth["kind"]
        beat_bot = int(correct == 1 and (model_farm != truth_farm or (model_wrong_kind and kind_correct == 1)))

    with db.tx():
        if first_answer(db, pid, card["cid"]):
            raise ApiError(409, "you already answered this site")
        others = db.all(f"SELECT answer FROM votes WHERE cid = ? AND {REAL}", (card["cid"],))
        first = int(not known and not others)
        vote_id = db.run(
            "INSERT INTO votes (round_id, player_id, game, cid, src, pool, answer, kind, label, ms, correct, "
            "kind_correct, beat_bot, first, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (rid, pid, game, card["cid"], card["src"], "gold" if known else "mystery", answer, kind,
             taxonomy_label(answer, kind), ms, correct, kind_correct, beat_bot, first, now()),
        ).lastrowid
        run = streak(db, rid)

        parts = []
        if known:
            if correct == 1:
                parts.append(["Correct", POINTS["gold_correct"]])
                if run > 1:
                    parts.append([f"{run} in a row", POINTS["streak_step"] * min(run - 1, POINTS["streak_cap"])])
                if kind_correct == 1:
                    parts.append(["Right kind", POINTS["kind_bonus"]])
            elif correct is None:
                parts.append(["Honest answer", POINTS["unsure"]])
        elif answer == "unsure":
            parts.append(["Honest answer", POINTS["unsure"]])
        else:
            parts.append(["New data", POINTS["mystery"]])
            if kind not in (None, "unsure"):
                parts.append(["Kind", POINTS["mystery_kind"]])
            if first:
                parts.append(["First look", POINTS["first_finder"]])
        points = sum(p for _, p in parts)
        add_points(db, pid, points, f"{game}:vote", rid, item=f"v{vote_id}")
        total = round_points(db, pid, rid)

    out = {"points": points, "parts": parts, "streak": run, "round_points": total, "model": {"is_farm": model_farm}}
    if known:
        t = card["truth"]
        out.update(
            result="unsure" if correct is None else ("match" if correct else "mismatch"),
            record={"is_farm": t["cls"] != 0, "kind": t["kind"], "what": t["what"], "fact": t["fact"], "source": t["source"]},
            kind_match=None if kind_correct is None else bool(kind_correct),
            model_missed=bool(beat_bot),
        )
    else:
        counts = Counter(o["answer"] for o in others)
        flagged = review.disagrees(card, answer)
        out.update(
            result="noted" if answer == "unsure" else ("flagged" if flagged else "agree"),
            flag={"priority": review.priority(card)} if flagged else None,
            first=bool(first),
            crowd={"total": len(others), "agree": counts[answer]},
        )
    return out


def take_back_vote(db, pid, rid, cid):
    """Developer undo: an answer in this round and its points."""
    v = db.one("SELECT id FROM votes WHERE round_id = ? AND cid = ? AND player_id = ?", (rid, cid, pid))
    if not v:
        raise ApiError(404, "no answer to take back")
    db.run("DELETE FROM ledger WHERE item = ?", (f"v{v['id']}",))
    db.run("DELETE FROM votes WHERE id = ?", (v["id"],))


def vote_summary(deck, votes) -> dict:
    """The end-of-round numbers every game shows about the sites answered in it."""
    gold = [v for v in votes if v["pool"] == "gold" and v["correct"] is not None]
    best = run = 0
    for v in votes:
        if v["pool"] == "gold" and v["correct"] == 1:
            run += 1
            best = max(best, run)
        elif v["pool"] == "gold" and v["correct"] == 0:
            run = 0
    cards = {v["cid"]: deck.get(v["cid"]) for v in votes}
    # Farms the player and the model both saw (and our records don't contradict): the animals tally.
    farms = [
        c for v in votes
        if v["answer"] == "farm" and (c := cards[v["cid"]]) and c["model"]["cls"] != 0
        and not (c.get("truth") and v["pool"] == "gold" and c["truth"]["cls"] == 0)
    ]
    return {
        "records_seen": len(gold),
        "records_matched": sum(v["correct"] for v in gold),
        "new_sites": sum(1 for v in votes if v["pool"] == "mystery" and v["answer"] != "unsure"),
        "flagged": sum(1 for v in votes if v["pool"] == "mystery" and cards[v["cid"]]
                       and review.disagrees(cards[v["cid"]], v["answer"])),
        "first_finds": sum(v["first"] for v in votes),
        "model_missed": sum(v["beat_bot"] for v in votes),
        "best_run": best,
        "countries": len({c["iso3"] for c in cards.values() if c}),
        "animals": animals.tally(farms),
    }


def close_round(ctx, player, rid, game) -> dict:
    """Pay the round bonus (and today's first round), advance the day streak, award badges.

    Returns the part of the summary every game shows; the caller adds its own and stores it.
    """
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    first_today = player["last_play_day"] != today()
    with db.tx():
        add_points(db, pid, POINTS["round_complete"], f"{game}:round", rid)
        if first_today:
            add_points(db, pid, POINTS["daily_mission"], f"{game}:daily", rid)
        day = progress.record_play_day(db, player)
        db.run("UPDATE rounds SET finished_at = ? WHERE id = ?", (now(), rid))
    player = progress.get_player(db, pid)
    badges = progress.award_badges(db, deck, player)
    bonus = [["Round complete", POINTS["round_complete"]]]
    if first_today:
        bonus.append(["Today's first round", POINTS["daily_mission"]])
    board = progress.leaderboard(db, "day", player["community"], pid)
    return {
        "points": round_points(db, pid, rid),
        "bonus": bonus,
        "streak": day["streak"],
        "streak_extended": day["extended"],
        "badges": badges,
        "rank": board["you"],
        "community_players": board["players"],
        "model": review.model_info(deck.meta),
        "profile": progress.profile(db, deck, pid),
    }
