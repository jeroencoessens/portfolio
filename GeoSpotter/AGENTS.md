# GeoSpotter: project memory for agents

Read this first. It condenses the decisions, gotchas and testing tricks from the build sessions
(Nov–Dec 2026). **Keep it up to date**: when you change behaviour, fix a non-obvious bug or learn
something about an external service, add it here in the same change. Details live in
[README.md](README.md) (what it does, how to run and test, code map), [docs/DECISIONS.md](docs/DECISIONS.md)
(research, brief reviews, design reasoning), [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md)
(movement design; web phase built), [docs/UNITY.md](docs/UNITY.md) (the native app plan),
[docs/GAME-STATE.md](docs/GAME-STATE.md) (feature and content inventory, gaps, how to investigate UX) and
[docs/ROOST.md](docs/ROOST.md) (analysis of the app Roost and what to borrow next).

## What it is

- A browser location game prototype (Pokémon GO meets a field guide) with a **pro-animal, nature-first theme**.
  A tilted stylised 3D map around your GPS position, coloured by real biome, season, climate and daylight.
  - **Wildlife spawns** (seeded, the same for everyone), as low-poly 3D animals and plants: busiest in nature
    (~250/km² in parks), enough in towns (~80/km²), and a crowd of ~6–8 around every stop. Each spawn point
    re-rolls every 30 min (owner, build 12: "almost always something to photograph"). Plants, trees and fungi are
    there at night too (catalogue v2). Walk up, **Observe**, and fill the **sticker book** (field guide).
  - **Draw distance** 1200 m, up to 360 objects (owner, build 12: ×3). Beyond `RENDER.FAR_M` (220 m) things are
    simple pins (round head = wildlife, diamond = place), two draw calls for all of them.
    - **The photo game** (Dec 2026, owner's request): full screen, the animal's own 3D model at eye level, lit by the
      real sun (visible in the sky). A ring breathes and lingers as it meets the dashed target ring: tap ANYWHERE when
      they meet (green; gold = perfect). No Snap button. 1 film per Snap. **The animal stays put** (owner, build 13): it
      keeps the heading it opens with; dragging sideways orbits the camera around it (it seems to turn *with* the
      finger, owner build 11), moving the scenery and the sun.
    - **Shot tiers:** Clear / Sharp / Perfect (our words for Nice/Great/Excellent). They pay more XP and pollen
      and lower the chance the animal startles (the escape: "Startled!", a blurred shot, try again).
    - **Bonuses to discover** (the "curveball" depth): **Moment** (it strikes a pose, sparkles), **Close-up** (pinch /
      drag up; makes it nervous), **Good light** (walk around it until the real sun is behind you; fast orbiting makes
      it nervous). Nervousness (misses, closeness, orbiting fast) raises the startle chance; holding back and berries
      calm it. Tips unlock as you play.
    - **Looks** (build 13): every species comes in five seeded colour skins (Classic, Golden, Dusky, Ember, Frost: the
      same for everyone at a spot) and a rare **shiny** that only you see (a per-device roll). The sticker book shows
      skin dots and a shiny star per species. A collection only (no XP yet).
    - **Plants, trees and fungi are *studied*, not stalked** (owner, Dec 2026; `SNAP.PLANT`): the button says **Study**
      (leaf icon); focus brackets pull in and out slowly; any tap is at least Clear (no blur); no nervousness,
      moments, startles or berries; only the tier and Good light count. They stand still in the photo scene. They have
      skins too (colour variants).
    - **Film tiers** (Poké/Great/Ultra Ball): Film roll / Fine-grain (L3+) / Pro (L6+).
  - **Stops** (Pokéstop-style): parks, forests, water, wild places, sanctuaries, plant-based/organic, drinking water.
    Tapping one on the map opens the **place card** (full screen): **any swipe across the disc** (24 px) spins it and
    claims the stop. No challenge (owner, Dec 2026). The bottom **Visit** button stays as the quick way (one stop per tap, ×N when several wait).
    XP + items (film, berries, seed packets) fly into the bag as bubbles. The stop turns lavender and fades back
    over the 10 min cooldown.
  - **Clearing an area:** visit a nature stop + observe every wild spawn within 50 m of it (a spot counts once
    photographed after the visit, even if it re-rolled), then 3–5 animals roam around it for 30 min.
  - **Bad places:** **Liberate** / **Bear witness** once (symbolic, in-game): press and hold the disc on the place
    card, or the quick button. These are zoos, aquariums, enclosures, butchers, slaughterhouses, hunting stands,
    farm sheds and fish farms.
  - **Stamps** (the field passport, Dec 2026): every real place you claim gets a stamp; every neighbourhood, village or
    town where you stamp a place or photograph wildlife gets a postmark that lists them (Bag → Stamps; greyed stamps
    for places nearby you haven't stamped). Area names come from the map tiles' place labels.
  - **Rescue landmarks** (like gyms): captive places (red) and sanctuaries (pink) are bigger, with a tall light
    beam drawn from `POI.LANDMARK_RADIUS_M` (1.5 km) on top of the draw limit. Bright = an animal waits (captive
    until liberated; a sanctuary's one patient of the day), dim/off otherwise. Bag → Care lists the nearest ones.
  - **XP and levels:** every action gives XP; level ups give film, berries and pollen (the soft currency, earned per photo).
  - **Movement rewards (web phase, Dec 2026):** distance walked *with the game open* feeds trail markers (a signpost
    every km), weekly goals (5/25/50 km), a calendar, distance badges, a **walking buddy** (an animal from the sticker
    book that follows the avatar; bond hearts per km unlock perks) and **rescue & recovery** (patients from Liberate,
    sanctuaries and cleared areas recover with your km; then you release them).
  - **Three visual states** for everything interactable:
    - out of reach (plain)
    - in reach and ready (gold + pulse + a bobbing gold chevron + a ground ripple)
    - visited/done (lavender, fading back; never gold while cooling down, even in reach)
  - **Real-world environment:**
    - **Snow and ice follow the weather, not the season** (owner, Dec 2026): snowing or ≤ `WORLD.SNOW_BELOW_C` (0 °C) →
      white snow, light-blue ice, slate streets, snow caps; ≤ `FROST_BELOW_C` (5 °C) → frost; warmer → normal greens even in winter.
    - Rain and storms get 3D rain streaks and grey or dark skies; snow gets snowflakes; fog pulls MapLibre's fog in close.
    - Night is dark, with dimmer, bluer light.
  - Businesses, buildings and monuments are **deliberately excluded** (the owner's direction, Dec 2026).
- Lives in the owner's portfolio repo as `GeoSpotter/`.
  - Hosted on GitHub Pages: https://jeroencoessens.github.io/portfolio/GeoSpotter/ (case-sensitive).
  - Linked from the portfolio's **Field tests** section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`).

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps
  (computer + phone) and say what you could not verify (usually: a real phone).
- **Build number:** every pass the owner commits gets the next `BUILD.number` in `js/version.js` (shown in the debug panel
  header and logged at start), with the same number in the History below. Tell the owner which build a pass is.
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

## Architecture (code layout)

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► ThreeLayer (3D), HUD
                                             │              └► Progress (XP)
                                             ├► PoiService (Overpass → Wikipedia fallback, grid cache) ─┐
                     TilePoiSource (poi layer of the map's own vector tiles) ─────────────────────────┤► mergePois ┐
  world.js context (season, daylight, zone, realm) + WeatherService ─┐                                │            ├► GameState
                     BiomeMap (decoded z14 tiles) ─► SpawnService ─► core/spawns.js (seeded) ─────────────────────┘
  photo game ─► Collection (sticker book) · claims + photos ─► Passport (stamps) ◄─ AreaNames (tile place labels)
  distance walked ─► Movement (core/movement.js) ─► markers, goals, buddy, care ─► moment cards, bubbles
```

**Four layers, one direction** (keep it this way):

| Layer | What goes there | Must not |
|---|---|---|
| `js/core/` | **every** game rule: pure classes and functions, events, `{load, save}` adapters; clocks (`now`) and randomness (`rand`) are parameters. Ports 1:1 to Unity/Godot, checked by `tools/golden.html` | touch the DOM, MapLibre, three.js or the network; read the wall clock or `Math.random` without a parameter to override it |
| `js/services/` | the outside world: GPS, sim, Overpass/Wikipedia, vector tiles (biomes, tile POIs, area names), weather, storage, the console log recorder | hold game rules |
| `js/render/`, `js/ui/` | drawing: the map and 3D scenes; the DOM (screens, HUD, menus, cards). Take data in, send taps out through handlers | decide game rules or call app/ modules |
| `js/app/` | the glue, **one module per feature**: decides what happens and when, wires services ↔ core ↔ drawing | contain drawing code |

`main.js` = boot + the frame loop (nothing else). `config.js` = every tunable, grouped by feature with a table of contents.
`version.js` = the build number.

**`js/app/` (feature modules):**
- `app.js`: creates every service and UI component once, plus shared state (`app.mode/mapView/layer/sim/gps`, `world`,
  `view`, `sources`) and `overlayOpen()`.
- `location.js`: GPS, demo mode, teleport, search, GPS log, wake lock, and the displayed avatar (`followAvatar`).
- `map.js`: lazy MapLibre + three.js; map taps.
- `environment.js`: context → palette, light, context button, which colour the status bar gets.
- `places.js`: sources → game state, what's drawn, each object's look (`visualState`).
- `clearing.js`: clears and roaming animals on the map (rules: core/clearing.js).
- `hud.js`: what's in reach (`focusInteraction`), the pill, badges.
- `actions.js`: the action button and place taps; one action at a time (`isActing`).
- `stops.js`: claiming places (quick or via the place card).
- `photo.js`: the photo-game flow and its rewards.
- `rewards.js`: drops, reward bubbles, level ups, screen points.
- `stamps.js`: the passport glue.
- `walking.js`: feeds core/distance.js and core/movement.js; markers, goals, badges, the fast pill.
- `buddy.js`: the buddy on the map, its mood and perks (rules: core/buddy.js).
- `care.js`: rescue, release, rescue places (rules: core/rescue.js).
- `feedback-queue.js`: `later(fn)`, one piece of feedback at a time.
- `debug-hooks.js`: panel knobs, read-outs, `window.geospotter`.
- **Import cycles:** these modules import each other in cycles. That's fine because nothing runs at import time except
  registering event handlers (`x.on(...)`, `menus.on(...)`). Don't add top-level code that *calls* another app module.

**`js/ui/`:**
- `screens.js`: intro, status and error screens.
- `hud.js`: the map overlay.
- `menus.js`: the sheet and tab router; one renderer per tab in `ui/tabs/` (`me`, `buddy`, `walks`, `items`, `care`,
  `stickers`, `stamps`, shared `parts`).
- `context-popover.js`, `place-card.js` (spin / hold), `photo-game.js`, `moment.js` (queued cards).
- `close-dock.js`: the bottom-centre close X (`closeDock(id, label)`), the one close button of every overlay.
- `bubbles.js`: reward bubbles, `bump`, `buzz`.
- `format.js` (also `itemLook`, `dotsHtml`, `perkLabel`), `debug-panel.js` (also `pageInfo`, `downloadJson`),
  `status-bar.js` (paints `<body>` and theme-color).

**`js/render/`:**
- `map-style.js`: palettes.
- `map-view.js`: the camera rig; samples the top edge's colour (`'topcolor'`).
- `three-layer.js`: the three.js layer: full models near you, `far-pins.js` beyond `RENDER.FAR_M`.
- `decals.js`: the ground-decal layer and the shared blob shadow.
- `assets.js`: places, beacons, avatar, signpost.
- `creatures.js`: 30 wildlife archetypes.
- `viewfinder.js`: the photo scene, with its own WebGL renderer.
- `photo-backdrop.js`: the photo scene's layered seasonal backdrop (port of the Unity app's Rendering/Photo).
- `weather-fx.js`, `toon.js`.

**`js/data/`:**
- `catalog.js`: species.
- `icons.js`.
- `world-labels.js`: region, season, time and weather names, icons and notes.
- `credits.js`: data credits.

**CSS:** one file per feature in `css/`, linked in this order in `index.html`:
`base → controls → screens → hud → context-popover → moment → menus → stickers → movement → stamps → place-card →
photo-game → debug`. Shared things come first; feature files only override with more specific selectors.

**Adding a feature (checklist):**
1. **Numbers:** in `config.js`, in the right section.
2. **Rules:** a `core/` class or functions (a store adapter if it saves; create it in `app/app.js`), plus a case in
   `tools/golden.js` (then save the new outputs on `tools/golden.html`).
3. **Outside world:** a `services/` module if it needs the network or tiles. Check the provider's usage policy.
4. **Glue:** an `app/<feature>.js` module that listens to events and calls drawing.
5. **Drawing:** `ui/` (and `ui/tabs/` for a menu tab, `css/<feature>.css`) or `render/`.
6. **Testing:** a debug hook and a `window.geospotter` helper.
7. **Docs:** README testing steps, this file, a DECISIONS entry. Bump `BUILD` when the owner commits.

## Rules that must not drift

- **Proximity:**
  - Haversine distance; enter at `RADIUS_M` (**100**, owner's call Dec 2026; was 30, then 36), exit at R + `HYSTERESIS_M` (4).
  - Game logic uses the *filtered* fix, never the display prediction.
- **Seeded world** (`core/spawns.js`): it must stay deterministic. Same seed + catalogue version + map data + clock
  means the same spawns on every device. Never use `Math.random()` there.
  - **Catalogue:** sort by id before picking. Ids in `catalog.js` are permanent.
  - **Catalogue v3** (build 13) added 9 species for the Unity prototype's models (docs/UNITY.md has the species → model
    map). Adding species changes the seeded picks wherever they fit (deliberate): the golden `spawns` and `rescue`
    outputs changed with it; `clearing` didn't (none of them fits a park).
  - The hashes and `pickWeighted` live in `core/hash.js` (re-exported by spawns.js). Salts: spawns 0–6, skin 7,
    shiny 8 (rescue's `hash32(hashString(placeId), 7)` has a different arity, so it doesn't collide).
  - **Weather** may only *add* bonus spawns, never change base picks.
  - **The "nothing" weight** (`EMPTY_WEIGHT`) keeps rare-only pools mostly empty. Without it the otter appeared at
    every winter-night pond.
  - **Changing `WORLD_SEED`** reshuffles the whole world. Only do it deliberately (a "season reset").
  - **Near stops** (`NEAR_STOP`): spawn points within 70 m of a stop spawn at least at 0.75. The stops come from the
    **z14 tiles' `poi` layer** (`BiomeMap.placesAround`, classified by `tilePoiKind`), never from Overpass or the
    rendered map: those differ per phone. Checked: two fresh tile loads give the same stops and spawns.
  - A spawn point's biome is cached once known (`SpawnService.#pointBiome`); regenerating 700 m costs ~1.5 ms.
- **Biomes** (and the stops for the spawn boost) come from **z14 tiles at a fixed zoom** (`biome-map.js`), never from `queryRenderedFeatures`
  (that depends on the view, so players would disagree).
  - The closed biome list is shared by `config.BIOMES`, `biome-map.js` and the catalogue.
  - `null` means no wildlife (buildings, zoos); `undefined` means the tile isn't loaded yet.
- **Rewards** (XP; the save field is still called `points`):
  - Stops = an explicit **Visit**, then `VISIT_COOLDOWN_MS`; never pay on arrival. Drops per kind in `POI_KINDS[k].drops`.
  - bad = an explicit action, once.
  - Wildlife XP = `POINTS[rarity]` (×2 for a new species) + `SNAP.TIERS[tier].xp`. The photo rules (ring, tiers,
    bonuses, nervousness, escape chance, rewards) are pure functions in **`core/photo.js`**.
  - **Groups of life:** one table, `CONFIG.GROUPS` (label, noun, and traits `still` / `roams` / `patient` / `buddy`),
    read through `core/groups.js`. No rule keeps its own list of "animal" groups.
  - **Place kinds carry their texts and roles:** bad kinds have `act` (button icon, XP label, the card's open / done /
    claimed texts); rescue places have `rescue: 'liberated' | 'sanctuary'`. Never branch on a display label.
  - **Clearing, rescue, distance, buddy** rules are `core/clearing.js` (a spot counts once after the visit; roamers
    seeded by stop + time and the biome/context saved with the clear, `progress.clearOf`), `core/rescue.js`,
    `core/distance.js` (`DistanceTracker`), `core/buddy.js` (perk levels 2/3/4, `BuddyMood`).
  - Rewards are paid **when they happen** (level gifts, foster slots, trail markers, weekly goals, buddy gifts); only
    their cards and bubbles wait (`later()`, `rewardFlow`). A double level up pays two gifts (`'level'` per level).
  - Pollen = `SNAP.POLLEN[rarity] × tier.pollen`.
  - Every Snap uses 1 film of the chosen kind (misses and escapes too).
  - Escape (startle) chance (animals only) = `ESCAPE_BASE[rarity] × tier × film × (berry: 0.6) × buddy calm × nervousness`
    (nervousness 0…1 maps to ×0.6…×1.5). **Build 13: a startle doesn't animate**: the shot shows "Startled!" (the
    scene blurred as if it moved), the film is used, nothing is recorded, and the player can try again after
    1.1 s (nervousness +0.1). The animal never moves: no turning to face the camera, no wandering, no dash.
    Plants never startle and never blur (`SNAP.PLANT`).
  - **Nervousness** (`core/photo.js nervousnessStep(nervous, {zoom, berried, moving}, dt, rules)`):
    `close = max(0, (zoom − 0.45) / 0.55)`, `moving` 0…1 = `orbitMoving(degPerS) = min(1, |degPerS| / NERVOUS.MOVE_FULL_DEG_S)`
    (120 °/s); per second it changes by `close·CLOSE_RATE·b + moving·MOVE_RATE·b − SETTLE_RATE·(1 − close)·(1 − moving)`,
    b = 0.5 with a berry, clamped 0…1. With `moving` absent or 0 it's exactly the build 12 rule. The screen measures
    the orbit speed from the drag (0.4° per px, keys 8°) smoothed with sharpness 6 per second. Misses add `MISS`.
  - **Skins** (`core/skins.js`, `CONFIG.SKINS`): `skinOf(worldSeed, instance, rules)` = `pickWeighted(LIST by weight,
    unit(hash32(worldSeed, hashString(instance), 7))).id`; worldSeed = `hashString(WORLD_SEED)`. Spawns
    (`generateSpawns({…, skins})`) and roamers (`roamersFor({…, worldSeed, skins})`) carry `skin`. Every catalogue entry
    has skins (plants too). Look: `skinTint(tint, skinId, shiny, rules)` blends the tint toward the skin's `color` by
    `mix` per RGB channel, `floor(c + (to − c)·mix + 0.5)`; Classic keeps it. The map shows the seeded skin.
  - **Shiny:** `isShiny(playerSeed, instance, rules)` = `unit(hash32(playerSeed, hashString(instance), 8)) < SHINY_CHANCE`
    (1/256). `playerSeed` is a random uint32 made once per device (`crypto.getRandomValues`, storage key `player`,
    `playerSeed` in app/app.js); never seeded from the world. Its look is the complement (255 − each channel), shown only in the
    photo scene (with twinkling stars) for that player; it replaces the skin's look but the skin is still recorded.
  - **Collection:** `observe(entry, spawn, …)` records `spawn.skin` in `data.skins[id]` (first-seen order) and a
    `spawn.shiny` in `data.shiny[id]` (time of the first). Both fields are absent until something is recorded (old
    saves and the golden `collection` output are unchanged). No XP for skins yet.
  - Photo XP adds `SNAP.BONUSES[b].xp` per bonus; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`.
    The best photo per species is kept (`record.best`, score = tier 1–3 + bonuses).
  - There's no observing above `MAX_OBSERVE_SPEED_MPS` (3.4 m/s) in GPS mode.
  - Better film drops only from its `minLevel`; below that `dropsFor()` turns it into plain film.
  - Clearing = `CLEAR.XP` + `CLEAR.DROPS`; roamers are derived from (stop id, time cleared), so they survive a reload.
  - Levels: `xpForLevel(L) = 100·L·(L−1)`; each level up gives `LEVEL_UP_GIFT`, every 5th also a foster care slot.
- **Movement** (`core/movement.js`, numbers in `CONFIG.MOVEMENT`):
  - Only distance with the game open counts (no background in browsers). `app/walking.js` credits steps ≥ `STEP_M` (5 m);
    a step ≥ `JUMP_M` (60 m) is a jump/teleport/hidden page and is dropped; average speed < `MIN_SPEED_MPS` is drift.
    Demo-mode walking counts too (testing); remove that in a release build.
  - Bands by speed: walk ≤ 2.0, run ≤ 5.5, bike ≤ 8.3 m/s → credit 1 / 1 / 0.5 / 0. Observing still needs ≤ 3.4 m/s (GPS).
  - `credit(metres, {band, biome, buddy})` is the single entry point (native health data should call the same).
  - Markers every 1,000 m of lifetime distance, max 15/day; weekly goals Monday 00:00 local; badges `km10…km1000`, `biome:<id>` at 100 km.
  - Buddy: animals only (`BUDDY.GROUPS`); 1/2/3/5 km per heart by rarity, ×2 in its favourite biome (`entry.biomes[0]`);
    levels at 5/15/40/100 hearts → gifts every 2 km / senses its group within 60 m (lavender shimmer) / escape ×0.8 for
    its group / best friends (`collection.tagWithBuddy` → heart on the sticker).
  - Care: Liberate always gives a patient (seeded by place id, same animal for everyone); each sanctuary has one
    patient per local day (first visit; `movement.sanctuaryReady/markSanctuary`); cleared area 30 %. Slots: 1 permanent + foster slots (3 uses). Recovery 2/5/10/10 km by rarity. Release → XP, pollen, seed
    chance, `collection.markReleased` (joins the sticker book as "met in care" if never observed).
  - Old saves: `collection.walked` (metres per biome) is migrated once into the movement save (`seedBiomes`).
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
  - **Closing: one bottom-centre X** (owner, build 14; a UI rule **both prototypes share**: the Unity app uses the same
    spec). Every close / leave is the same round button: 60×60 px, white disc, dark ink X (`svgIcon('ui:x', {size: 26})`),
    raised like `.btn-round` (same shadow, :active press and focus outline), horizontally centred,
    `bottom: calc(22px + var(--safe-bottom))`, an aria-label ("Close", "Leave it be"). Web: `closeDock(id, label)` in
    `ui/close-dock.js` + `.btn-close-dock` in css/controls.css (centred with `left: 0; right: 0; margin: auto`, not a
    transform, so the press still works). Used by the menu sheet, the place card, the photo game (between the film and
    the berry) and the context popover. Escape and tap-outside still close. Cards with their own Continue button (the
    photo reveal, moment cards) get no X; the debug panel keeps its own toggle. **Nothing else may sit under it** while
    its overlay is open: scrolling content gets ~`calc(100px + var(--safe-bottom))` of bottom padding, and the HUD's
    in-reach pill hides while the popover (which has no backdrop) is open.
  - **Rewards** fly as bubbles into the bag/profile (`ui/bubbles.js`); words live in the menus.
  - **Grid columns:** the bottom bar's columns are pinned (`grid-column`). A hidden middle element would otherwise
    pull the bag next to the profile.
- **Art:** every species uses one of a closed list of 30 archetypes plus a tint (a skin shifts the tint:
  `createCreatureVisual(entry, {tint})`; the 2D icons keep the species tint).
  - The 2D icon is the `art:` key in `data/icons.js`; the 3D model is the same key in `render/creatures.js` `SPECS`.
  - Add both when adding an archetype. Don't add per-species models or images on the web (the Unity app has its own
    models for some species: docs/UNITY.md).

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
  - 79° from zoom 18 up (horizon and sky visible) down to 0° at zoom 13.2 (bird's-eye).
  - The tilt starts early: 45° at z14.8, 64° at z16.4, 72° at z17.3 (the owner asked twice for "earlier").
  - Sensitivity: `CAMERA.DRAG_SENSITIVITY` and `ZOOM_SENSITIVITY` (0.7), with debug sliders, persisted.
  - "Camera turns with phone heading" is **off** by default (settings v2 resets an old saved "on" once). The compass only
    turns the avatar.
  - Dec 2026 (owner): sensitivities default to **1.0** (settings v3 resets saved values once), start zoom **17.1**
    (25 % further back), and the tilt curve's zoom stops are compressed by 1.25 (tilts 25 % faster; horizon at z18).
  - The player's screen offset shrinks to 0 when the view is top-down.
  - Objects grow when zoomed out (`OBJECT_ZOOM_*`), and the place draw radius doubles per zoom level below 16.
- **Ground decals vs models:** transparent decals with `depthTest: false` were drawn *after* opaque models (three.js
  renders transparent objects last), so rings covered animals and the avatar.
  - Decals (shadows, rings, discs) now sit on **layer 1** (`render/decals.js` `DECAL_LAYER`), and `ThreeLayer.render` draws two passes: layer 1, then layer 0.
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
  - Often 27–38 s and 502s/504s; curl's default UA gets 406. overpass.private.coffee sometimes answers **200 with an
    HTML error page** (the owner's "JSON Parse error: Unrecognized token '<'", Dec 2026): `fetchOverpass` treats any
    unparsable body as a failure and tries the next endpoint.
  - Endpoints (OSM wiki "Overpass API", Dec 2026): private.coffee and VK Maps (`maps.vk.com`, formerly maps.mail.ru)
    both welcome use in any project. **overpass-api.de is left out on purpose:** its policy discourages apps that only
    show OSM data. The endpoint that answered last is tried first (`storage 'overpass:good'`).
  - Mitigations: form POST, 2 endpoints, back-off, interim Wikipedia, `maxResults` per cell.
  - A failed round is **not a toast** (players can't act on it): a log line, the loader's "Map data busy", the debug panel.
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
- **Reach state comes from app/places.js:** `near` = in reach **and** actionable (`readyHere()`), `sensed` = the buddy
  senses it (`isSensed()`). ThreeLayer creates the chevron/ripple marker and the shimmer lazily in `setPoiState` and
  animates them in `update`. `setVisualState` (assets.js) only knows near/spent/visited, so ThreeLayer stores the full state.
- **`map.isStyleLoaded()` is false while tiles stream in, and `style.load` fires once.** The old `setPalette` waited for
  `style.load` in that case and the palette change was lost (snow looked grey: the night palette stuck). MapView now keeps
  its own `styleReady` flag and a pending palette. Don't go back to `isStyleLoaded()` for paint changes.
- **Sheets on phones:** `.overlay` is a grid; a long row of tabs widened the sheet past the screen. `.sheet` uses
  `grid-template-columns: minmax(0, 1fr)` and `.sheet-panel { min-width: 0 }`, so tab rows scroll instead.
- **Buddy, signposts, released animals** live in ThreeLayer (`setBuddy`, `popSignpost`, `releaseAnimal`). Signposts and
  released animals are placed relative to the *camera* (up the screen), not the avatar's heading, so they're never hidden
  behind the avatar. Creature visuals take `showRing: false` for the buddy and released animals.
- **Moment cards queue** (`showMoment` chains promises), and `app/feedback-queue.js` (`later`) holds walking, buddy, care
  and stamp feedback until no overlay (`overlayOpen()`) or action (`isActing()`) is busy. Movement events come in
  bursts (a km can bring a marker, a heart and a goal).
- **Full-screen views pause the map:** while the photo game or the place card is open, main.js skips map/3D updates
  (two WebGL contexts on a phone otherwise). `lastFrame` is still updated, so dt is fine on return.
- **Photo game:**
  - `render/viewfinder.js` has its own renderer on `#photo-canvas`. The photo is copied right after
    `renderer.render()` (no `preserveDrawingBuffer` needed) into a 560 px square around the animal (a small JPEG).
  - **Framing:** the camera distance fits the animal's own size (`#fitDistance`: its body's bounding box fills 24 % wide …
    66 % close of the screen's narrow side; portrait screens are narrow, so width usually decides). The map models
    are big (a robin is ~2 m), which is fine: everything is relative. Eye-level camera (≈6° down).
  - **Every resource is made once** (sky dome, sun glow, clouds, stars, moon, shadow, the backdrop's meshes and instanced scenery);
    `open()` only re-tints and re-places. Tested: 120 open/close cycles keep geometries, textures and programs flat
    (`photoGame.vf.memory`); the first time each archetype is seen adds its cached geometry.
  - The map's shadow decal lives on layer 1 (the map's two-pass render), so the viewfinder has its **own** shadow mesh.
  - Fish (`jump`) are invisible two thirds of the time on the map; the viewfinder keeps them at the surface between
    lower leaps. Fliers (`float`) hover at 2.6 m (the camera follows) and flutter half as far.
  - Rotation maths: models face −Z, so facing the camera is `π − yaw`. **Build 13:** the root's heading is set once in
    `open()` (a seeded three-quarter view: `π − yaw ± 15…45°`) and never changes; no wander, no dash, no turning (the
    owner found it odd). A moment is the pose only (body scale 1.04/1.1/1.04) plus the DOM sparkles; a nervous animal
    fidgets in place. The idle animation (`animateCreature`) still runs.
  - **Drag direction:** `yaw += dx * 0.4` orbits the camera (the animal seems to turn with the finger; arrows match).
    Flipped in build 11 on the owner's request. The yaw change also feeds `moving` (see Nervousness).
  - **The nervousness meter** (build 14, from the Unity app's PhotoView): a slim bar under the kicker, fill = `nervous`,
    green `#5fd36f` → amber `#ffc43d` (0.45) → red `#ff5a3c` (0.85), class `high` above 0.6; its heart beats faster as it
    rises and the bar shakes while `moving` > 0.15. Redrawn only when the rounded value changes (`#drawNerves`);
    hidden for plants by the stylesheet.
  - **The backdrop** (build 14, `render/photo-backdrop.js`, a port of the Unity app's PhotoBackdropStyle / PhotoLayout /
    PhotoGround / PhotoLandscape / PhotoWater / PhotoScenery / PhotoWeather): presentation only. Laid out in reference
    metres around the subject, scaled by `k = dist / 12` (the opening camera distance), so every animal gets the same
    picture; `clearRadius = fitDistance(0) / k + 3` keeps tall props outside the camera's orbit (web change: reeds and
    dune grass inside it stay grass-height; in Unity a few full-height reeds could stand in front of the lens). Built
    once: a vertex-coloured ground disc (96 rings × 120, noise precomputed), three landscape rings (hills, mountains, a
    town edge with windows over 1.0 so they glow at night), a water grid (positions rewritten per open), 20 scenery
    kinds as InstancedMeshes sharing one toon material whose shader picks `instanceColor` or a second per-instance
    colour (`instanceColor2`) by a vertex `slot` attribute (crown vs trunk in one draw), and a rain/snow quad box that
    follows the camera. The haze is three's linear Fog: from `dist + 10·k` to `style.horizonM · k` (95 m fog … 820 m
    clear). The env gained `season`, `daylight`, `zone`, `frosty` and `water` (app/photo.js). r187's `vColor` is a vec4:
    patch shader chunks with `vColor.rgb = …`, not `vColor = vec3`.
  - **Two-pass render:** the sky (dome, glow, clouds, stars, moon) is its own scene drawn first, then the depth is
    cleared and the scene drawn over it (`#render`, `renderer.autoClear = false`), so mountains hundreds of metres out
    always cover the sky and clouds (in one pass three draws transparent clouds after opaque mountains, on top).
    `camera.far` and `near` follow the scale per open. `capture()` uses the same `#render`.
  - **Startle:** `#smear('startled')` replays a CSS blur-and-jolt on `#photo-canvas` (it removes `blurry` first: two
    animation classes on one element would fight, and the later rule wins).
  - **Shiny stars:** seven octahedrons made once in the constructor, added to the creature's body (so they follow a hop
    or flutter) when shiny, removed in `clear()`.
  - **Timing is sampled at touch-down:** each frame stores the ring's distance from the target (`seen`); `pointerdown`
    takes the best of the last `SNAP.RING.GRACE_S` (60 ms) and the Snap fires on `pointerup` if it was a tap (< 12 px,
    < 600 ms). Measuring at lift-off (~100 ms later) made good taps blurry.
  - **The ring** (`SNAP.RING`): `1 + AMPLITUDE·sign(sin)·|sin|^DWELL` lingers near the target; green time per crossing
    ≈ 0.48 s (common) … 0.19 s (very rare), perfect ≈ 0.22 … 0.09 s. A berry slows the angle's speed (no phase jump).
  - **Sessions:** `open()` and `#close()` bump `session`; every `await` in `#snap` checks it, so leaving mid-shot can't
    resolve the next session. `phase` is `aim | shutter | gone | done | closed` (`gone` = startled); only `aim` takes
    input. After a miss the shutter rests `MISS_COOLDOWN_MS` (a double tap never uses two films). app/photo.js closes the
    screen on any error.
  - The sun comes from `core/world.js sunPositionDeg()`. The debug "time of day" override also moves the photo's
    sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.
- **Place card:** the disc follows the finger round its centre, and a pointer travel of `SWIPE_PX` (24 px) claims at
  once, spinning the way the finger went. (Build 9 needed about a full turn with coasting; on a phone that felt
  heavy.) A tap without a swipe only shows "Swipe across the disc".
- **Weather FX** (`render/weather-fx.js`): one LineSegments (rain) or Points (snow, `sizeAttenuation: false`, because our
  projection matrix has the view baked in) in a 150 m box that follows the player. Hidden when zoomed out.
- **Snow parts:** places (`tree`, `pine`, `pond` ice) and creatures (`tree`, `conifer`, `shrub` caps) carry `snowParts`,
  hidden until `ThreeLayer.setEnvironment({snowy})`. Creature water discs share one material that turns to ice
  (`setCreatureWinter`).
- **Creatures:**
  - Still parts are merged per material and cached per archetype; materials are cached per role and tint. Don't
    dispose shared ones: only `extraMaterials`.
  - Animated parts are separate meshes around a pivot.
  - Roamers are POIs with `moving: true`; app/clearing.js moves them along their loop every frame, and main.js re-runs
    `game.evaluate()` four times a second.
- **Other gotchas:**
  - **`navigator.vibrate`:** only after user activation.
  - **URL params:** links pasted from chat arrive as `&amp;`; app/app.js un-escapes them.
  - **iOS status bar (home-screen app and Safari 26+):** build 10's `black-translucent` alone didn't help on the owner's
    iPhone (the blue bar stayed after re-adding). Findings (not Apple docs; community + WebKit source, see DECISIONS
    Update 10): Safari 26 ignores `theme-color` and colours its bars **from the page**: the `background-color` of a
    full-width fixed element at the top edge's centre, else `<body>`'s background; a gradient's colour is transparent.
    Some iOS 26.x/27 builds (WebKit bug 301994: 26.1, again 26.5.2 and the 27 beta) draw an **opaque** status bar in
    home-screen apps despite `black-translucent`, with `env(safe-area-inset-top)` = 0. So now (app/environment.js) the
    map's top-edge pixels are sampled every 2 s (`sampleTopColor` on the map's `render` event) and drive `<body>`'s
    background **and** `theme-color`; full-screen views set their own (`setViewTopColor`: the photo's sky, the place
    card's dark green) and the intro and place card have a solid `background-color` under their gradients. Only
    `<body>` is coloured (an `<html>` colour leaves a hairline). The standalone shade is `safe-top × 1.4` tall, so it
    vanishes when the inset is 0. **Not verified on an iPhone:** ask for Debug › Log › Copy log (its header has the
    insets, display mode and colours).
- **Credits instead of the map's (i) button** (owner, Dec 2026): `attributionControl: false`. The OSM attribution guideline
  ("Interactive maps") allows attribution on a start/splash screen plus licence links in an easy-to-find menu. So
  `data/credits.js` is shown on the intro screen, in the context popover and in the debug panel. Add any new data source
  there. Demo links (`?sim=1`) skip the intro, but the popover still has the credits.
- **Never use Nominatim for automatic lookups.** Its usage policy forbids "periodic requests from apps" and "reverse
  queries in a grid", and the 1 req/s limit is per *application*, not per user. Debug search (one user-typed query at a time) is fine.
  Area names for stamps come from the tiles' `place` labels instead (`services/area-names.js`: the nearest
  suburb/quarter/village/town/city label in the z12 tile, plus the neighbour tile near an edge; the city from the z10 tile).
  The same for everyone, no extra service.
- **Shared tile loading:** `services/vector-tiles.js` (`fetchTile`, `tileXY`, `tilePixelToLatLng`) serves both the biome
  map and the area names. Add new fixed-zoom tile readers there, not with their own fetch code. Fetches time out after
  8 s: a stalled connection once held the action lock (claims await the stamp's area lookup).
- **Pins vanished when zooming in** (owner, build 12): the draw radius was 400 m and only grew when zoomed *out*, but
  zooming in also tilts toward the horizon, so more ground is visible exactly then. Now 1200 m (more when zoomed out),
  with far things as pins (`render/far-pins.js`: two InstancedMeshes, per-instance colour, size grows with
  √distance so a pin 1 km away still reads). `refreshRenderSet` gives places at least half of `maxDrawn`, then wildlife.
  Saved settings v4 resets the old draw radius once.
- **The layer must follow the app's POI objects:** `syncPois` refreshes `entry.poi` for ids it already has. The app
  rebuilds roamer objects every 10 s with the same ids; before build 12 the model kept the old object and froze.
  Spawn and roamer ids include the species (`spawn:<instance>:<speciesId>:<known>`), because the pick for a slot can
  change with the daylight.
- **Re-centring the scene** (`setOrigin`, every 1.5 km) also shifts the buddy, signposts and released animals (they
  live in local metres). The buddy snaps beside you when it's more than 150 m behind (a teleport, a hidden page).
- **Overpass loads nearest first:** at most a 2 × 2 block of cells per request (`#nearestBlock`); the next block follows.
- **app/ draws nothing:** it passes data (icon ids, badges, dots) to ui/; the top-edge colour is sampled in MapView and
  painted by ui/status-bar.js. Keep it that way (a Unity port replaces ui/ and render/ wholesale).
- **Changing config safely:** when reordering or restructuring `config.js`, import the old and new versions in the page
  and compare a canonical `JSON.stringify` (keys sorted) of both; they must be equal.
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
    `{CONFIG, app, game, progress, poiService, filter, spawnService, collection, inventory, movement, world, map, layer,
    tilePois, act, openPlace(id), checkClears, zoneStatus, select(id), teleport(lat,lng), walk(m, {favourite}), buddy(id),
    rescue(source), release(uid), refreshHud}`.
- **Keep scripts in the page under ~40 s:** the browser tool times out at 45 s, but the script keeps running.
  Split long flows (visit, observe ×N) or call `collection.observe()` directly, then `checkClears()`.
- **Hidden preview pane:** rAF drops to ~3 fps and tiles load slowly; wait ~10 s.
  Measure smoothness offline (import modules and simulate), not live.
- **Place card:** `geospotter.openPlace(id)`; dispatch `PointerEvent`s on `#place-disc` (hold ≥ 1.1 s for a bad place;
  for a stop, `pointerdown` then `pointermove`s totalling ≥ 24 px). Then a rescue card may follow (`#moment`).
- **Photo game:** after `select(id)` + `act()`, dispatch `pointerdown`/`pointerup` at one point on `#photo-ui` when
  `#photo-focus` has class `sharp` (`perfect` at the centre); `WheelEvent`s on `#photo-ui` zoom; a horizontal pointer
  drag walks around. `geospotter.photoGame` `.phase`, `.seen`, `.nervous`, `.moving`, `.orbitSpeed` and `.vf.memory` are
  handy; with the screen open, `photoGame.calm = 1000` forces a startle, `0` prevents one (`open()` resets it). You can also call
  `photoGame.open({entry, known, biomeLabel, env, seed, tint, shiny})` directly with any catalogue entry
  (`spawnService.catalog`) to look at an archetype, biome, weather, night, skin or shiny.
  Bonuses show in `#photo-bonuses`, the result in `#reveal-rewards`, `record.best` in the collection.
- **Skins and shiny:** `spawnService.spawns[i].skin`, `poi.spawn.tint`; `geospotter.forceLook({shiny: true})` or
  `forceLook({skin: 'ember'})` sets the next encounter's look; `geospotter.playerSeed`; `collection.data.skins` and
  `.shiny`. Bag → Stickers → Found shows the dots and the star.
- **Stamps:** claim a place (card or quick button), then read `geospotter.passport.data` (`places`, `areas` with `places`
  and `species`). The area name needs the z12/z10 tiles (a few seconds the first time). Bag → Stamps shows postmarks,
  stamps by area, and greyed "not stamped yet" places nearby. Debug → Tools → Reset stamps.
- **Movement:** `geospotter.walk(1000)` or `walk(1000, {favourite: true})` credits distance; `buddy(speciesId)`,
  `rescue('test')`, `release(uid)`, `movement` (the core object). The debug panel has the same under **Walks, buddy & care**.
  Pure-logic test: `await import('/GeoSpotter/js/core/movement.js?t=' + Date.now())`, build a `Movement` with
  `store: null`, and call `credit()` with fixed `Date`s (Monday rollover, daily marker cap, bond levels…).
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a
  `setInterval` that calls the success callback with `{coords:{latitude, longitude, accuracy, heading:null, speed:null}, timestamp}`.
- **Gestures:** dispatch `PointerEvent`s on `map.getCanvasContainer()` (touch type, ids 11/12 for pinch) and
  `WheelEvent`s; then read `map.getBearing()`, `getZoom()`, `getPitch()`.
- **Determinism test:** generate spawns twice, once with the live `spawnService.biomeAt` and once with a fresh `BiomeMap`.
  Use a fixed clock; the outputs must match exactly.
- **Observe flow:** teleport next to a spawn, `select(id)`, `act()`, then see "Photo game" above; finish with `#reveal-done`.
- **Visit / clear:** `select(stopId)` then `await act()`. A visit gives XP and items plus bubbles. `zoneStatus(stop)` shows
  `{visited, spawns:[bool], cleared}`. After observing the zone, `checkClears()` gives roamers (`poi.spawn.roam`).
  `openPlace(id)` takes the **id**, not the object.
- **Draw distance and pins:** `app.layer.renderedCount` → `{full, pins}`; `layer.farObjects` (each has `d`, `x/y/z`,
  `size`); `view.drawCandidates`. Count what's on screen by projecting positions with `layer.camera.projectionMatrix`.
- **Spawns near stops:** `spawnService.stops` (from the z14 tiles), `spawnService.spawns.filter(s => s.nearStop)`.
  Compare `generateSpawns` with a fresh `BiomeMap` (stops from its `placesAround`) for determinism.
- **Golden outputs (run after touching any core/ rule):** open `/GeoSpotter/tools/golden.html`; all cases must say
  **pass**. `window.goldenSummary` is `{pass, fail, fresh, versionOnly}`; `window.golden` holds the outputs. The page
  compares each case's `output` first; a case whose output is unchanged but was made with another catalogue version
  says **same output** (`versionOnly`), so a catalogue bump doesn't hide which rules changed. A deliberate rule change:
  check the first difference shown, then **Save all as expected** (tools/serve.py accepts PUT for
  `tools/golden/<name>.json` only; restart the preview server after editing serve.py) and mention it in the History.
  Inputs are fixed (noon-UTC dates, a seeded mulberry32, a stub biome function and stub stops, the real catalogue), so the
  files are the reference a C# port must reproduce. 17 cases since build 13 (new: `skins`).
- **No Node, but JavaScriptCore:** `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m
  file.mjs` runs ES modules that need no DOM (core/, config, catalogue, `tools/golden.js`'s `runGolden()`; `read(path)`
  reads a file, `print` writes). Handy to check golden outputs and syntax (`checkModuleSyntax(read(f))`) without a
  browser; the browser page stays the reference that saves the files.
- **Unit-ish tests:** run in the page with `await import('/GeoSpotter/js/…js?t=' + Date.now())` (cache-bust).
- **Good test spots:**
  - Regent's Park `51.5313,-0.1600` (park biome, lots of spawns)
  - London Zoo `51.5353,-0.1534` (cages; no wildlife inside)
  - Amsterdam Centraal `52.3779,4.8995` (transit)
  - Telegraph Hill SF `37.8024,-122.4058` (terrain, nearctic species)
- **Phone checks need the owner** (deploy → Field tests → Play). Ask for the exported GPS log if movement feels off.

## Debug panel (what's there)

- **Header:** the **build number** (`js/version.js`), to check a phone picked up the latest deploy.
- **Location:** GPS/Simulated toggle.
- **Go to:** presets, search (place or "lat, lng"), "Walk virtually from my real position".
- **Status:** position, accuracy, heading, nearest, places per source, cell coverage, points, FPS.
- **World:**
  - Readouts: biome under you, context (season · daylight · zone · realm), weather, spawn count, seed, catalogue version.
  - **Overrides** for season, time of day and weather (this device only).
- **Objects & performance:** max drawn, draw radius, test objects, GPU readout.
- **Walks, buddy & care:** speed band, distance today/week/total, buddy hearts/level/mood, care; +1 km, +1 km in the
  buddy's biome, rescue a test patient, reset walks & care.
- **Map & game:** reach (proximity radius), camera follows heading, reverse drag, terrain, transit lines, tile places.
- **World:** also a **Temperature** override (−5 / 3 / 12 / 25 °C) to test snow and frost. The time-of-day override
  also moves the photo game's sun.
- **Log:** line, warning and error counts, the last 40 lines, **Copy log** (everything with a device header: build,
  user agent, screen, home-screen app, safe-area insets, status-bar colours, data sources) and **Clear log**. Recorded
  by `services/console-log.js` (imported first in main.js): console calls, uncaught errors and rejections, the last 600
  lines this session plus 300 saved from the previous one. **Ask the owner for it** when something odd happens on a phone.
- **Tools:** reload, clear cache, reset points, reset field guide, reset stamps, export GPS log; the data credits.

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
   - **Movement-rewards design doc.**
7. **Movement rewards + cleanup (4–5 Dec 2026):**
   - **Weather-driven snow/ice** (temperature thresholds), brighter snow and ice palette with slate streets, reach +20 % (36 m).
     Fixed palette changes being lost while tiles load.
   - **Movement web phase:** buddy, trail markers, weekly goals, calendar, badges, rescue & recovery, speed bands, the
     running/biking pill; Profile tabs (Me/Buddy/Walks), Bag → Care, moment cards, HUD buddy badge, weekly pips, care count.
   - **Refactor:** main.js split into `js/app/*`; shared `ui/format.js`; removed unused place builders (obelisk, crystal,
     tower, beacon), dead CSS and legacy fields; comprehensive README; docs/UNITY.md.
8. **Feel, places, photos, landmarks (5–6 Dec 2026):**
   - **Camera defaults:** reach 100 m, sensitivities 1.0, start zoom 25 % further back, tilt 25 % faster.
   - **Place card:** stops open full screen; spin the disc to visit, press and hold to liberate; quick button kept (×N).
   - **Photo game:** full screen with the 3D model, tap anywhere, Moment / Close-up / Good light bonuses, nervousness,
     the real sun, the photo on the reveal card, best photo per species.
   - **Rescue landmarks:** bigger captive places and sanctuaries with light beams from 1.5 km; one sanctuary patient per day.
   - **Docs:** docs/ROOST.md (Roost analysis and recommendations), docs/GAME-STATE.md (inventory, gaps, UX plan).
9. **Build 9: stamps, credits, a clean structure (6 Dec 2026):**
   - **Build number** in the debug panel (`js/version.js`). From now on, every committed pass bumps it.
   - **No (i) on the map:** credits on the intro screen, in the context popover and in the debug panel.
   - **Stamps** (the field passport, from docs/ROOST.md): place stamps and area postmarks, area names from the tiles;
     Bag → Places became Bag → Stamps (its stats kept).
   - **Restructure, no feature changes:**
     - `js/app/` split into one module per feature; `ui/ui.js` → `screens.js` + `hud.js`; menu tabs in `ui/tabs/`;
       `observe.js` → `photo-game.js` (CSS `photo-*`); `rewards.js` → `bubbles.js`; `data/world-labels.js`.
     - `services/vector-tiles.js` is shared by biomes and area names.
     - `config.js` grouped by feature (values checked identical); `style.css` → one stylesheet per feature.
     - Group nouns in one place (`CONFIG.GROUP_NOUNS`; fungi are "mushroom" everywhere now); place-kind icons in `POI_KINDS[k].icon`.
10. **Build 10: plants, an easy spin, the PWA status bar (7 Dec 2026):**
   - **Plants are studied:** a calm photo mode (brackets, no blur, no escape, no nervousness or berries; Good light
     counts); the map button says "Study".
   - **Stops:** any short swipe across the disc claims it.
   - **Home-screen app:** no blue bar; the map runs under the status bar with a soft shade; theme-color follows the sky.
   - Photo scene props stay beyond the camera, so nothing stands in front of the subject.
11. **Build 11: the photo game polished, status bar, quiet Overpass, a copyable log (7 Dec 2026):**
   - **Photo game:** drag direction reversed (owner); a dashed target ring and a ring that lingers as it meets it;
     timing sampled at touch-down with a 60 ms grace; a miss cooldown (no double film); session-safe async (leaving
     mid-shot); eye-level framing that fits each animal; a sky dome with the real sun's glare, clouds, stars, a shadow,
     a dappled ground and biome scenery (instanced); shutter, blur on a miss, "Darted off!"; fading hints; out-of-film
     state; a polaroid that develops; a shorter card for species you've met, with "Best photo yet".
   - **Status bar:** the page background and theme-color follow the map's sampled top colour (iOS 26 colours its bars
     from the page; some builds force an opaque bar).
   - **Overpass:** HTML answers count as failures; overpass-api.de dropped (policy), VK Maps' new host; the endpoint that
     worked goes first; no toast.
   - **Debug › Log:** a silent console recorder with Copy log.

12. **Build 12: a fuller map, more wildlife, a sturdier codebase (8 Dec 2026):**
   - **Map:** draw distance ×3 (1200 m, 360 objects) with far pins as the low-poly level of detail; pins no longer
     vanish when zooming in.
   - **Spawns:** denser everywhere (towns ×4), ~6–8 around every stop (stops from the z14 tiles, the same for
     everyone), plants at night too (catalogue v2), generated 700 m out; clearing radius 50 m, spots count once.
   - **Fixes from a code review:** frozen roamers and stale species models, rewards lost when the app closed before
     their card, double level ups paying one gift, tile fetches without a timeout, the buddy flying 1.5 km when the
     scene re-centred.
   - **Port contract:** every rule in core/ (new: clearing, rescue, distance, buddy, groups; drops by level in
     inventory.js; texts and roles on POI_KINDS instead of label checks; one `CONFIG.GROUPS` table; clocks threaded
     through movement), and `tools/golden.html` with 16 golden cases in `tools/golden/*.json`.
   - **Structure:** photo rules → core/photo.js; snow/frost → core/world.js `groundCover`; app/ no longer draws
     (status bar, HUD icons, place-card extras, downloads); duplicates removed (sun maths, realm checks, wrapPi,
     helpers, decal code, item icons); dead code removed; numbers in text come from config; Overpass nearest-first.

13. **Build 13: Unity-model species, a calmer photo screen, collectible skins (10 Dec 2026):**
   - **Catalogue v3:** European wildcat, golden jackal, konik, red junglefowl, Bengal tiger, little penguin,
     chimpanzee, grey wolf, European pond turtle (mute swan and roe deer were already there), so the Unity app's
     prototype models show matching names (map in docs/UNITY.md). Changes the seeded spawns and rescue picks.
   - **Photo game:** the animal stays put (keeps its heading; no turning, wandering or dashing); walking around it
     fast makes it nervous (`moving`, `NERVOUS.MOVE_RATE` 0.3, `MOVE_FULL_DEG_S` 120); an escape is now "Startled!"
     (a blurred shot, film used, nothing recorded, try again).
   - **Skins:** five seeded colour skins per species (salt 7) and a local shiny per player (salt 8, 1/256); tints on
     the map and in the photo, stars around a shiny, "Shiny!" / "New look!" / "Dusky look" on the reveal card, skin dots
     and a shiny star in the sticker book; `collection.data.skins` / `.shiny`.
   - **Golden:** `photo` gained a `moving` sequence and `orbitMoving`; new `skins` case (17 cases); `spawns` and `rescue`
     changed with the catalogue; the page reports catalogue-version-only differences as "same output".
     **Save the new expected files on tools/golden.html** (not done by the agent: it needs a browser).
   - `core/hash.js` (the shared hashes, so skins.js and spawns.js don't import each other); build 13.

14. **Build 14: one close button, the nervousness meter, a seasonal photo backdrop (11 Dec 2026):**
   - **Bottom-centre X** (owner, Pokémon GO style, the same in the Unity app): `ui/close-dock.js` + `.btn-close-dock` for the
     Profile/Bag sheet (the head lost its X; bodies scroll clear of it), the place card, the photo game (between the film
     and the berry; the top row keeps the kicker centred and the light icon) and the context popover (which also closes
     on Escape now). Escape and tap-outside unchanged.
   - **Photo nervousness meter** (from the Unity app): under the title, green → amber → red, a beating heart, a shake while
     orbiting fast; hidden for plants.
   - **Layered seasonal photo backdrop** (from the Unity app's Rendering/Photo): ground, hills, mountains or a town edge,
     pond / lake / sea, tree lines and low cover by biome; blossom, autumn colours, bare winter trees, snow and frost;
     rain, snow, fog, storm flashes; twilight and night (stars, a moon, lit windows). Built once, re-tinted per open
     (checked: 54 opens across every biome, season and weather kept `vf.memory` flat). Presentation only: golden 17/17 pass.
   - **Fix:** the context popover threw on open since build 12 (a local `outNow` shadowed the imported function: TDZ), so
     the "where and when" popover never showed.

## Open threads / next steps

- **The port contract is complete** (build 12): every game rule is in core/, and `tools/golden.html` checks them against
  `tools/golden/*.json`. Keep it that way: a new rule goes in core/ with a golden case.

- **Not yet verified on a real phone:** camera feel (drag, pinch, the new zoom ↔ tilt curve), the place card spin, the photo
  game gestures and balance, beams, creature size and performance, the reward bubbles, and film/berry balance.
- **100 m reach** (owner's call): watch whether everything is always "in reach" (see GAME-STATE.md H1).
- **iOS status bar:** still a light-blue bar on the owner's iPhone after build 11 (Dec 2026). Build 11/12 colour the page
  and theme-color from the map's top edge; if the bar stays the same blue, iOS is likely using a colour it cached at
  install (the old manifest/meta `#7ccfff`). Next step: a copied log from the home-screen app (safe-area top 0 px = the
  opaque-bar bug) after deleting and re-adding the icon. A native app (Unity) controls the status bar fully.
- **Overpass reliability:** both open endpoints failed in a Dec 2026 test (an HTML page, a 504). The game copes (tile places,
  Wikipedia), but OSM detail suffers. Candidates: Overture places PMTiles, or a paid Overpass host with a public,
  referrer-restricted key (docs/DECISIONS.md).
- **Next from the Roost review** (docs/ROOST.md): camera gear as the pollen sink, daily field notes that never reset,
  a field passport, postcards from released animals, seasonal expeditions.
- **Content:** no snow-weather species yet; 25 night animals (plants are out at night too since v2); 19 rare/very rare
  (catalogue v3, 148 species).
- **Economy balance:** start with 15 film, ~2–5 film per stop visit, 1 per Snap. Tune `ITEMS`, `POI_KINDS[*].drops`, `CLEAR.*`,
  `SNAP.*`.
- **Pollen has no sink yet:** planned uses are the garden and upgrades.
- **Movement rewards:** the web phase is built but untested on a real walk. Check distance crediting with real GPS
  (drift while standing, bike/car detection), buddy size and placement, and how often cards interrupt. Native phase
  (closed-app distance, steps, "while you were away") → docs/UNITY.md.
- **Seed packets** pile up with no use yet: the garden/home screen is the obvious next loop.
- **Not built from the movement design:** the 50 km goal's rare-sticker frame, recovery's 25 km/day cap, step milestones.
- **Zone check** uses the spawns generated around the player (700 m), which is fine because you must stand at the stop.
- **Catalogue:**
  - Outside Europe it's thin (gaps at night and in some biomes).
  - Rarity is global, not regional.
  - Facts were written from memory: spot-check them.
  - Ideas from the catalogue agent: add `beach` to coastal tropical species; tag introduced species where established.
- **Biomes:** unmapped land defaults to town. A pre-built biome grid (the H3 idea from Walk to Build) would be sturdier.
- **Later loop ideas from the briefs:** a garden or home that grows from observations and km walked per biome;
  photos as album keepsakes (not identification); seasonal events.
- **Big parks:** still a single *place* point (centroid); wildlife spawns cover the area now.
