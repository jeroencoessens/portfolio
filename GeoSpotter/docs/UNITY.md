# GeoSpotter in Unity: a guide for the native app

**Status:** planning notes (5 Dec 2026); a Unity port has since started and follows the web's rules (build 13 added the species → model map and the photo, skin and shiny rules in section 2). This file is for the agents and developers who build the Unity version. Read [AGENTS.md](../AGENTS.md) first for the rules and gotchas, and [MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md) for the health-data research.

**Verification:** facts about third-party SDKs below are marked *(verify)* where they were not checked against current docs while writing. Check them before choosing; the map-SDK landscape in particular changes often.

---

## 0. When to move (build 12 advice, Dec 2026)

The web prototype is still the fastest place to find the fun: a change is live on every phone a minute after a
push, and nobody installs anything. Move when these three hold, not before:

1. **The core loop is proven on real walks:** the photo game's feel, spawn density, stops and the walking rewards
   stop changing week to week (phone playtests with Debug › Log).
2. **The port contract is ready:** done in build 12. Every game rule is in `core/`, with golden outputs
   (`tools/golden.html`, `tools/golden/*.json`) the C# port can be diffed against.
3. **A web limit blocks the design:** distance only counts with the game open (no background location or step
   counting in browsers), no push to bring players back, no haptics on iPhone, the home-screen app's status bar
   and WebGL memory limits that the page can't control, no store presence.

Gains: background distance and health data, notifications, full control of the screen (status bar, haptics,
orientation), steadier performance (one renderer, native LOD and instancing), an authored art pipeline (prefabs and
animation instead of procedural shapes), store distribution. Costs: slower iteration (builds, TestFlight, review),
a map renderer to choose or build (section 5), store policies for background location, losing "tap a link and
play", and two codebases while the web stays the design sandbox.

## 1. Direction (what must survive the port)

GeoSpotter is a **pro-animal, nature-first** location game: Pokémon GO meets a field guide. These are the owner's decisions; keep them unless the owner changes them:

- **Nature only.** Parks, forests, water, wild places, sanctuaries, plant-based food, drinking water. Businesses, buildings and monuments are left out on purpose. "Bad places" (zoos, butchers, slaughterhouses, farm sheds, fish farms…) get a symbolic **Liberate / Bear witness** action.
- **Animals are companions, patients and neighbours, never prizes or fighters.** No battles, no capturing. You *observe* wildlife into a sticker book, walk with a *buddy*, *rescue and release* animals.
- **A seeded world, the same for everyone.** Spawns come from a hash of (world seed, grid cell, time slot), the real biome under the point, the region, season, time of day and weather. No server decides them.
- **No runtime AI scanning.** Species come from a curated catalogue plus context plus the seed. AI is fine *offline* to draft catalogue entries that a human checks. (Cost, setup and inconsistent art were the reasons.)
- **The real world shows:** season, climate zone, daylight and live weather drive the look (snow and ice follow the real weather and temperature, not the calendar).
- **Text-light main view.** Icons, colour and motion on the map; words live in menus. Three visual states for anything interactable: out of reach / in reach and ready (gold, pulse, chevron, ripple) / visited (lavender, fading back).
- **Reward real movement, never punish rest.** No streaks that break, no buddy that leaves or gets sad. Walking is the heart of the game; running and biking count toward progress, not encounters.
- **Cozy, not competitive.** No leaderboards are planned. No paid slots or shop so far.

---

## 2. The web prototype in one page

Static ES modules, no build step, no backend (see the README for the full file map).

| Layer | Web files | What it is | In Unity |
|---|---|---|---|
| **Rules (port 1:1)** | `js/core/*.js` | geo maths, Kalman filter, world context (incl. snow/frost `groundCover`), **seeded spawns** (busier near stops), proximity, XP/levels, inventory, sticker book, **the photo game's rules** (`core/photo.js`), **movement rewards** | plain C# classes (no `MonoBehaviour`), C# `event`s instead of the `Emitter`, unit-tested |
| **Data** | `js/data/catalog.js`, `js/config.js` | 148 species (catalogue v3); every tunable | JSON or `ScriptableObject`s; keep ids and field names |
| **Services** | `js/services/*.js` | GPS, Overpass/Wikipedia POIs, vector-tile POIs and biomes, Open-Meteo, storage | native location, a data pipeline (section 5), `UnityWebRequest`, a save system |
| **Glue** | `js/app/*.js`, `js/main.js` | wires everything, frame loop, avatar follow | a few scene controllers |
| **Rendering** | `js/render/*.js` | MapLibre map + three.js custom layer, procedural low-poly places and 30 creature archetypes, far-away pins (instanced level of detail), weather FX | a map SDK or own tile renderer + authored prefabs; `LODGroup` / GPU instancing for the pins |
| **UI** | `js/ui/*.js`, `js/ui/tabs/*.js`, `css/*.css` | HUD, menus and tabs, the photo game, place card, moment cards, bubbles | UI Toolkit or uGUI |

