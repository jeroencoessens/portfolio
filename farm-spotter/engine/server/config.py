"""Settings, all from environment variables (defaults suit local development)."""
from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"
DATA_DIR = Path(os.environ.get("DATA_DIR", ROOT / "data"))
STATE_DIR = Path(os.environ.get("STATE_DIR", DATA_DIR / "state"))
DB_PATH = Path(os.environ.get("DB_PATH", STATE_DIR / "games.sqlite"))

HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8787"))

# The sharp imagery behind every card, proxied so the browser never learns a site's coordinates.
# The Atlas shows Esri World Imagery; check its terms before a public launch (docs/GAME_IDEAS.md).
TILE_URL = os.environ.get(
    "TILE_URL",
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
)
TILE_ATTRIBUTION = os.environ.get(
    "TILE_ATTRIBUTION", "Imagery © Esri, Vantor, Earthstar Geographics, and the GIS User Community"
)

ROUND_SIZE = int(os.environ.get("ROUND_SIZE", "15"))

# Farm or Not? comes in two editions. "local" keeps a round inside the community's own country (the
# platform passes ?region=BR; a player without one picks it). "focus" always plays FOCUS_REGION, the
# region the project wants mapped first. A country is playable once the deck holds REGION_MIN_SITES of
# its sites; scripts/extract_dataset.py --regions gives a country a deep deck.
FOCUS_REGION = os.environ.get("FOCUS_REGION", "IDN").upper()
REGION_MIN_SITES = int(os.environ.get("REGION_MIN_SITES", "250"))

# Mission Map: this month's area, from MISSIONS_PATH (the one whose dates hold today), or an area the
# player picks from EXPLORE_PATH (the explore edition). A round has
# MISSION_MOVES moves: checking a site or pinning a farm the map has no site for. A pinned farm is
# recorded as missed once MISSED_CONFIRM_PLAYERS different players pin within MISSED_RADIUS_M of it.
MISSIONS_PATH = Path(os.environ.get("MISSIONS_PATH", DATA_DIR / "missions.json"))
EXPLORE_PATH = Path(os.environ.get("EXPLORE_PATH", DATA_DIR / "explore.json"))  # written by the extraction
MISSION_MOVES = int(os.environ.get("MISSION_MOVES", "10"))
MISSED_RADIUS_M = float(os.environ.get("MISSED_RADIUS_M", "150"))
MISSED_CONFIRM_PLAYERS = int(os.environ.get("MISSED_CONFIRM_PLAYERS", "3"))

# The live model: a prediction for any spot from fresh Sentinel-2 imagery (server/live_model.py).
# Not connected yet; without LIVE_MODEL_URL players get test answers, labelled as such, after
# LIVE_MODEL_TEST_DELAY seconds (so the waiting feels like the real thing).
LIVE_MODEL_URL = os.environ.get("LIVE_MODEL_URL", "")
LIVE_MODEL_TEST_DELAY = float(os.environ.get("LIVE_MODEL_TEST_DELAY", "1.6"))

# What players are told about the model their votes feed. The version comes from the deck's release
# id ("world_v10_…" → "v10") unless MODEL_NAME is set. NEXT_MODEL_UPDATE is the team's own estimate
# of the next release, shown as is: keep it current.
MODEL_NAME = os.environ.get("MODEL_NAME", "")
NEXT_MODEL_UPDATE = os.environ.get("NEXT_MODEL_UPDATE", "early 2027")

# A player disagreeing with the model puts the site on the review queue; when the model's top class
# probability is at least this, the flag is high priority. Players never see the number.
HIGH_PRIORITY_CONF = float(os.environ.get("HIGH_PRIORITY_CONF", "0.9"))

# DEMO=1 adds made-up players to the leaderboards (points only, never votes), so a lone tester
# sees how the social side feels. Their rows carry is_demo = 1 and stay out of every export.
DEMO = os.environ.get("DEMO", "") == "1"

# Developer access (undo, the model's prediction before answering, both feedback styles). Off unless
# DEV_KEY is set (the page then needs ?dev=<key>) or the server runs with --dev (any ?dev= works: local
# use only). Players who use it are marked as testers and their votes leave the data.
DEV_KEY = os.environ.get("DEV_KEY", "")
DEV_OPEN = os.environ.get("DEV_OPEN", "") == "1"

# Communities stand in for the activist platforms' groups until a platform passes its own.
DEFAULT_COMMUNITIES = [
    c.strip()
    for c in os.environ.get(
        "COMMUNITIES", "Night Owls Collective,Green Valley Crew,Harbour City Activists,Open Skies Network"
    ).split(",")
    if c.strip()
]
