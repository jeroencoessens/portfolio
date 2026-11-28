"""How many animals a farm holds, roughly: the end-of-round "animals you came across" tally.

The model is to estimate this for every prediction. Until a release carries that estimate (the deck
would hold it as card["model"]["animals"]), a placeholder stands in: a typical size per kind of farm,
varied per site. Every total built on it says so (`placeholder: True`), and the game shows it.
"""
from __future__ import annotations

# Typical animals on a site at one time, by the model's kind. Placeholder figures, not data.
TYPICAL = {"poultry": 35_000, "pigs": 2_500, "cattle": 900}


def _round2(n: float) -> int:
    """Two significant figures: 41,234 → 41,000."""
    if n < 100:
        return int(round(n))
    digits = len(str(int(n))) - 2
    return int(round(n, -digits))


def estimate(card: dict) -> tuple[int, bool]:
    """(animals, is_placeholder) for a site the model calls a farm."""
    model = card["model"]
    if model.get("animals") is not None:
        return int(model["animals"]), False
    base = TYPICAL.get(model["kind"], 0)
    jitter = 0.5 + (int(card["cid"][1:7], 16) % 1000) / 1000  # 0.5 … 1.5, the same for a site every time
    return _round2(base * jitter), True


def tally(cards: list[dict]) -> dict:
    """The farms in a round that the player and the model both called farms."""
    by_kind: dict[str, int] = {}
    placeholder = False
    for card in cards:
        n, guess = estimate(card)
        by_kind[card["model"]["kind"]] = by_kind.get(card["model"]["kind"], 0) + n
        placeholder = placeholder or guess
    return {
        "farms": len(cards),
        "animals": _round2(sum(by_kind.values())),
        "by_kind": by_kind,
        "placeholder": placeholder,
    }
