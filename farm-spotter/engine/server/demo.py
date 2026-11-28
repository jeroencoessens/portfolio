"""Made-up players for local testing (DEMO=1 or --demo): points on the boards, never a vote.

They let one tester see a leaderboard with neighbours on it. Every row is marked is_demo = 1, shown
with a "demo" tag, and left out of the stats and exports.
"""
from __future__ import annotations

import random

from .progress import add_points, upsert_player
from .store import day_offset

NAMES = [
    "Mira K.", "Tomás", "Ada L.", "Jun", "Sofia R.", "Noor", "Elias", "Priya", "Kofi", "Lena",
    "Mateo", "Yuki", "Aisha", "Finn", "Zoe", "Ravi", "Ines", "Oskar",
]


def seed(db, communities: list[str]) -> int:
    if db.value("SELECT COUNT(*) FROM players WHERE is_demo = 1", (), 0):
        return 0
    rng = random.Random(7)
    with db.tx():
        for i, name in enumerate(NAMES):
            pid = f"demo-{i:02d}"
            upsert_player(db, pid, name, communities[i % len(communities)], is_demo=1)
            skill = rng.uniform(0.5, 1.6)
            for d in range(-6, 1):
                if rng.random() < 0.65:
                    add_points(db, pid, max(250, int(rng.gauss(1150, 400) * skill)), "demo", None, day=day_offset(d))
            streak = rng.randint(0, 9)
            db.run(
                "UPDATE players SET streak = ?, best_streak = ?, last_play_day = ? WHERE id = ?",
                (streak, streak, day_offset(-rng.randint(0, 1)), pid),
            )
    return len(NAMES)
