# GeoSpotter

A location-based nature game prototype (Pokémon GO meets a field guide) about walking your city for the animals. A tilted, stylised 3D map shows your avatar at your real position. The map's colours follow the real **season**, **climate** and **time of day**, and real-world places and wildlife appear around you:

- **Wildlife and plants** spawn as small 3D models inside real natural areas (parks, forests, water, meadows…), chosen by **region, biome, season, time of day and weather**. Walk up, **Observe** them (a short focus mini-game that uses film) and fill your **sticker book**. Everyone sees the same creatures in the same spots.
  - **Shots:** a **Clear**, **Sharp** or **Perfect** shot earns more XP and pollen, and makes it less likely the animal darts out of frame at the last second.
  - **Film:** **Fine-grain** (level 3+) and **Pro** (level 6+) film widen the focus window.
- **Stops** (parks, forests, water, wild places, animal shelters, nature reserves, plant-based and organic food, drinking water) work like Pokéstops: **Visit** them for XP and items (film, berries, seed packets) that fly into your bag. They turn lavender and slowly fade back, ready again after 10 minutes.
- **Clear an area:** visit a nature stop and observe every animal and plant within ~80 m of it, and 3–5 animals come out and roam there for 30 minutes.
- **Bad for animals** (zoos, aquariums, zoo enclosures, butchers, slaughterhouses, hunting stands, cow and pig sheds, fish farms): walk up and tap **Liberate** or **Bear witness**. This is symbolic, in-game only.
- **XP and levels:** every action gives XP; each level gives film, berries and pollen.
- **The world looks like outside:** winter brings snow, ice and a grey sky; rain and snow fall in 3D; nights are dark.

Businesses, buildings and monuments are left out on purpose: the game is about nature.

Links:
- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive). It's also linked from the portfolio's **Field tests** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Why it's built this way:** see [docs/DECISIONS.md](docs/DECISIONS.md), including a review of the *Photo Garden* and *Walk to Build* briefs.
- **Movement rewards (designed, not built yet):** [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md): a walking buddy, rescue & recovery with the app closed, milestones, running and biking.
- **Working on it with an AI agent:** [AGENTS.md](AGENTS.md) is the condensed project memory (decisions, gotchas, how to test). Keep it up to date.

There's no build step, no backend and no API keys. It's static ES modules, with MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4 and pbf 4.0.1 pinned on jsDelivr.

## Files

