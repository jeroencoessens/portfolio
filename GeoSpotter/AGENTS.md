# GeoSpotter: project memory for agents

Read this first: the decisions, rules, gotchas and testing tricks that aren't obvious from the code. **Keep it up to
date** in the same change when you alter behaviour, fix a non-obvious bug or learn something about an external service.

| Where | What |
|---|---|
| [README.md](README.md) | what the game does, how to run and test it, the file map |
| [docs/HISTORY.md](docs/HISTORY.md) | what changed in each build |
| [docs/DECISIONS.md](docs/DECISIONS.md) | research and reasons |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | features, content numbers, gaps, how to investigate the UX |
| [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md) · [docs/UNITY.md](docs/UNITY.md) · [docs/ROOST.md](docs/ROOST.md) | walking rewards design · the native app · ideas from the app Roost |

## What it is

A browser location game (Pokémon GO meets a field guide) with a **pro-animal, nature-first theme**: a tilted, stylised
3D map around your GPS position, coloured by the real biome, season, climate, daylight and weather.

- **Photograph wildlife** (seeded, the same for everyone) in a full-screen photo game and fill the **sticker book**.
- **Visit stops** (parks, forests, water, wild places, sanctuaries, vegan food, drinking water) for film, berries, seeds.
  Clearing the wildlife around a nature stop brings out roaming animals.
- **Rescue animals** at zoos and other captive places, factory farms and symbolic scenes (press and hold); one a day at
  each sanctuary. They recover while you walk; then wild animals go back to the wild and farm animals to a sanctuary.
- **Walk:** a buddy from the sticker book, a signpost every km, weekly goals, a calendar, badges, stamps per place and area.

