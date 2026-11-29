# GeoSpotter: project memory for agents

Read this first. It condenses the decisions, gotchas and testing tricks from the build sessions
(Nov 2026). **Keep it up to date**: when you change behaviour, fix a non-obvious bug or learn
something about an external service, add it here in the same change. Details live in
[README.md](README.md) (how to run and test, for humans) and [docs/DECISIONS.md](docs/DECISIONS.md)
(research with sources).

## What it is

- A browser location game prototype (Pokémon GO / geocaching style) with a **pro-animal theme**.
  Real places become 3D objects on a tilted stylised map around your GPS position.
  - **good:** parks, nature, shelters/sanctuaries, vegan food. Walking into range pays points (30 min cooldown).
  - **bad:** zoos, aquariums, enclosures, butchers, slaughterhouses, hunting stands, farm sheds, fish farms.
    You walk up and tap **Liberate** / **Bear witness** for points; one time only, and symbolic, in-game.
  - **neutral:** monuments, art, water (fountains, drinking water, named ponds), squares/plazas, culture, Wikipedia landmarks.
    They light up gold in range, no points.
- Lives in the owner's portfolio repo as `GeoSpotter/`.
  - Hosted on GitHub Pages: https://jeroencoessens.github.io/portfolio/GeoSpotter/ (case-sensitive).
  - Linked from the portfolio's **Field tests** section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`).

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps
  (computer + phone) and say what you could not verify (usually: a real phone).
- Ask when direction is unclear; otherwise state assumptions and continue.
- **Constraints:**
  - No build step: plain ES modules, CDN versions pinned in the import map (MapLibre GL JS 6.18.0, three.js r187).
  - No backend, no secrets. Any future key must be referrer-restricted and treated as public.
  - Small modules, no over-engineering.
- **Verify external APIs against current docs.** Mark anything unverified.
- **Keep the docs current:** README "Testing steps" and this file.