```
GeoSpotter/
├── index.html               page shell, import map with pinned CDN versions, HUD, screens, overlays
├── manifest.webmanifest     "Add to Home Screen" app (full screen, own icon)
├── css/style.css            HUD, overlays (observe, reveal, field guide), debug panel; safe-area aware
├── js/
│   ├── config.js            ★ every tunable: place kinds, biomes, spawn rules, camera, terrain, sources…
│   ├── main.js              wires location → world → game state → rendering/UI; frame loop
│   ├── core/                engine-agnostic logic (port this to Unity/Godot)
│   │   ├── events.js          tiny event emitter
│   │   ├── geo.js             haversine, bearings, destination point, smoothing helpers
│   │   ├── position-filter.js constant-velocity Kalman filter + prediction between fixes
│   │   ├── world.js           season, climate zone, biogeographic realm, sun position → day/twilight/night
│   │   ├── spawns.js          ★ seeded spawns: hash(seed, grid cell, time slot) → the same world for everyone
│   │   ├── game-state.js      player + POIs + proximity rule (enter/exit with hysteresis)
│   │   ├── progress.js        XP + levels, stop visits with cooldown, liberations, cleared areas (saved on device)
│   │   ├── inventory.js       the bag: film, berries, seed packets (caps, drops)
│   │   └── collection.js      sticker book: species observed, distance walked per biome
│   ├── data/
│   │   ├── catalog.js         ★ 139 species with realm, biomes, seasons, time of day, rarity, a fact
│   │   └── icons.js           archetype + UI icons (copied from Lucide / Tabler, see assets/icons/LICENSES.md)
│   ├── services/
│   │   ├── gps-provider.js    watchPosition + compass (incl. iOS permission)
│   │   ├── sim-provider.js    WASD / tap-to-walk simulated location
│   │   ├── poi-sources.js     Overpass + Wikipedia fetchers, OSM tag → kind (nature and animals only)
│   │   ├── poi-service.js     grid-cell loading, caching, fallback, back-off, progress
│   │   ├── tile-pois.js       places read from the map's own vector tiles + merge/dedupe
│   │   ├── biome-map.js       what's under a point (forest, park, water…) from decoded z14 tiles
│   │   ├── spawn-service.js   keeps the spawns around you up to date
│   │   ├── weather.js         Open-Meteo current weather (no key, cached)
│   │   └── storage.js         localStorage with TTL and eviction
│   ├── render/
│   │   ├── map-style.js       biome × season × daylight palettes, transit overlay
│   │   ├── map-view.js        MapLibre map + Pokémon GO-style camera rig and gestures
│   │   ├── three-layer.js     three.js scene inside MapLibre, picking, decal pass, day/night light, zoom scaling
│   │   ├── assets.js          procedural low-poly places + .glb loading
│   │   ├── creatures.js       ★ 30 low-poly wildlife archetypes (tinted per species) with idle animations
│   │   └── toon.js            the shared cel-shading material
│   └── ui/
│       ├── ui.js              screens, HUD (context, profile, bag, in-reach pill + action), toasts
│       ├── menus.js           profile, bag (items · sticker book · places), context popover, level-up card
│       ├── rewards.js         reward bubbles flying into the bag / profile
│       ├── observe.js         viewfinder mini-game (film, berries) + reveal card
│       ├── field-guide.js     the sticker book: found species, empty slots with hints
│       └── debug-panel.js     readouts, teleport/search, world overrides, performance sliders, tools
├── assets/icons/            app icons + icon licences
├── assets/models/README.md  how to drop in your own .glb models
├── docs/DECISIONS.md        research and decisions
├── tools/serve.py           local dev server with caching off
├── AGENTS.md                condensed project memory for AI agents (CLAUDE.md imports it)
└── .claude/launch.json      preview-server config for Claude Code (runs tools/serve.py)
```

## Testing steps

### A. On your computer (5 minutes)

1. From the portfolio root (the folder above `GeoSpotter/`), start the dev server:
   ```bash
   python3 GeoSpotter/tools/serve.py
   ```
   It's `python3 -m http.server` with caching switched off. With the plain server, the browser keeps old copies of the JavaScript after you edit it; if you use it anyway, hard-refresh with Cmd+Shift+R.
2. Open http://localhost:8000/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600 (Regent's Park, London).
3. **Camera:** drag to spin the world around you (the ground follows your mouse; a flick keeps spinning). Scroll in until the horizon and sky show, then scroll all the way out to a top-down bird's-eye view of the whole park. Q/E rotate, +/− zoom. Tune **Drag sens.** and **Zoom sens.** under **Debug → Map & game**.
4. **Look, don't read:** with nothing in reach the bottom of the screen is empty. Walk (click the map) to an animal, plant or stop: a small pill shows what it is and one button shows what to do.
   - **Visit** (purple) at a stop: items and XP fly into the bag and the profile ring; the stop turns lavender and the button shows the cooldown.
   - **Observe** (green) at an animal or plant:
     - Tap **Snap** when the ring turns green; gold is a Perfect shot. Each Snap uses 1 film.
     - Tap the film button to switch film; try the **berry** for an easier one.
     - Sometimes it darts out of frame: try again.
     - The card shows the shot and the rewards.
   - **Three states:** something in reach and ready is gold, with a bobbing chevron and a ripple. Once visited it's lavender (even in reach) until it fades back.
   - At a nature stop, the pill shows dots: the stop plus each spawn around it. Fill them all to clear the area, and animals start roaming there.
5. **Menus:** the profile (bottom-left) has your level, XP and stats; the bag (bottom-right) has items, the sticker book and places; the context button (top-left) shows season, time, weather, region and what's out now.
6. **Seasons, time and weather:** in the debug panel (top-right), open **World** and switch **Season**, **Time of day** and **Weather**.
   - The map recolours and different species appear.
   - Winter shows snow and ice; rain and snow fall in 3D.
   - Open the context button (top-left) to see what it all means.
