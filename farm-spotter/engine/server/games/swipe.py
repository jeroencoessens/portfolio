"""Farm or Not? Swipe right for an animal farm, left for not one, up for not sure.

A round mixes known (gold) sites, which score and teach, with unknown (mystery) sites, which collect
the data. Newcomers start with four easy known sites marked "practice"; players who miss many known
sites get more of them (practice for them, and their other votes count for less anyway).

A round stays in one region when it has one (server/regions.py): the community's own country, or the
project's focus region. From a player's second round on, one or two unknown sites they answered in an
earlier round come back, unannounced, to measure how consistent answers are (the `repeats` table).
"""
from __future__ import annotations

import json
import random
import uuid
from collections import Counter

from .. import regions
from ..errors import ApiError
from ..progress import POINTS, add_points
from ..store import REAL, now
from . import common

GAME = "swipe"

# Which unknown sites matter most: uncertain predictions and disputed records first, then the
# model's weak classes (pigs, cattle), then spot checks of confident calls.
FOCUS_WEIGHT = {"uncertain": 3.0, "disputed": 3.0, "weak_class": 2.5, "check_farm": 1.0, "check_not_farm": 1.0}
RETIRE_AT = 7  # votes after which an unknown site leaves the rotation (stand-in for "settled")

REPEATS = (1, 2)  # earlier sites shown again per round, once a player is past the practice round

TUTORIAL = ("poultry", "not_farm", "pigs", "not_farm")
GOLD_KIND_SHARE = {"not_farm": 0.35, "poultry": 0.25, "pigs": 0.25, "cattle": 0.15}


def _wsample(items, weights, k, rng):
    """k items without replacement, chance proportional to weight (Efraimidis–Spirakis)."""
    keyed = [(rng.random() ** (1.0 / w), i) for i, w in enumerate(weights) if w > 0]
    keyed.sort(reverse=True)
    return [items[i] for _, i in keyed[: max(k, 0)]]


def _gold_record(db, pid):
    g = db.one(
        "SELECT COUNT(*) n, SUM(correct) c FROM votes WHERE player_id = ? AND pool = 'gold' AND correct IS NOT NULL",
        (pid,),
    )
    return g["n"], g["c"] or 0


def _public_region(region):
    return {"iso3": region["iso3"], "name": region["name"], "flag": region["flag"]} if region else None


def new_round(ctx, player, size, body):
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    rng = random.Random()
    region = regions.for_round(deck, body.get("edition"), body.get("region"))
    iso = region["iso3"] if region else None

    def here(c):  # sites in the deck only for a mission area stay on the mission map
        return c is not None and c["focus"] != "mission" and (iso is None or c["iso3"] == iso)

    voted = db.all("SELECT cid, pool FROM votes WHERE player_id = ?", (pid,))
    seen = {r["cid"] for r in voted}
    answered, right = _gold_record(db, pid)
    newcomer = answered < len(TUTORIAL)
    if newcomer:
        ratio = 0.4
    elif answered >= 8 and right / answered < 0.7:
        ratio = 0.5
    else:
        ratio = 0.25
    n_gold = max(2, round(size * ratio))

    gold = [c for c in deck.pool("gold") if here(c) and c["cid"] not in seen]
    tutorial = []
    if newcomer:
        for kind in TUTORIAL:  # easy ones first; a region without a kind skips it
            options = [c for c in gold if c["truth"]["kind"] == kind and c not in tutorial]
            easy = [c for c in options if c["difficulty"] == "easy"]
            if easy or options:
                tutorial.append(rng.choice(easy or options))
    tutorial_ids = {c["cid"] for c in tutorial}
    rest = [c for c in gold if c["cid"] not in tutorial_ids]
    diff_share = {"easy": 0.6, "medium": 0.3, "hard": 0.1} if answered < 30 else {"easy": 0.35, "medium": 0.4, "hard": 0.25}
    bucket = Counter((c["truth"]["kind"], c["difficulty"]) for c in rest)
    weights = [
        GOLD_KIND_SHARE[c["truth"]["kind"]] * diff_share[c["difficulty"]] / bucket[(c["truth"]["kind"], c["difficulty"])]
        for c in rest
    ]
    more_gold = _wsample(rest, weights, n_gold - len(tutorial), rng)

    repeats = []
    if not newcomer:
        done = {r["cid"] for r in db.all("SELECT cid FROM repeats WHERE player_id = ?", (pid,))}
        before = [deck.get(r["cid"]) for r in voted if r["pool"] == "mystery" and r["cid"] not in done]
        before = [c for c in before if here(c)]
        repeats = rng.sample(before, min(len(before), rng.choice(REPEATS)))

    votes_on = {r["cid"]: r["n"] for r in db.all(
        f"SELECT cid, COUNT(*) n FROM votes WHERE pool = 'mystery' AND {REAL} GROUP BY cid")}
    open_sites = [c for c in deck.pool("mystery")
                  if here(c) and c["cid"] not in seen and votes_on.get(c["cid"], 0) < RETIRE_AT]
    mweights = [FOCUS_WEIGHT.get(c["focus"], 1.0) / (1 + votes_on.get(c["cid"], 0)) ** 1.5 for c in open_sites]
    mystery = _wsample(open_sites, mweights, size - len(tutorial) - len(more_gold) - len(repeats), rng)

    body_cards = more_gold + mystery
    if len(tutorial) + len(body_cards) + len(repeats) < size:  # a player who has seen nearly everything
        used = tutorial_ids | {c["cid"] for c in body_cards}
        spare = [c for c in rest if c["cid"] not in used]
        body_cards += rng.sample(spare, min(len(spare), size - len(tutorial) - len(body_cards) - len(repeats)))
    if not tutorial and not body_cards:
        where = f" in {region['name']}" if region else ""
        raise ApiError(409, f"you have checked every site we have{where}: thank you!")
    picks = [(c, False) for c in body_cards] + [(c, True) for c in repeats]
    rng.shuffle(picks)
    picks = [(c, False) for c in tutorial] + picks
    tutorial_ids = {c["cid"] for c in tutorial}

    rid = uuid.uuid4().hex[:16]
    db.run(
        "INSERT INTO rounds (id, player_id, game, cards, created_at, region) VALUES (?, ?, ?, ?, ?, ?)",
        (rid, pid, GAME,
         json.dumps([{"cid": c["cid"], "tutorial": c["cid"] in tutorial_ids, "repeat": rep} for c, rep in picks]),
         now(), iso),
    )
    return {
        "round_id": rid,
        "size": len(picks),
        "newcomer": newcomer,
        "region": _public_region(region),
        # A repeat looks like any other card: the player only learns it was one after answering.
        "cards": [deck.public(c, tutorial=c["cid"] in tutorial_ids) for c, _ in picks],
    }


