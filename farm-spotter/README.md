# Farm Spotter: static test copy

A copy of the Farm Spotter arcade (Farm or Not?, Mission Map, Sort the Barns, and the stats page) that
runs on GitHub Pages with no server. The real project lives in its own private repository,
`~/REPOS/Dreadnought/farm-mapping-games`, and is not changed by anything here.

Open it at `farm-spotter/` on the portfolio site. Locally, serve the repository root with any static
server (for example `python3 -m http.server 8099`) and open http://localhost:8099/farm-spotter/.

## How it works without a server

The game normally runs on a small Python server that holds the deck, the rules, the points and the
leaderboards. Here, that same Python code runs inside the browser:

```
page ── api("/api/…") ──▶ engine/client.js ──▶ engine/worker.js (a Web Worker)
                                                 └─ Pyodide (Python in WebAssembly)
                                                    └─ engine/bridge.py → the game's server/ (unchanged, packed in engine/server.json)
                                                       └─ SQLite, kept in the browser's IndexedDB
```

- **Rules**: `engine/server.json` holds an unmodified copy of the game's `server/`, packed into one
  file (GitHub Pages does not publish files starting with `_`, such as `__init__.py`). The worker
  unpacks it inside Pyodide, and `engine/bridge.py` calls its routes directly instead of through
  `http.server`.
- **Data**: the deck is `data/farm-spotter/` at the repository root (see `data/README.md`).
- **Game state** (players, votes, points) lives in this browser only, in IndexedDB. It is never shared
  between visitors: every visitor plays against the made-up demo players. Add `?reset=1` to any page
  to start over.
- **Imagery** comes straight from Esri World Imagery (the real server proxies it to hide where sites
  are; this copy's data is already public, so it does not need to).
- **Developer tools** (undo, the model's prediction): add `?dev=1` to a game's address.

The first visit downloads Pyodide (about 10 MB, from cdn.jsdelivr.net); after that, a page starts in
about a second.

## Files

| | |
|---|---|
| `index.html`, `shared/`, `games/`, `stats/` | the game's front end, copied by the build script (site-root paths made relative) |
| `shared/api.js` | written by the build script: re-exports `engine/client.js` |
| `engine/server.json`, `engine/manifest.json` | the game's rules (packed) and the list of files the engine loads, written by the build script |
| `engine/client.js`, `engine/worker.js`, `engine/bridge.py` | the in-browser engine (hand-written) |

## Updating

When the game changes in its own repository, copy it again:

```bash
python3 tools/build_farm_spotter.py              # code and deck
python3 tools/build_farm_spotter.py --code-only  # code only
```

Don't edit the copied files by hand: the next build overwrites them. Change the hand-written engine
files or the build script instead.