The `core/` modules were written to be ported: they take plain inputs, return plain data, and talk through events and `{load, save}` adapters.

### Rules that must stay identical (if web and native coexist, or to keep the design)

1. **Proximity:** haversine distance; enter at `RADIUS_M` (100), exit beyond `RADIUS_M + HYSTERESIS_M` (4). Game logic uses the *filtered* fix, never the display prediction.
2. **Seeded spawns** (`core/spawns.js`), so a web player and a native player see the same animal in the same spot:
   - `hashString` is 32-bit FNV-1a over UTF-16 code units; `hash32` is a MurmurHash3-style mix with `Math.imul` semantics. In C#, use `uint`/`int` with `unchecked` multiplication, and `>>>` becomes a shift on `uint`. `unit(h) = h / 4294967296.0` (double).
   - Cell indices (`iy`, `ix`) can be negative: `hash32` takes `v | 0` (an `int`).
   - **Sort the catalogue by id with an ordinal comparison** (`string.CompareOrdinal`), never culture-aware, before picking.
   - Keep `WORLD_SEED`, `CELL_M`, `SLOT_MIN`, `ACTIVE_CHANCE`, `DENSITY`, `NEAR_STOP`, `RARITY_WEIGHT`, `EMPTY_WEIGHT` and the hash "salt" numbers (0–6; skins use 7 and shinies 8) exactly.
   - The stops that make points busier come from the z14 tiles' `poi` layer, classified like `tilePoiKind` (services/tile-pois.js). A native data pipeline must give the same stops, or the worlds drift apart.
   - Weather only *adds* bonus spawns; it never changes base picks.
   - Write a cross-platform test: generate spawns for a fixed position, clock, biome function and catalogue in JS and in C#, and compare the lists exactly.
3. **Biomes from a fixed source at a fixed zoom** (the web reads OpenFreeMap z14 tiles). Never from what happens to be rendered. `null` = no wildlife, unknown = not loaded yet.
4. **Rewards:** stops need an explicit Visit plus a cooldown; bad places an explicit action, once; XP per rarity ×2 for a new species plus the shot bonus; one film per Snap; the escape formula; better film only drops from its level. See AGENTS.md → "Rules that must not drift".
5. **Movement:** speed bands (walk ≤ 2.0, run ≤ 5.5, bike ≤ 8.3 m/s; credit 100 / 100 / 50 / 0 %), markers per km with a daily cap, weekly goals Monday 00:00 local, bond hearts per km by rarity with ×2 in the favourite biome, care slots and recovery distances. `core/movement.js` is the reference; its `credit(metres, {band, biome, buddy})` is the one entry point the native health data should call.
6. **Catalogue ids are permanent.** Saves and sticker books refer to them.
7. **The photo screen (build 13):** the animal keeps the heading it opens with (no turning, wandering or dash); dragging
   sideways orbits the camera. `nervousnessStep(nervous, {zoom, berried, moving}, dt, rules)` with
   `moving = orbitMoving(degPerS) = min(1, |degPerS| / NERVOUS.MOVE_FULL_DEG_S)`; per second
   `close·CLOSE_RATE·b + moving·MOVE_RATE·b − SETTLE_RATE·(1 − close)·(1 − moving)` (b = 0.5 with a berry, clamp 0…1).
   `CONFIG.SNAP.NERVOUS`: `CLOSE_RATE 0.16, MOVE_RATE 0.3, MOVE_FULL_DEG_S 120, MISS 0.25, SETTLE_RATE 0.1,
   ESCAPE_CALM 0.6, ESCAPE_NERVOUS 1.5`. The web measures the orbit speed from the drag (0.4° per px) smoothed
   exponentially (sharpness 6 per second). An escape is "Startled!": a blurred shot, film used, nothing recorded, retry.
