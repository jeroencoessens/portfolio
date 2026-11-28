"""Sort the Barns: four farms at a time, each into its bin: poultry, pigs, cows, not a farm, not sure.

Every site on a board is one the model calls a farm, so the question is what kind, where the model is
weakest (pigs and cattle F1 about 0.55; it often calls pig sheds poultry). Two sites per board are from
our records (they score, teach, and weigh the player's votes), two are unknown: mostly the model's pig
and cattle calls and its unsure ones, whose kind the crowd decides. "Not a farm" flags the site for
review, as in every game. A newcomer's first board is all known sites, one of each kind.

The player sorts a whole board, then checks it (the "boards" action): each site is answered like any
vote (games/common.py), and a board whose known sites all match our records, kind included, is clean.
"""
from __future__ import annotations

import json
import random
import uuid
from collections import Counter

from ..errors import ApiError
from ..progress import POINTS, add_points
from ..store import REAL, now
from . import common

GAME = "sort"
BOARD = 4  # sites per board
BOARDS = 4  # boards per round
KNOWN_PER_BOARD = 2
TUTORIAL = ("poultry", "pigs", "cattle", "poultry")
# Which unknown sites matter most: the model's pig and cattle calls, then the ones it was unsure of.
WEIGHT = {"cattle": 4.0, "pigs": 3.0, "poultry": 1.0}
FOCUS_BOOST = {"uncertain": 2.0, "weak_class": 1.5, "disputed": 1.5}
BINS = {"poultry": ("farm", "poultry"), "pigs": ("farm", "pigs"), "cattle": ("farm", "cattle"),
        "not_farm": ("not_farm", None), "unsure": ("unsure", None)}


def _wsample(items, weights, k, rng):
    keyed = sorted(((rng.random() ** (1.0 / w), i) for i, w in enumerate(weights) if w > 0), reverse=True)
    return [items[i] for _, i in keyed[:max(k, 0)]]


def _farm_sites(deck, pool):
    return [c for c in deck.pool(pool) if c["model"]["cls"] != 0 and c["focus"] != "mission"]


def new_round(ctx, player, size, body):
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    rng = random.Random()
    seen = {r["cid"] for r in db.all("SELECT cid FROM votes WHERE player_id = ?", (pid,))}
    newcomer = not db.value("SELECT COUNT(*) FROM votes WHERE player_id = ? AND game = ?", (pid, GAME), 0)

    known = [c for c in _farm_sites(deck, "gold") if c["cid"] not in seen]
    by_kind = {k: [c for c in known if c["truth"]["kind"] == k] for k in ("poultry", "pigs", "cattle", "not_farm")}
    used = set()

    def pick_known(kind):
        options = [c for c in by_kind[kind] if c["cid"] not in used]
        easy = [c for c in options if c.get("difficulty") == "easy"]
        c = rng.choice(easy or options) if options else None
        if c:
            used.add(c["cid"])
        return c

    # The known sites: kinds balanced (cows and pigs as often as poultry), now and then a look-alike
    # the model took for a farm.
    plan = list(TUTORIAL) if newcomer else []
    wanted = len(plan) + KNOWN_PER_BOARD * (BOARDS - (1 if newcomer else 0))
    while len(plan) < wanted:
        plan.append(rng.choices(["poultry", "pigs", "cattle", "not_farm"], weights=[3, 3, 3, 1])[0])
    knowns = [c for c in (pick_known(k) for k in plan) if c]

    unknown = [c for c in _farm_sites(deck, "mystery") if c["cid"] not in seen]
    votes_on = {r["cid"]: r["n"] for r in db.all(f"SELECT cid, COUNT(*) n FROM votes WHERE pool = 'mystery' AND {REAL} GROUP BY cid")}
    weights = [WEIGHT[c["model"]["kind"]] * FOCUS_BOOST.get(c["focus"], 1.0) / (1 + votes_on.get(c["cid"], 0)) ** 1.5
               for c in unknown]
    unknowns = _wsample(unknown, weights, BOARD * BOARDS - len(knowns), rng)
    if len(knowns) + len(unknowns) < BOARD:
        raise ApiError(409, "you have sorted every farm we have: thank you!")

    boards = []
    tutorial = knowns[:BOARD] if newcomer else []
    rest_known, rest_unknown = knowns[len(tutorial):], list(unknowns)
    if tutorial:
        rng.shuffle(tutorial)
        boards.append(tutorial)
    while len(boards) < BOARDS and (rest_known or rest_unknown):
        board = [rest_known.pop() for _ in range(min(KNOWN_PER_BOARD, len(rest_known)))]
        while len(board) < BOARD and (rest_unknown or rest_known):
            board.append(rest_unknown.pop() if rest_unknown else rest_known.pop())
        rng.shuffle(board)
        boards.append(board)

    rid = uuid.uuid4().hex[:16]
    db.run("INSERT INTO rounds (id, player_id, game, cards, created_at) VALUES (?, ?, ?, ?, ?)",
           (rid, pid, GAME, json.dumps([{"cid": c["cid"], "board": b} for b, board in enumerate(boards) for c in board]), now()))
    return {
        "round_id": rid,
        "newcomer": newcomer,
        "bins": list(BINS),
        "boards": [[deck.public(c) for c in board] for board in boards],
    }