## Architecture (data flow)

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► ThreeLayer (3D), UI
                                             │              └► Progress (points, saved)
                                             └► PoiService (Overpass → Wikipedia fallback, grid cache) ─┐
                     TilePoiSource (poi layer of the map's own vector tiles) ───────────────────────────┴► mergePois ► GameState
main.js wires it all and owns the frame loop. config.js holds every tunable.
```

- `js/core/` is engine-agnostic (no DOM/map/three), meant to port 1:1 to Unity C# / Godot:
  geo, Kalman filter, game state + proximity rule, progress, events.
- `js/services/`: GPS, sim, Overpass/Wikipedia fetchers + OSM tag → kind (`classifyOsm`), cell cache, tile POIs, storage.
- `js/render/`: MapLibre style (`map-style.js`), camera (`map-view.js`), three.js custom layer, procedural assets.
- `js/ui/`: HUD/screens (`ui.js`), debug panel.

## Rules that must not drift

- **Proximity:**
  - Haversine distance; enter at `RADIUS_M` (30), exit at R + `HYSTERESIS_M` (4).
  - Game logic uses the *filtered* fix, never the display prediction.
- **Rewards:**
  - good = pay on enter if not in cooldown.
  - bad = an explicit action, once.
  - Progress persists through a `{load, save}` adapter.
- **OSM data changes:** after changing the Overpass query or classification, bump `CELL_PREFIX` in `poi-service.js`
  (now `cell:v3:`), so phones drop their cached cells.
- **HUD visual language:**
  - Tappable = raised pill/round button with a hard bottom edge (`.btn-game`, `.btn-round`).
  - Info = flat label with `pointer-events: none` (`.panel`, `.tag`, `.status-line`, `.hint`, `.toast`). Don't mix them.
  - The main action ("Liberate +50") is the big bottom-centre button, in thumb reach.

## Gotchas learned the hard way

- **MapLibre 6:**
  - ESM-only (`maplibre-gl.mjs`), WebGL2 required.
  - `map.transform` is gone, so Threebox doesn't work.
  - The custom layer uses `args.defaultProjectionData.mainMatrix`.
- **Horizon "double render":** MapLibre `padding` plus a steep pitch leaves an undrawn band at the horizon. Never use
  padding to offset the player. The camera centre is placed `lookAheadM()` ahead along the bearing instead.
- **Camera look-ahead:**
  - Compute it analytically (zoom, pitch, `getVerticalFieldOfView()`, viewport height).
  - `map.unproject()` with terrain reads a depth buffer from the previous frame, which feeds noise back into the camera.
- **Camera height:**
  - `setCenterClampedToGround(false)`, then pass `elevation` (the player's smoothed ground height) to `jumpTo`.
  - Snap when the jump is over 15 m: DEM data just arrived or a teleport happened. Otherwise the camera sits inside a hill.
- **GPS smoothing** (tested on simulated 1 Hz noise, in-browser; there's no Node on the owner's Mac):
  - Constant-velocity Kalman (`ACCEL_NOISE_MPS2` 0.3), `predict()` between fixes, and a SmoothDamp spring (1.0 s) for the display.
  - Exponential "glide" causes a visible dash-then-stop every fix. Don't go back to it.
  - When stopping, expect a few metres of overshoot.
- **Mapterhorn DEM:**
  - The TileJSON has no maxzoom, but tiles only exist up to z16 (z17 in some places).
  - Set `maxzoom` on the source (`DEM_MAX_ZOOM` 14); explicit options override TileJSON. Otherwise you get 404 spam.
- **Overpass (public servers):**
  - Often 27–38 s and 502s; curl's default UA gets 406.
  - Mitigations: form POST (a CORS simple request), 3 endpoints, back-off 15 s → 5 min, client timeout 55 s,
    interim Wikipedia after 4 s, and `maxResults` scaled per cell.
- **Wikipedia:** use `origin=*` plus an `Api-User-Agent` header.
- **Nominatim:** max 1 request/s, submit-only search (no autocomplete).
- **Stale JS while testing:**
  - `python3 -m http.server` sends no cache headers, so Chrome reuses old modules (heuristic freshness).
  - Use `tools/serve.py` (no-store); `.claude/launch.json` runs it on port 8123.
  - If modules look stale, switch host (`127.0.0.1` vs `localhost`).
  - GitHub Pages caches for 10 min.
- **iOS:**
  - `DeviceOrientationEvent.requestPermission()` must be called synchronously inside the tap handler (`startGps`).
  - Compass heading comes from `webkitCompassHeading`.
- **`navigator.vibrate`:** only after user activation (`navigator.userActivation.hasBeenActive`).
- **URL params:** links pasted from chat arrive as `?sim=1&amp;debug=1`; main.js un-escapes `&amp;`.
- **Compact attribution:** MapLibre only folds it on a map drag (which we disable), so we fold it after 8 s.
- **Map tile POIs:** the OpenMapTiles `poi` layer.
  - Parks/gardens/playgrounds count only when named (`NEEDS_NAME`), otherwise clutter.
  - Dense mode adds every shop as kind `place`.
- **Transit overlay:**
  - From the same tiles: `transportation` class `rail` / `transit` (subclass `subway` | `tram` | `light_rail`, `brunnel=tunnel`),
    and `poi` class `railway` (subclass `station` | `subway` | `tram_stop`).
  - No line names or colours in the tiles; those need OSM route relations.

## Data sources: where we are (details and pricing in docs/DECISIONS.md)

- **In use** (all key-less, CORS OK):
  - Overpass (primary)
  - Wikipedia GeoSearch (interim/fallback)
  - OpenFreeMap tile POIs and transit geometry
  - Mapterhorn DEM
  - Nominatim (search)
- **Next candidates:**
  - Overture base PMTiles: fountains, plazas, `animal_keeping`. CORS `*`, but the URL changes each monthly release.
  - Transitous: transit line colours and live vehicles. Non-commercial, open-source use; send a Referer.
  - iNaturalist, GBIF, Open-Meteo: wildlife sightings, weather.
- **Paid fallback for POIs:** Geoapify (referrer-restricted key, 3k credits/day free).
- **Avoid:**
  - Google Places / Mapbox Search: their terms require their own maps.
  - Foursquare API: its key must stay secret.
  - `db.transport.rest`: it's gone.

## How to test (agents)

- **Preview:**
  - Start the `portfolio-static` server from `.claude/launch.json`.
  - Open `http://127.0.0.1:8123/GeoSpotter/?sim=1&debug=1&lat=…&lng=…`.
  - `?debug=1` exposes `window.geospotter`: `{CONFIG, game, progress, poiService, filter, map, layer, tilePois, teleport(lat,lng)}`.
- **Hidden preview pane:** `requestAnimationFrame` drops to ~3 fps when the pane is hidden. Measure smoothness offline
  (import the module in the page and simulate), not live.
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a
  `setInterval` that calls the success callback with `{coords:{latitude, longitude, accuracy, heading:null, speed:null}, timestamp}`.
- **Unit-ish tests:** run in the page with `await import('/GeoSpotter/js/core/…js?t=' + Date.now())` (cache-bust).
- **Good test spots:**
  - London Zoo `51.5353,-0.1534` (many cages)
  - Amsterdam Centraal `52.3779,4.8995` (transit)
  - Telegraph Hill SF `37.8024,-122.4058` (terrain)
- **Phone checks need the owner** (deploy → Field tests → Play). Ask for the exported GPS log if movement feels off.

## Debug panel (what's there)

- **Location:** GPS/Simulated toggle.
- **Go to:** presets, search (place or "lat, lng"), "Walk virtually from my real position".
- **Status:** position, accuracy, heading, nearest, places per source, cell coverage, points, FPS.
- **Objects & performance:**
  - Max drawn 10–3000, draw radius 100 m–3 km (persisted; the load radius follows up to 1 km).
  - Test objects 0–3000: render-only decoys, not saved.
  - GPU readout (three.js draw calls/triangles, 3D layer only).
- **Map & game:** reach (proximity radius), camera follows heading, terrain, transit lines, tile places, dense.
- **Tools:** reload, clear cache, reset points, export GPS log (JSON of raw + filtered fixes).

## History

1. **Phase 1 research + MVP:**
   - Overpass/Wikipedia POIs, MapLibre + three.js custom layer, Kalman GPS filter, sim mode,
     debug panel, proximity colour change.
2. **Pro-animal theme and field-test tooling:**
   - Points/liberation, portfolio card, drag-direction fix, horizon fix, map-tile POIs, Dense mode,
     loading indicator, presets/search/walk-from-GPS, Mapterhorn terrain, GPS log export, PWA manifest.
3. **First phone test → polish:**
   - Jitter fix (CV Kalman + prediction + spring, analytic look-ahead, camera height).
   - Object/performance sliders with test objects, transit overlay.
   - HUD redesign (buttons vs labels, bottom action button), DEM maxzoom, no-cache dev server.
   - Second data-source research round (DECISIONS.md), this file.
   - New Square kind; drinking water, named ponds/lakes and dog parks added (cache v3).

## Open threads / next steps

- **Not yet verified on a real phone:** the new smoothing, the HUD and transit. Get the owner's feedback and a GPS log.
- **Performance:** if Test objects shows phones struggle below ~300 objects, move to `InstancedMesh` per kind.
- **Big parks** are a single point at their centroid; point-in-polygon would be better.
- **Data independence:** a pre-built POI tileset (OSM + Overture) on Pages instead of live Overpass.
- **Long-term loop:** undecided (what points buy, daily goals, a collection of freed species via `animal=*` tags).
