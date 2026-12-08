# GeoSpotter

A location-based nature game prototype (Pokémon GO meets a field guide) about walking your city for the animals. A tilted, stylised 3D map shows your avatar at your real position. The map follows the real **season, climate, time of day and weather**, and real places and wildlife appear around you.

- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive). It's also linked from the portfolio's **Field tests** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Which version?** The debug panel header shows the build number (`js/version.js`, bumped with every committed pass).
- **Stack:** static ES modules, no build step, no backend, no API keys. MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4 and pbf 4.0.1, pinned on jsDelivr in `index.html`.

| Doc | What's in it |
|---|---|
| This README | what the game does, how to run and test it, how the code is organised |
| [AGENTS.md](AGENTS.md) | condensed project memory for AI agents: rules that must not drift, gotchas, test tricks (CLAUDE.md imports it) |
| [docs/DECISIONS.md](docs/DECISIONS.md) | research and design reasoning, data-source comparison, the brief reviews |
| [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md) | the design for rewarding walking, running and biking (web phase built, native phase planned) |
| [docs/UNITY.md](docs/UNITY.md) | the plan for a native Unity app: what carries over, what we skipped on the web, what to build first |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | what exists today (features, content numbers, economy), the gaps, and how to investigate and improve the UX |
| [docs/ROOST.md](docs/ROOST.md) | an analysis of the app Roost (birds carrying letters) and which of its ideas to borrow next |

---

## The game

### What you do

- **Photograph wildlife.** Animals and plants spawn as small 3D models inside real natural areas (parks, forests, water, meadows…), picked by **region, biome, season, time of day and weather**. Everyone sees the same creatures in the same spots. Walk up and tap **Observe**: the photo game opens full screen with the animal's 3D model at eye level, lit by the real sun (you can see it in the sky). **Tap anywhere** when the breathing focus ring meets the dashed one and glows green (one film per Snap). The species goes into your **sticker book**, with your best photo.
  - **Shots:** a **Clear**, **Sharp** or **Perfect** shot earns more XP and pollen, and makes it less likely the animal darts out of frame at the last second (then you try again).
  - **Bonuses to discover:** a **Moment** (snap while it looks at you: sparkles), a **Close-up** (pinch or drag up; but closeness makes it nervous) and **Good light** (drag sideways to walk around it until the sun is behind you). A nervous animal (a "!" above it) escapes more often; give it space, wait, or offer a berry.
  - **Plants, trees and mushrooms are studied** (the button says **Study**): a calm version with focus brackets, no blur, nothing running off and no nerves. Tap when the brackets frame it for a better shot, and walk around it for good light.
  - **Film:** **Fine-grain** (level 3+) and **Pro** (level 6+) film widen the focus window. A **berry** calms an animal for one encounter.
- **Visit stops.** Parks, forests, water, wild places, animal shelters, nature reserves, plant-based and organic food, and drinking water work like Pokéstops. Tap one on the map and it opens full screen: **spin the disc** to visit. In reach, the bottom **Visit** button is the quick way (one stop per tap). Items (film, berries, seed packets) and XP fly into your bag. The stop turns lavender and fades back over 10 minutes.
- **Clear an area.** Visit a nature stop and observe every animal and plant within ~50 m of it: 3–5 animals come out and roam there for 30 minutes.
- **Bear witness.** Zoos, aquariums, enclosures, butchers, slaughterhouses, hunting stands, farm sheds and fish farms: open the place and **press and hold** to **Liberate** or **Bear witness** (symbolic, in the game only).
- **Rescue landmarks.** Zoos and enclosures (red) and sanctuaries (pink) are big structures with a tall beam of light, visible from far away (like gyms). A bright beam means an animal is waiting: liberate a captive place, or visit a sanctuary (one animal per sanctuary per day).
- **Walk with a buddy.** Pick an animal from your sticker book. It walks beside you on the map, and every kilometre together adds to your bond (twice as fast in its favourite biome). Bond levels unlock gifts, a "sense" for wildlife of its kind, calmer encounters, and a heart frame on stickers you take together.
- **Rescue and release.** Liberating a captive place always gives you an animal that needs care; each sanctuary has one a day; cleared areas sometimes do. It recovers while you walk (2, 5 or 10 km by rarity). Then you release it: it runs off into the map, and you get XP, pollen and a "released" mark in the sticker book.
- **Collect stamps.** Every real place you visit, free or bear witness at gets a stamp, and every neighbourhood, village or town where you stamp a place or photograph wildlife gets a postmark listing them (Bag → Stamps). Places nearby you haven't stamped yet show greyed out, like empty slots in the sticker book.
- **Walks.** A signpost pops up every km with a small reward; weekly goals at 5 / 25 / 50 km; a walking calendar with no streak to lose; distance badges for your lifetime total and per biome.
- **XP and levels.** Every action gives XP; each level gives film, berries and pollen, and every fifth level an extra care slot.