def _entries(rnd):
    return json.loads(rnd["cards"])


def check_board(ctx, player, rid, body):
    """A sorted board: {board, answers: [{cid, bin}]}. Every site is answered; the results come back."""
    db, deck = ctx.db, ctx.deck
    pid = player["id"]
    rnd = common.get_round(db, player, rid, GAME, open_only=True)
    try:
        board = int(body.get("board"))
    except (TypeError, ValueError):
        raise ApiError(400, "board must be a number")
    cids = [e["cid"] for e in _entries(rnd) if e["board"] == board]
    if not cids:
        raise ApiError(400, "no such board in this round")
    answers = {a.get("cid"): a.get("bin") for a in body.get("answers") or [] if isinstance(a, dict)}
    if set(answers) != set(cids) or any(b not in BINS for b in answers.values()):
        raise ApiError(400, "sort every site on the board into a bin first")
    if db.one(f"SELECT id FROM votes WHERE round_id = ? AND cid IN ({','.join('?' * len(cids))})", (rid, *cids)):
        raise ApiError(409, "this board is checked already")

    results = []
    for cid in cids:
        card = deck.get(cid)
        answer, kind = BINS[answers[cid]]
        out = common.record_vote(db, pid, rid, GAME, card, answer, kind, 0)
        if card["pool"] != "gold" and kind:
            # How the crowd sorted it so far (after the answer, so it cannot anchor).
            kinds = Counter(r["kind"] for r in db.all(
                f"SELECT kind FROM votes WHERE cid = ? AND answer = 'farm' AND player_id != ? AND {REAL}", (cid, pid)))
            out["kind_crowd"] = {"total": sum(kinds.values()), "same": kinds[kind]}
        results.append({"cid": cid, "bin": answers[cid], **out})

    known = [r for r in results if "record" in r]
    clean = bool(known) and all(r["result"] == "match" and (not r["record"]["is_farm"] or r["kind_match"]) for r in known)
    bonus = []
    if clean:
        with db.tx():
            add_points(db, pid, POINTS["clean_board"], f"{GAME}:clean", rid)
        bonus.append(["Clean board", POINTS["clean_board"]])
    return {
        "board": board,
        "results": results,
        "bonus": bonus,
        "clean": clean,
        "points": sum(r["points"] for r in results) + sum(p for _, p in bonus),
        "round_points": common.round_points(db, pid, rid),
        "streak": common.streak(db, rid),
        "boards_left": len({e["board"] for e in _entries(rnd)}) - 1 - board,
    }


def vote(ctx, player, rid, body):
    raise ApiError(400, "sort a whole board, then check it (POST …/boards)")


def finish(ctx, player, rid, body=None):
    db, deck = ctx.db, ctx.deck
    rnd = common.get_round(db, player, rid, GAME)
    if rnd["finished_at"]:
        return json.loads(rnd["summary"])
    votes = db.all("SELECT * FROM votes WHERE round_id = ? ORDER BY id", (rid,))
    if not votes:
        raise ApiError(400, "check a board first")
    gold = [v for v in votes if v["pool"] == "gold"]
    summary = {
        **common.close_round(ctx, player, rid, GAME),
        **common.vote_summary(deck, votes),
        "sites": len(votes),
        "boards": len({e["board"] for e in _entries(rnd) if any(v["cid"] == e["cid"] for v in votes)}),
        "clean_boards": db.value("SELECT COUNT(*) FROM ledger WHERE ref = ? AND reason = ?", (rid, f"{GAME}:clean"), 0),
        "kinds_named": sum(1 for v in votes if v["kind"] not in (None, "unsure")),
        "kinds_matched": sum(v["kind_correct"] or 0 for v in gold),
        "kinds_checked": sum(v["kind_correct"] is not None for v in gold),
    }
    db.run("UPDATE rounds SET summary = ? WHERE id = ?", (json.dumps(summary), rid))
    return summary


ACTIONS = {"boards": check_board}