7. **Places:** **Go to → London · Regent's Park & Zoo**, walk into a cage and tap **Liberate**.
8. **Performance:** under **Objects & performance**, raise **Test objects** until FPS drops.

### B. On your phone (after deploying)

1. Commit and push the `GeoSpotter/` folder. Wait a minute or two for Pages. Pages lets browsers cache files for 10 minutes, so if the phone still shows the old version, wait or reload twice.
2. Open the portfolio, scroll to **Field tests** and tap **Play**, then **Use my location**. Allow location, and on iPhone also allow **Motion & Orientation**.
3. **Camera:** one-finger drag spins the world (the ground under your finger follows it); pinch zooms along the tilt curve, from the horizon down to a bird's-eye view; a two-finger twist rotates. If the drag feels backwards, switch on **Debug → Map & game → Reverse drag direction**, and tell me.
4. **Walk to a park, a wood or some water.** Animals and plants appear around you; walk up, **Visit** the stops and **Observe** the wildlife. Above ~12 km/h (bike, car) the animals "hide".
5. Check that it's clear without reading: what's in reach, what to tap, and where rewards go.
6. To test spawns near you without walking: **Debug → Walk virtually from my real position**, then tap the map.
7. After a walk, **Tools → Export GPS log** if movement feels off.

### Testing on a phone before deploying

- **Android:** run `tools/serve.py`, connect over USB, open `chrome://inspect` on the computer, and enable **Port forwarding** `8000 → localhost:8000`. On the phone, open `http://localhost:8000/GeoSpotter/`. It counts as localhost, so location works.
- **iPhone:** iOS needs HTTPS for location. Run the tunnel below, then open the printed `https://….trycloudflare.com` URL. It's public while it runs, so stop it afterwards.
  ```bash
  cloudflared tunnel --url http://localhost:8000
  ```

### Controls and URL parameters