Businesses, buildings and monuments are left out on purpose: the game is about nature.

### What you see (the HUD)

The main view is almost text-free. Things you can tap are raised round buttons or pills with a hard bottom edge; everything else is a flat label that map gestures pass through.

| Where | What |
|---|---|
| Top-left | **Context**: the season icon with a time-of-day or weather badge. Tap it for season, time, weather, temperature, region and what's out now. A small dot next to it while places load. |
| Top-right | A small **debug** button (its panel shows the **build number**) and the mode tag (Demo, or GPS with accuracy). |
| Bottom-left | **Profile**: level badge and XP ring. Your buddy sits on the button (its colour shows its mood), and three pips under it show this week's goals. Tabs: **Me**, **Buddy**, **Walks**. |
| Bottom-right | **Bag**: film count, and a pink count when a rescued animal is ready to go home. Tabs: **Items**, **Care**, **Stickers**, **Stamps**. |
| Bottom-centre | Only when something is in reach (100 m): what it is, and one action button (×N when several stops wait). While you run or bike for a while it shows what still counts instead. |

Everything you can interact with has three looks: **out of reach** (its own colour), **in reach and ready** (gold, pulsing, with a bobbing chevron and a ground ripple), and **visited / done** (lavender, fading back; never gold while cooling down). Wildlife your buddy senses gets a soft lavender shimmer; rescue landmarks have a light beam.

### The world looks like outside

- **Snow and ice follow the real weather, not the calendar:** snowing, or at/below 0 °C → white ground, light-blue ice, snow caps on trees; up to 5 °C → frosted colours; warmer → the season's normal greens, even in winter.
- Rain and snow fall in 3D; fog pulls the map's fog in; storms darken the sky; nights are dark and blue.
- The palette is organised by biome: nature is saturated, built-up areas are muted, zoos get a dull red tint.

---

## Running it

### On your computer

1. From the portfolio root (the folder above `GeoSpotter/`):
   ```bash
   python3 GeoSpotter/tools/serve.py
   ```
   It's `python3 -m http.server` with caching switched off, so edits show up on reload. (With the plain server, hard-refresh with Cmd+Shift+R after every edit.)
2. Open http://localhost:8000/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600 (Regent's Park, London).

### On a phone before deploying

- **Android:** run `tools/serve.py`, connect over USB, open `chrome://inspect` on the computer and enable **Port forwarding** `8000 → localhost:8000`. On the phone, open `http://localhost:8000/GeoSpotter/`. It counts as localhost, so location works.
- **iPhone:** iOS needs HTTPS for location. Run the tunnel below and open the printed `https://….trycloudflare.com` URL. It's public while it runs, so stop it afterwards.
  ```bash
  cloudflared tunnel --url http://localhost:8000
  ```

### Deploying

Commit and push the `GeoSpotter/` folder; GitHub Pages serves it a minute or two later. Pages lets browsers cache files for 10 minutes, so a phone may show the old version for a while (reload twice).

### Controls and URL parameters

