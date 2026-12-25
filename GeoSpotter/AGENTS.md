# GeoSpotter: project memory for agents

Read this first: the decisions, rules, gotchas and testing tricks that aren't obvious from the code. **Keep it up to
date** in the same change when you alter behaviour, fix a non-obvious bug or learn something about an external service.

| Where | What |
|---|---|
| [docs/PROJECT.md](docs/PROJECT.md) | **the whole project:** vision, both apps, how the work goes, the plan, the owner's open decisions, words we use |
| [docs/FEATURES.md](docs/FEATURES.md) | **every feature in both apps, with its code; what still differs** |
| [docs/CONTENT.md](docs/CONTENT.md) | **every species, shape, place, item and reward** (written from the data: don't edit it) |
| [README.md](README.md) | what the game does, how to run and test it, the file map |
| [docs/HISTORY.md](docs/HISTORY.md) | what changed in each build |
| [docs/DECISIONS.md](docs/DECISIONS.md) | research and reasons |
| [docs/UI.md](docs/UI.md) | **every screen: its one job, its budget of words, the rules for a new one** |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | how it plays, the economy, gaps, how to investigate the UX |
| [docs/UNITY.md](docs/UNITY.md) | how web and app stay the same, what only an app can do |
| [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md) · [docs/FILM-PACKS.md](docs/FILM-PACKS.md) · [docs/ROOST.md](docs/ROOST.md) | designs: walking (partly built) · lost rolls of film (built, with the research behind them) · ideas from the app Roost |

## What it is

A browser location game (Pokémon GO meets a field guide) with a **pro-animal, nature-first theme**: a tilted, stylised
3D map around your GPS position, coloured by the real biome, season, climate, daylight and weather.

- **Photograph wildlife** (seeded, the same for everyone; a dark shape until it's in reach) in a full-screen photo game and fill the **collection**: your best photo of
  every look of every species, as film, with a page for each species. **The best photo is the one the animal didn't mind.** You never feed, catch or touch a wild animal.
- **Open lost rolls of film** (found on walks): five animals or plants from another part of the world. You've *seen* those, not *met* them.
- **Visit stops** (parks, forests, water, wild places, sanctuaries, vegan food, drinking water) for film, some also for meals.
  Clearing the wildlife around a nature stop brings out roaming animals. So does pollen: enough of it, and flowers open around you.
- **Rescue animals** at zoos and other captive places, factory farms and symbolic scenes (press and hold); one a day at
  each sanctuary. They recover while you walk (a meal helps); then wild animals go back to the wild and farm animals to a sanctuary.
- **Walk:** a buddy from your collection, a signpost every km, weekly goals, a calendar, badges, stamps per place and area.

It lives in the owner's portfolio repository as `GeoSpotter/`, hosted on GitHub Pages
(https://jeroencoessens.github.io/portfolio/GeoSpotter/, case-sensitive) and linked from the portfolio's **Field tests**
section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`). The **Unity app** (repository `geospotter_unity`)
follows the same rules: see "Two apps" below.

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps
  (computer and phone) and say what you could not verify (usually: a real phone).
- **Build number:** every pass the owner commits gets the next `BUILD.number` in `js/version.js` and an entry with the same
  number in docs/HISTORY.md. Tell the owner which build a pass is. When the direction, the structure or the plan changes, so does docs/PROJECT.md.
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
  Except for the captive ones they're shown by **what they are, never by a company's name** (`placeName`); no butcher shops. An article on Wikipedia counts only when its title *is* the place (`MAP_CLASSES.TITLES`).
- **Verify external APIs against current docs** and mark anything unverified. Check a provider's usage policy first.
- **Two apps, one set of rules:** see the next section.

## Two apps, one set of rules

This web version is the **reference**. A rule or design direction changes here first: the number in `config.js`, the rule in
`js/core/` with its golden case, and "Rules that must not drift" below. Then `Tools/sync-web.sh` in the Unity project
copies `config.js`, everything in `js/data/`, the golden outputs and the farms file, and the C# port has to match the golden
outputs. Native-only things (HealthKit, notifications) stay in the app. **The web is at build 21, the app at build 20:** what still differs is in docs/FEATURES.md, what to port in docs/UNITY.md.

- **Only drawing and the network are written twice.** A colour, a word, a number, a shape, a query, "which of these is a park": data in `js/data/` or `config.js`, or a rule in `core/`. Never in `render/`, `ui/` or
  `services/`, where the app would need its own copy.
- **Golden outputs** (`tools/golden/*.json`, 31 cases) are the contract. Three carry their questions with them, so what you add there is checked in the app without any C#: a row in `tools/golden-tables.js` (one
  function), a step in `tools/golden-stories.js` (an object that lives through things), a feature in `tools/golden-tile.js` (a map tile). docs/UNITY.md says which to pick.
- **Data is only constants** (small helpers are fine, they run at export): `models.js` (one recipe per shape; also you, the signpost and the marks), `icons.js` (`OWN`: one absolute path each; `COPIED` comes from icon
  sets, and the app draws those itself), `atmosphere.js` (how the world looks), `film.js` (backdrops, poses, studio, finishes), `types.js` (the two types of a species), `world-labels.js`, `credits.js`.

## Architecture

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► map objects (3D), HUD
  places: Overpass → Wikipedia · map tiles' poi layer · verified farms ─► mergePlaces ─► onOpenLand ─┬─► GameState
                                                                          symbolic scenes, wildlife ─┘
  world.js context (season, daylight, zone, realm) + weather ─┐   (─► core/atmosphere.js: how it looks)
  BiomeMap (decoded z14 tiles: biome, ground, places) ─► SpawnService ─► core/spawns.js, core/scenes.js (seeded) ─┘
  photo game (core/photo-session.js) ─► Collection (+ app/album.js: its pictures) ─► field guide ─► collection and species pages
  distance walked, a level, a captive place ─► a lost roll ─► core/rolls.js ─► Collection (seen, not met) ─► ui/rolls/ plays it
  photos ─► pollen ─► core/bloom.js ─► flowers and animals around you
  whatever you earn ─► yours at once ─► ui/flight.js shows where it goes
  claims + photos ─► Passport ◄─ AreaNames (tile labels)
  distance walked ─► core/distance.js ─► Movement ─► markers, goals, buddy, care ─► moment cards
```

**Four layers, one direction** (keep it this way):

| Layer | What goes there | Must not |
|---|---|---|
| `js/core/` | **every** game rule: pure classes and functions, events, `{load, save}` adapters; clocks (`now`) and luck (`rand`) are parameters. Ports 1:1 to C# | touch the DOM, MapLibre, three.js or the network; read the clock or `Math.random` without a parameter to override it |
| `js/services/` | the outside world: GPS, places, tiles, farms, weather, storage, the console log. Every fetch goes through `http.js` (time limit) | hold game rules, or read `config.js` (what they need comes in through the constructor) |
| `js/render/`, `js/ui/` | drawing: the map and 3D scenes; the DOM. Data in, taps out through handlers | decide rules or call app/ modules |
| `js/app/` | the glue, **one module per feature**: decides what happens and when | draw |

`main.js` = boot and the frame loop. `config.js` = every tunable, grouped by feature with a table of contents. The README
has the file map, docs/FEATURES.md the same by feature with the app's files next to it; each file starts with what it does. `tools/check.py` guards the layers, and reports what nothing uses. Worth knowing:

- **`app/app.js`** creates every service and UI component once and holds the shared state (`app`, `world`, `view`, `sources`).
  App modules import each other in cycles; that's fine because nothing runs at import time except registering event
  handlers. Don't add top-level code that *calls* another app module.
- **What the map's features mean** is one table: `CONFIG.MAP_CLASSES`, read by `core/map-classes.js` (the question to Overpass, the tiles' places, Wikipedia's titles, biomes) and `core/tile-biomes.js` (one decoded tile).
- **`app/saves.js`**: the settings, the player seed and the save adapters. Anything that was saved differently before is
  brought up to date here, once (`SETTINGS_VERSION` 6, `SAVES_VERSION` 3); an old collection does that itself whenever it's loaded.
- **`app/places.js`**: all sources → game state, what's drawn, each object's look. **`app/rescue-places.js`**: farms and scenes.
- **`app/album.js`**: the collection's pictures: your photo (`thumb`, `print`) and its frame on film (`frame`, `slide`). Keeps them, and makes one again when it isn't there or the animal was
  redrawn since. **When frames start to look different, count its `FILM` on.** **`app/pages.js`**: opens the menus.
- **`app/rolls.js`**: opening lost rolls, holding a frame to the light. **`ui/rolls/roll-view.js`** has the flow and the words, `render/film/` what moves (loaded the first time):
  `darkroom.js` makes a frame from a few words of data (`frame()` = one you can tilt, `still()` = a flat picture for the pages) with `studio.js` (the animal), `backdrop.js`, `words.js` and
  `frame.js` (the shader); `strip.js`, `canister.js` and `pouches.js` move on a `stage.js`.
- **`app/rewards.js`**: `rewardFlow()` shows what you earned (and already have) flying to its button; don't `await` it unless something has to come after it. `payGift()` = items and maybe a care slot.
  **`ui/flight.js`** draws it; `flight.land()` ends it at once, which every tap and every view that opens does.
- **`app/feedback-queue.js`**: `later(fn)` holds walking, buddy, care, level and stamp feedback until no overlay or action is busy, and waits for each to be over. `hud.toast()` lies over every page and gives a promise for that.
- **`ui/close-dock.js`**, **`ui/moment.js`** (queued cards), **`ui/types.js`** (the chips of the two types), **`ui/motion.js`** (`replay`), **`ui/format.js`**,
  **`ui/film.js`** (film frames), **`ui/page.js`** (`drawPage`: draws a page, and again without a blink; its pictures: nearest to the middle of the screen first, asked for again when one couldn't be made).
- **`render/model-kit.js` → `model.js` (one, close by) / `many.js` (copies)**; `map-objects.js` draws everything that stands on the
  map, `companions.js` what moves with you, `decals.js` ground marks and beams; `render/photo/` the photo scene.
- **CSS:** one file per feature, linked in this order: `base → controls → screens → hud → context-popover → moment → menus →
  film → collection → species → movement → stamps → place-card → photo-game → photo-reveal → rolls → debug`. Colours have names in `base.css`
  (`--gold --amber --green --violet --rose --camera --track --edge`), and so have the six sizes of type (`--f-label … --f-huge`); `.dots` (controls.css) is every row of progress dots; one global rule
  handles `prefers-reduced-motion`.

**Adding a feature:** a line in docs/FEATURES.md → numbers in `config.js`, colours and words in `data/` → the rule in `core/` plus rows or a story in the golden files → a `services/` module if it needs the
network → `app/<feature>.js` → drawing in `ui/` or `render/` → a debug hook and a `window.geospotter` helper → `tools/check.py --save` → README testing steps,
this file, docs/HISTORY.md, and DECISIONS for the reasons → the app (docs/UNITY.md).

## Rules that must not drift

### Reach and places

- **Proximity:** haversine distance; enter at `PROXIMITY.RADIUS_M` (**100**, owner), exit 4 m further (`HYSTERESIS_M`). A kind can
  have its own reach (`POI_KINDS[k].reachM`: farms 250). Game logic uses the *filtered* fix, never the display prediction.
- **One place = one id** (`core/places.js`), whichever source it was read from: `osm:way/123`. The map tiles' feature id is the
  OSM id × 10 + 1 (node) / 2 (way) / 3 (relation), so tile places get the same id as Overpass ones. The id decides whether
  you've been there, its stamp and which animal waits. Merging: the most trusted source first; same id, same name within
  60 m or same kind within 15 m = the same place.
- **Stops** need an explicit **Visit**, then cool down for 10 min (`VISIT_COOLDOWN_MS`); never pay on arrival. Drops per kind in
  `POI_KINDS[k].drops`; faster film only from its `minLevel` (below that it becomes plain film). What only the first of a kind gives each day is its `daily` (`dropsHere`: a captive place's lost roll; a zoo has dozens of cages).
- **Bad places** have one action, once (`act` holds its texts and icon). Never branch on a display label.
- **Clearing** (`core/clearing.js`): a nature stop you visited, and every spot within 50 m of it photographed since. You may finish it from just outside; clearing it again takes new photos.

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
  forgotten a day after you free one. Where one stands is looked up once and remembered (`knownSpot`): it asks the map up to 30 times.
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
  rarity; a **meal** is as good as walking 500 m (`MEAL_M`), for a patient with a slot. Release pays XP, pollen, and a place in the collection ("met in care").
- **Beams** (`beamsFor`): one light beam per 90 m of rescue places, the ones where an animal waits first; never dependent on where you stand.

### The seeded world

- **Deterministic:** same seed + catalogue version + map data + clock = the same spawns, scenes and patients on every device. Never
  `Math.random()` in `core/spawns.js`, `scenes.js`, `clearing.js`, `rescue.js` (for a place). Changing `WORLD_SEED` reshuffles
  everything: only on purpose.
- **Salts** (`core/hash.js`; the result depends on how many values go in): spawns 0–6, skin 7, shiny 8, scenes 9 (phase), 10 + c and
  20 + c (candidate c), 30 (kind), banks 31, size 32–34, build 35, rolls 40. Rescue uses `hash32(hashString(placeId), 7)`.
- **Catalogue ids are permanent**; sort by id (plain code-unit order) before picking. Adding species changes the seeded picks where
  they fit. Catalogue v4 = 159 species (11 farm animals).
- **`EMPTY_WEIGHT`** keeps rare-only pools mostly empty (without it the otter was at every pond on winter nights). **Weather** only *adds*
  bonus spawns. **Near a stop** (70 m) points spawn at least at 0.75.
- **Biomes, closed ground and the map's places come from the z14 tiles at a fixed zoom** (`BiomeMap`), never from `queryRenderedFeatures` or Overpass: those
  differ per phone. `null` = no wildlife (buildings, zoos, closed ground); `undefined` = tile not loaded yet.
- Wildlife is generated within 2,000 m, re-rolled every 30 min per point; about 6–8 around every stop, plants at night too.
- **Chunks** (`chunkSpawns`, `SPAWNS.CHUNK_CELLS`): both apps make the world in blocks of 8 × 8 cells. A chunk may only depend on its own cells and the stops near them, never
  on where you stand (golden case `spawns`, `chunks`).

### Photo game (`core/photo.js` the rules, `core/photo-session.js` one encounter)

- **Shot:** how close the ring is to the target at touch-down (the best of the last 60 ms) → Clear / Sharp / Perfect. One film per Snap,
  misses and startles too; a shot counts with the film it used. After a miss the shutter rests 380 ms.
- **Bonuses:** **At ease** (its heart stayed green from the first moment to the shot: `METER[0]`; no startle, and it pays the most), Moment (it poses), Close-up (zoom ≥ 0.7), Good light
  (`goodLight`: the sun within 60° of straight behind you). The collection counts At ease (`atEase`).
- **Nervousness** 0…1 rises with closeness, fast orbiting and misses, settles when you keep still and away; it
  scales the startle chance ×0.6…×1.5. The formula is `nervousnessStep`; its numbers are in `SNAP.NERVOUS`, times what its `approach` makes of it (`SNAP.APPROACH`: a wary one minds you sooner).
- **Respect is the message, so never contradict it** (build 21): nothing to lure or feed an animal with, no white flash, no hint about the sun when it's down (`sunless`), and at night the photo is exposed longer instead.
- **The camera's settings** under a photo (lens, opening, time, ISO) follow from the approach, the zoom, the light, the weather and the film (`core/exposure.js cameraOf`); they're never saved, so photos from before have them too.
- **The animal stays put** (owner, build 13): it keeps the heading it opened with; dragging orbits the camera. **A startle** shows
  "Startled!" (a smeared shot): film used, nothing recorded, try again after 1.1 s. No running off.
- **Plants, trees and fungi are studied** (owner; `SNAP.PLANT`): any tap is at least Clear, no nerves, moments or startles.
- **Pay:** XP = `POINTS[rarity]` (×2 for your first photo of a species) + tier XP + bonus XP; pollen = `POLLEN[rarity] × (tier.pollen + Σ bonus.pollen)`.
- No observing above 3.4 m/s in GPS mode.
- **Looks:** five seeded colour skins (the same for everyone at a spot) and a **shiny** only you see: `playerSeed`, a random
  uint32 made once per device, never derived from the world. `skinTint` is exact integer maths (halves up). No XP for looks.
- **Size and build** (`core/size.js`, `CONFIG.SIZES`): seeded per encounter like the skin; cm and grams follow from `data/species-info.js`.
  Tiny … Giant is a class of the size, not a look. No XP either.

### Two types for every species (`data/types.js`; owner, build 21: "a sort of typing system … how can it relate to film and photography")

- **`role`** = what it does for the rest of nature (ten), **`approach`** = how to photograph it with respect, as a mode of a camera (six). Both are in the catalogue, one each, and shared with the app.
- **Roles help each other** (`helps`), they're never strong or weak against one another. Farm animals are `free`: never write what they're "for".
- **They replace words, they don't add any:** the reveal card, a species' page, a frame of film and its back, the photo game's top left, the collection's round filters (groups and roles in one row: `guideFilters`, `isOne`).

### What you carry (`ITEMS`, `LEVEL_GIFTS`, `BLOOM`; owner, build 21: "clearer and understood")

- **One use for each, where you'd expect it:** film (200, 800, 3200: its speed) → photos; meals → patients in care, **never a wild animal**; pollen → the ring round the bag; XP → the ring round the profile; rolls → opening.
  A new thing to carry must replace one of these, or it's one too many.
- **Pollen** (`core/bloom.js`): at 500 it empties by itself and flowers open around you; `CLEAR.ROAMERS` animals come for `ROAM_MIN`, pollinators first. Only after a photo on the map, on open land; otherwise the ring stays full until the next photo.
- **A level gives** `levelGift(level)`: film and meals always, a roll every 2nd, a foster place every 5th.

### Lost rolls of film (`core/rolls.js`, `CONFIG.ROLLS`; owner, build 19: "Build them in")

- **Earned only:** every 5th signpost, the weekly goals (1, 1, 2), every 2nd level, the first captive place you free each day; everybody starts with one. Never for sale, not for pollen either; never expiring, no timers or streaks.
  About five a week for somebody who walks 15 km and takes 40 photos: count again when you change a source.
- **What's on one** follows from hash(player seed, rolls opened before, salt 40), the place you choose and what you know: starting over gives the same roll. Five different species, never farm
  animals; something new as long as its place has it; what doesn't live in your part of the world 4× as often; a shiny 1 in 40. The finest frame last (a **stable** sort).
- **Places:** every part of the world but your own, and "After dark" (what's never out by day).
- **The finish says how rare it is:** Colour film, Slide, Autochrome, Silver mirror by rarity, and Spectrum for every shiny. One better (never past Silver mirror) for 1 in 5 frames on a roll and for
  your own **Perfect** shot, which **counts for good** (`perfect` on the look), also when another photo scored higher.
- **Seen, not met:** `collection.knows()` = you know its name and facts; `collection.has()` = you met it. Only `has` counts for XP, a buddy, "how far you are" and the gem on the map. Your own photo takes the
  frame's place; the finer finish of the two stays. A frame you already had as fine gives its rarity's pollen back.
- **Everything is decided, paid and saved when the pouch is torn;** the view only plays it. So closing it halfway costs nothing.
- **The clue never says the name** (`clueOf` skips facts that do; `tools/check.py` wants at least one that doesn't). **No hint of how rare it is before the reveal.** The odds on screen are counted with the rule itself (`rollOdds`), so they're always true.
- **The light on a frame follows the tilt, never the clock:** a frame that lies still is still, and nothing is drawn while nothing moves.

### Collection (`core/collection.js`, `core/field-guide.js`; owner, build 17: "a collection of film shots", "minus duplicates")

- **One photo per look:** a species has six (`allLooks`: the five skins, then `shiny`, which hides the skin). A photo replaces the one of
  its look only when its score is higher (`shotScore`: tier 1–3 + one per bonus); every photo counts in `count`, `smallest`, `largest`.
- **The cover** of a species is its best photo, the newest of equals; without a photo, the finest frame you found. **Frame numbers** are the order in which you first met or saw the species; they
  never change.
- **It shows frames, not photos:** the portrait on the film it earned. Your photo is large on the species page and on the back of its frame.
- **It opens on your last photos,** on one strip (`lastPhotos`, `FILM.LAST_PHOTOS` 36): to look back on, not to complete. No statistics card there.
- **Views** (`SCOPES`): `mine` (all you know, newest first; meeting one you had only seen is new again), `region` (all that lives there + farm animals, known or not), `now` (this
  region, season and time). Groups always in the order of `CONFIG.GROUPS`, in each common ones first. A roll to open lies on top of all three; after one you come back to `mine`.
- **What you don't know keeps its name to itself:** shape, rarity, biomes, seasons and time of day; no name, no facts.
- **The save holds what it takes to take a picture again** (`photo.view`, made by `viewOf`): how the animal stood as you met it (`facing`) as well as where
  you stood at the shot (`yaw`, `zoom`). Never save a photo without it. The pictures (`services/photo-store.js`,
  IndexedDB: photos of 640 and 320 px, frames of 640 and 360 px) may disappear at any time.
- **Species facts** (`data/species-info.js`): own words, no gore, no shaky numbers; a status only where sources agree. Its header has the rules.

### Movement (`core/movement.js`, `core/distance.js`)

- Only distance with the game open counts. Steps ≥ 5 m; ≥ 60 m at once is a jump and is dropped; very slow is drift. Bands: walk ≤ 2.0,
  run ≤ 5.5, bike ≤ 8.3 m/s → credit 1 / 1 / 0.5 / 0. Demo walking counts too (remove that in a release build).
- `credit(metres, {band, biome, buddy}, now)` is the one entry point (native health data must call the same, with the time it was walked: last week's km don't count for this week's goals).
- Markers every km (15 a day), their drops in turns (`markerDrops`; the 5th is a roll of film); weekly goals reset Monday 00:00 local; badges per total and per biome.
- Buddy: animals only (no plants, fungi, fish); 1/2/3/5 km per heart by rarity, ×2 in its favourite biome; bond levels at
  5/15/40/100 hearts.
- **Rewards are paid when they happen**; only their cards wait. A double level up pays two gifts.
- Levels: `xpForLevel(L) = 100·L·(L−1)`.

### What's drawn (`core/render-set.js`, `CONFIG.RENDER`; owner, builds 15 and 16: "as many real ones as possible", "a larger circle on the horizon")

- Everything within 2,400 m is a **real model**, at any zoom: `full` (moving parts, effects) for what's in reach, what roams and the nearest within
  130 m, up to 32; `model` (one piece, fewer triangles, still moving) up to 600 m; `low` beyond (the fewest triangles you
  can recognise it by, no ring, shadow or gem). There are no pins.
- **An animal further away than `KNOW_M`** (100, your reach) **is a dark shape** (owner, build 21): its own shape, `COLORS.HIDDEN`, no gem, a grey ring; no name anywhere. Plants, trees and fungi, places, and your buddy's kind
  (`SENSE_RADIUS_M`) show. Once recognised it stays so as long as it's around (`recognised`).
- **Size** (`sizeAt`): bigger with distance *or* with zooming out, whichever is more; never both. Dark animals, and rescue places without a beam, take only `QUIET_GROWTH` of the zoom's part, or they'd cover the map.
- At most 3,000 things (places get at least half), plus every rescue place within 2,400 m on top.
- What you see is what is there: no dummy points of interest in the game (the debug panel's **decoys** are for performance tests only).

### Start

- **The loading card** (owner's idea; `worldReady` in `app/location.js`, `CONFIG.LOADING`): until the tiles around you are in, 7 s at most. The world is built
  behind it, so the frame loop must keep running.

### HUD and art

- **Every screen has one job, and a budget of words** ([docs/UI.md](docs/UI.md); owner, build 21: "very busy with a lot of tiny texts"). Read it before you add a line anywhere. Six sizes of type, nothing under 12.8 px.
- **As little text as possible on the main view.** Context top-left, debug and mode tag top-right (only "Demo", or "GPS ±48 m" when it's more than 30 m off), profile bottom-left, bag
  bottom-right; bottom-centre a "what is this" pill and the action button **only when something is in reach**.
- **Tappable** = raised with a hard bottom edge (`.btn-game`, `.btn-round`, `.btn-white`, `.btn-pill`); info = a flat label with `pointer-events: none`.
- **A ring is progress,** and full means something happens: XP round the profile, pollen round the bag, a patient, this week. **What you earn flies there,** and never holds you up.
- **Three looks** for everything you can act on: out of reach (its own colour), ready (gold, chevron, ripple), done (lavender fading
  back, or washed out). Never gold while cooling down.
- **One close button:** the round white X at the bottom centre (`closeDock`; owner, both apps): 60 px, `22px + safe area` from the bottom.
  Nothing else may sit under it (scrolling content gets ~100 px of padding). Cards with their own Continue button have none. Escape and
  tapping outside still work. In the menus it goes one level back: species → collection → map.
- **Menus are full screen** (Bag, Profile): tabs on top, then what the page is about, large (`hero`), or small above a list (`headCard`); light page, white cards.
- **Full-screen views make what's under them `inert`** (the HUD, the menu under a species' page), so keys and screen readers don't end up there. Toasts lie over everything.
- **Snow and ice follow the weather, not the season** (owner): snowing or ≤ 0 °C → white; ≤ 5 °C → frost; else normal greens.
- **Art = a closed list of 77 shapes**, named after the animal it shows (`fox`, never "carnivore"): one per kind of animal, not per species (the Unity app has its
  own models for some). A new one needs its 2D icon (`art:` in `data/icons.js`) and its model (`data/models.js`) together, and its name in the rescue lists it
  belongs to (`ON_FOOT`, `PERCHING`, `ON_THE_SHORE`… in `config.js`), or no animal of that shape waits there.
- **Colours:** `coat` in the catalogue is what a species' model really looks like (`main` plus what differs: `light`, `head`, `cheek`, `dark`, `bar`, `beak`…); `tint` is its
  accent in icons, dots and rings. A skin or shiny changes `main` only. Ask for a species' model with `creatureRecipe(entry)`, never for a shape by name.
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
- **The map's colours follow the light and the weather only if `setPalette` sees that they changed:** it compares the whole palette. In build 20 it compared fields the palette no longer had, so the map kept the colours it started with.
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
- **Full-screen views pause the map** (two WebGL contexts on a phone otherwise; menus too: `covered` in main.js); `lastFrame` still advances, so `dt` is fine afterwards.
- **Frame rate:** `frameCap()` in main.js draws 60 a second while the view or something big moves (`busy`), 30 otherwise.
- **jsDelivr's `three.module.min.js` imports the full `three.core.js`:** an import-map entry redirects it to the minified core.
- **Pale treetops read as snow:** the top of trees and plants uses the warm `sunlit` paint, not `light`.
- **Some shapes never move** (`bracket`, `lichen`, `ivy`: no `motion`): nothing is in their body, so measure the root.
- **Up to 600 m each species with a coat is its own draw call,** on the horizon each shape (`low` takes the plain shape): that keeps ~2,000 things at 110 to 140 draw calls.
- **You, the signpost and the marks are recipes too** (`MARKS` in `models.js`): change them there, for both apps.

### Smooth loading (owner, build 16: "not super frequent and harsh")

- **Never do the whole circle in one frame**, and never replace what didn't change. Long jobs `await breathe()` (`services/pace.js`: 4 ms a frame, 12 ms behind the
  loading card); `SpawnService` makes the nearest chunk first and renews one every 150 ms.
- `SpawnService` tells `'spawns'` (new chunks at most every 0.5 s, animals that come and go every 5 s) apart from `'places'` (new tiles, or 100 m further).
  `settled` = everything around you is there; what comes and goes later doesn't count.
- **What never changes is looked up once,** a few per frame *before* `'places'` is told: what lives at a spot, where a place or a scene stands (`#lookUp`). Until build 20 a hundred scenes were looked up whenever a bird
  appeared: 30 ms at once.
- **An unchanged spawn stays the same object** (`wildlifePoi` keeps its place per spawn) until its chunk is made again, so the renderer sees that nothing happened.
- **`MapObjects`:** what's new grows (`changing`), what's gone shrinks (`leaving`), both drawn apart from the crowd, so that isn't rewritten each frame. The same
  thing at the same spot takes over without a blink.

### Map data

- **What the tiles know about closed places** (checked in real tiles): `landuse` has military, railway, quarry, school, hospital… as polygons; most prisons and every
  police station, court, ministry and embassy are only points in `poi` (`subclass`). Points are repeated up to a quarter tile over the edge, so a circle never
  stops at one. `suburb`, `quarter` and `neighbourhood` in `landuse` are names, not land: leave them out.
- **Point in polygon** is the slow part (a residential area has thousands of edges): `edgeBands` sorts them into 64 rows, 20 times faster. What lives at a spot
  never changes, so `SpawnService` remembers it (`habitats`, `spots`).
- **A big circle needs many tiles:** 2,600 m = up to 26 in London, more towards the poles. Four at a time, nearest first; kept until you're 0.6 tile past them, so walking to and fro loads nothing twice.

### Photo scene

- Its own WebGL renderer on `#photo-canvas`; two passes (the sky scene, clear depth, the scene), or three.js draws the see-through clouds
  over distant mountains. The photo is copied right after `render()` (no `preserveDrawingBuffer`).
- **Everything is built once** and repainted per opening (3 ms); `photoGame.vf.memory` must stay flat over many openings.
- Laid out in reference metres (the opening camera distance = 12), so a beetle and a deer get the same picture. Tall props stay outside
  the camera's orbit.
- Models face −z, so facing the camera is `π − yaw`. It needs its own shadow (the map's marks need the map's two passes).
- **Sessions:** every `await` in a shot checks that the same session is still open, so closing mid-shot can't resolve the next one. The X within the 0.85 s after a
  good shot doesn't close: it skips to the card, because the film is used and the photo is yours.
- **One CSS animation per element at a time:** `replay(el, class, group)` removes the group's other classes. Before build 15 the opening
  animation overruled the blur of a miss and the "Startled!" smear, so they never played.
- **At night a photo is exposed longer** than the viewfinder (`EXPOSURE_AT_NIGHT` 4 in `data/atmosphere.js`, only while it's taken): you see on it what you hardly saw, and it isn't a black square at 105 px.
- **The app's `Rendering/Photo/` mirrors `render/photo/` file by file,** with the same counts, the same seeds and the same *order* of luck: the same spot has the same trees and clouds in both. Change one, change the other.
- **`develop()` takes a picture without opening the photo game** (the album, ~10 ms). It borrows the same scene: never while the game is open.
  What flies gets its wings up first: level ones hardly show at eye level.
- **The ground lies a hair lower** (`ground.js`) than what's flat on it, the puddle under a duck: at the same height they fight, and it comes out striped.
- The debug "time of day" also moves the photo's sun (day 40°, twilight 3°, night −20°), so Good light can be tested at night.

### Film

- **Four WebGL contexts at most:** the map, the photo game, the darkroom's `Studio` (one, kept), and the `Stage` while a roll or a frame is open. Browsers only allow a handful, so `close()` gives the
  stage's back (`forceContextLoss`). Never make a renderer per frame.
- **One shader per frame** does all five finishes (`frame.js`); its colours are in `data/film.js`. **When frames start to look different, count `FILM` on** (`app/album.js`).
- **`Stage` measures in frames:** one is 1 wide, (0, 0) is the middle of the screen. A mover's `update(seconds)` returns whether something moved; nothing true = nothing drawn. After changing something
  from outside, set `stage.dirty`.
- **Only the frames near the one you look at exist** (`KEEP` in `strip.js`), so a species with six looks doesn't cost six sets of textures. A photo that comes in after its frame was turned over goes
  through `strip.addPhoto`.
- **The words are drawn on a canvas** in the phone's own narrow font. The list is written twice: `DISPLAY` in `render/film/layout.js` and `--display` in `css/base.css`.
- **The view lies over a menu** that goes on living: `menus.covered` keeps it from redrawing and from taking the keys.
- **Leaning the phone** moves the light. On an iPhone only if the compass was allowed at the start: nothing is asked here.

### Browser and phone

- **`setPointerCapture` throws** for unknown pointer ids: wrap it. **`navigator.vibrate`** only works after user activation.
- **iOS:** ask for `DeviceOrientationEvent.requestPermission()` inside the tap handler; the heading is `webkitCompassHeading`.
- **iOS status bar** (open: the owner still saw a light-blue bar after build 11): Safari 26 ignores `theme-color` and colours its bars from
  the page (a full-width fixed element at the top edge, else `<body>`), and some iOS 26/27 builds draw an opaque bar in home-screen apps
  despite `black-translucent` (WebKit bug 301994). So the map's top-edge colour is sampled every 2 s and drives `<body>` and
  `theme-color` (`ui/status-bar.js`); full-screen views set their own. Ask for Debug › Log › Copy log: its header has the insets and colours.
- **Grids:** a scrolling row (the group chips) widens its grid unless the column is `minmax(0, 1fr)` and the item `min-width: 0`. The
  bottom bar's columns are pinned (`grid-column`), or a hidden middle pulls the bag next to the profile.
- **Menus are drawn again every 2 s while you walk** (`menus.refresh`). Pages with pictures go through `drawPage` and skip identical HTML, or every photo blinks.
- **An `<img>` is only in one place:** the same picture can be on a page twice (a look on top, and in the strip), so `drawPage` copies it. Moving it left the frame on top empty in build 19 (found by the owner).
- **IndexedDB:** some iOS versions refuse Blobs (we store bytes) and close the database in the background, not always with an `onclose`: a read that fails tries once
  more with a new connection, or it would count as "no picture" and the original be written over. A picture is kept with the number of its shape and colours
  (`stampOf`): after a redraw it's taken again.
- **The keyboard:** a button that's redrawn away takes the focus with it, and then Escape and the arrows go to the map. Menus end every redraw with `#keepFocus`.
- **A save you edit by hand** (keys `geospotter:v1:…`) is overwritten when the page closes: edit it on `tools/golden.html`, then open the game.
- **Links pasted from chat** arrive with `&amp;`: app/app.js un-escapes them.
- **Stale JS while testing:** use `tools/serve.py` (no caching); else switch between `127.0.0.1` and `localhost`. GitHub Pages caches 10 minutes.

### Outside services (all without keys)

- **Overpass:** public servers are slow or down (502/504, or **200 with an HTML page**: counts as a failure). Endpoints: private.coffee and
  VK Maps, the one that answered last first; at most a 2 × 2 block of cells per request, nearest first. **overpass-api.de is left out on purpose** (its
  policy discourages apps). Failures are log lines; one message when nothing
  at all comes in. Kept cells are filed under a hash of `MAP_CLASSES`: change those and every cell is asked again by itself. Count `FORMAT` (`poi-service.js`) on when what's kept looks different.
- **Wikipedia:** `origin=*` plus an `Api-User-Agent` header. Only while Overpass is slow, and only titles that *are* a place ("Primrose Hill"), not that contain one ("Queen's Hotel, Primrose Hill"): `placeOfTitle`.
- **Nominatim:** only for the debug search, one user-typed query at a time. Its policy forbids automatic lookups, so area names for stamps
  come from the tiles' `place` labels (`services/area-names.js`), the same for everyone.
- **Tiles at a fixed zoom:** through `services/vector-tiles.js`. **Open-Meteo:** coarse coordinates (0.1°), one saved answer for 30 min.
- **Credits instead of an (i) button** (owner): intro screen and context popover, whose map it is in one line, the rest folded up (`data/credits.js`; the app shows them too). Add every new source there.
- **Avoid:** Google Places and Mapbox Search (their terms require their maps), Foursquare (secret key). **Candidates:** Overture places
  (PMTiles), a paid Overpass host with a public key, iNaturalist/GBIF to tune rarity.

## How to test (agents)

- **Preview:** start `portfolio-static` (`.claude/launch.json`, port 8123) and open
  `http://127.0.0.1:8123/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600`. `?debug=1` exposes `window.geospotter`:
  `CONFIG, app, game, progress, poiService, filter, spawnService, collection, inventory, movement, passport, world, photoGame, playerSeed, map,
  layer` and the helpers `act(), select(id), openPlace(id), checkClears(), zoneStatus(stop), teleport(lat, lng), walk(m, {favourite}),
  buddy(id), rescue(source), release(uid), forceLook({shiny} | {skin}), refreshBadges(), openSpecies(id), addSamplePhotos(count, days),
  openRolls(), rollView, holdFilm(id, look, finish), flight, bloom()`.
- **After every change: `python3 GeoSpotter/tools/check.py`** (one second; macOS's own JavaScriptCore, no Node needed): imports, layers, what nothing uses, whether species, models, icons, places and words fit
  together, the golden outputs, docs/CONTENT.md, links, and whether every module is in docs/FEATURES.md. A deliberate change: read the differences it names, then `--save`, mention it in the history, sync the app.
  The golden outputs alone: `/GeoSpotter/tools/golden.html` (`window.goldenSummary`).
- **After touching the menus or `film.js`, `page.js`, `album.js`:** `await addSamplePhotos(60)`, then `await (await import('./tools/ui-check.js')).checkPages()` in the game: it opens every page and every look (a minute; the window has to be in view), `[]` = all well. It also counts the words (`MOST_WORDS`) and looks at the map's colours. Also at 320 × 568
  and in landscape. Add a few rolls and `rescue('sanctuary')` first for more to look at.
- **Is a rule guarded?** `python3 GeoSpotter/tools/mutate.py photo` changes the rules in `photo*.js` one bit at a time and lists what no golden case notices.
- **Hidden preview pane:** frames drop to 3–4 a second, or stop altogether: then nothing loads and the map stays bare ("0 % of the map data"), which looks like a bug. Take a screenshot of the tab (that wakes it), show the
  pane, or call `map.redraw()` in a loop, which is also how to measure (time `layer.renderer.render`). Keep scripts under ~30 s. Never `await act()` on wildlife: it
  resolves when the photo screen closes.
- **Trying something without a browser:** `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m file.mjs` runs modules that need no DOM (`core/`, config, data).
- **Photo game:** `select(id)`, `act()`, wait for `photoGame.session.ready`; dispatch `pointerdown`/`pointerup` on `#photo-ui` when `#photo-focus` has the
  class `sharp` or `perfect`; `WheelEvent`s zoom, a horizontal drag orbits. `photoGame.session` has `nervous, moving, orbitSpeed, seen, calm`
  (`calm = 1000` forces a startle, 0 prevents one); `photoGame.phase`; `photoGame.vf.memory`. `photoGame.open({entry, known, biomeLabel, calm, yawDeg,
  seed, photos, tint, shiny, env})` shows any species in any biome, season, weather and light; `env` is what `sceneWorld()` in `app/album.js` gives, all of it.
- **Shapes:** `/GeoSpotter/tools/models.html?only=fox,seal&size=300`: from all sides, as a copy and on the horizon (keep those near 500 and 300
  triangles), with its icon; `&species=grey-wolf` tries a colour on it. `/GeoSpotter/tools/film.html` shows every species on film: pick a group, a look and a finish. Then look at it in the photo
  game: that's where it's biggest.
- **Lost rolls:** `inventory.add({roll: 3})`, `await openRolls()`. `rollView.stage.run(seconds)` plays on without frames (the hidden pane); `rollView.pouches.choose(i)` and `.tear()`, then
  `rollView.strip.next(1)` or `.showAll()`; `rollView.step` says where you are. `holdFilm('red-fox', 'shiny')` or `holdFilm(id, 'classic', finish)` holds any frame. Less motion:
  `const { calm } = await import('./js/render/film/stage.js'); Object.defineProperty(calm, 'matches', { value: true, configurable: true })`.
- **Collection:** `await addSamplePhotos(60)`, then `openSpecies('red-fox')`; `collection.data`. Start from an old save: the hand-edit above.
  Pictures come in as they scroll into view (about one a second in the hidden pane). Taken again the same? Take one from the side (`photoGame.yaw += 110`), delete its
  records in IndexedDB (`geospotter` → `photos`), open the page.
- **Places:** `openPlace(id)` takes the id; on `#place-disc` swipe ≥ 24 px (a stop) or hold ≥ 1.1 s (a rescue). In reach: `game.isNear(id)`.
- **On open land?** `spawnService.groundAt(lat, lng)` for everything in `game.pois`: no `water`, and `closed` only for `ALWAYS_OPEN` kinds.
- **What's drawn:** `layer.objects.counts` (`full, model, low`), `layer.objects.list`, `layer.objects.lit` (ids with a beam), `layer.objects.changing` and
  `.leaving` (0 when it's quiet), `layer.gpuStats`.
- **What stays behind:** teleport back and forth a few times; `layer.renderer.info.memory.geometries` (about 200 at the start, 300 once
  you've been around) and the heap (60–80 MB in Chrome) must stay flat.
- **Overrides:** the debug panel's World section (season, time of day, weather, temperature), or `#debug [data-override=…]` + a `change` event.
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a `setInterval` that calls the success
  callback. **Gestures:** `PointerEvent`s on `map.getCanvasContainer()`.
- **Test spots:** Regent's Park `51.5313,-0.1600` (wildlife, a zoo next door), Amsterdam Centraal `52.3779,4.8995`, Telegraph Hill
  `37.8024,-122.4058` (relief), Umbria `43.0415,12.506` (two factory farms). Decoys (debug panel) find the limit of a phone.
- **Phone checks need the owner** (deploy → Field tests → Play). When something is odd: Debug › Log › Copy log; when movement feels off: Export GPS log.

## Open threads

- **On a phone:** the owner played build 20 there, and build 21 came out of it. Not confirmed yet: everything new in 21 (dark animals, the two types, At ease, flowers, tapping on while rewards fly, how light a photo at
  night is), frame rate and battery on a long walk, how long the loading card stays on mobile data, whether iOS keeps the collection's pictures, the light on film when you lean the phone, the sounds.
- **The two types are drafts,** like the facts: a person has to check who is a "Home maker".
- **Film and meals are plentiful** (twice what anybody uses, counted): does a stop still have something to offer? (GAME-STATE, the economy)
- **100 m reach** (owner's call): watch whether everything is always "in reach" (GAME-STATE H1).
- **Symbolic scenes:** are they understood as symbols, and is 3 within 500 m right?
- **Closed ground** is as complete as OpenStreetMap: are there still things where you can't go?
- **The iOS status bar** (above) and **Overpass reliability**.
- **Lost rolls:** a find or a wage? They run dry after about 20 well-chosen ones: the catalogue needs more far-away species (PROJECT.md, plan).
- **A font of our own** for the words on film: one has to be downloaded for both apps, which the owner decides.
- **Content:** no snow-weather species, few at night, thin outside Europe; rarity is global. **Facts were drafted from memory** (`fact` in the catalogue, all of `species-info.js`):
  a person should spot-check them; only the statuses in doubt were looked up.
- **Biomes:** unmapped land counts as town. Big parks are one *place* point (wildlife covers the area).
- **Not built from the movement design:** recovery's 25 km/day cap, steps.