8. **Skins and shiny (build 13, `core/skins.js`, `CONFIG.SKINS`):**
   - `skinOf(worldSeed, instance, rules)` = `pickWeighted(LIST, weights, unit(hash32(worldSeed, hashString(instance), 7))).id`,
     worldSeed = `hashString(WORLD_SEED)`; spawns and roamers carry it (`generateSpawns({…, skins})`,
     `roamersFor({…, worldSeed, skins})`). Every catalogue entry has skins, plants included.
   - `LIST` (in order): classic 50 (no colour, mix 0), golden 20 (`#e8b03a`, 0.5), dusky 20 (`#2e3347`, 0.4),
     ember 5 (`#d9442b`, 0.55), frost 5 (`#d6eef8`, 0.55).
   - `skinTint(tint, skinId, shiny, rules)`: per RGB byte `floor(c + (to − c)·mix + 0.5)` (round half **up**: C#'s
     `Math.Round` rounds half to even by default, so use `Math.Floor(x + 0.5)`); shiny = `255 − c` per channel;
     output `#rrggbb` lowercase.
   - `isShiny(playerSeed, instance, rules)` = `unit(hash32(playerSeed, hashString(instance), 8)) < SHINY_CHANCE` (1/256).
     `playerSeed` is a random uint32 made once per install and saved; pass it to `hash32` as its int32 bits
     (`unchecked((int)seed)`), like every other value. Never derive it from the world seed.
   - Collection: `data.skins[speciesId]` = skin ids in first-seen order, `data.shiny[speciesId]` = time of the first
     shiny; both absent until something is recorded. A shiny encounter records its seeded skin too.
   - The golden `skins` case (`tools/golden/skins.json`) has fixed ids, counts, tints and a collection to diff against.

### Species for the prototype models (catalogue v3)

The Unity prototype's animal models show these catalogue entries (same ids on both sides; the web draws them with its
shared archetypes):

| Unity model | Catalogue id | Name | Realms · biomes · rarity · time | Web archetype |
|---|---|---|---|---|
| Kitty | `european-wildcat` | European wildcat | palearctic · forest · rare · twilight, night | carnivore |
| Dog | `golden-jackal` | Golden jackal | palearctic, indomalayan · farmland, wetland, forest · rare · twilight, night | carnivore |
| Horse | `konik` | Konik | palearctic · meadow, wetland · uncommon · day, twilight | deer |
| Chicken | `red-junglefowl` | Red junglefowl | indomalayan · forest · common · day, twilight | songbird |
| Tiger | `bengal-tiger` | Bengal tiger | indomalayan · forest, wetland · very rare · day, twilight, night | carnivore |
| Pinguin | `little-penguin` | Little penguin | australasian · beach, water · rare · twilight, night | waterbird |
| Chimp | `chimpanzee` | Chimpanzee | afrotropic · forest · rare · day | squirrel |
| Swan | `mute-swan` | Mute swan | palearctic · water, wetland, park · common · day (existing) | waterbird |
| Deer | `roe-deer` | Roe deer | palearctic · forest, farmland, meadow · uncommon · day, twilight (existing) | deer |
| Wolf | `grey-wolf` | Grey wolf | palearctic, nearctic · forest, mountain, meadow · very rare · day, twilight, night | carnivore |
| Turtle | `european-pond-turtle` | European pond turtle | palearctic · wetland, water · rare · day, spring–autumn, sunny bonus | reptile |

