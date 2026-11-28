"""How far to trust each player, and what the crowd says about a site.

Trust comes only from known (gold) sites: a Beta(2, 1) prior on the share answered right, so a new
player starts at 2/3. A vote weighs the log-odds of its author's trust, clipped at a coin toss: a
random swiper (about 50 % on known sites) adds nothing to the consensus. Demo players and testers
never count.
"""
from __future__ import annotations

import math

from .store import REAL

MIN_VOTERS = 3       # decisive votes (farm / not farm) before a site can settle
MIN_WEIGHT = 2.0     # summed vote weight before a site can settle
SETTLE_SHARE = 0.75  # weighted share the leading answer needs
CONTESTED_AT = 6     # decisive votes after which an unsettled site counts as contested


def trust(correct: int, answered: int) -> float:
    return (correct + 2) / (answered + 3)


def weight(t: float) -> float:
    t = min(max(t, 0.5), 0.98)
    return math.log(t / (1 - t))


def trust_by_player(db) -> dict[str, float]:
    rows = db.all(
        "SELECT player_id, COUNT(*) n, SUM(correct) c FROM votes "
        f"WHERE pool = 'gold' AND correct IS NOT NULL AND {REAL} GROUP BY player_id"
    )
    return {r["player_id"]: trust(r["c"] or 0, r["n"]) for r in rows}


def tally(votes: list[dict], trusts: dict[str, float]) -> dict:
    """Counts and the weighted verdict for one site's votes."""
    counts = {"farm": 0, "not_farm": 0, "unsure": 0}
    w = {"farm": 0.0, "not_farm": 0.0}
    for v in votes:
        counts[v["answer"]] += 1
        if v["answer"] in w:
            w[v["answer"]] += weight(trusts.get(v["player_id"], trust(0, 0)))
    decisive = counts["farm"] + counts["not_farm"]
    total_w = w["farm"] + w["not_farm"]
    lead = "farm" if w["farm"] >= w["not_farm"] else "not_farm"
    share = (w[lead] / total_w) if total_w else 0.0
    if decisive >= MIN_VOTERS and total_w >= MIN_WEIGHT and share >= SETTLE_SHARE:
        status = "settled"
    elif decisive >= CONTESTED_AT:
        status = "contested"
    else:
        status = "open"
    return {
        **counts,
        "voters": len(votes),
        "share": round(share, 3),
        "status": status,
        "verdict": lead if status == "settled" else None,
    }


def site(db, cid: str, trusts: dict[str, float] | None = None, exclude_player: str | None = None) -> dict:
    votes = db.all(f"SELECT player_id, answer FROM votes WHERE cid = ? AND {REAL}", (cid,))
    if exclude_player:
        votes = [v for v in votes if v["player_id"] != exclude_player]
    return tally(votes, trusts if trusts is not None else trust_by_player(db))


def all_sites(db, trusts: dict[str, float] | None = None) -> dict[str, dict]:
    """Tallies for every site with mystery votes (for stats and payouts; fine at prototype scale)."""
    trusts = trusts if trusts is not None else trust_by_player(db)
    by_cid: dict[str, list] = {}
    for v in db.all(f"SELECT cid, player_id, answer FROM votes WHERE pool = 'mystery' AND {REAL}"):
        by_cid.setdefault(v["cid"], []).append(v)
    return {cid: tally(vs, trusts) for cid, vs in by_cid.items()}