def vote(ctx, player, rid, body):
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    rnd = common.get_round(db, player, rid, GAME, open_only=True)
    cid = body.get("cid")
    entry = _entry(rnd, cid)
    answer, kind, ms = common.parse_answer(body)
    card = deck.get(cid)
    if entry.get("repeat"):
        first = common.first_answer(db, pid, cid)
        if first:
            return _repeat(db, pid, rid, card, first, answer, kind, ms)
    return common.record_vote(db, pid, rid, GAME, card, answer, kind, ms)


def _entry(rnd, cid):
    entry = next((e for e in json.loads(rnd["cards"]) if e["cid"] == cid), None)
    if entry is None:
        raise ApiError(400, "that site is not in this round")
    return entry


def _repeat(db, pid, rid, card, first, answer, kind, ms):
    """A site answered in an earlier round, shown again. The first answer stays the one that counts."""
    same = int(answer == first["answer"])
    named = (None, "unsure")
    same_kind = None
    if same and answer == "farm" and kind not in named and first["kind"] not in named:
        same_kind = int(kind == first["kind"])
    with db.tx():
        if db.one("SELECT id FROM repeats WHERE round_id = ? AND cid = ?", (rid, card["cid"])):
            raise ApiError(409, "you already answered this site")
        rep_id = db.run(
            "INSERT INTO repeats (round_id, player_id, game, cid, src, vote_id, answer, kind, same, same_kind, ms, "
            "created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (rid, pid, GAME, card["cid"], card["src"], first["id"], answer, kind, same, same_kind, ms, now()),
        ).lastrowid
        add_points(db, pid, POINTS["repeat"], f"{GAME}:repeat", rid, item=f"r{rep_id}")
        total = common.round_points(db, pid, rid)
    return {
        "points": POINTS["repeat"],
        "parts": [["Checked again", POINTS["repeat"]]],
        "streak": common.streak(db, rid),
        "round_points": total,
        "model": {"is_farm": card["model"]["cls"] != 0},
        "result": "same" if same else "changed",
        "repeat": {"same": bool(same), "before": {"answer": first["answer"], "kind": first["kind"]}},
    }


def undo(ctx, player, rid, body):
    """Developer access only: take back an answer in this round, points included."""
    db = ctx.db
    pid = player["id"]
    rnd = common.get_round(db, player, rid, GAME, open_only=True)
    cid = body.get("cid")
    entry = _entry(rnd, cid)
    with db.tx():
        rep = db.one("SELECT id FROM repeats WHERE round_id = ? AND cid = ?", (rid, cid)) if entry.get("repeat") else None
        if rep:
            db.run("DELETE FROM ledger WHERE item = ?", (f"r{rep['id']}",))
            db.run("DELETE FROM repeats WHERE id = ?", (rep["id"],))
        else:
            common.take_back_vote(db, pid, rid, cid)
        return {"round_points": common.round_points(db, pid, rid), "streak": common.streak(db, rid)}


def finish(ctx, player, rid, body=None):
    db, deck = ctx.db, ctx.deck
    rnd = common.get_round(db, player, rid, GAME)
    if rnd["finished_at"]:
        return json.loads(rnd["summary"])
    votes = db.all("SELECT * FROM votes WHERE round_id = ? ORDER BY id", (rid,))
    reps = db.all("SELECT same FROM repeats WHERE round_id = ?", (rid,))
    if not votes and not reps:
        raise ApiError(400, "answer at least one site first")
    region = regions.find(deck, rnd["region"]) if rnd["region"] else None
    summary = {
        **common.close_round(ctx, player, rid, GAME),
        **common.vote_summary(deck, votes),
        "sites": len(votes) + len(reps),
        "region": _public_region(region),
        "repeats": {"checked": len(reps), "same": sum(r["same"] for r in reps)},
    }
    db.run("UPDATE rounds SET summary = ? WHERE id = ?", (json.dumps(summary), rid))
    return summary
