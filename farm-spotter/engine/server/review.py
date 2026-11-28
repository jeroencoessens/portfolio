"""Sites flagged for the team: where a player's answer contradicts the model.

Nothing is stored for it: the queue is derived from the votes, so it is always current. Only unknown
(mystery) sites count; on known sites a disagreement says more about the player than the model.
A flag is high priority when the model was confident (config.HIGH_PRIORITY_CONF); players see that
as a stronger flag, never as a number.
"""
from __future__ import annotations

import re
from collections import defaultdict
from datetime import date

from . import config, crowd


def disagrees(card: dict, answer: str) -> bool:
    return answer in ("farm", "not_farm") and (answer == "farm") != (card["model"]["cls"] != 0)


def priority(card: dict) -> str:
    return "high" if card["model"]["conf"] >= config.HIGH_PRIORITY_CONF else "normal"


def queue(db, deck, trusts=None) -> list[dict]:
    """Every flagged site, most urgent first: high priority, then the most trusted disagreement."""
    trusts = trusts if trusts is not None else crowd.trust_by_player(db)
    by_cid = defaultdict(list)
    for v in db.all(
        "SELECT v.cid, v.player_id, v.answer FROM votes v JOIN players p ON p.id = v.player_id "
        "WHERE p.is_demo = 0 AND v.pool = 'mystery'"
    ):
        by_cid[v["cid"]].append(v)
    out = []
    for cid, votes in by_cid.items():
        card = deck.get(cid)
        if not card:
            continue
        against = [v for v in votes if disagrees(card, v["answer"])]
        if not against:
            continue
        out.append(
            {
                "cid": cid,
                "id": card["src"],
                "focus": card["focus"],
                "priority": priority(card),
                "model_class": card["model"]["cls"],
                "model_conf": card["model"]["conf"],
                "voters": len(votes),
                "disagree": len(against),
                "weight": round(sum(crowd.weight(trusts.get(v["player_id"], crowd.trust(0, 0))) for v in against), 3),
            }
        )
    out.sort(key=lambda r: (r["priority"] != "high", -r["weight"], -r["model_conf"]))
    return out


def model_info(meta: dict) -> dict:
    """The model as players meet it: its version, when it was trained, when the next one is due."""
    m = re.search(r"_v(\d+)", meta.get("release") or "")
    n = int(m.group(1)) if m else None
    name = config.MODEL_NAME or (f"v{n}" if n else "current")
    nxt = f"v{n + 1}" if n and not config.MODEL_NAME else "the next version"
    trained = None
    try:
        trained = date.fromisoformat(meta.get("release_date") or "").strftime("%B %Y")
    except ValueError:
        pass
    return {"name": name, "next_name": nxt, "trained": trained, "next_update": config.NEXT_MODEL_UPDATE}