| | Desktop | Phone |
|---|---|---|
| Walk (demo mode) | click the map, or WASD / arrow keys (Shift = run) | tap the map |
| Spin the camera | drag (turntable around you), Q / E | one-finger drag, two-finger twist |
| Zoom (tilt follows: horizon ↔ bird's-eye) | scroll wheel, trackpad pinch, + / − | pinch |
| Act on what's in reach | the bottom button, or click the object | the bottom button, or tap the object |
| Debug panel | `` ` `` key or the bug button (top-right) | bug button |

- `?sim=1` starts in demo mode, skipping the intro.
- `?lat=…&lng=…` sets the demo start position.
- `?debug=1` opens the debug panel and exposes `window.geospotter` in the browser console (see AGENTS.md for what's in it).

---

## Testing steps

### A. On your computer (10 minutes)

Open the demo URL above, then:

0. **Build:** open the debug panel (bug button, top-right): the header says **build 12**. The map has no (i) button; the data credits are on the intro screen (open the page without `?sim=1`), at the bottom of the context popover (top-left button) and under **Debug → Tools**.
1. **Camera:** the view starts further back and tilts toward the horizon sooner when you scroll in; scroll all the way out for a bird's-eye view. Drag and zoom sensitivity default to 1.0 (**Debug → Map & game**; reach is 100 m there too).
   - **Draw distance:** scroll in until you see the horizon: pins stay visible all the way out (round heads = wildlife, diamonds = places; they grow a little with distance). Up close you see the full 3D models. **Debug → Objects & performance → Drawn** says how many models and pins (default 1200 m, at most 360).
   - **More wildlife:** around every stop there's a little crowd (~6–8), towns have animals too (try **Go to → London · Trafalgar Square**), and at night trees, plants and mushrooms are still there.
2. **Look, don't read:** with nothing in reach the bottom stays empty. Walk (click the map) to an animal or a stop: a pill says what it is, one button says what to do.
   - **Click a stop** on the map: its card opens full screen. A short swipe across the disc spins it: items pop out and fly into the bag. Out of reach, the card says how far (and offers **Walk there** in demo mode). The bottom **Visit** button still claims stops one by one (×N).
   - **Observe** (green) at an animal: the photo game opens full screen, at the animal's eye level, with trees, reeds or rocks to fit the biome and the sun in the sky. A white ring breathes around the animal and slows down as it passes the dashed ring: click anywhere when they meet (green; gold = perfect). A miss blurs the scene for a moment; clicking twice fast uses one film, not two. Then try the bonuses: wait for sparkles (Moment), scroll in (Close-up), drag sideways (the animal turns with your mouse) until the sun is behind you and the sun icon top-right lights up (Good light; set **Debug → World → Time of day: day** if it's dark outside). Facing the sun shows its glare. Get too close for too long and a "!" appears: it's nervous and darts off more often (it comes back after ~2 s).
   - **Study** (a leaf) at a plant, tree or mushroom: the calm mode. Brackets instead of a ring, no "!", no berry; any tap is at least a Clear shot and nothing escapes. Timing and Good light still count.
   - The reveal card shows **your photo** as a polaroid that develops. A species you've met before gets a shorter card (no fact), with **Best photo yet** when you beat your record. **Bag → Stickers → Found** shows your best photo per species (camera colour = tier, icons = bonuses).
   - At a nature stop, the pill's dots show the stop plus each spawn within 50 m. Fill them all and animals start roaming around it (they keep moving now).
3. **Weather look:** **Debug → World → Temperature**: −5 °C gives white snow and light-blue ice with darker streets; 3 °C gives frost; 12 °C gives normal grass, even with **Season: winter**. **Weather: snow** also gives snow cover.
4. **Buddy:** observe any animal first (not a plant or fish). **Profile → Buddy → choose it**: it walks beside your avatar, and its icon appears on the profile button.
5. **Walking rewards** (debug shortcuts; walking in demo mode counts too):
   - **Debug → Walks, buddy & care → +1 km walked:** a signpost pops up next to you and film or berries fly into the bag.
   - Press it 5 times: the **weekly goal** card appears and the first pip under the profile button fills. Hearts fly from your buddy to the profile.
   - **+1 km in buddy's biome** counts double for the bond. At 5 hearts the bond-level card appears and gifts start.
   - **Profile → Walks:** today / week / total, weekly goals, this month's calendar, badges, distance per biome.
6. **Rescue landmarks:** **Go to → London · Regent's Park & Zoo**: red beams stand over the zoo's enclosures. Click one, press and hold the disc: the gate opens and a rescued animal's card follows. **Bag → Care** lists the nearest rescue places with distance and direction.
7. **Rescue and release:** **Rescue a test patient** (or liberate as above). Walk 2 km (+1 km twice). The bag shows a pink count and opens on **Care**: tap **Release**, then **Let it go**. The animal runs off up the screen; the sticker book (**Bag → Stickers → Found**) shows it with a sprout mark.
8. **Running pill:** hold Shift while walking with WASD for ~20 s: the bottom shows "Biking · half your km count".
9. **Stamps:**
   - Visit a stop (card or quick button): a stamp flies into the bag, and the first time in an area a toast says "New neighbourhood stamp: …".
   - Photograph an animal: it's added to that area's species.
   - **Bag → Stamps:** stats, the area postmarks ("St John's Wood · London"), stamps grouped by area, and greyed "not stamped yet nearby" places.
   - **Debug → Tools → Reset stamps** starts over.
10. **Performance:** under **Objects & performance**, raise **Test objects** until FPS drops.
11. **Log:** **Debug → Log** shows the line count (and warnings and errors) and the last lines. **Copy log** copies everything with a device header; paste it into a text editor to check it. A busy OpenStreetMap server no longer shows a toast: it's a line in the log, and the loader top-left says "Map data busy".
12. **Golden outputs:** open `http://localhost:8000/GeoSpotter/tools/golden.html` (served by `tools/serve.py`): all 16 cases should say **pass**. If you change a rule on purpose, the page shows the first difference; check it, then **Save all as expected** and commit the changed `tools/golden/*.json` with the rule.

### B. On your phone (after deploying)

1. Open the portfolio, scroll to **Field tests**, tap **Play**. The intro now ends with the data credits. Tap **Use my location**; allow location, and on iPhone also **Motion & Orientation**. Open the debug panel and check the **build number** matches the one in the release note (reload twice if Pages still serves the old one).
2. **Home-screen app:** if iOS keeps an opaque bar behind the clock, it should now be the colour of the top of the map (pale grey-green by day, dark at night; the sky's colour in the photo game, dark green on a place card) instead of a fixed blue. If the map runs under the clock instead, that's fine too. Either way, **Debug → Log → Copy log** and paste it: its header says how iOS treats the status bar on your phone.
3. **Camera:** one-finger drag spins the world; pinch zooms along the tilt curve; a two-finger twist rotates.
4. **Walk to a park, a wood or some water.** Tap a stop and swipe across its disc (it should be effortless); tap an animal and take photos: tap anywhere when the rings meet, pinch closer, drag sideways to walk around it (it now turns with your finger) until the sun is behind you. Does the timing feel fair (green when you tap = a good shot)? Take ten photos in a row: does it stay quick? Study a plant or tree: it should feel calm and easy. Above ~12 km/h the animals hide.
5. **Look for light beams** (zoos, enclosures, sanctuaries): are they easy to spot and understand?
6. **Choose a buddy** and walk a kilometre with the game open: watch for the signpost, the hearts and the buddy hopping in its favourite biome. It curls up when you stand still for 2 minutes.
7. Jog for a bit: after ~20 s the bottom pill switches to "Running · your km count".
8. Check that it's clear without reading: what's in reach, what to tap, where rewards go.
9. To test near you without walking: **Debug → Walk virtually from my real position**, then tap the map.
10. **Stamps:** visit a few stops in different neighbourhoods and check the area names in **Bag → Stamps** make sense where you live.
11. After a walk, **Tools → Export GPS log** if movement feels off, and send it over.
12. Anything odd (an error, a stuck screen, the status bar): **Debug → Log → Copy log** and paste it into the chat.
13. **Build 12:** zoom in toward the horizon: do far pins stay visible, and is it still smooth with more on screen? Walk a park: is there almost always something to photograph, with crowds around stops? Walk through town: do you meet animals? Check FPS in the debug panel.

---

## How the code is organised

```
GeoSpotter/
├── index.html               page shell, import map with pinned CDN versions, HUD, screens, overlays, stylesheets
├── manifest.webmanifest     "Add to Home Screen" app (full screen, own icon)
├── css/                     one stylesheet per feature, linked in this order:
│                            base · controls · screens · hud · context-popover · moment · menus · stickers ·
│                            movement · stamps · place-card · photo-game · debug
├── js/
│   ├── main.js              boot (wires screens and HUD to the features) and the frame loop
│   ├── config.js            ★ every tunable, grouped by feature (table of contents at the top)
│   ├── version.js           the build number shown in the debug panel (bumped with every committed pass)
│   ├── core/                THE RULES: engine-agnostic (no DOM, map, three.js or network): port these to Unity
│   │   ├── events.js          tiny event emitter (→ C# events)
│   │   ├── geo.js             haversine, bearings, destination point, smoothing helpers
│   │   ├── position-filter.js constant-velocity Kalman filter + prediction between fixes
│   │   ├── world.js           season, climate zone, realm, sun position → day/twilight/night
│   │   ├── spawns.js          ★ seeded spawns: hash(seed, grid cell, time slot) → the same world for everyone; busier near stops
│   │   ├── photo.js           the photo game's rules: ring, shot tiers, bonuses, nervousness, escape chance, rewards
│   │   ├── groups.js          which groups of life are animals, stay put, roam, can be patients or buddies
│   │   ├── game-state.js      player + POIs + the proximity rule (enter/exit with hysteresis)
│   │   ├── progress.js        XP + levels, stop visits with cooldown, liberations, cleared areas
│   │   ├── inventory.js       the bag: film, berries, seed packets, pollen (caps, drops by level)
│   │   ├── collection.js      sticker book: species observed, best photo, buddy photos, released animals
│   │   ├── passport.js        stamps: places claimed, areas (neighbourhood/town) with their places and species
│   │   ├── clearing.js        clearing an area; the seeded roaming animals and their loops
│   │   ├── rescue.js          where a patient waits, which animal it is, what releasing pays
│   │   ├── distance.js        which movement counts as walked (steps, jumps, drift, speed bands)
│   │   ├── buddy.js           the buddy's perks (sensing, calm, best friends) and moods
│   │   └── movement.js        ★ speed bands, trail markers, weekly goals, calendar, badges, buddy bond, care
│   ├── services/            THE OUTSIDE WORLD
│   │   ├── gps-provider.js    watchPosition + compass (incl. the iOS permission)
│   │   ├── sim-provider.js    WASD / tap-to-walk simulated location
│   │   ├── poi-sources.js     Overpass + Wikipedia fetchers, OSM tag → kind (nature and animals only)
│   │   ├── poi-service.js     grid-cell loading, caching, fallback, back-off, progress
│   │   ├── tile-pois.js       places read from the map's own vector tiles + merge/dedupe
│   │   ├── vector-tiles.js    fetch and decode a map tile at a fixed zoom (shared by the two below)
│   │   ├── biome-map.js       what's under a point (forest, park, water…) and the stops around, from z14 tiles
│   │   ├── area-names.js      which neighbourhood / village / town a point is in, from the tiles' place labels
│   │   ├── spawn-service.js   keeps the spawns around you up to date
│   │   ├── weather.js         Open-Meteo current weather (no key, cached)
│   │   ├── console-log.js     records the console and errors (this session + the last) for Debug › Log › Copy log
│   │   └── storage.js         localStorage with TTL and eviction
│   ├── app/                 THE GLUE: one module per feature; decides what happens when, wires core ↔ services ↔ drawing
│   │   ├── app.js             creates every service and UI component once; shared state; overlayOpen()
│   │   ├── location.js        GPS / demo mode, teleport, search, GPS log export, wake lock
│   │   ├── map.js             creates the map + 3D layer at the first position; map taps
│   │   ├── environment.js     world context + weather → map palette, 3D light, context button
│   │   ├── places.js          POI sources → game state, what's drawn, each object's look
│   │   ├── clearing.js        clearing an area, roaming animals
│   │   ├── hud.js             what's in reach (the pill and action button), the badges
│   │   ├── actions.js         the action button and taps on places; one action at a time
│   │   ├── stops.js           claiming places: quick, or through the place card (spin / hold)
│   │   ├── photo.js           the photo game flow: open, record, reward, reveal
│   │   ├── rewards.js         drops, reward bubbles from 3D objects, level ups
│   │   ├── stamps.js          stamping places and documenting species in areas
│   │   ├── walking.js         distance tracking, trail markers, weekly goals, badges, the running pill
│   │   ├── buddy.js           the walking buddy: moods, perks, hearts, gifts
│   │   ├── care.js            rescue, recovery, release, rescue places nearby
│   │   ├── feedback-queue.js  one piece of feedback at a time (later())
│   │   └── debug-hooks.js     debug panel knobs and read-outs, window.geospotter
│   ├── render/              DRAWING: the map and 3D
│   │   ├── map-style.js       biome × season × weather × daylight palettes, transit overlay
│   │   ├── map-view.js        MapLibre map + Pokémon GO-style camera rig and gestures
│   │   ├── three-layer.js     three.js scene inside MapLibre: places, wildlife, buddy, signposts, beams, picking; level of detail
│   │   ├── far-pins.js        far-away things as pins: two instanced meshes for hundreds of objects
│   │   ├── decals.js          the ground-decal layer and the shared blob shadow
│   │   ├── assets.js          procedural low-poly places, landmark beacons, avatar, signpost + optional .glb loading
│   │   ├── creatures.js       ★ 30 low-poly wildlife archetypes (tinted per species) with idle animations
│   │   ├── viewfinder.js      the photo game's 3D scene: the animal in its biome, lit by the real sun
│   │   ├── weather-fx.js      3D rain and snow around the player
│   │   └── toon.js            the shared cel-shading material
│   ├── ui/                  DRAWING: the DOM (no game rules)
│   │   ├── screens.js         intro, finding your location, errors
│   │   ├── hud.js             everything over the map: buttons, badges, the in-reach pill, toasts
│   │   ├── menus.js           the menu sheet and tab router (Profile: Me · Buddy · Walks; Bag: Items · Care · Stickers · Stamps)
│   │   ├── tabs/              one module per tab: me, buddy, walks, items, care, stickers, stamps (+ shared parts)
│   │   ├── context-popover.js where and when, what's out now, data credits
│   │   ├── place-card.js      a place full screen: spin the disc to visit, press and hold to liberate
│   │   ├── photo-game.js      the photo game (tap anywhere, bonuses, nervousness, film, berries) + reveal card
│   │   ├── moment.js          one-at-a-time cards: level up, weekly goal, rescue, release, bond level
│   │   ├── bubbles.js         reward bubbles flying into the bag / profile; bump; haptics
│   │   ├── format.js          small text helpers (escape, km, item looks, area dots, perk labels)
│   │   ├── status-bar.js      paints the colour behind the phone's status bar
│   │   └── debug-panel.js     build number, read-outs, teleport/search, overrides, sliders, tools, credits
│   └── data/
│       ├── catalog.js         ★ 139 species with realm, biomes, seasons, time of day, rarity, a fact
│       ├── icons.js           archetype + UI icons (copied from Lucide / Tabler, see assets/icons/LICENSES.md)
│       ├── world-labels.js    names, icons and notes for regions, seasons, time of day and weather
│       └── credits.js         data credits and licence links
├── assets/icons/            app icons + icon licences
├── assets/models/README.md  how to drop in your own .glb models
├── docs/                    DECISIONS, MOVEMENT-REWARDS, UNITY, GAME-STATE, ROOST
├── tools/serve.py           local dev server with caching off (and a save route for the golden outputs)
├── tools/golden.html, .js   golden outputs: every core/ rule on fixed inputs, compared with tools/golden/*.json
├── AGENTS.md                project memory for AI agents
└── .claude/launch.json      preview-server config for Claude Code (runs tools/serve.py on port 8123)
```

**The layering rule:**
- `core/` holds the rules and never touches the DOM, MapLibre, three.js or the network (it's what gets ported).
- `services/` talks to the network and the device.
- `render/` and `ui/` only draw: they take data in and send taps out through handlers.
- `app/` decides what happens and when, one module per feature.
- Only `app/` and `main.js` know about everything.

AGENTS.md has a checklist for adding a feature.

## How it works

### The living world (seeded spawns)

The world is cut into ~35 m grid cells. Each cell has a fixed spawn point, hashed from a **world seed** and the cell's row and column, so it's the same on every phone. A point spawns with a chance set by the real-world **biome** under it (`SPAWNS.DENSITY`: parks ~250 per km², towns ~80; never inside buildings or zoos); the biome is read from the OpenFreeMap tiles at a fixed zoom 14 (`biome-map.js`), so everyone gets the same answer. Within 70 m of a **stop** a point spawns at least at 0.75 (`SPAWNS.NEAR_STOP`), so every stop has a small crowd; the stops come from the same z14 tiles (their `poi` layer), not from Overpass, so this is the same for everyone too. Spawns are generated 700 m around you; a point's biome is looked up once and cached. Every 30 minutes, staggered per point, the point re-rolls *which* species is there, from the catalogue entries that fit the **realm, biome, season and time of day**, weighted by rarity, with a "nothing here" weight so rare-only pools stay mostly empty. Rain and snow add bonus spawns (snails, toads, inkcaps) on top; they never change the base picks.

Same seed + same catalogue version + same map data + same clock = the same world, with no server.

### Stops, items and clearing areas

**Visit** gives XP and items (drop tables per kind in `POI_KINDS[k].drops`): film (one per Snap), berries (an easier observation), seed packets (kept for a future garden). Better film drops only from its minimum level. A visited stop turns lavender and fades back over `GAME.VISIT_COOLDOWN_MS`.

**Clearing:** visit a nature stop, then observe every wild spawn within `CLEAR.RADIUS_M` (50 m) of it (a spot counts once photographed after the visit, even if it re-rolled since). You get bonus XP and items, and 3–5 animals roam around the stop for `CLEAR.ROAM_MIN` minutes. Roamers are derived from (stop, time cleared), so they survive a reload.

### Taking the photo

The photo game (`ui/photo-game.js` + `render/viewfinder.js`, flow in `app/photo.js`) is full screen, with the animal's own 3D model in a small diorama of its biome. The light comes from the real sun's position (`sunPositionDeg` in `core/world.js`).

- **The scene:** an eye-level camera (like a wildlife photographer) at the distance that fits the animal's size in frame, a sky dome with the real sun's glare, clouds by the weather, stars at night, a soft shadow and scenery that fits the biome. Everything is made once and reused (instanced scenery), so opening it thousands of times costs nothing extra.
- **The basics:** a focus ring breathes around the animal and lingers as it passes the dashed target ring (its outline; `SNAP.RING`). Tap anywhere when they meet. How close they are decides the shot (`SNAP.TIERS`): the outer third of the window is **Clear**, the middle **Sharp**, the centre **Perfect**. The tap counts the best ring of the last 60 ms on screen when the finger came down (not when it lifted), so what you see is what you get. After a miss the shutter rests 380 ms, so a double tap never uses two films.
- **Bonuses** (`SNAP.BONUSES`, each with XP and extra pollen):
  - **Moment:** it turns to look at you every 4–9 s for ~1 s.
  - **Close-up:** lens zoom ≥ 0.7.
  - **Good light:** the sun within 60° of straight behind the camera.
- **Nervousness** (0…1) rises while you're close and with each blurry shot, and settles while you keep your distance. It scales the escape chance from ×0.6 to ×1.5.
- **Escapes:** a hit can still fail when the animal darts out of frame. The chance is `ESCAPE_BASE[rarity]` × shot × film × berry × buddy (its own kind, bond level 3) × nervousness.
- **Tips** appear one at a time as a player makes more observations, so a beginner only ever sees "tap when it's green".
- **No AI:** what you find is decided by the spawn and the catalogue, never by recognising a photo.

### Movement rewards (web phase)

`core/movement.js` holds the rules; `app/walking.js` feeds it and shows the results.

- **What counts:** only distance moved **with the game open** (a browser can't count anything while closed). It's credited in steps of at least 5 m; slower than 0.25 m/s is GPS drift, and a single jump over 60 m (a GPS jump, a teleport, or the page being hidden) is ignored. Demo-mode walking counts too, so the loop can be tried at a desk.
- **Speed bands** (`MOVEMENT.BANDS`): walking ≤ 2 m/s and running ≤ 5.5 m/s count fully, biking ≤ 8.3 m/s counts half, anything faster nothing. Observing still needs walking pace (≤ 3.4 m/s in GPS mode).
- **Trail markers:** every km a signpost pops up (film or berries, alternating), up to 15 a day.
- **Weekly goals:** 5 / 25 / 50 km, Monday 00:00 local. The 25 km goal adds a foster care slot.
- **Calendar and badges:** metres per local day (a star from 5 km), lifetime badges at 10 / 50 / 100 / 500 / 1,000 km, and one per biome at 100 km.
- **Buddy:** any animal from the sticker book (no plants, fungi or fish). One heart per 1 / 2 / 3 / 5 km by rarity, double in its favourite biome (its first catalogue biome). Bond levels at 5 / 15 / 40 / 100 hearts: gifts every 2 km → senses its kind within 60 m → its kind escapes less (×0.8) → best friends (a heart frame on stickers taken together). Moods: happy (hops) in its favourite biome, sleepy after 2 minutes standing still, never sad.
- **Rescue & recovery:** liberating a captive place always gives a patient (the same animal for everyone at that place); a sanctuary visit 25 %, a cleared area 30 %. One permanent "home burrow" slot plus foster slots (3 recoveries each) from every fifth level and the 25 km goal. Recovery takes 2 / 5 / 10 km by rarity. Release: 100 / 250 / 500 XP, pollen, a chance at seeds.

Everything is in `CONFIG.MOVEMENT`. The native phase (counting with the app closed through HealthKit / Health Connect, steps, a "while you were away" card) is in docs/MOVEMENT-REWARDS.md and docs/UNITY.md.

### Stamps (the field passport)

`core/passport.js` keeps a stamp per place you claimed (name, kind, area, first date, how often) and an entry per **area** (neighbourhood, village or town) with the places stamped and species photographed there. The area comes from the **place labels in the map tiles** (`services/area-names.js`): the nearest suburb/quarter/village/town/city label in the z12 tile, and the city around it from the z10 tile. So everyone gets the same names and no geocoder is needed. (Nominatim's usage policy doesn't allow automatic lookups as players move.)

### Real-world context

`core/world.js` works out the **season** (meteorological, flipped for the southern hemisphere), the **climate zone** (latitude, plus an alpine override from elevation), the **biogeographic realm** (six coarse boxes) and **day / twilight / night** from the sun's position. Weather and temperature come from **Open-Meteo**: no key, position rounded to ~10 km, cached for 30 minutes. `render/map-style.js` turns the context into a palette; snow and frost follow `WORLD.SNOW_BELOW_C` and `WORLD.FROST_BELOW_C`.

### Places (POIs) and sources

| Source | What | Speed | Notes |
|---|---|---|---|
| **OpenStreetMap via Overpass** | the curated nature/animal query in `OVERPASS_FILTERS` | 5–60 s on busy public servers | primary; private.coffee and VK Maps (the one that answered last goes first), then backs off. A web page instead of data counts as a failure. The main instance (overpass-api.de) is left out: its policy discourages apps |
| **OpenStreetMap via map tiles** | the `poi` layer inside the OpenFreeMap tiles the map already loads | instant | fewer details (no vegan/farm tags) |
| **Wikipedia GeoSearch** | geotagged articles whose title says nature or animals | < 1 s | fills in while Overpass is slow or down |

To change which OSM features count, edit `OVERPASS_FILTERS` and `classifyOsm()` in `js/services/poi-sources.js`, then bump `CELL_PREFIX` in `poi-service.js` so phones drop their cached areas.

### Camera and smoothing

- **Pokémon GO rig** (`map-view.js`): MapLibre's own gesture handlers are off; ours change the rig's state, applied with one `jumpTo` per frame. Drag spins the world like a turntable, with flick inertia.
- **Zoom ↔ tilt curve** (`MAP.PITCH_CURVE`): zoomed in, the camera drops until the horizon shows (79°); zoomed out it rises to straight down (0° at zoom 13.2). Objects grow as you zoom out.
- **GPS:** a constant-velocity Kalman filter predicts between fixes; the avatar follows on a critically damped spring, softer when you stand still.

### Saves

Everything is saved in `localStorage` on the device (`geospotter:v1:*`):
- `progress`: XP, visits, liberations.
- `inventory`.
- `collection`: the sticker book.
- `passport`: stamps.
- `movement`: distance, calendar, goals, badges, buddy, care.
- `settings`: the debug panel.
- `lastpos`: rounded to ~10 m.
- Cached map areas.

There are no accounts.

---

## Configuration

Everything lives in [js/config.js](js/config.js):

| Section | What |
|---|---|
| `PROXIMITY` | reach (100 m) and hysteresis |
| `POI_KINDS` | place kinds: alignment, XP, drops, colour, 3D asset, optional `.glb` |
| `ITEMS`, `LEVEL_UP_GIFT`, `BERRY_EFFECT` | the bag and level-up gifts |
| `SNAP`, `CLEAR` | photo tiers, bonuses, nervousness and escapes; clearing areas and roamers |
| `BIOMES`, `WORLD`, `GROUPS`, `RARITY` | biome labels; snow/frost temperatures; group and rarity names |
| `SPAWNS` | world seed, cell size, density per biome, rarity weights, XP, observe speed limit |
| `MOVEMENT` | speed bands, markers, weekly goals, badges, buddy (hearts, levels, perks), care (slots, recovery, release) |
| `MAP`, `CAMERA`, `TERRAIN` | zoom range, tilt curve, sensitivity, smoothing, relief |
| `GEO`, `SIM`, `POI` | GPS filter, demo mode and test spots, data loading, caches and the landmark draw radius |

To add species, append to [js/data/catalog.js](js/data/catalog.js); its header explains the fields. Ids are permanent, and every species uses one of the 30 art archetypes (add both the icon and the 3D model if you add an archetype).

## API keys on a static site

None are needed. If you add a keyed provider later (MapTiler, Stadia, Geoapify):
- Treat any key in the page as **public**.
- Only use providers that let you **restrict a key by HTTP referrer** (`https://jeroencoessens.github.io/*`), and set a usage cap.
- Never put secret or server keys (Google Places, Foursquare, an AI vision API) in the page; those need a backend.

## Attribution

There's no (i) button on the map. The credits are on the intro screen, at the bottom of the "where and when" popover (top-left button) and in the debug panel (`js/data/credits.js`). The OSM attribution guideline allows this: attribution on a start screen plus licence links in an easy-to-find menu. They cover: map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles, terrain © Mapterhorn, places from OpenStreetMap (ODbL) and Wikipedia (CC BY-SA), weather from Open-Meteo (CC BY 4.0). Icons are from Lucide (ISC) and Tabler (MIT); licences in `assets/icons/LICENSES.md`. Place search uses OpenStreetMap Nominatim: at most one search per second, never search-as-you-type.

## Known limitations

- **Phone feel is untested by the agents:** camera, gestures, smoothing, buddy, signposts, the place card, the photo game and the beams were checked in a desktop browser at phone size with simulated input.
- **Reach is 100 m** (a design choice to test): many things are in reach at once.
- **Movement:** only counts with the game open and the screen on; nothing counts in the background. Distance in demo mode counts too (handy for testing, easy to farm). There's no cheat protection beyond the speed bands and jump filter.
- **Catalogue:** Western Europe is complete; other regions have gaps (mostly at night). Rarity is global. Facts were written from memory: spot-check them.
- **Biomes:** unmapped land and private gardens count as town.
- **Determinism:** spawns change when the OpenFreeMap data refreshes (weekly) or the catalogue changes.
- **Overpass:** public servers are slow at times; big parks are one *place* point at their centre (wildlife spawns all over them).
- **Economy:** film, berry, pollen and seed numbers are first guesses; pollen and seeds have no use yet.

## Next steps

1. Field-test on phones with the plan in docs/GAME-STATE.md: camera feel, the place card, the photo game, beams, 100 m reach, the walking rewards.
2. A sink for pollen (camera gear upgrades) and seeds (the garden), then daily field notes, a field passport and postcards from released animals (docs/ROOST.md).
3. Grow the catalogue (other regions, night species) and add regional rarity.
4. Seasonal events (spring migration, autumn fungi week) by switching catalogue subsets.
5. The native app: see [docs/UNITY.md](docs/UNITY.md).
