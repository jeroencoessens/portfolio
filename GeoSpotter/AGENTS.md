# GeoSpotter: project memory for agents

Read this first. It condenses the decisions, gotchas and testing tricks from the build sessions
(Nov–Dec 2026). Planned-but-not-built design: [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md)
(walking buddy, rescue & recovery, milestones, running and biking). **Keep it up to date**: when you change behaviour, fix a non-obvious bug or learn
something about an external service, add it here in the same change. Details live in
[README.md](README.md) (how to run and test, for humans) and [docs/DECISIONS.md](docs/DECISIONS.md)
(research, brief reviews, design reasoning).

## What it is

- A browser location game prototype (Pokémon GO meets a field guide) with a **pro-animal, nature-first theme**.
  A tilted stylised 3D map around your GPS position, coloured by real biome, season, climate and daylight.
  - **Wildlife spawns** (seeded, the same for everyone) inside natural areas, as low-poly 3D animals and plants.
    Walk up, **Observe** (focus mini-game, 1 film per Snap), and fill the **sticker book** (field guide).
    - **Shot tiers:** Clear / Sharp / Perfect (our words for Nice/Great/Excellent). They pay more XP and pollen
      and lower the chance the animal darts out of frame (the escape).
    - **Film tiers** (Poké/Great/Ultra Ball): Film roll / Fine-grain (L3+) / Pro (L6+).
  - **Stops** (Pokéstop-style): parks, forests, water, wild places, sanctuaries, plant-based/organic, drinking water.
    Tap **Visit** for XP + items (film, berries, seed packets) that fly into the bag as bubbles. The stop turns
    lavender and fades back to its own colour over the 10 min cooldown.
  - **Clearing an area:** visit a nature stop + observe every wild spawn within 80 m of it, then 3–5 animals roam
    around it for 30 min.
  - **Bad places:** tap **Liberate** / **Bear witness** once (symbolic, in-game). These are zoos, aquariums, enclosures,
    butchers, slaughterhouses, hunting stands, farm sheds and fish farms.
  - **XP and levels:** every action gives XP; level ups give film, berries and pollen (the soft currency, earned per photo).
  - **Three visual states** for everything interactable:
    - out of reach (plain)
    - in reach and ready (gold + pulse + a bobbing gold chevron + a ground ripple)
    - visited/done (lavender, fading back; never gold while cooling down, even in reach)
  - **Real-world environment:**
    - Winter shows snow cover, ice on water, snow caps on trees and a low grey sky (`WORLD.SNOW_COVER`).
    - Rain and storms get 3D rain streaks and grey or dark skies; snow gets snowflakes; fog pulls MapLibre's fog in close.
    - Night is dark, with dimmer, bluer light.
  - Businesses, buildings and monuments are **deliberately excluded** (the owner's direction, Dec 2026).
- Lives in the owner's portfolio repo as `GeoSpotter/`.
  - Hosted on GitHub Pages: https://jeroencoessens.github.io/portfolio/GeoSpotter/ (case-sensitive).
  - Linked from the portfolio's **Field tests** section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`).

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps
  (computer + phone) and say what you could not verify (usually: a real phone).
- Ask when direction is unclear; otherwise state assumptions and continue.
- **Constraints:**
  - No build step: plain ES modules, CDN versions pinned in the import map
    (MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4, pbf 4.0.1).
  - No backend, no secrets. Any future key must be referrer-restricted and treated as public.
  - Small modules, no over-engineering.
- **Owner's direction on AI:** no runtime AI scanning (cost, setup, inconsistent art). Use curated lists plus
  context plus the seed; AI is fine *offline* to draft catalogue entries that a human checks.
- **Verify external APIs against current docs.** Mark anything unverified.
- **Keep the docs current:** README "Testing steps" and this file.

## Architecture (data flow)

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► ThreeLayer (3D), UI
                                             │              └► Progress (points)
                                             ├► PoiService (Overpass → Wikipedia fallback, grid cache) ─┐
                     TilePoiSource (poi layer of the map's own vector tiles) ─────────────────────────┤► mergePois ┐
  world.js context (season, daylight, zone, realm) + WeatherService ─┐                                │            ├► GameState
                     BiomeMap (decoded z14 tiles) ─► SpawnService ─► core/spawns.js (seeded) ─────────────────────┘
                                                                     Observe (ui/observe.js) ─► Collection (field guide)
main.js wires it all and owns the frame loop. config.js holds every tunable. data/catalog.js holds the species.
```

- `js/core/` is engine-agnostic (no DOM/map/three), meant to port 1:1 to Unity C# / Godot:
  geo, Kalman filter, world context, seeded spawns, game state, progress (XP/levels/stops/clears), inventory, collection, events.
- `js/services/`: GPS, sim, Overpass/Wikipedia + OSM tag → kind (`classifyOsm`), cell cache, tile POIs, biome map, spawns, weather, storage.
- `js/render/`: palettes (`map-style.js`), camera rig (`map-view.js`), three.js layer, places (`assets.js`),
  wildlife models (`creatures.js`, 30 archetypes), shared toon material (`toon.js`).
- `js/ui/`: HUD/screens (`ui.js`), menus (profile, bag, context, level-up: `menus.js`), sticker book (`field-guide.js`),
  observe + reveal, reward bubbles (`rewards.js`), debug panel. `js/data/`: catalogue, icons.

## Rules that must not drift

- **Proximity:**
  - Haversine distance; enter at `RADIUS_M` (30), exit at R + `HYSTERESIS_M` (4).
  - Game logic uses the *filtered* fix, never the display prediction.
- **Seeded world** (`core/spawns.js`): it must stay deterministic. Same seed + catalogue version + map data + clock
  means the same spawns on every device. Never use `Math.random()` there.
  - **Catalogue:** sort by id before picking. Ids in `catalog.js` are permanent.
  - **Weather** may only *add* bonus spawns, never change base picks.
  - **The "nothing" weight** (`EMPTY_WEIGHT`) keeps rare-only pools mostly empty. Without it the otter appeared at
    every winter-night pond.
  - **Changing `WORLD_SEED`** reshuffles the whole world. Only do it deliberately (a "season reset").
- **Biomes** come from **z14 tiles at a fixed zoom** (`biome-map.js`), never from `queryRenderedFeatures`
  (that depends on the view, so players would disagree).
  - The closed biome list is shared by `config.BIOMES`, `biome-map.js` and the catalogue.
  - `null` means no wildlife (buildings, zoos); `undefined` means the tile isn't loaded yet.
- **Rewards** (XP; the save field is still called `points`):
  - Stops = an explicit **Visit**, then `VISIT_COOLDOWN_MS`; never pay on arrival. Drops per kind in `POI_KINDS[k].drops`.
  - bad = an explicit action, once.
  - Wildlife XP = `POINTS[rarity]` (×2 for a new species) + `SNAP.TIERS[tier].xp`.
  - Pollen = `SNAP.POLLEN[rarity] × tier.pollen`.
  - Every Snap uses 1 film of the chosen kind (misses and escapes too).
  - Escape chance = `ESCAPE_BASE[rarity] × (plants: 0.4) × tier × film × (berry: 0.6)`. The animal darts out of frame
    and the player can retry.
  - There's no observing above `MAX_OBSERVE_SPEED_MPS` (3.4 m/s) in GPS mode.
  - Better film drops only from its `minLevel`; below that `dropsFor()` turns it into plain film.
  - Clearing = `CLEAR.XP` + `CLEAR.DROPS`; roamers are derived from (stop id, time cleared), so they survive a reload.
  - Levels: `xpForLevel(L) = 100·L·(L−1)`; each level up gives `LEVEL_UP_GIFT`.
- **OSM data changes:** after changing the Overpass query or classification, bump `CELL_PREFIX` in `poi-service.js`
  (now `cell:v4:`).
- **HUD** (owner's direction: as little text as possible on the main view):
  - **Layout:**
    - Context (season icon + daylight/weather badge) top-left; small debug button + mode tag top-right.
    - Profile (level badge + XP ring) bottom-left; bag (film count) bottom-right.
    - Bottom-centre: a "what is this" pill + the action button, **only when something is in reach**. Nothing about
      far-away things: exploring is the point.
  - **Tappable** = a raised pill or round button with a hard bottom edge (`.btn-game`, `.btn-round`; `.btn-quiet` is underlined).
    Info = a flat label with `pointer-events: none`.
  - **Rewards** fly as bubbles into the bag/profile (`ui/rewards.js`); words live in the menus.
  - **Grid columns:** the bottom bar's columns are pinned (`grid-column`). A hidden middle element would otherwise
    pull the bag next to the profile.
- **Art:** every species uses one of a closed list of 30 archetypes plus a tint.
  - The 2D icon is the `art:` key in `data/icons.js`; the 3D model is the same key in `render/creatures.js` `SPECS`.
  - Add both when adding an archetype. Don't add per-species models or images.

## Gotchas learned the hard way

- **MapLibre 6:**
  - ESM-only (`maplibre-gl.mjs`), WebGL2 required.
  - `map.transform` is gone, so Threebox doesn't work.
  - The custom layer uses `args.defaultProjectionData.mainMatrix`.
- **MapLibre's own gesture handlers fought our per-frame follow** (jitter while pinching). The map is created with
  `interactive: false`; `MapView` owns every gesture and applies one `jumpTo({center, zoom, pitch, bearing, elevation})`
  per frame.
- **Drag direction:** the owner wants the world to turn with the finger (turntable around the avatar,
  `DRAG_ROTATE_SIGN` 1). It was flipped once on desktop and flipped back after the phone test. There's a debug toggle.
- **Zoom ↔ tilt** follow one curve, `MAP.PITCH_CURVE` (like Pokémon GO, but further out):
  - 79° at max zoom (19.2; horizon and sky visible) down to 0° at zoom 13.2 (bird's-eye).
  - The tilt starts early: already 45° at z15.2 and 64° at z17.2 (the owner asked for "earlier, closer to Pokémon GO").
  - Sensitivity: `CAMERA.DRAG_SENSITIVITY` and `ZOOM_SENSITIVITY` (0.7), with debug sliders, persisted.
  - "Camera turns with phone heading" is **off** by default (settings v2 resets an old saved "on" once). The compass only
    turns the avatar.
  - The player's screen offset shrinks to 0 when the view is top-down.
  - Objects grow when zoomed out (`OBJECT_ZOOM_*`), and the place draw radius doubles per zoom level below 16.
- **Ground decals vs models:** transparent decals with `depthTest: false` were drawn *after* opaque models (three.js
  renders transparent objects last), so rings covered animals and the avatar.
  - Decals (shadows, rings, discs) now sit on **layer 1**, and `ThreeLayer.render` draws two passes: layer 1, then layer 0.
  - Never give a decal `depthTest: false` without putting it on layer 1.
- **`setPointerCapture` throws** for unknown pointer ids (synthetic events, or a finger that already lifted). Wrap it in try/catch.
- **Horizon "double render":** MapLibre `padding` plus a steep pitch leaves an undrawn band at the horizon. Never use padding;
  the camera centre is placed `lookAheadM()` ahead, computed analytically (not with `unproject`, which reads a noisy
  depth buffer with terrain).
- **Camera height:**
  - `setCenterClampedToGround(false)`, then pass the player's smoothed ground height as `elevation`.
  - Snap when the jump is over 15 m.
- **GPS smoothing** (simulated in-browser; there's no Node on the owner's Mac):
  - Constant-velocity Kalman (`ACCEL_NOISE_MPS2` 0.3), `predict()` between fixes, and a SmoothDamp spring.
  - The spring is 1.0 s walking and 2.5 s standing still. Exponential "glide" dashes and stops every fix: don't go back.
- **Mapterhorn DEM:** the TileJSON has no maxzoom, but tiles only exist to z16. Set `maxzoom` 14 on the source (else 404 spam).
- **Overpass (public servers):**
  - Often 27–38 s and 502s; curl's default UA gets 406.
  - Mitigations: form POST, 3 endpoints, back-off, interim Wikipedia, `maxResults` per cell.
- **Wikipedia:** use `origin=*` plus an `Api-User-Agent` header. Only titles classified as nature/animal are kept.
- **Nominatim:** max 1 request/s, submit-only search.
- **Open-Meteo:** no key, CORS `*`. Send coarse coordinates (0.1°) and cache for 30 min. Weather is optional; failures are ignored.
- **Stale JS while testing:**
  - Use `tools/serve.py` (no-store); `.claude/launch.json` runs it on port 8123.
  - If modules still look stale, switch host (`127.0.0.1` vs `localhost`).
  - GitHub Pages caches for 10 min.
- **iOS:**
  - `DeviceOrientationEvent.requestPermission()` must be called synchronously inside the tap handler.
  - Compass heading comes from `webkitCompassHeading`.
- **Three.js inside MapLibre:** our camera has the view baked into `projectionMatrix`, so `THREE.Sprite` won't billboard.
  - Picking and reward-bubble origins project object positions with the same matrix (`ThreeLayer.pick`, `screenPoint`).
- **Reach state comes from main.js:** `near` = in reach **and** actionable (`readyHere()`). ThreeLayer creates the
  chevron/ripple marker lazily in `setPoiState` and animates it in `update`.
- **Weather FX** (`render/weather-fx.js`): one LineSegments (rain) or Points (snow, `sizeAttenuation: false`, because our
  projection matrix has the view baked in) in a 150 m box that follows the player. Hidden when zoomed out.
- **Snow parts:** places (`tree`, `pine`, `pond` ice) and creatures (`tree`, `conifer`, `shrub` caps) carry `snowParts`,
  hidden until `ThreeLayer.setEnvironment({snowy})`. Creature water discs share one material that turns to ice
  (`setCreatureWinter`).
- **Creatures:**
  - Still parts are merged per material and cached per archetype; materials are cached per role and tint. Don't
    dispose shared ones: only `extraMaterials`.
  - Animated parts are separate meshes around a pivot.
  - Roamers are POIs with `moving: true`; main.js moves them along their loop every frame and re-runs
    `game.evaluate()` four times a second.
- **Other gotchas:**
  - **`navigator.vibrate`:** only after user activation.
  - **URL params:** links pasted from chat arrive as `&amp;`; main.js un-escapes them.
  - **Compact attribution:** we fold it after 8 s ourselves.
- **Transit overlay:** taken from the same tiles (`transportation` rail/transit, `poi` railway). No line names or colours.

## Data sources: where we are (details and pricing in docs/DECISIONS.md)

- **In use** (all key-less, CORS OK):
  - Overpass (primary places)
  - Wikipedia GeoSearch (interim/fallback)
  - OpenFreeMap tiles: rendering, tile POIs, biomes, transit
  - Mapterhorn DEM
  - Nominatim (debug search)
  - Open-Meteo (weather)
- **Next candidates:**
  - Overture base PMTiles: fountains, plazas, `animal_keeping`. The URL changes each monthly release.
  - Transitous: transit colours.
  - iNaturalist/GBIF: real sightings to tune rarity per region.
- **Avoid:**
  - Google Places / Mapbox Search: their terms require their maps.
  - Foursquare API: its key must stay secret.
  - `db.transport.rest`: gone.
  - Runtime AI vision: the owner's call, see above.

## How to test (agents)

- **Preview:**
  - Start the `portfolio-static` server from `.claude/launch.json`.
  - Open `http://127.0.0.1:8123/GeoSpotter/?sim=1&debug=1&lat=…&lng=…`.
  - `?debug=1` exposes `window.geospotter`:
    `{CONFIG, game, progress, poiService, filter, map, layer, tilePois, spawnService, collection, world, act, inventory,
    checkClears, zoneStatus, select(id), teleport(lat,lng)}`.
- **Keep scripts in the page under ~40 s:** the browser tool times out at 45 s, but the script keeps running.
  Split long flows (visit, observe ×N) or call `collection.observe()` directly, then `checkClears()`.
- **Hidden preview pane:** rAF drops to ~3 fps and tiles load slowly; wait ~10 s.
  Measure smoothness offline (import modules and simulate), not live.
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a
  `setInterval` that calls the success callback with `{coords:{latitude, longitude, accuracy, heading:null, speed:null}, timestamp}`.
- **Gestures:** dispatch `PointerEvent`s on `map.getCanvasContainer()` (touch type, ids 11/12 for pinch) and
  `WheelEvent`s; then read `map.getBearing()`, `getZoom()`, `getPitch()`.
- **Determinism test:** generate spawns twice, once with the live `spawnService.biomeAt` and once with a fresh `BiomeMap`.
  Use a fixed clock; the outputs must match exactly.
- **Observe flow:** teleport next to a spawn, `select(id)`, `act()`, poll `#vf-ring.sharp`, click `#observe-snap`, then `#reveal-done`.
- **Visit / clear:** `select(stopId)` then `await act()`. A visit gives XP and items plus bubbles. `zoneStatus(stop)` shows
  `{visited, spawns:[bool], cleared}`. After observing the zone, `checkClears()` gives roamers (`poi.spawn.roam`).
- **Unit-ish tests:** run in the page with `await import('/GeoSpotter/js/…js?t=' + Date.now())` (cache-bust).
- **Good test spots:**
  - Regent's Park `51.5313,-0.1600` (park biome, lots of spawns)
  - London Zoo `51.5353,-0.1534` (cages; no wildlife inside)
  - Amsterdam Centraal `52.3779,4.8995` (transit)
  - Telegraph Hill SF `37.8024,-122.4058` (terrain, nearctic species)
- **Phone checks need the owner** (deploy → Field tests → Play). Ask for the exported GPS log if movement feels off.

## Debug panel (what's there)

- **Location:** GPS/Simulated toggle.
- **Go to:** presets, search (place or "lat, lng"), "Walk virtually from my real position".
- **Status:** position, accuracy, heading, nearest, places per source, cell coverage, points, FPS.
- **World:**
  - Readouts: biome under you, context (season · daylight · zone · realm), weather, spawn count, seed, catalogue version.
  - **Overrides** for season, time of day and weather (this device only).
- **Objects & performance:** max drawn, draw radius, test objects, GPU readout.
- **Map & game:** reach (proximity radius), camera follows heading, reverse drag, terrain, transit lines, tile places.
- **Tools:** reload, clear cache, reset points, reset field guide, export GPS log.

## History

1. **Phase 1 research + MVP:**
   - Overpass/Wikipedia POIs, MapLibre + three.js, Kalman GPS filter, sim mode, debug panel.
2. **Pro-animal theme + field-test tooling:**
   - Points/liberation, horizon fix, map-tile POIs, loading line, presets/search, terrain, GPS log, PWA.
3. **First phone test → polish:**
   - Jitter fix v1 (CV Kalman + spring, analytic look-ahead, camera height).
   - Performance sliders, transit overlay, HUD redesign, DEM maxzoom, no-cache dev server.
   - Data-source research, this file.
4. **Living world (3 Dec 2026):**
   - **Camera:** rebuilt Pokémon GO-style (own gestures, turntable drag reversed back, pinch with tilt, inertia),
     plus adaptive standing-still smoothing.
   - **World context:** biomes, seasons, climate zones and realms; seasonal and day/night palettes.
   - **Nature-only places;** dense mode removed.
   - **Seeded wildlife spawns** inside natural areas: a 139-species catalogue, observe mini-game, reveal card,
     field guide and walking log per biome.
   - **Open-Meteo weather.** Review of the "Photo Garden" and "Walk to Build" briefs (DECISIONS.md).
5. **Pokéstop loop + 3D wildlife (4 Dec 2026):**
   - **Camera:** a zoom ↔ tilt curve (horizon zoomed in, top-down bird's-eye zoomed out to z13.2), and objects scale up
     when zoomed out.
   - **Wildlife:** 30 procedural 3D archetypes replace the 2D badges, plus a two-pass decal render.
   - **HUD:** profile, bag and context buttons, the debug button moved top-right, an in-reach-only interaction pill.
   - **The loop:** stops with Visit → film, berries, seeds, XP, levels and reward bubbles. Film is used per Snap and
     berries widen the focus window.
   - **Clearing** a nature stop's area makes roaming animals appear.
6. **Feel + feedback (4 Dec 2026):**
   - **Camera:** an earlier tilt curve, softer controls with sensitivity sliders, no phone-heading camera by default.
   - **Interactables:** three visual states (reach marker).
   - **Photos:** Clear/Sharp/Perfect shots with escapes, three film tiers, and pollen.
   - **Context menu:** redesigned (tiles + "what this means").
   - **Environment:** winter snow and ice, 3D rain and snow, weather skies.
   - **Movement-rewards design doc** (not built).

## Open threads / next steps

- **Not yet verified on a real phone:** camera feel (drag, pinch, the zoom ↔ tilt curve), creature size and performance,
  the reward bubbles, and film/berry balance. Get feedback and a GPS log.
- **Economy balance:** start with 15 film, ~2–5 film per stop visit, 1 per Snap. Tune `ITEMS`, `POI_KINDS[*].drops`, `CLEAR.*`,
  `SNAP.*`.
- **Pollen has no sink yet:** planned uses are the garden and upgrades.
- **Movement rewards** are designed but not built: see docs/MOVEMENT-REWARDS.md (open questions at the end).
- **Seed packets** pile up with no use yet: the garden/home screen is the obvious next loop.
- **Zone check** uses the spawns within 320 m of the player, which is fine because you must stand at the stop.
- **Catalogue:**
  - Outside Europe it's thin (gaps at night and in some biomes).
  - Rarity is global, not regional.
  - Facts were written from memory: spot-check them.
  - Ideas from the catalogue agent: add `beach` to coastal tropical species; tag introduced species where established.
- **Biomes:** unmapped land defaults to town. A pre-built biome grid (the H3 idea from Walk to Build) would be sturdier.
- **Later loop ideas from the briefs:** a garden or home that grows from observations and km walked per biome;
  photos as album keepsakes (not identification); seasonal events.
- **Big parks:** still a single *place* point (centroid); wildlife spawns cover the area now.
