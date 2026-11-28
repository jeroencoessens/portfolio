#!/usr/bin/env python3
"""Build the static Farm Spotter test site (farm-spotter/) and its deck (data/farm-spotter/).

The game lives in its own private repository, ../Dreadnought/farm-mapping-games, where it runs on a
small Python server. GitHub Pages cannot run a server, so this test copy runs the same Python game
rules in the browser (Pyodide, see farm-spotter/README.md). This script is the only bridge between
the two folders: run it again whenever the game changes, and the copy follows. It never writes to the
game's repository.

What it does:

  1. Deck. Takes the Atlas release already published in this repository
     (farm-map-game/farm-mapping-web-main/public/data/), keeps only the sites in Southeast Asia and
     Brazil, and runs the game's own scripts/extract_dataset.py on that subset. No newer or private
     Atlas data is used, so nothing new becomes public. The model's 10 m patches come from the same
     published release (_patches/), where it has one for a site.
     → data/farm-spotter/cards.json, explore.json, missions.json, patches/<cid>.jpg, build.json

  2. Code. Copies the game's web/ (the arcade, the games, the stats page) and server/ (the rules),
     turns the site-root paths ("/shared/…") into relative ones so it works under
     jeroencoessens.github.io/portfolio/farm-spotter/, and points shared/api.js at the in-browser
     engine instead of the server.
     → farm-spotter/index.html, shared/, games/, stats/, engine/server.json, engine/manifest.json

Hand-written files that this script leaves alone: farm-spotter/engine/client.js, worker.js,
bridge.py and farm-spotter/README.md.

  python3 tools/build_farm_spotter.py
  python3 tools/build_farm_spotter.py --games-repo ~/REPOS/Dreadnought/farm-mapping-games --release world_v10_fourclass_r4_c_s44

Standard library only, Python 3.9+.
"""
from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "farm-spotter"
DECK = ROOT / "data" / "farm-spotter"
ATLAS = ROOT / "farm-map-game" / "farm-mapping-web-main" / "public" / "data"
GAMES_REPO = ROOT.parent.parent / "Dreadnought" / "farm-mapping-games"

# The newest published release whose model is the one the game's current deck uses (arm C, seed 44).
RELEASE = "world_v10_fourclass_r4_c_s44"
PATCH_HASH = "cc5a6ebb502a"  # the published patch set: _patches/<site id>_<hash>.jpg
SOUTHEAST_ASIA = "BRN KHM IDN LAO MYS MMR PHL SGP THA TLS VNM".split()
COUNTRIES = SOUTHEAST_ASIA + ["BRA"]
DEEP_REGIONS = "BRA,IDN,THA,VNM,MYS,PHL"  # countries with enough sites for a round of their own
EXPLORE_REGIONS = "Southeast Asia,Latin America"  # Latin America holds only Brazil in the subset
SYNCED = ["index.html", "shared", "games", "stats"]  # what comes from the game's web/


def log(msg: str) -> None:
    print(msg, flush=True)


# ------------------------------------------------------------------------------------------------
# 1. The deck


def subset_release(atlas: Path, release: str, countries: set[str], out: Path) -> int:
    """A copy of one published release holding only the sites in `countries`, laid out like the Atlas."""
    registry = json.loads((atlas / "registry.json").read_text())
    rel = next((d for d in registry["datasets"] if d["id"] == release), None)
    if rel is None:
        sys.exit(f"release {release!r} is not in {atlas / 'registry.json'}")
    src = atlas / rel.get("dir", rel["id"])
    dst = out / "public" / "data" / rel.get("dir", rel["id"])
    dst.mkdir(parents=True)

    keep = set()
    with gzip.open(src / "points.csv.gz", "rt", newline="") as fh, gzip.open(dst / "points.csv.gz", "wt", newline="") as wh:
        reader = csv.DictReader(fh)
        writer = csv.DictWriter(wh, fieldnames=reader.fieldnames)
        writer.writeheader()
        for row in reader:
            if row.get("ADM0") in countries:
                keep.add(row["id"])
                writer.writerow(row)

    geo = json.loads((src / "points.geojson").read_text())
    geo["features"] = [f for f in geo["features"] if f["properties"]["id"] in keep]
    (dst / "points.geojson").write_text(json.dumps(geo, separators=(",", ":")))
    shutil.copy(src / "meta.json", dst / "meta.json")
    (out / "public" / "data" / "registry.json").write_text(json.dumps({"datasets": [{**rel, "n_points": len(keep)}]}))
    return len(keep)


