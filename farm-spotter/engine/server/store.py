"""SQLite persistence (standard library). One connection, guarded by a lock: plenty for a prototype.

Votes and points are append-only rows, like the Atlas's annotations: leaderboards and consensus are
derived from them, never stored as totals.
"""
from __future__ import annotations

import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS players (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  community     TEXT NOT NULL,
  is_demo       INTEGER NOT NULL DEFAULT 0,   -- 0 a real player, 1 a demo player, 2 a tester (see REAL)
  streak        INTEGER NOT NULL DEFAULT 0,   -- days in a row with a finished round
  best_streak   INTEGER NOT NULL DEFAULT 0,
  last_play_day TEXT,
  created_at    TEXT NOT NULL,
  last_seen     TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rounds (
  id          TEXT PRIMARY KEY,
  player_id   TEXT NOT NULL REFERENCES players(id),
  game        TEXT NOT NULL,
  cards       TEXT NOT NULL,                  -- JSON: [{cid, tutorial, repeat}]
  created_at  TEXT NOT NULL,
  finished_at TEXT,
  summary     TEXT                            -- JSON, once finished
);
CREATE TABLE IF NOT EXISTS votes (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id     TEXT,
  player_id    TEXT NOT NULL REFERENCES players(id),
  game         TEXT NOT NULL,
  cid          TEXT NOT NULL,
  src          TEXT NOT NULL,                 -- the Atlas site id
  pool         TEXT NOT NULL,                 -- gold | mystery
  answer       TEXT NOT NULL,                 -- farm | not_farm | unsure
  kind         TEXT,                          -- poultry | pigs | cattle | fish | other | unsure
  label        TEXT NOT NULL,                 -- the taxonomy.yaml label id the answer means
  ms           INTEGER,                       -- time on the card
  correct      INTEGER,                       -- gold only: 1 / 0, NULL for "not sure"
  kind_correct INTEGER,
  beat_bot     INTEGER NOT NULL DEFAULT 0,    -- matched our records where the model was wrong (API: model_missed)
  first        INTEGER NOT NULL DEFAULT 0,    -- first vote anyone cast on this site
  credited     INTEGER NOT NULL DEFAULT 0,    -- mystery: 1 paid out as confirmed, 2 settled against
  created_at   TEXT NOT NULL,
  UNIQUE (player_id, cid, game)
);
CREATE INDEX IF NOT EXISTS votes_cid ON votes (cid);
CREATE INDEX IF NOT EXISTS votes_player ON votes (player_id);
CREATE TABLE IF NOT EXISTS ledger (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id  TEXT NOT NULL REFERENCES players(id),
  points     INTEGER NOT NULL,
  reason     TEXT NOT NULL,
  ref        TEXT,                            -- round id, vote id …
  day        TEXT NOT NULL,                   -- UTC date, for the daily / weekly boards
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ledger_day ON ledger (day);
CREATE INDEX IF NOT EXISTS ledger_player ON ledger (player_id);
CREATE TABLE IF NOT EXISTS badges (
  player_id TEXT NOT NULL REFERENCES players(id),
  badge     TEXT NOT NULL,
  earned_at TEXT NOT NULL,
  PRIMARY KEY (player_id, badge)
);
-- A site shown again to a player who answered it in an earlier round: how consistent are answers?
-- Kept apart from votes, so the crowd counts each player once per site.
CREATE TABLE IF NOT EXISTS repeats (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id   TEXT NOT NULL,
  player_id  TEXT NOT NULL REFERENCES players(id),
  game       TEXT NOT NULL,
  cid        TEXT NOT NULL,
  src        TEXT NOT NULL,
  vote_id    INTEGER NOT NULL,              -- the first answer, in votes
  answer     TEXT NOT NULL,
  kind       TEXT,
  same       INTEGER NOT NULL,              -- 1: the same farm / not farm / not sure as the first time
  same_kind  INTEGER,                       -- both times a farm with a kind: 1 if the same kind
  ms         INTEGER,
  created_at TEXT NOT NULL,
  UNIQUE (round_id, cid)
);
-- Mission Map: a farm a player pinned where the map has no site. Players never see each other's pins;
-- several pins close together, from different players, make a confirmed missed farm (server/missions.py).
CREATE TABLE IF NOT EXISTS pins (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id     TEXT NOT NULL,
  player_id    TEXT NOT NULL REFERENCES players(id),
  mission      TEXT NOT NULL,
  lat          REAL NOT NULL,
  lng          REAL NOT NULL,
  kind         TEXT,                        -- poultry | pigs | cattle | fish | other | unsure
  label        TEXT NOT NULL,               -- the taxonomy.yaml label id
  model_farm   INTEGER,                     -- the live model's answer, when the player asked it
  model_kind   TEXT,
  model_conf   REAL,                        -- never shown to players
  model_source TEXT,                        -- live | test
  model_at     TEXT,
  credited     INTEGER NOT NULL DEFAULT 0,  -- 1 once paid as part of a confirmed missed farm
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS pins_mission ON pins (mission);
-- Mission Map: the zoom-16 tiles a player looked at closely (frame tile numbers of the area). Where
-- players searched and pinned nothing is as useful to the team as a pin (server/missions.py).
CREATE TABLE IF NOT EXISTS looks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  round_id   TEXT NOT NULL,
  player_id  TEXT NOT NULL REFERENCES players(id),
  area       TEXT NOT NULL,
  tx         INTEGER NOT NULL,
  ty         INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (area, player_id, tx, ty)
);
CREATE TABLE IF NOT EXISTS flags (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id  TEXT NOT NULL,
  cid        TEXT NOT NULL,
  src        TEXT NOT NULL,
  note       TEXT,
  created_at TEXT NOT NULL
);
"""

# Columns added after the first release, so an existing database keeps working.
MIGRATIONS = [
    ("rounds", "region", "TEXT"),   # ISO3 of a regional round, NULL for the whole world
    ("ledger", "item", "TEXT"),     # what a row pays for: v<vote id>, r<repeat id>, p<pin id>
    ("rounds", "mission", "TEXT"),  # the Mission Map area a mission round plays
]

# Votes that count: not from demo players or testers.
REAL = "player_id IN (SELECT id FROM players WHERE is_demo = 0)"


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def today() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def day_offset(days: int) -> str:
    return (datetime.now(timezone.utc).date() + timedelta(days=days)).isoformat()


class Store:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(path), check_same_thread=False, isolation_level=None)
        self.conn.row_factory = sqlite3.Row
        self.lock = threading.RLock()
        with self.lock:
            self.conn.execute("PRAGMA journal_mode=WAL")
            self.conn.execute("PRAGMA foreign_keys=ON")
            self.conn.executescript(SCHEMA)
            for table, column, kind in MIGRATIONS:
                if column not in {r[1] for r in self.conn.execute(f"PRAGMA table_info({table})")}:
                    self.conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {kind}")

    def all(self, sql: str, args=()) -> list[dict]:
        with self.lock:
            return [dict(r) for r in self.conn.execute(sql, args)]

    def one(self, sql: str, args=()) -> dict | None:
        with self.lock:
            row = self.conn.execute(sql, args).fetchone()
            return dict(row) if row else None

    def value(self, sql: str, args=(), default=None):
        with self.lock:
            row = self.conn.execute(sql, args).fetchone()
            return default if row is None or row[0] is None else row[0]

    def run(self, sql: str, args=()) -> sqlite3.Cursor:
        with self.lock:
            return self.conn.execute(sql, args)

    @contextmanager
    def tx(self):
        """A write transaction; the lock is re-entrant, so helpers can be called inside."""
        with self.lock:
            self.conn.execute("BEGIN IMMEDIATE")
            try:
                yield self
            except BaseException:
                self.conn.execute("ROLLBACK")
                raise
            else:
                self.conn.execute("COMMIT")
