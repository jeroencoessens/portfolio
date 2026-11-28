"""python3 -m server [--port 8787] [--host 127.0.0.1] [--demo] [--dev]"""
import argparse

from . import config
from .app import serve

ap = argparse.ArgumentParser(prog="python3 -m server", description="Farm Spotter game server")
ap.add_argument("--host", help="default 127.0.0.1 (HOST)")
ap.add_argument("--port", type=int, help="default 8787 (PORT)")
ap.add_argument("--demo", action="store_true", help="add made-up players to the leaderboards (DEMO=1)")
ap.add_argument("--dev", action="store_true", help="developer access for anyone opening a game with ?dev=1 (local use only)")
args = ap.parse_args()
if args.dev:
    config.DEV_OPEN = True
serve(args.host, args.port, True if args.demo else None)