def build_deck(games: Path, atlas: Path, release: str) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        n = subset_release(atlas, release, set(COUNTRIES), tmp / "web")
        log(f"subset   {n:,} sites of {release} in {len(COUNTRIES)} countries (Southeast Asia + Brazil)")
        subprocess.run(
            [sys.executable, str(games / "scripts" / "extract_dataset.py"),
             "--web-repo", str(tmp / "web"), "--release", release, "--out", str(tmp / "deck"), "--no-patches",
             "--regions", DEEP_REGIONS, "--explore-regions", EXPLORE_REGIONS,
             "--missions", str(games / "data" / "missions.json")],
            check=True,
        )
        deck = json.loads((tmp / "deck" / "cards.json").read_text())
        explore = json.loads((tmp / "deck" / "explore.json").read_text())

    if DECK.exists():
        shutil.rmtree(DECK)
    (DECK / "patches").mkdir(parents=True)

    # The model's view, from the release's published patch set (128 px of 10 m, the model sees the middle 64).
    n_patches = 0
    for card in deck["cards"]:
        jpg = atlas / "_patches" / f"{card['src']}_{PATCH_HASH}.jpg"
        if jpg.exists():
            shutil.copy(jpg, DECK / "patches" / f"{card['cid']}.jpg")
            card["patch"] = True
            n_patches += 1
    deck["meta"]["patch"] = {
        "source": "Copernicus Sentinel-2 (the patch set published with the Atlas release)",
        "resolution_m": 10.0, "patch_px": 128, "model_px": 64, "date_range": None,
    }
    deck["meta"]["subset"] = {"countries": COUNTRIES, "note": "test deck for the static portfolio copy"}

    # The static copy has no team to add next month's mission: the last one stays open.
    missions = json.loads((games / "data" / "missions.json").read_text())
    if missions.get("missions"):
        missions["missions"][-1]["end"] = "2099-12-31"
        missions["about"] = ("Copied from farm-mapping-games by tools/build_farm_spotter.py; the last mission's end "
                             "is moved to 2099 so the test site always has one. " + missions.get("about", ""))

    (DECK / "cards.json").write_text(json.dumps(deck, ensure_ascii=False, separators=(",", ":")))
    (DECK / "explore.json").write_text(json.dumps(explore, ensure_ascii=False, indent=1))
    (DECK / "missions.json").write_text(json.dumps(missions, ensure_ascii=False, indent=2))

    pools: dict[str, int] = {}
    countries: dict[str, int] = {}
    for c in deck["cards"]:
        pools[c["pool"]] = pools.get(c["pool"], 0) + 1
        countries[c["country"]] = countries.get(c["country"], 0) + 1
    (DECK / "build.json").write_text(json.dumps({
        "built": date.today().isoformat(),
        "by": "tools/build_farm_spotter.py",
        "release": {"id": deck["meta"]["release"], "version": deck["meta"]["version"], "date": deck["meta"]["release_date"]},
        "source": str(atlas.relative_to(ROOT)) if atlas.is_relative_to(ROOT) else str(atlas),
        "countries": dict(sorted(countries.items(), key=lambda kv: -kv[1])),
        "cards": len(deck["cards"]), "pools": pools, "patches": n_patches,
        "missions": [m["id"] for m in missions.get("missions", [])],
        "explore_areas": len(explore.get("areas", [])),
    }, ensure_ascii=False, indent=2) + "\n")
    log(f"deck     {len(deck['cards']):,} cards ({pools}), {n_patches:,} patches → {DECK.relative_to(ROOT)}/")


# ------------------------------------------------------------------------------------------------
# 2. The code

ROOT_PATH = re.compile(r"""(["'`(])/(shared|games|stats)/""")
ROOT_LINK = re.compile(r"""href=(["'])/\1""")


def relativize(path: Path, depth: int) -> None:
    prefix = "./" if depth == 0 else "../" * depth
    text = path.read_text()
    out = ROOT_PATH.sub(lambda m: f"{m.group(1)}{prefix}{m.group(2)}/", text)
    out = ROOT_LINK.sub(lambda m: f"href={m.group(1)}{prefix}{m.group(1)}", out)
    if out != text:
        path.write_text(out)