It lives in the owner's portfolio repository as `GeoSpotter/`, hosted on GitHub Pages
(https://jeroencoessens.github.io/portfolio/GeoSpotter/, case-sensitive) and linked from the portfolio's **Field tests**
section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`). The **Unity app** (repository `geospotter_unity`)
follows the same rules: see "Two apps" below.

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps
  (computer and phone) and say what you could not verify (usually: a real phone).
- **Build number:** every pass the owner commits gets the next `BUILD.number` in `js/version.js` and an entry with the same
  number in docs/HISTORY.md. Tell the owner which build a pass is.
- Ask when the direction is unclear; otherwise state assumptions and continue.
- **Constraints:** no build step (plain ES modules, CDN versions pinned in the import map: MapLibre GL JS 6.18.0, three.js
  r187, @mapbox/vector-tile 2.0.4, pbf 4.0.1); no backend, no secrets (a future key must be referrer-restricted and treated
  as public); small modules, no over-engineering.
- **No runtime AI** (cost, setup, inconsistent art): curated lists plus context plus the seed. AI is fine *offline* to draft
  catalogue entries that a human checks.
- **No real businesses, brands, buildings or monuments in the game** (owner, Dec 2026), with one exception: **fully vegan places stay, with
  their names** (owner, 22 Dec 2026: "only count fully vegan places, no Starbucks"): `diet:vegan=only`, never `yes`, no organic shops. Kinds of business (fast food, fur, pet
  trade…) exist only as **symbolic scenes**, which never claim anything about the spot they stand on. Real places that do
  harm to animals: only captive places, slaughterhouses, hunting stands and farm sheds from OpenStreetMap, and *verified* factory farms.
  Except for the captive ones they're shown by **what they are, never by a company's name** (`placeName`); no butcher shops.
- **Verify external APIs against current docs** and mark anything unverified. Check a provider's usage policy first.
- **Two apps, one set of rules:** see the next section.

## Two apps, one set of rules

This web version is the **reference**. A rule or design direction changes here first: the number in `config.js`, the rule in
`js/core/` with its golden case, and "Rules that must not drift" below. Then `Tools/sync-web.sh` in the Unity project
copies the data (`config`, `catalog`, `models`, the golden outputs, the farms file) and the C# port has to match the golden
outputs. Native-only things (HealthKit, notifications) stay in the app.

- **Golden outputs:** `tools/golden.html` runs every rule on fixed inputs and compares with `tools/golden/*.json` (25 cases).
- **Models are data** (`js/data/models.js`): one recipe per animal, plant and place, drawn by both apps. Only constants
  (small helpers are fine, they run at export).

## Architecture

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► map objects (3D), HUD
  places: Overpass → Wikipedia · map tiles' poi layer · verified farms ─► mergePlaces ─► onOpenLand ─┬─► GameState
                                                                          symbolic scenes, wildlife ─┘
  world.js context (season, daylight, zone, realm) + weather ─┐
  BiomeMap (decoded z14 tiles: biome, ground, places) ─► SpawnService ─► core/spawns.js, core/scenes.js (seeded) ─┘
  photo game (core/photo-session.js) ─► Collection · claims + photos ─► Passport ◄─ AreaNames (tile labels)
  distance walked ─► core/distance.js ─► Movement ─► markers, goals, buddy, care ─► moment cards, bubbles
```

**Four layers, one direction** (keep it this way):

| Layer | What goes there | Must not |
|---|---|---|
| `js/core/` | **every** game rule: pure classes and functions, events, `{load, save}` adapters; clocks (`now`) and luck (`rand`) are parameters. Ports 1:1 to C# | touch the DOM, MapLibre, three.js or the network; read the clock or `Math.random` without a parameter to override it |
| `js/services/` | the outside world: GPS, places, tiles, farms, weather, storage, the console log. Every fetch goes through `http.js` (time limit) | hold game rules |
| `js/render/`, `js/ui/` | drawing: the map and 3D scenes; the DOM. Data in, taps out through handlers | decide rules or call app/ modules |
| `js/app/` | the glue, **one module per feature**: decides what happens and when | draw |

`main.js` = boot and the frame loop. `config.js` = every tunable, grouped by feature with a table of contents. The README
has the file map; each file starts with what it does. Worth knowing:

- **`app/app.js`** creates every service and UI component once and holds the shared state (`app`, `world`, `view`, `sources`).
  App modules import each other in cycles; that's fine because nothing runs at import time except registering event
  handlers. Don't add top-level code that *calls* another app module.
- **`app/saves.js`**: the settings, the player seed and the save adapters. Anything that was saved differently before is
  brought up to date here, once (`SETTINGS_VERSION` 6, `SAVES_VERSION` 2).
- **`app/places.js`**: all sources → game state, what's drawn, each object's look. **`app/rescue-places.js`**: farms and scenes.
- **`app/feedback-queue.js`**: `later(fn)` holds walking, buddy, care and stamp feedback until no overlay or action is busy.
- **`ui/close-dock.js`**, **`ui/moment.js`** (queued cards), **`ui/bubbles.js`** (rewards), **`ui/motion.js`** (`replay`), **`ui/format.js`**.
- **`render/model-kit.js` → `model.js` (one, close by) / `many.js` (copies)**; `map-objects.js` draws everything that stands on the
  map, `companions.js` what moves with you, `decals.js` ground marks and beams; `render/photo/` the photo scene.
- **CSS:** one file per feature, linked in this order: `base → controls → screens → hud → context-popover → moment → menus →
  stickers → movement → stamps → place-card → photo-game → photo-reveal → debug`. Colours have names in `base.css`
  (`--gold --amber --green --violet --rose --track --edge`); `.dots` (controls.css) is every row of progress dots; one global rule
  handles `prefers-reduced-motion`.

**Adding a feature:** numbers in `config.js` → the rule in `core/` plus a golden case → a `services/` module if it needs the
network → `app/<feature>.js` → drawing in `ui/` or `render/` → a debug hook and a `window.geospotter` helper → README testing steps,
this file, docs/HISTORY.md, and DECISIONS for the reasons.

## Rules that must not drift

### Reach and places

- **Proximity:** haversine distance; enter at `PROXIMITY.RADIUS_M` (**100**, owner), exit 4 m further (`HYSTERESIS_M`). A kind can
  have its own reach (`POI_KINDS[k].reachM`: farms 250). Game logic uses the *filtered* fix, never the display prediction.
- **One place = one id** (`core/places.js`), whichever source it was read from: `osm:way/123`. The map tiles' feature id is the
  OSM id × 10 + 1 (node) / 2 (way) / 3 (relation), so tile places get the same id as Overpass ones. The id decides whether
  you've been there, its stamp and which animal waits. Merging: the most trusted source first; same id, same name within
  60 m or same kind within 15 m = the same place.
- **Stops** need an explicit **Visit**, then cool down for 10 min (`VISIT_COOLDOWN_MS`); never pay on arrival. Drops per kind in
  `POI_KINDS[k].drops`; better film only from its `minLevel` (below that it becomes plain film).
- **Bad places** have one action, once (`act` holds its texts and icon). Never branch on a display label.

### Open land (owner, build 16: "nothing in water or inaccessible areas")

- **Nothing stands in water or on closed ground** (`core/open-land.js`, `CONFIG.OPEN_LAND`). `BiomeMap.groundAt` says land, water or closed; closed = polygons
  (`CLOSED_LAND`, airfields, swimming pools), circles round what the tiles only have as a point (`CLOSED_AROUND_M`: police, prisons, government…) and
  strips along motorways and railways (`CLOSED_BESIDE_M`; not trams).
- **Places** go through `openSpot` (`SpawnService.onOpenLand`): in water → the nearest bank with room behind it; closed → not shown, except `ALWAYS_OPEN`
  kinds (vegan, farm, captivity, sanctuary). `undefined` = the tile isn't loaded: left out until it is.
- **Wildlife:** `habitatAt` in `core/spawns.js`: a point in water, on closed ground or on an islet has nothing; a point on the bank (water within `BANK.PROBE_M`)
  is a `water` spot for `BANK.SHARE` of them, so ducks and fish are where you can get to. **Scenes** use the biome (closed = null). **Roamers:** `roamOnLand`.
- New things on the map must go through one of these.

### Rescue (owner, Dec 2026: "more rescue facilities everywhere")

- **Where an animal waits** (`core/rescue.js`): a kind with `rescue: 'liberated'` (captive places, `farm`, the ten symbolic kinds) until
  you free it, always the same animal for everyone (seeded by the place id); `rescue: 'sanctuary'` once a day; a cleared area 30 %.
- **Symbolic scenes** (`core/scenes.js`, `CONFIG.SCENES`): one per 500 m cell, about 3 within 500 m of you, a new one every 3 hours
  (staggered), the same for everyone. The biome decides which fit (snare, bird trap, ghost net, shed, truck, pet trade,
  fast food, fish counter, fur, animal testing). They're **always labelled "Symbolic scene"** (the pill, the card, the Care list);
  the card adds that they stand for places like this everywhere, not for anything at that spot. They give no stamp, and are
  forgotten a day after you free one.
- **Factory farms** (`core/farms.js`, `CONFIG.FARMS`): only the **verified** sites of the Animal Farming Atlas, as a position and a type
  letter: never a model's prediction, never a name. Freed from 250 m away, so nobody has to enter private land. An OSM farm
  shed (`shed`) within 200 m of one is the same site. The file is `../data/geospotter-farms/farms.json`, made by
  `../tools/build_geospotter_farms.py` from the release already published in this repository; `../data/README.md` says what
  may be public.
- **Farm animals** (`GROUPS.farm`: `farmed`, catalogue `realms: []`) never spawn: you meet them as patients. They recover like the
  others and then **move to a sanctuary**, not into the wild. Their `kin` (the group of their wild relatives) decides what
  they are as a buddy: a hen senses and calms birds, a carp is a fish and can't be one (`kinOf`, `canBeBuddy` in `core/groups.js`).
- **Care:** 3 permanent slots plus foster slots, at most 8 patients (`MAX_PATIENTS`); when it's full a sanctuary takes the next one in
  and you get `FULL_XP` (25). A sanctuary's own patient of the day then waits there until you have room. Recovery 2/5/10/10 km by
  rarity; release pays XP, pollen, maybe a seed, and a "met in care" sticker.
- **Beams** (`beamsFor`): one light beam per 90 m of rescue places, the ones where an animal waits first; never dependent on where you stand.

### The seeded world

- **Deterministic:** same seed + catalogue version + map data + clock = the same spawns, scenes and patients on every device. Never
  `Math.random()` in `core/spawns.js`, `scenes.js`, `clearing.js`, `rescue.js` (for a place). Changing `WORLD_SEED` reshuffles
  everything: only on purpose.
- **Salts** (`core/hash.js`; the result depends on how many values go in): spawns 0–6, skin 7, shiny 8, scenes 9 (phase), 10 + c and
  20 + c (candidate c), 30 (kind), banks 31. Rescue uses `hash32(hashString(placeId), 7)`.
- **Catalogue ids are permanent**; sort by id (plain code-unit order) before picking. Adding species changes the seeded picks where
  they fit. Catalogue v4 = 159 species (11 farm animals).
- **`EMPTY_WEIGHT`** keeps rare-only pools mostly empty (without it the otter was at every pond on winter nights). **Weather** only *adds*
  bonus spawns. **Near a stop** (70 m) points spawn at least at 0.75.
- **Biomes, closed ground and the map's places come from the z14 tiles at a fixed zoom** (`BiomeMap`), never from `queryRenderedFeatures` or Overpass: those
  differ per phone. `null` = no wildlife (buildings, zoos, closed ground); `undefined` = tile not loaded yet.
- Wildlife is generated within 2,000 m, re-rolled every 30 min per point; about 6–8 around every stop, plants at night too.
- **Chunks** (`chunkSpawns`, `SPAWNS.CHUNK_CELLS`): both apps make the world in blocks of 8 × 8 cells. All chunks together must equal `generateSpawns` (golden case
  `spawns.chunks`), so a chunk may only depend on its own cells and the stops near them, never on where you stand.

### Photo game (`core/photo.js` the rules, `core/photo-session.js` one encounter)

- **Shot:** how close the ring is to the target at touch-down (the best of the last 60 ms) → Clear / Sharp / Perfect. One film per Snap,
  misses and startles too; a shot counts with the film it used. After a miss the shutter rests 380 ms.
- **Bonuses:** Moment (it poses), Close-up (zoom ≥ 0.7), Good light (`goodLight`: the sun within 60° of straight behind you).
- **Nervousness** 0…1 rises with closeness, fast orbiting and misses, settles when you keep still and away, halves with a berry; it
  scales the startle chance ×0.6…×1.5. The formula is `nervousnessStep`; its numbers are in `SNAP.NERVOUS`.
- **The animal stays put** (owner, build 13): it keeps the heading it opened with; dragging orbits the camera. **A startle** shows
  "Startled!" (a smeared shot): film used, nothing recorded, try again after 1.1 s. No running off.
- **Plants, trees and fungi are studied** (owner; `SNAP.PLANT`): any tap is at least Clear, no nerves, moments, startles or berries.
- **Pay:** XP = `POINTS[rarity]` (×2 for a new species) + tier XP + bonus XP; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`.
- No observing above 3.4 m/s in GPS mode.
- **Looks:** five seeded colour skins (the same for everyone at a spot) and a **shiny** only you see: `playerSeed`, a random
  uint32 made once per device, never derived from the world. `skinTint` is exact integer maths (halves up). No XP for looks.

### Movement (`core/movement.js`, `core/distance.js`)

- Only distance with the game open counts. Steps ≥ 5 m; ≥ 60 m at once is a jump and is dropped; very slow is drift. Bands: walk ≤ 2.0,
  run ≤ 5.5, bike ≤ 8.3 m/s → credit 1 / 1 / 0.5 / 0. Demo walking counts too (remove that in a release build).
- `credit(metres, {band, biome, buddy})` is the one entry point (native health data must call the same).
- Markers every km (15 a day); weekly goals reset Monday 00:00 local; badges per total and per biome.
- Buddy: animals only (no plants, fungi, fish); 1/2/3/5 km per heart by rarity, ×2 in its favourite biome; bond levels at
  5/15/40/100 hearts.
- **Rewards are paid when they happen**; only their cards and bubbles wait. A double level up pays two gifts.
- Levels: `xpForLevel(L) = 100·L·(L−1)`.

### What's drawn (`core/render-set.js`, `CONFIG.RENDER`; owner, builds 15 and 16: "as many real ones as possible", "a larger circle on the horizon")

- Everything within 2,400 m is a **real model**, at any zoom: `full` (moving parts, effects) for what's in reach, what roams and the nearest within
  130 m, up to 32; `model` (one piece, fewer triangles, still moving) up to 600 m; `low` beyond (the fewest triangles you
  can recognise it by, no ring, shadow or gem). There are no pins.
- **Size** (`sizeAt`): bigger with distance *or* with zooming out, whichever is more; never both.
- At most 3,000 things (places get at least half), plus every rescue place within 2,400 m on top.
- What you see is what is there: no dummy points of interest in the game (the debug panel's **decoys** are for performance tests only).

### Start

- **The loading card** (owner's idea; `worldReady` in `app/location.js`, `CONFIG.LOADING`): until the tiles around you are in, 7 s at most. The world is built
  behind it, so the frame loop must keep running.

### HUD and art

- **As little text as possible on the main view.** Context top-left, debug and mode tag top-right, profile bottom-left, bag
  bottom-right; bottom-centre a "what is this" pill and the action button **only when something is in reach**.
- **Tappable** = raised with a hard bottom edge (`.btn-game`, `.btn-round`); info = a flat label with `pointer-events: none`.
- **Three looks** for everything you can act on: out of reach (its own colour), ready (gold, chevron, ripple), done (lavender fading
  back, or washed out). Never gold while cooling down.
- **One close button:** the round white X at the bottom centre (`closeDock`; owner, both apps): 60 px, `22px + safe area` from the bottom.
  Nothing else may sit under it (scrolling content gets ~100 px of padding). Cards with their own Continue button have none. Escape and
  tapping outside still work.
- **Snow and ice follow the weather, not the season** (owner): snowing or ≤ 0 °C → white; ≤ 5 °C → frost; else normal greens.
- **Art = a closed list of archetypes plus a tint** (36: 30 wild, 6 farm). A new one needs its 2D icon (`art:` in `data/icons.js`) and its
  model (`data/models.js`) together. No per-species models or images here (the Unity app has its own for some species).
- **New icons** use only absolute `M L H V C Q Z` paths on a 24 grid with a 2-unit stroke (a dot = `M{x} {y} H{x+0.01}`), so Unity can draw
  the same strings.

## Gotchas learned the hard way

### Map and camera

- **MapLibre 6:** ESM-only, WebGL2; `map.transform` is gone; the custom layer uses `args.defaultProjectionData.mainMatrix`.
- **Its gesture handlers fought our per-frame follow** (jitter). The map is `interactive: false`; `MapView` owns every gesture and applies
  one `jumpTo` per frame.
- **Drag direction:** the world turns with the finger (`DRAG_ROTATE_SIGN` 1). Flipped once on desktop, flipped back after a phone test.
- **Zoom ↔ tilt** follow one curve (`MAP.PITCH_CURVE`: 79° from z18, 0° at z13.2; the owner asked twice for "earlier"). Start zoom 17.1,
  sensitivities 1.0. The compass only turns the avatar ("camera turns with phone heading" is off by default).
- **Never use MapLibre `padding`:** with a steep pitch it leaves an undrawn band at the horizon. `lookAheadM()` places the centre ahead,
  computed (not `unproject`, which reads a noisy depth buffer with terrain).
- **Camera height:** `setCenterClampedToGround(false)`, then pass the player's smoothed ground height as `elevation`; snap over 15 m.
- **`map.isStyleLoaded()` is false while tiles stream in** and `style.load` fires once, so palette changes got lost. MapView keeps its own
  `styleReady` flag and a pending palette.
- **Terrain heights:** Mapterhorn has z12 everywhere on land but z13+ only in some countries (elsewhere every request is a 404, asked
  again and again): `DEM_MAX_ZOOM` 12. `queryTerrainElevation` returns the height of the mesh **as drawn now** (cheap, ~1 µs; 0
  when its tile isn't loaded), so heights are measured again a few times a second.
- **GPS smoothing:** constant-velocity Kalman + `predict()` + a SmoothDamp spring (1.0 s walking, 2.5 s standing). Exponential "glide"
  dashes and stops at every fix: don't go back.

### Drawing

- **Our camera has the view baked into `projectionMatrix`** (MapLibre's matrix), so `THREE.Sprite`, point size attenuation and frustum
  helpers don't work; project by hand (`ThreeLayer.screenOf`). Clip-space `w` is in map pixels, not metres.
- **Two passes:** ground marks are on **layer 1** and drawn first, then the models, which always cover them. Marks test depth *as if a few
  times their own size nearer to you*: a hill hides them, the slope they lie on doesn't swallow them. Never give a mark
  `depthTest: false` without layer 1.
- **Models carry their paint per vertex** (`paint` = colour + how much of the object's own colour goes in, `glow`), so a model is one mesh
  with one material and copies differ only by `instanceColor`. r187's `vColor` is a vec4: patch shaders with `.rgb`.
- **Far copies move in the vertex shader** (`manyMaterial`, attribute `move`): `ManyModels` is only rewritten when something changes.
  Ids of wildlife include the species and look, so a new pick is a new object.
- **The layer must follow the app's objects:** roamers are rebuilt every 10 s under the same ids, and a place can turn out to stand
  somewhere else (or be another kind) when OpenStreetMap answers after the map's tiles; `MapObjects.sync` takes over the new one.
- **Re-centring the scene** (`setOrigin`, every 1.5 km) also moves the companions; the buddy appears beside you when it's over 150 m behind.
- **Signposts and released animals** are placed relative to the *camera*, so the avatar never hides them.
- **Full-screen views pause the map** (two WebGL contexts on a phone otherwise); `lastFrame` still advances, so `dt` is fine afterwards.
- **Frame rate:** `frameCap()` in main.js draws 60 a second while the view or something big moves (`busy`), 30 otherwise.
- **jsDelivr's `three.module.min.js` imports the full `three.core.js`:** an import-map entry redirects it to the minified core.
- **Pale treetops read as snow:** the top of trees and plants uses the warm `sunlit` paint, not `light`.

### Smooth loading (owner, build 16: "not super frequent and harsh")

- **Never do the whole circle in one frame**, and never replace what didn't change. Long jobs `await breathe()` (`services/pace.js`: 4 ms a frame, 12 ms behind the
  loading card); `SpawnService` makes the nearest chunk first and renews one every 150 ms.
- `SpawnService` tells `'spawns'` (new chunks at most every 0.5 s, animals that come and go every 5 s) apart from `'places'` (new tiles, or 100 m further).
  `settled` = everything around you is there; what comes and goes later doesn't count.
- **An unchanged spawn stays the same object** (`wildlifePoi` keeps its place per spawn), so the renderer sees that nothing happened.
- **`MapObjects`:** what's new grows (`changing`), what's gone shrinks (`leaving`), both drawn apart from the crowd, so that isn't rewritten each frame. The same
  thing at the same spot takes over without a blink.

### Map data

- **What the tiles know about closed places** (checked in real tiles): `landuse` has military, railway, quarry, school, hospital… as polygons; most prisons and every
  police station, court, ministry and embassy are only points in `poi` (`subclass`). Points are repeated up to a quarter tile over the edge, so a circle never
  stops at one. `suburb`, `quarter` and `neighbourhood` in `landuse` are names, not land: leave them out.
- **Point in polygon** is the slow part (a residential area has thousands of edges): `edgeBands` sorts them into 64 rows, 20 times faster. What lives at a spot
  never changes, so `SpawnService` remembers it (`habitats`, `spots`).
- **A big circle needs many tiles:** 2,600 m = up to 26. Four at a time, nearest first; kept until you're 0.6 tile past them, so walking to and fro loads nothing twice.

### Photo scene

- Its own WebGL renderer on `#photo-canvas`; two passes (the sky scene, clear depth, the scene), or three.js draws the see-through clouds
  over distant mountains. The photo is copied right after `render()` (no `preserveDrawingBuffer`).
- **Everything is built once** and repainted per opening (3 ms); `photoGame.vf.memory` must stay flat over many openings.
- Laid out in reference metres (the opening camera distance = 12), so a beetle and a deer get the same picture. Tall props stay outside
  the camera's orbit.
- Models face −z, so facing the camera is `π − yaw`. It needs its own shadow (the map's marks need the map's two passes).
- **Sessions:** every `await` in a shot checks that the same session is still open, so leaving mid-shot can't resolve the next one.
- **One CSS animation per element at a time:** `replay(el, class, group)` removes the group's other classes. Before build 15 the opening
  animation overruled the blur of a miss and the "Startled!" smear, so they never played.
- The debug "time of day" also moves the photo's sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.

### Browser and phone

- **`setPointerCapture` throws** for unknown pointer ids: wrap it. **`navigator.vibrate`** only works after user activation.
- **iOS:** ask for `DeviceOrientationEvent.requestPermission()` inside the tap handler; the heading is `webkitCompassHeading`.
- **iOS status bar** (open: the owner still saw a light-blue bar after build 11): Safari 26 ignores `theme-color` and colours its bars from
  the page (a full-width fixed element at the top edge, else `<body>`), and some iOS 26/27 builds draw an opaque bar in home-screen apps
  despite `black-translucent` (WebKit bug 301994). So the map's top-edge colour is sampled every 2 s and drives `<body>` and
  `theme-color` (`ui/status-bar.js`); full-screen views set their own. Ask for Debug › Log › Copy log: its header has the insets and colours.
- **Sheets:** `.sheet` uses `grid-template-columns: minmax(0, 1fr)` and `.sheet-panel { min-width: 0 }`, or a long row of tabs widens it. The
  bottom bar's columns are pinned (`grid-column`), or a hidden middle pulls the bag next to the profile.
- **Links pasted from chat** arrive with `&amp;`: app/app.js un-escapes them.
- **Stale JS while testing:** use `tools/serve.py` (no caching); else switch between `127.0.0.1` and `localhost`. GitHub Pages caches 10 minutes.

### Outside services (all without keys)

- **Overpass:** public servers are slow or down (502/504, or **200 with an HTML page**: counts as a failure). Endpoints: private.coffee and
  VK Maps, the one that answered last first; at most a 2 × 2 block of cells per request, nearest first. **overpass-api.de is left out on purpose** (its
  policy discourages apps). Failures are log lines, not toasts. After changing the query or classification, bump `CELL_PREFIX`.
- **Wikipedia:** `origin=*` plus an `Api-User-Agent` header; only titles about nature or animals are kept.
- **Nominatim:** only for the debug search, one user-typed query at a time. Its policy forbids automatic lookups, so area names for stamps
  come from the tiles' `place` labels (`services/area-names.js`), the same for everyone.
- **Tiles at a fixed zoom:** through `services/vector-tiles.js`. **Open-Meteo:** coarse coordinates (0.1°), one saved answer for 30 min.
- **Credits instead of an (i) button** (owner): intro screen, context popover, debug panel (`data/credits.js`). Add every new source there.
- **Avoid:** Google Places and Mapbox Search (their terms require their maps), Foursquare (secret key). **Candidates:** Overture places
  (PMTiles), a paid Overpass host with a public key, iNaturalist/GBIF to tune rarity.

## How to test (agents)

- **Preview:** start `portfolio-static` (`.claude/launch.json`, port 8123) and open
  `http://127.0.0.1:8123/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600`. `?debug=1` exposes `window.geospotter`:
  `CONFIG, app, game, progress, poiService, filter, spawnService, collection, inventory, movement, passport, world, photoGame, playerSeed, map,
  layer` and the helpers `act(), select(id), openPlace(id), checkClears(), zoneStatus(stop), teleport(lat, lng), walk(m, {favourite}),
  buddy(id), rescue(source), release(uid), forceLook({shiny} | {skin}), refreshBadges()`.
- **Hidden preview pane:** frames drop to 3–4 a second and tiles load slowly (wait ~16 s after a page load). Keep scripts under ~40 s. Never
  `await act()` on wildlife: it resolves when the photo screen closes.
- **Golden outputs** (after touching any `core/` rule): `/GeoSpotter/tools/golden.html`, all **pass** (`window.goldenSummary`). A deliberate change:
  check the difference, **Save all as expected** (needs `tools/serve.py`), mention it in the history, sync Unity.
- **Without a browser:** `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m file.mjs` runs modules that need no DOM
  (`core/`, config, data, `runGolden()`); `checkModuleSyntax(read(path))` checks syntax. There's no Node on the owner's Mac.
- **Photo game:** `select(id)`, `act()`, wait for `photoGame.session.ready`; dispatch `pointerdown`/`pointerup` on `#photo-ui` when `#photo-focus` has the
  class `sharp` or `perfect`; `WheelEvent`s zoom, a horizontal drag orbits. `photoGame.session` has `nervous, moving, orbitSpeed, seen, calm`
  (`calm = 1000` forces a startle, 0 prevents one); `photoGame.phase`; `photoGame.vf.memory`. `photoGame.open({entry, known, biomeLabel, calm, yawDeg,
  seed, photos, tint, shiny, env})` shows any species in any biome, season, weather and light.
- **Places:** `openPlace(id)` takes the id; on `#place-disc` swipe ≥ 24 px (a stop) or hold ≥ 1.1 s (a rescue). In reach: `game.isNear(id)`.
- **On open land?** `spawnService.groundAt(lat, lng)` for everything in `game.pois`: no `water`, and `closed` only for `ALWAYS_OPEN` kinds.
- **What's drawn:** `layer.objects.counts` (`full, model, low`), `layer.objects.list`, `layer.objects.lit` (ids with a beam), `layer.objects.changing` and
  `.leaving` (0 when it's quiet), `layer.gpuStats`.
- **What stays behind:** teleport back and forth a few times; `layer.renderer.info.memory.geometries` (about 260) and the heap (70–80 MB in
  Chrome) must stay flat.
- **Overrides:** the debug panel's World section (season, time of day, weather, temperature), or `#debug [data-override=…]` + a `change` event.
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a `setInterval` that calls the success
  callback. **Gestures:** `PointerEvent`s on `map.getCanvasContainer()`.
- **Test spots:** Regent's Park `51.5313,-0.1600` (wildlife, a zoo next door), Amsterdam Centraal `52.3779,4.8995`, Telegraph Hill
  `37.8024,-122.4058` (relief), Umbria `43.0415,12.506` (two factory farms). Decoys (debug panel) find the limit of a phone.
- **Phone checks need the owner** (deploy → Field tests → Play). When something is odd: Debug › Log › Copy log; when movement feels off: Export GPS log.

## Open threads

- **Not verified on a real phone** (since build 8): camera feel, the photo game's balance, beams, creature size, **frame rate and battery with
  ~1,700 things**, how long the loading card stays on mobile data, walking rewards with real GPS drift, film and berry balance.
- **100 m reach** (owner's call): watch whether everything is always "in reach" (GAME-STATE H1).
- **Symbolic scenes:** are they understood as symbols, and is 3 within 500 m right?
- **Closed ground** is as complete as OpenStreetMap: are there still things where you can't go?
- **The iOS status bar** (above) and **Overpass reliability**.
- **No use yet for pollen and seeds:** camera gear and a garden are the obvious sinks (ROOST.md), then daily notes and postcards from released animals.
- **Content:** no snow-weather species, few at night, thin outside Europe; rarity is global. Facts were written from memory: spot-check them.
- **Biomes:** unmapped land counts as town. Big parks are one *place* point (wildlife covers the area).
- **Not built from the movement design:** the 50 km goal's sticker frame, recovery's 25 km/day cap, steps.