In Unity these models are used only on these species (owner, 10 Dec 2026); every other species uses the
generated low-poly shape of its archetype (like the web's) until it gets real art. The Unity port mirrors the web's rules
for these (catalogue v3, the photo screen, skins and shiny above); the web stays the reference with golden cases.

---

## 3. What we skipped on the web (and why)

| Skipped | Why on the web | What native can do |
|---|---|---|
| **Counting movement with the app closed** | Browsers have no step API and no background location (Geolocation only runs for visible pages, PWAs included). | HealthKit / CMPedometer (iOS) and Health Connect / Recording API (Android): steps and distance on open, plus background delivery. This is the biggest gain. |
| **Steps** | No API. | Step milestones (every 1,000 steps), cadence for anti-cheat. |
| **Notifications** | Web push on iOS needs a Home Screen app and a server; not worth it for a prototype. | Local notifications: "your hedgehog has recovered", weekly goal reached, buddy gift. No server needed for local ones. |
| **Backend, accounts, cloud saves** | "No backend, no secrets" was a hard constraint. | Sign in with Apple / Google, cloud save, cross-device progress. Only if the owner wants it (see section 6). |
| **Server-side validation** | No backend. Progress is in `localStorage`; anyone can edit it. Demo-mode distance counts. | Plausibility checks on health data, server checks on weekly goals *if* a backend arrives. Remove demo-mode crediting in release builds. |
| **Stable world data** | The world depends on live public services: Overpass (slow, 502s), OpenFreeMap tiles (refreshed weekly, which can shift biomes and spawns). | Ship **pre-built region packs** (POIs + biome grid) from a data pipeline, versioned, downloadable for offline play. |
| **Authored art** | Procedural low-poly placeholders (30 archetypes, ~12 place models) to stay build-free. | Real models and animations per archetype (keep the closed list), GPU instancing, LODs, VFX Graph weather. |
| **Performance headroom** | WebGL2 inside MapLibre; up to 360 objects (far ones as instanced pins); rAF throttles in hidden tabs. | Far more objects, shadows, post-processing, 60 fps on mid-range phones. |
| **Reliable heading** | iOS needs a motion permission inside a tap; compass is noisy. | Native compass/heading APIs with smoothing. |
| **Haptics** | `navigator.vibrate` (Android only, after a tap). | Core Haptics (iOS) and Android vibration effects for shots, rewards and markers. |
| **AR** | Out of scope. | An optional AR view for Observe (place the 3D animal in the camera view). No AI recognition: the animal comes from the spawn, AR is presentation only. |

---

## 4. Native priorities (build in this order)

### P0: the core loop, at parity with the web

1. **Port `core/` to C#** with unit tests. Since build 12 every game rule is in `core/` (photo, clearing, rescue, distance, buddy, groups included), and `tools/golden/*.json` holds the expected outputs of all of them on fixed inputs (`tools/golden.js` says how: noon-UTC dates, a seeded mulberry32, a stub biome function, stub stops, numbers rounded to 9 decimals, sorted keys). The C# tests run the same inputs and must produce the same JSON.
2. **Location:** foreground GPS with the same Kalman filter (`ACCEL_NOISE_MPS2` 0.3) and display spring (1.0 s walking, 2.5 s standing). "When in use" permission first.
3. **Map and camera:** the Pokémon GO-style rig: turntable drag with inertia, pinch zoom on one zoom ↔ tilt curve (79° at max zoom down to 0° bird's-eye; `MAP.PITCH_CURVE`), the player slightly below centre when tilted, objects growing when zoomed out. Map options in section 5.
4. **Places, wildlife, observe, stops, clearing, sticker book, bag, levels** with the same numbers from `config.js`.
5. **World context and weather:** season, climate zone, realm, sun altitude, Open-Meteo (no key; coarse coordinates; cache 30 min). Palettes per biome × season × weather × daylight; snow/frost by temperature.

### P1: what only native can do (the reason to go native)

1. **Health data for closed-app movement** (research in MOVEMENT-REWARDS.md §2):
   - iOS: HealthKit `distanceWalkingRunning`, `distanceCycling`, `stepCount` (ignore samples with `HKMetadataKeyWasUserEntered`); CMPedometer keeps 7 days of history.
   - Android: Health Connect (Steps, Distance, ExerciseSession; ignore `RECORDING_METHOD_MANUAL_ENTRY`); the Recording API on mobile for Android 13 and lower. Skip Google Fit (no new sign-ups).
   - Unity has no first-party plugin: a thin Swift + Kotlin bridge of our own is the safest option (HealthBridge and BEHealthKit exist, maintenance *(verify)*).
   - Credit from the last-credited timestamp, capped at 7 days, through the same `Movement.credit()`; apply the speed bands with the OS activity type (walking / running / cycling / automotive).
2. **"While you were away" card** on open: distance ring, steps, patients that recovered, marker bubbles. This is what makes closing the app feel rewarded.
3. **Step milestones** (20 pollen per 1,000 steps, daily cap) and the anti-cheat plausibility checks in MOVEMENT-REWARDS.md §7.
4. **Local notifications:** patient recovered, weekly goal, buddy gift. Opt-in, rate-limited, never guilt-tripping.
5. **Region packs:** pre-built POIs and biome grid per area (section 5), downloaded on demand and cached, so the game works offline and the world stays stable between data updates.

### P2: polish and depth

- Authored models and animations for the 30 archetypes and the place kinds (keep the closed list; tints per species).
- The **garden / home** screen as the sink for pollen and seed packets (designed loosely in DECISIONS.md and MOVEMENT-REWARDS.md B2).
- Seasonal events (migration journeys, fungi week) by switching catalogue subsets.
- Optional AR presentation for Observe.
- Accessibility: dynamic type, colour-blind-safe states (the three states must not rely on colour alone: they already use motion and the chevron), reduced motion.

### Not planned (unless the owner decides otherwise)

Leaderboards, PvP, paid items, runtime AI recognition, showing businesses.

---

## 5. Technical choices to make (with options)

### Map rendering

The web uses MapLibre GL JS with our own style (no labels, game palette) plus a three.js layer. In Unity, options are:

| Option | Notes |
|---|---|
| **Own tile renderer** from OpenFreeMap / OpenMapTiles vector tiles (MVT decode → meshes) | Full control of the stylised look and of biomes; most work. The web already decodes z14 tiles for biomes (`services/biome-map.js`), so the parsing logic is known. Free data (OpenFreeMap: no key, no limits). |
| **Mapbox Maps SDK for Unity** | Was the common choice; its maintenance status and pricing need checking *(verify)*. Mapbox terms require Mapbox data/maps. |
| **Cesium for Unity** | Open source, 3D Tiles and terrain *(verify current feature set)*. More photoreal than stylised. |
| **Asset Store map packages** (e.g. Online Maps) | Quick start; check licences and how far the style can be pushed *(verify)*. |

Recommendation: prototype the own-renderer path early (one z14 tile → ground meshes coloured by biome), because the stylised biome look and the biome lookup are core to the game, and the data is free. Avoid Google Places / Mapbox Search for POIs (their terms tie the data to their maps; see DECISIONS.md).

### World data pipeline (replaces live Overpass)

- A scheduled job (CI is enough; no always-on server) that builds per-area packs: the nature/animal POIs (same `OVERPASS_FILTERS` and `classifyOsm()` rules) and a **biome grid** (e.g. H3 cells or the 35 m spawn grid, with the biome per cell), from an OSM extract or Overture Maps base data.
- Version each pack. Spawns stay deterministic as long as everyone uses the same pack version; bump the version deliberately (like a season reset).
- Host the packs as static files (GitHub Pages or object storage). No keys needed.

### Saves

- One save file per player with the same fields as the web saves (`progress`, `inventory`, `collection`, `movement`, `settings`). Keep field names so a web → native import is possible (export JSON from the web, import in the app).
- Health data stays on the device (also a store requirement). Don't send it to a backend.

### Store requirements (from the research in MOVEMENT-REWARDS.md)

- **iOS:** HealthKit must serve a health/fitness purpose and be described in the app description; health and motion data can't be used for ads or data mining; usage strings for location, motion and HealthKit.
- **Android:** the Play Store health-apps declaration for Health Connect; background reads need a separate permission and WorkManager.
- Location: start with "when in use". "Always" (for background location) is a hard sell for a cozy game; health data covers closed-app movement without it.

---

## 6. Decisions to ask the owner

1. **Is native the main build for 2027, or does the web prototype stay live alongside it?** If both, the spawn hashing and catalogue must stay byte-identical, and the web needs the same region packs.
2. **Accounts and cloud saves:** wanted at launch? (Sign in with Apple / Google.) Without them, progress is per device.
3. **Map rendering path:** own renderer vs a commercial SDK (cost, licence, art control).
4. **Biking credit:** 50 % (current) or milestones only?
5. **Notifications:** which ones, and how often.
6. **Monetisation:** none so far. Confirm before designing anything that sells.

---

## 7. Checklist for the first native milestone

- [ ] C# `core/` with unit tests; every case in `tools/golden/*.json` reproduced exactly.
- [ ] Foreground GPS + Kalman filter + display spring; GPS log export for tuning.
- [ ] Stylised map around the player with biome colours; the camera rig and zoom ↔ tilt curve.
- [ ] Places (from a region pack), wildlife spawns, Observe, Visit, Liberate, sticker book, bag, levels.
- [ ] Walking buddy, trail markers, weekly goals, care slots (in-app distance first).
- [ ] HealthKit / Health Connect bridge feeding `Movement.credit()`; the "while you were away" card.
- [ ] Local notifications for recovery and weekly goals.
- [ ] Tested on a real iPhone and a real Android phone outdoors.