| | Desktop | Phone |
|---|---|---|
| Walk (demo mode) | click the map, or WASD / arrow keys (Shift = run) | tap the map |
| Spin the camera | drag (turntable around you), Q / E | one-finger drag, two-finger twist |
| Zoom (tilt follows: horizon ↔ bird's-eye) | scroll wheel, trackpad pinch, + / − | pinch |
| Act on what's in reach | the bottom button, or click the object | the bottom button, or tap the object |
| Menus | profile (bottom-left), bag (bottom-right), context (top-left) | same |
| Debug panel | `` ` `` key or the small bug button (top-right) | bug button |

- `?sim=1` starts in demo mode, skipping the intro.
- `?lat=…&lng=…` sets the demo start position.
- `?debug=1` opens the debug panel and exposes `window.geospotter` in the console (`teleport(lat, lng)`, `world`, `spawnService`, `collection`, …).

## How it works

### The living world (seeded spawns)

The world is cut into ~35 m grid cells. Each cell has a fixed spawn point, hashed from a **world seed** and the cell's row and column, so it's the same on every phone. A point only spawns if the real-world **biome** under it is natural enough, and the dice roll for that comes from the same hash. The biome is read from the OpenFreeMap tiles at zoom 14 (`biome-map.js`), so everyone gets the same answer. Every 30 minutes, staggered per point, the point re-rolls *which* species is there, from the catalogue entries that fit the **realm, biome, season and time of day**, weighted by rarity. Rain and snow add extra spawns (snails, toads, inkcaps) on top.

Same seed + same catalogue version + same map data + same clock = the same world. There's no server. Details and the reasoning: `core/spawns.js` and docs/DECISIONS.md.

### Stops, items and clearing areas (the Pokéstop loop)

Nature and animal-friendly places are **stops**. **Visit** gives XP and items (drop tables per kind in `POI_KINDS[k].drops`). The items are film (used per Snap when you observe), berries (one makes an observation easier) and seed packets (kept for a future garden). The items pop out of the stop as bubbles and fly into the bag by themselves; XP flies into the profile ring. A visited stop turns lavender and fades back to its own colour over the cooldown (`GAME.VISIT_COOLDOWN_MS`).

**Clearing:** visit a nature stop, then observe every wild spawn within `CLEAR.RADIUS_M` (80 m) of it. The pill's dots show progress. You get bonus XP and items, and 3–5 animals roam around the stop for `CLEAR.ROAM_MIN` (30 min). They're observable too, with rarer ones more likely.

### Taking the photo

How close the ring is to the frame when you tap decides the shot (`SNAP.TIERS`): the outer third of the window is **Clear**, the middle third **Sharp**, the centre **Perfect**. Better shots pay more XP and pollen. A hit can still fail: the animal darts out of frame (a plant gets shaken by the wind). The chance is `ESCAPE_BASE[rarity]`, lowered by a better shot, better film and a berry. Film tiers (`ITEMS.*.film`) widen the window and cut escapes.

### Observe and the sticker book

What you find is decided by the spawn and the catalogue, not by recognising a photo, so the art stays consistent and there's no per-scan cost. **Observe** is a short focus game (tap when the ring turns green; rarer species are trickier, and misses don't count). The reveal card shows the species, a fact, and the biome, season and time of day you found it in. New species pay double. The field guide lists your region's species, with empty slots that hint where and when to look. It also logs how far you've walked in each biome.

### Real-world context

`core/world.js` works out the **season** (meteorological, flipped for the southern hemisphere), the **climate zone** (latitude, plus an alpine override from elevation), the **biogeographic realm** (six coarse boxes), and **day / twilight / night** from the sun's position. Weather comes from **Open-Meteo**: no key, position rounded to ~10 km, cached for 30 min. The map palette (`map-style.js`) is organised by biome and shifts with season (spring, summer, autumn, winter, snow, tropical lush) and daylight. Nature is saturated, built-up areas are muted, and zoos get a dull red tint.

### Places (POIs) and sources

| Source | What | Speed | Notes |
|---|---|---|---|
| **OpenStreetMap via Overpass** | the curated nature/animal query in `OVERPASS_FILTERS` | 5–60 s on busy public servers | primary; tries 3 servers, then backs off |
| **OpenStreetMap via map tiles** | the `poi` layer inside the OpenFreeMap tiles the map already loads | instant, no extra requests | fewer details (no vegan/farm tags) |
| **Wikipedia GeoSearch** | geotagged articles whose title says nature or animals ("…Zoo", "…Park", "…Lake") | < 1 s | fills areas while Overpass is slow or down |

To change which OSM features count, edit `OVERPASS_FILTERS` and `classifyOsm()` in [js/services/poi-sources.js](js/services/poi-sources.js), then bump `CELL_PREFIX` in `poi-service.js` so phones drop their old cached areas.

### Camera and smoothing

- **Pokémon GO rig** (`map-view.js`): MapLibre's own gesture handlers are off. Ours change the rig's state only, and it's applied with one `jumpTo` per frame. Drag spins the world around the player like a turntable, with flick inertia. "Camera turns with heading" stays as a debug option.
- **Zoom ↔ tilt curve** (`MAP.PITCH_CURVE`): like Pokémon GO, zooming in lowers the camera until the horizon and sky show (79°); zooming out raises it toward straight down (0° at zoom 13.2), much further out than Pokémon GO. Objects grow as you zoom out, so they stay visible from the sky.
- **Framing:** the camera aims a fixed distance ahead of the player, computed from zoom, pitch and field of view. It orbits the player's smoothed ground height (not MapLibre's terrain clamp).
- **GPS:** a constant-velocity Kalman filter predicts between fixes. The avatar follows on a critically damped spring: softer when you stand still (`REST_SMOOTH_TIME_S`), tighter when you walk (`FOLLOW_SMOOTH_TIME_S`).

### Transit overlay and terrain

- **Transit:** **Map & game → Train, metro & tram lines** draws lines and stations from the same tiles.
- **Terrain:** elevation from [Mapterhorn](https://mapterhorn.com) gives gentle relief and hillshading.

## Configuration

Everything lives in [js/config.js](js/config.js):
- `POI_KINDS`: alignment, points, action label, colour, asset, optional `.glb`
- `BIOMES`, `GROUPS`, `RARITY`: labels, icons, colours
- `SPAWNS`: world seed, cell size, radius, slot length, density per biome, rarity weights, XP, speed limit
- `ITEMS`, `LEVEL_UP_GIFT`, `BERRY_EFFECT`, `CLEAR`: the bag, levels, berries, clearing areas
- `MAP` / `CAMERA`: zoom range, tilt per zoom, drag direction, spin, smoothing
- `TERRAIN`, `GEO`, `SIM.PRESETS`, `POI` (radii, cache, Overpass)

To add species, append to [js/data/catalog.js](js/data/catalog.js). Its header explains the fields. Ids are permanent, and adding entries reshuffles which species spawn where.

## API keys on a static site

None are needed. If you add a keyed provider later (MapTiler, Stadia, Geoapify):
- Treat any key in the page as **public**.
- Only use providers that let you **restrict a key by HTTP referrer or origin** (`https://jeroencoessens.github.io/*`), and set a usage cap.
- Never put secret or server keys (Google Places, Foursquare, an AI vision API) in the page. Those need a proxy, which is a backend.

## Attribution

Shown in the map's (i) control:
- map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles
- terrain © Mapterhorn
- places from OpenStreetMap (ODbL) and Wikipedia (CC BY-SA)
- weather from Open-Meteo (CC BY 4.0)

Icons are from Lucide (ISC) and Tabler (MIT); licences are in `assets/icons/LICENSES.md`. Place search uses OpenStreetMap Nominatim: at most one search per second, never search-as-you-type.

## Known limitations

- **Phone feel is untested by me:** the new camera, gestures and smoothing were checked in a desktop browser with simulated touches and fake GPS.
- **Catalogue coverage:**
  - Western Europe is complete: every biome × season × time of day has species.
  - Other regions have 8–30 species and gaps, mostly at night.
  - Rarity is one global number.
  - The facts were written without web checks; spot-check them before showing them to kids.
- **Biomes:** the biome comes from OpenStreetMap land-cover data. Unmapped land counts as town, and private gardens count as town too.
- **Determinism:** the spawns change when the OpenFreeMap data refreshes (weekly) or the catalogue changes. Weather bonus spawns need the same weather answer on both phones.
- **Overpass:** public servers are slow at times. Big parks are still one *place* point at their centre, but wildlife now spawns all over them.
- **Progress:** XP, items, the sticker book and liberations live in `localStorage` on one device, with no accounts or cheating protection. Demo mode earns everything too, by design for testing.
- **Economy:** film, berry and seed numbers are first guesses. Seed packets have no use yet.
- **Browser GPS:** no background tracking; the walking log only counts while the page is open.

## Next steps

1. Field-test the camera and spawn density on phones; tune `SPAWNS.DENSITY` and the smoothing.
2. Grow the catalogue (other regions, night species) and add regional rarity.
3. Use the seeds: a garden or home screen that grows from what you've observed and where you walked.
4. Seasonal sets and events (spring migration, autumn fungi week) by switching catalogue subsets.
5. Replace procedural archetypes with authored `.glb` models (same closed list), and add a spin-the-disc gesture for stops.
6. Pre-built biome/POI tiles on Pages, so the world doesn't depend on live Overpass.

## Carrying it over to Unity or Godot

| Prototype file | Unity (C#) | Godot (GDScript) |
|---|---|---|
| `core/geo.js`, `core/world.js` | static `Geo` / `World` classes (same formulas) | autoloads |
| `core/spawns.js` | same hashing in C# (`uint` maths) → identical world across web and native | same with `int` masks |
| `core/position-filter.js` | `PositionFilter` class, fed by `Input.location` | same, fed by a location plugin |
| `core/game-state.js`, `progress.js`, `collection.js` | classes with C# `event`s and a JSON save adapter | nodes with `signal`s |
| `data/catalog.js` | JSON → `ScriptableObject` list | `Resource` list |
| `services/*` (Overpass, tiles, weather) | `UnityWebRequest`, same queries; a vector-tile decoder package | `HTTPRequest` |
| `render/*`, `ui/*` | replaced by the Mapbox Unity SDK + prefabs | replaced by a custom map + scenes |

Keep these exactly when porting:
- the proximity rule: enter at R, exit at R + hysteresis, using haversine distance
- the spawn hashing: seed, cells, slots, the "nothing" weight, catalogue order by id
- the reward rules and the cell-cache strategy