def sync_code(games: Path) -> None:
    web = games / "web"
    SITE.mkdir(exist_ok=True)
    for name in SYNCED:
        target = SITE / name
        if target.is_dir():
            shutil.rmtree(target)
        elif target.exists():
            target.unlink()
        src = web / name
        if src.is_dir():
            shutil.copytree(src, target, ignore=shutil.ignore_patterns(".DS_Store"))
        else:
            shutil.copy(src, target)

    for path in SITE.rglob("*"):
        rel = path.relative_to(SITE)
        if rel.parts[0] not in SYNCED or path.suffix not in (".html", ".js", ".css", ".json"):
            continue
        # registry.json is read by the arcade (the site's root), so its paths are relative to that
        depth = 0 if rel == Path("games/registry.json") else len(rel.parts) - 1
        relativize(path, depth)

    # The game's rules, packed into one JSON file: GitHub Pages (Jekyll) does not publish files whose
    # name starts with "_", such as __init__.py, and one file is one download instead of two dozen.
    old = SITE / "engine" / "server"  # earlier builds copied the .py files one by one
    if old.exists():
        shutil.rmtree(old)
    src = games / "server"
    bundle = {f"/app/server/{p.relative_to(src).as_posix()}": p.read_text()
              for p in sorted(src.rglob("*.py")) if "__pycache__" not in p.parts}
    (SITE / "engine" / "server.json").write_text(json.dumps({
        "built": date.today().isoformat(),
        "about": f"farm-mapping-games/server, unmodified, packed by tools/build_farm_spotter.py: path in Pyodide's file system → source.",
        "files": bundle,
    }, ensure_ascii=False, indent=1) + "\n")

    files = {"/app/web/games/registry.json": "games/registry.json"}
    for name in ("cards.json", "missions.json", "explore.json"):
        files[f"/app/data/{name}"] = f"../data/farm-spotter/{name}"
    (SITE / "engine" / "manifest.json").write_text(json.dumps({
        "built": date.today().isoformat(),
        "about": "What the in-browser engine loads into Pyodide's file system: the game's rules (bundle) and these files (path there → URL from farm-spotter/).",
        "bundle": "engine/server.json",
        "files": files,
    }, indent=1) + "\n")
    log(f"code     web/ and server/ ({len(bundle)} Python files, packed) → {SITE.relative_to(ROOT)}/")
    stamp_version()


def stamp_version() -> None:
    """A version for this build, from everything the engine loads, carried in shared/api.js's import.

    GitHub Pages lets browsers keep files for 10 minutes, and a page could otherwise run a new
    client.js with an old worker or deck. client.js passes the version on to the worker and every
    file it loads, so a new build is a new set of URLs, and an unchanged build keeps its cache.
    """
    h = hashlib.sha1()
    engine = sorted((SITE / "engine").glob("*")) + sorted(DECK.glob("*.json"))
    for path in engine + [SITE / "games" / "registry.json"]:
        if path.is_file() and path.name != "build.json":
            h.update(path.name.encode())
            h.update(path.read_bytes())
    version = h.hexdigest()[:10]
    (SITE / "shared" / "api.js").write_text(
        "// Static test copy: the game's API, answered in the browser by the Python game rules (Pyodide)\n"
        "// instead of by the server. Written by tools/build_farm_spotter.py; see farm-spotter/README.md.\n"
        "// ?v= is this build's version (a hash of the engine and the deck): it keeps browsers from\n"
        "// mixing files from two builds. Run the build script after any change to engine/ or the deck.\n"
        f'export * from "../engine/client.js?v={version}";\n'
    )
    log(f"version  {version} (shared/api.js)")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--games-repo", type=Path, default=GAMES_REPO, help=f"default {GAMES_REPO}")
    ap.add_argument("--atlas-data", type=Path, default=ATLAS, help="a published Atlas public/data folder")
    ap.add_argument("--release", default=RELEASE, help=f"default {RELEASE}")
    ap.add_argument("--code-only", action="store_true", help="only copy the code, keep the deck")
    ap.add_argument("--version-only", action="store_true",
                    help="only stamp a new version (after editing farm-spotter/engine/ by hand)")
    args = ap.parse_args()
    if args.version_only:
        return version_only()
    games = args.games_repo.expanduser().resolve()
    if not (games / "server" / "app.py").exists():
        sys.exit(f"{games} does not look like farm-mapping-games (no server/app.py)")
    if not args.code_only:
        build_deck(games, args.atlas_data.expanduser().resolve(), args.release)
    sync_code(games)


def version_only() -> None:
    """After editing engine/client.js, worker.js or bridge.py by hand: a new version, nothing copied."""
    stamp_version()


if __name__ == "__main__":
    main()
