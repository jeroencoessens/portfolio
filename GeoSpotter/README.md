# GeoSpotter

A location-based nature game prototype (Pokémon GO meets a field guide) about walking your city for the animals. A tilted, stylised 3D map shows your avatar at your real position. The map follows the real **season, climate, time of day and weather**, and real places and wildlife appear around you.

- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive). It's also linked from the portfolio's **Field tests** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Which version?** The debug panel's header shows the build number (`js/version.js`).
- **Stack:** static ES modules, no build step, no backend, no API keys. MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4 and pbf 4.0.1, pinned on jsDelivr in `index.html`.

| Doc | What's in it |
|---|---|
| **[docs/PROJECT.md](docs/PROJECT.md)** | **the whole project on one page: vision, both apps, how the work goes, the plan, open decisions** |
| **[docs/FEATURES.md](docs/FEATURES.md)** | **every feature, in the web version and the app, with its code on both sides** |
| **[docs/CONTENT.md](docs/CONTENT.md)** | **every species, place, item and reward in the game**, made from the data |
| This README | what the game does, how to run and test it, how the code is organised |
| [AGENTS.md](AGENTS.md) | for AI agents: what every change needs (CLAUDE.md imports it). The rules and traps per subject are in `.claude/rules/`, loaded with the code they're about |
| [docs/TESTING.md](docs/TESTING.md) | for AI agents: how to drive the game from a script |
| [docs/HISTORY.md](docs/HISTORY.md) | what changed in each build |
| [docs/DECISIONS.md](docs/DECISIONS.md) | research and design reasoning, data-source comparison |
| [docs/UI.md](docs/UI.md) | every screen: its one job, what's on it, what was cut and why |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | how it plays: the experience step by step, the economy, gaps, and how to investigate the UX |
| [docs/MOVEMENT-REWARDS.md](docs/MOVEMENT-REWARDS.md) | the design for rewarding walking, running and biking (web phase built, native phase planned) |
| [docs/UNITY.md](docs/UNITY.md) | the native Unity app: what must stay the same, what native adds |
| [docs/FILM-PACKS.md](docs/FILM-PACKS.md) | lost rolls of film: the research behind them, the design, the odds, what could come next |
| [docs/ROOST.md](docs/ROOST.md) | an analysis of the app Roost and which of its ideas to borrow next |

---

## The game

### What you do

- **Photograph wildlife.** Animals and plants stand in real natural areas, picked by **region, biome, season, time of day and weather**; everyone sees the same ones in the same spots. **739 species, and really local ones:** in Lapland mostly Lapland's own, then those of the Nordic countries, now and then Europe's, and once in a while somebody on its way. An animal further away than 100 m is a **dark shape**: walk up to find out who it is. Then tap **Observe**: the photo game opens full screen with the animal's 3D model at eye level, lit by the real sun. **Tap anywhere** when the breathing focus ring meets the dashed one. The photo goes into your **collection**.
  - **Shots:** Clear, Sharp or Perfect. Better shots pay more and make it less likely that the animal startles ("Startled!": the shot is lost, the film is used, you try again).
  - **Bonuses to discover:** **At ease** (its heart stayed green the whole time: it didn't mind you, and that pays most), a **Moment** (it strikes a pose), a **Close-up** (pinch or drag up; closeness makes it nervous) and **Good light** (drag sideways to walk around it, slowly, until the sun is behind you).
  - **Looks:** five colours per species (Classic, Golden, Dusky, and the rarer Ember and Frost), the same for everyone at a spot. Very rarely (1 in 256) an encounter is **shiny**, for you alone. Every animal and plant also has its own **size and weight**.
  - **Plants, trees and mushrooms are studied**: a calm version with no blur, nothing running off and no nerves.
  - **Every species has its way:** a long lens for who wants distance, a fast shutter for who never sits still, macro, night, portrait, landscape. The icon at the top left says which, and under the photo you read what the camera was set to.
  - **Film:** every Snap uses one. Faster film (800 from level 3, 3200 from level 6) widens the focus window and startles less.
- **Collect them all on film.** The bag opens on your last photos, on one strip to look back on; under it is every species as a frame with its portrait, and the kind of film says how rare it is, from Colour film to a Silver mirror. Three views: **My film** (newest first), **Region** (everything that lives in one of 60 regions, from what lives only there to who passes by; what you don't know yet is a frame that isn't developed) and **Here & now**. The round buttons show one group, or one **role**: what a species does for the rest of nature (Pollinator, Seed carrier, Recycler…). Tap a frame for that species' own page:
  - your own photo, with its frame against it (**Hold to the light** to tilt it, turn it over and read its back), and the film of its **six looks** (five colours and the shiny): one photo each, your best, so no duplicates;
  - its **two types**: what it does for nature, and how to photograph it with respect;
  - at a glance: a fact, how big it gets, what it eats, how it's doing in the wild, **where and when** to look, and whether it could be around you right now; a button to walk with it;
  - folded up, for who wants more: everything about this photo, more about the species, and the two of you.
- **Open lost rolls of film.** Somewhere far away a photographer lost one, and you find it on a walk: every 5 km, at the weekly goals, with every second level, and at the first captive place you free each day. Choose where it was lost, tear the pouch open and pull out five animals or plants, many of which you'd never meet at home. Each is a negative first, with a clue to guess by. They count as *seen*; only your own photo counts as *met*. Never for money, and they don't expire.
- **Visit stops.** Parks, forests, water, wild places, sanctuaries, vegan food, and drinking water. Tap one on the map and swipe across its disc, or use the quick **Visit** button. Film, meals and XP fly to where they're kept; the stop turns lavender and fades back over 10 minutes.
- **Carry pollen.** Every photo gives some, like a bee's visit, and fills the ring round your bag. When it's full it empties by itself: **flowers open around you**, and 3–5 animals come to them for half an hour.
- **Clear an area.** Visit a nature stop and photograph everything within 50 m of it: 3–5 animals come out and roam there for 30 minutes.
- **Rescue animals.** Open the place and **press and hold** (symbolic, in the game only). Where an animal waits, a beam of light stands on the map:
  - **captive places:** zoos, aquariums and enclosures from OpenStreetMap;
  - **factory farms:** verified ones from the Animal Farming Atlas, freed from 250 m away, so you never have to enter private land;
  - **symbolic scenes:** a snare in the woods, a ghost net by the water, a livestock truck in town… They stand for places like that everywhere, **not for anything at that spot**, and say so. There are about three within 500 m of you, wherever you are, and they change every three hours;
  - **sanctuaries** (pink): one animal a day needs you.
- **Bear witness** at slaughterhouses, hunting stands, fish farms and farm sheds on the map. They're shown by what they are, never by a company's name.
- **Take care of them.** A rescued animal recovers while you walk (2, 5 or 10 km by rarity); a **meal** is as good as 500 m. Then wild animals go back to the wild; hens, pigs, cows, sheep and other **farm animals move to a sanctuary**. You can care for three at a time (more with foster slots).
- **Walk with a buddy.** Pick an animal from your collection. It walks beside you, and every kilometre adds to your bond: gifts, a sense for its kind, calmer encounters, a heart on the photos you take together.
- **Collect stamps** for every real place, and postmarks for every neighbourhood, village or town.
- **Walks:** a signpost every km with a small reward (every fifth one has a roll of film), weekly goals at 5 / 25 / 50 km, a calendar with no streak to lose, distance badges.
- **XP and levels:** every action gives XP; each level gives film and meals, every second one a lost roll, every fifth a foster place.

Real businesses, brands, buildings and monuments are left out on purpose: the game is about nature and animals. The one exception: fully vegan places keep their names, as friendly stops.

### What you see

The main view is almost text-free. Things you can tap are raised, with a hard bottom edge; everything else is a flat label. What every screen is for: [docs/UI.md](docs/UI.md).

| Where | What |
|---|---|
| Top-left | **Context**: season, with a time-of-day or weather badge. Tap it for what that means now, the shapes around you and whose map it is. |
| Top-right | A small **debug** button; next to it **Demo**, or how far off your position may be when that's a lot. |
| Bottom-left | **Profile**: your level in a ring of XP, and your buddy. Tabs: Me, Buddy, Walks. |
| Bottom-right | **Bag**: in a ring of pollen, with your film, a pink count when a patient is ready to go, and a little canister when there's a lost roll to open. Tabs: Collection, Items, Care, Stamps. |
| Bottom-centre | Only when something is in reach (100 m): what it is, and one action button. |

- **Three looks** for everything you can act on: its own colour (out of reach), gold with a bobbing chevron (ready), lavender or washed out (done).
- **Closing:** every card and full-screen view has the same round white X at the bottom centre. From a species' page it goes back to the collection, then to the map. Escape works too.
- **The world looks like outside:** snow and ice follow the real weather, not the calendar; rain and snow fall in 3D; nights are dark and blue.
- **What you see is what is there:** everything within 2,400 m is drawn as its own model, from about 600 m on in a simple low-res version, so there's something on the horizon in every direction.
- **You can get there:** nothing stands in water or on closed ground (military land, prisons, police stations, government buildings, railways, airfields, schools…). Water birds and fish wait on the bank.

---

## Running it

### On your computer

1. From the portfolio root (the folder above `GeoSpotter/`):
   ```bash
   python3 GeoSpotter/tools/serve.py
   ```
   It's `python3 -m http.server` with caching switched off, so edits show up on reload.
2. Open http://localhost:8000/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600 (Regent's Park, London).

### On a phone before deploying

- **Android:** run `tools/serve.py`, connect over USB, open `chrome://inspect` on the computer and enable **Port forwarding** `8000 → localhost:8000`. On the phone, open `http://localhost:8000/GeoSpotter/`.
- **iPhone:** iOS needs HTTPS for location. Run the tunnel below and open the printed `https://….trycloudflare.com` URL. It's public while it runs, so stop it afterwards.
  ```bash
  cloudflared tunnel --url http://localhost:8000
  ```

### Deploying

Commit and push `GeoSpotter/` **and** `data/geospotter-farms/` (the farms file); GitHub Pages serves them a minute or two later. Browsers may keep files for 10 minutes, so a phone can show the old version for a while (reload twice).

### Controls and URL parameters

| | Desktop | Phone |
|---|---|---|
| Walk (demo mode) | click the map, or WASD / arrow keys (Shift = run) | tap the map |
| Spin the camera | drag, Q / E | one-finger drag, two-finger twist |
| Zoom (tilt follows) | scroll wheel, trackpad pinch, + / − | pinch |
| Act on what's in reach | the bottom button, or click the object | the bottom button, or tap the object |
| Close | the X at the bottom centre, or Escape | the X at the bottom centre |
| Debug panel | `` ` `` key or the bug button | bug button |

`?sim=1` starts in demo mode, `?lat=…&lng=…` sets where, `?debug=1` opens the debug panel and exposes `window.geospotter` (see [docs/TESTING.md](docs/TESTING.md)).

---

## Testing steps

### A. On your computer (10 minutes)

Open the demo URL above. The debug panel's header should say **build 22**. A short **Waking up the wildlife…** card shows first, while the map around you loads.

1. **Who's that?** Animals further away than 100 m are dark shapes; plants and places keep their colours. Walk towards one: it shows itself when it's in reach, and stays that way when you walk back. **Debug → Objects & performance → Know animals** changes the distance.
   - **Real models everywhere:** scroll out and in: trees, animals and places stand all the way to the horizon, simpler from 600 m on. The same part of the panel shows how many of each (full, model, low-res), and the draw calls (110 to 150).
   - **Open land only:** look at the lake in Regent's Park or go to Hyde Park (`51.5057,-0.1650`): the water is empty, ducks stand on the banks. Wellington Barracks (`51.5003,-0.1370`) and Pentonville prison (`51.5450,-0.1160`) are empty too.
2. **Really local.** **Debug → Go to → What lives in: Lapland**, then **Japan**, **East Africa**, **Eastern Australia**: other animals and trees each time. **Bag → Collection → Region** lists them, with the place you're at on top; open the list to look at any other. **Debug → World → Season: winter** in Lapland: no robins, no coots, no cranes; ptarmigans and reindeer stay.
3. **Rescue places.** From the start position you should see a few light beams. Click one with a symbolic scene (a truck, a snare, a shop front…): the card says **Symbolic scene** and what that means. Click **Walk there**, press and hold the disc: a rescued animal's card follows.
   - **Farms:** **Go to → Umbria · two factory farms**. The farm can be freed from 250 m away.
   - **A captive place** (the zoo next to the park): the first one you free each day also gives a lost roll of film.
4. **Care.** **Bag → Care**: every patient has a ring and a button with a **meal** (free a scene first, they come from there): it fills the ring by 500 m. **Debug → Walks, buddy & care → +1 km walked** a few times: a pink count appears on the bag. A farm animal's button says **Rehome** (it moves to a sanctuary), a wild one's **Release**. **Bag → Collection → Region → Farm animals** fills up.
5. **Stops, and what you earn.** Click one and swipe across its disc: what you get flies in an arc to the bag and the profile, and a number there counts up. **Click something else while it flies:** it lands at once and your click counts. The dots on the card show how far you are with clearing the area; photograph everything around it and animals come out to roam.
6. **Photos.** Observe an animal: tap when the rings meet. The icon at the top left is the camera's mode; the first time it says what to do. Keep the heart green for **At ease**; come close too fast to see it turn. Try a miss (the picture blurs for a moment), a Moment, a Close-up and Good light (**Debug → World → Time of day: day** if it's dark outside). Study a plant: calm, and any tap is at least Clear. Closing works at any moment.
   - **The card after a photo** shows it on film, with the camera's settings on the edge, the animal's two types and one line. **Keep it** puts it in your collection.
   - **At night** (time of day: night) there's no flash and no sun icon, and the photo is lighter than what you saw through the viewfinder.
   - **Flowers:** `geospotter.bloom()` in the console opens them around you, as a full ring of pollen does after a photo (every seven photos or so).
   - **Every animal in its own colours:** a robin has a red breast, a blue tit is blue and yellow, a mallard has a green head; on the map, in the photo and in the collection.
   - Rare things on demand (console): `geospotter.forceLook({shiny: true})` or `forceLook({skin: 'ember'})` before observing; `geospotter.photoGame.session.calm = 1000` with the screen open forces a startle.
7. **The collection.** Open the **bag** (bottom right): it starts on **Collection**. With little in it yet, use **Debug → Tools → Add 60 test photos** first (**Reset collection** takes them out again, with your own).
   - **Your last photos** lie on one strip at the top: drag it sideways, click one to open it. A green heart = it didn't mind you.
   - **My film, Region, Here & now:** switch between them, pick a group or a role with the round buttons, open the list of regions with the round arrow. A role says what it does and whom it helps: click on to the next. Scroll: pictures develop as they come in, and light slides over the rarer films.
   - **A species:** tap a frame. Tap the looks on the film or swipe across the picture; tap its role to see who does the same; unfold **This photo**, **More about it** and **The two of you**. Step through the others with the arrows (or the arrow keys). The X or Escape goes back to where you were.
   - **Every look keeps its picture** (the bug of build 19): on a species with two or more looks, tap them one after the other: each time the frame on top shows the animal, never only a colour.
   - **Hold to the light** (on a species' page): tilt the frame with the mouse, turn it over with a click for the notes and your own photo on its back. Scroll for its other looks.
   - **Not met yet:** tap an undeveloped frame: no name, only where and when to look. A farm animal says where to rescue one.
   - Reload the page: your own photos are still there.
   - **The other tabs** (Items, Care, Stamps; and Me, Buddy, Walks behind the profile button): one thing large on top, few words. Is anything gone that you miss?
8. **Lost rolls of film.** On top of the collection lies **A lost roll of film** (for more: **Debug → Tools → Open 3 lost rolls**). Click **Open**, with the sound on.
   - Drag the pouches to choose where it was lost; **What can be on it?** shows the odds. Drag along the dotted line to tear it, or just click it.
   - **Pull the film up** (drag, or scroll). Every frame is a negative first, with a clue: keep holding to guess who it is, let go and it develops. **Show all** skips to the end.
   - **The light table:** click a frame to pick it up, move the mouse to tilt it, click to turn it over. Escape puts it back; once more closes the view.
   - The new frames are on top of **My film**. Open one: it says **Seen on film, not met yet**, and there's no buddy button.
   - Close one halfway: all five are in the collection anyway. Without rolls the card says how far the next one is.
   - **Keys:** arrows, Enter or Space, Escape.
9. **Weather and seasons.** **Debug → World**: temperature −5 °C (snow and ice), 3 °C (frost), weather rain, snow, fog or storm, time of day night. Observe something in each: the photo scene follows.
10. **Walking.** Pick a buddy (**Profile → Buddy**; tap its four discs to read what your bond brings), then **+1 km walked** five times: a signpost per km, hearts, and the weekly goal's card. The fifth signpost and the 5 km goal each give a roll of film. Hold Shift while walking for 20 s: the pill says what still counts.
11. **Performance.** Raise **Decoys** until the frame rate drops. **Save battery** draws 30 frames a second while nothing much moves.
12. **Everything that needs no browser** (macOS, one second; all lines should say **ok**):
    ```bash
    python3 GeoSpotter/tools/check.py
    ```
    After a deliberate change to a rule or the data, look at the differences it names, then run it with `--save` and commit the changed files with the rule. The golden outputs alone are also on
    http://localhost:8000/GeoSpotter/tools/golden.html: all **31** cases should say **pass**.
13. **The library to review:** http://localhost:8000/GeoSpotter/tools/species.html: pick a region on the map; every species that lives there, with its picture and all its texts. Tick what's right, write down what isn't, **Copy my notes**. Your ticks stay in that browser.
14. **Shapes and film:** http://localhost:8000/GeoSpotter/tools/models.html: every animal and plant from all sides, with its icon and the species that share it. http://localhost:8000/GeoSpotter/tools/film.html: all of them as frames of film; pick a group, a look and a finish.
15. **All pages at once:** with the game open, in the browser's console: `await geospotter.addSamplePhotos(60)`, then `await (await import('./tools/ui-check.js')).checkPages()`. After about a minute (keep the window in view) it answers `[]`: no picture
    missing, no text cut off or too small, no page that says too much, no button under another, and the map follows the light and the weather.

### B. On your phone (after deploying)

1. Open the portfolio → **Field tests** → **Play** → **Use my location**. Check the build number.
2. **The loading card:** how long does it stay on mobile data (7 s at most)? Does anything still pop in after it? **Debug → Log** has a line `[start] the world was ready after … s`.
3. **Is it smooth?** Walk a few hundred metres: things should grow into view quietly, never flicker, and the screen shouldn't hang. Then pan and zoom in a busy park: about 1,700 things are drawn now, most of them low-res. Note the FPS in the debug panel, and whether the phone gets hot. If it stutters: lower **Max drawn** or **Draw radius** and tell which value felt fine.
4. **Rescue places:** is there nearly always a beam in view? Do the symbolic scenes read as symbols, not as an accusation of the shop next to them? Is about three within 500 m right?
5. **Photos:** does the timing feel fair? Is a miss clear (a short blur)? Take ten in a row. Do you notice when an animal is at ease, and when it isn't? Is a wary one a challenge or a nuisance? Is a photo at night light enough on your screen?
   - **Who's that?** Do the dark shapes make you curious? Do you guess right? Should they show themselves sooner, or later?
   - **What you earn:** do you see where it goes? Tap the next animal while it flies: does anything hold you up? When flowers open: did you understand why?
   - **The collection:** your species from earlier builds should all be there, as frames of film (drawn the first time you see them), and your berries are meals now. Do you linger over the strip with your last photos? Does it scroll smoothly? Do the two types tell you something, or are they decoration? Close the app, open it a day later: are the pictures still there at once?
   - **Every screen:** what do you still have to read that you'd rather see? What do you miss?
   - **Really local?** Is what you meet what lives where you are? Who stands there that you'd never see on that walk, and who is missing? `tools/species.html` on the phone or the computer takes your notes.
6. **A real walk** of a kilometre: signpost, hearts, a patient recovering, stamps with the right neighbourhood names.
7. **A lost roll** (there's one in your bag): does the tear follow your finger? Is pulling the film smooth? Does the light move when you lean the phone (on an iPhone only if you allowed the compass at the start)? How do the sounds feel? Does it take too long, or is it over too soon? After a week: is a roll a find, or a wage?
8. **Home-screen app:** if there's still a coloured bar behind the clock, delete the icon, add it again, then **Debug → Log → Copy log** and paste it: its header says how iOS treats the bar.
9. **Can you get everywhere?** Tell where something stands in a place you can't or shouldn't go: the map data doesn't know every fence.
10. Anything odd: **Debug → Log → Copy log**. Movement feels off: **Debug → Tools → Export GPS log**.

---

## How the code is organised

By feature, with the same list for the app: [docs/FEATURES.md](docs/FEATURES.md). By folder:

```
GeoSpotter/
├── index.html               page shell, import map with pinned CDN versions, HUD, screens, overlays, stylesheets
├── css/                     one stylesheet per feature (order matters: shared ones first, see .claude/rules/screens.md)
├── js/
│   ├── main.js              boot and the frame loop
│   ├── config.js            ★ every tunable, grouped by feature (table of contents at the top)
│   ├── version.js           the build number
│   ├── core/                THE RULES: engine-agnostic (no DOM, map, three.js or network), ported 1:1 to Unity
│   │   ├── hash.js, geo.js, events.js            seeded maths, distances, a tiny event emitter
│   │   ├── position-filter.js                    GPS smoothing (Kalman)
│   │   ├── world.js, atmosphere.js, colour.js    season, climate, daylight; how that looks; mixing colours
│   │   ├── regions.js                            ★ which regions a place is in, and how close to home a species is there
│   │   ├── tile-math.js, tile-biomes.js          what a map tile says about the ground: biome, closed, places
│   │   ├── map-classes.js                        ★ what the map's features mean: which are places, which biome
│   │   ├── spawns.js, scenes.js, farms.js        ★ seeded wildlife, symbolic rescue scenes, verified farms
│   │   ├── places.js, place-cells.js, areas.js   one place from several sources; what to ask for, in what order; neighbourhoods
│   │   ├── game-state.js, open-land.js           who's in reach; ★ where things may stand: never in water or on closed ground
│   │   ├── render-set.js                         what to draw, in how much detail; which places get a beam
│   │   ├── photo.js, photo-session.js, skins.js  the photo game: rules, one encounter, looks and shinies
│   │   ├── exposure.js                           what the camera was set to: lens, opening, time
│   │   ├── groups.js, inventory.js, progress.js  groups of life, the bag, XP and levels
│   │   ├── collection.js, field-guide.js         ★ what you met and saw, in which looks; how the collection is laid out
│   │   ├── rolls.js                              ★ lost rolls of film: what's on one, and which film a frame is on
│   │   ├── size.js, passport.js                  how big and heavy each one is; stamps
│   │   ├── clearing.js, bloom.js, rescue.js      cleared areas and roamers, flowers for your pollen, who waits where
│   │   ├── distance.js, movement.js, buddy.js    ★ what counts as walked; markers, goals, care, bonds
│   │   └── old-saves.js                          brings saves from before builds 15, 17 and 21 up to date
│   ├── services/            THE OUTSIDE WORLD
│   │   ├── gps-provider.js, sim-provider.js      real location and compass; demo walking
│   │   ├── poi-service.js, poi-sources.js        OpenStreetMap (Overpass) and Wikipedia, cached per grid cell
│   │   ├── farms.js, weather.js                  the farms file; Open-Meteo
│   │   ├── vector-tiles.js, biome-map.js, area-names.js   the map's tiles at a fixed zoom: ground, places, neighbourhoods
│   │   ├── spawn-service.js, pace.js             what lives around you, a little at a time; big jobs in small pieces
│   │   ├── photo-store.js                        your pictures (IndexedDB)
│   │   └── http.js, storage.js, console-log.js   fetching with a time limit; localStorage; the copyable log
│   ├── app/                 THE GLUE: one module per feature
│   │   ├── app.js, saves.js                      creates everything once, shared state; what's kept on the device
│   │   ├── location.js, map.js, environment.js   where you are; the map; season, light and weather
│   │   ├── places.js, rescue-places.js           everything on the map you can walk up to
│   │   ├── hud.js, actions.js, stops.js, photo.js   what's in reach; the button; claiming; photographing
│   │   ├── pages.js, album.js                    opening the menus; the collection's pictures, made again if needed
│   │   ├── rolls.js                              opening a lost roll, holding a frame to the light
│   │   ├── clearing.js, bloom.js, care.js, buddy.js, walking.js, stamps.js
│   │   ├── rewards.js, feedback-queue.js         what you earn and where it flies; cards wait for a quiet moment
│   │   └── debug-hooks.js, decoys.js, sample-photos.js   the debug panel's knobs; test objects and photos
│   ├── render/              DRAWING: the map and 3D
│   │   ├── map-view.js, map-style.js             camera and gestures; the map's layers and their colours
│   │   ├── three-layer.js                        the 3D scene inside MapLibre
│   │   ├── model-kit.js, model.js, many.js, toon.js   models from data: one close by, many far away; the cel look
│   │   ├── map-objects.js, companions.js, player-marker.js, blooms.js, decals.js, weather-fx.js
│   │   ├── photo/                                the photo scene: viewfinder, sky, ground, landscape, water, scenery…
│   │   └── film/                                 frames of film: portrait, backdrop, finishes; the strip, its canister, the pouches
│   ├── ui/                  DRAWING: the DOM
│   │   ├── menus.js, tabs/, film.js              the full-screen menus: collection, species, care…; strips of film
│   │   ├── page.js                               draws a page, and again without a blink; its pictures, those you look at first
│   │   ├── screens.js, hud.js, context-popover.js, place-card.js, moment.js
│   │   ├── flight.js, types.js                   what you earned, on its way; the chips of a species' two types
│   │   ├── photo/                                the photo game's screen: gestures, overlay, tips, reveal card
│   │   ├── rolls/, sound.js                      opening a lost roll of film; its sounds, made in code
│   │   ├── debug/                                the debug panel (template + behaviour)
│   │   └── close-dock.js, motion.js, format.js, device.js, status-bar.js   small shared pieces
│   └── data/                shared with the app
│       ├── regions.js       ★ the 60 regions a species can be at home in, from Lapland to Komodo, as outlines
│       ├── catalog.js       ★ what the fields of a species mean, and all 739 joined from:
│       ├── species/         ★ a file per part of the world: where, when, how rare, its colours, a fact; and …-info.js with the rest
│       ├── types.js         ★ what a species does for nature, and how to photograph it: the words, colours and icons
│       ├── species-info.js  what the collection tells about them, joined: size, weight, food, family, status…
│       ├── models.js        ★ every 3D model as data: 20 places, signposts, you, and the 128 animals and plants of:
│       ├── shapes/          ★ birds, mammals, small ones, plants; kit.js has the parts they share
│       ├── atmosphere.js    ★ how the world looks by season, weather and time of day
│       ├── film.js          how a frame of film looks: backdrops, poses, the studio, the finishes
│       ├── icons.js         our own icons as paths, and those from icon sets
│       └── world-labels.js, credits.js           words for season, weather and region; the data credits
├── assets/icons/            app icons and icon licences
├── docs/                    see the table at the top
├── tools/
│   ├── serve.py             local server without caching
│   ├── check.py (check.js, content.js)   everything that can be checked without a browser; writes docs/CONTENT.md
│   ├── golden.js, golden-tables.js, golden-stories.js, golden-tile.js, golden/   ★ the rules' expected outputs, shared with the app
│   ├── golden.html          the same in a browser
│   ├── mutate.py            which changes to a rule would nobody notice?
│   ├── ui-check.js          goes through every page of the menus, in the browser: pictures, words, layout
│   ├── models.html          every shape, from all sides
│   ├── species.html         ★ every species with its picture and texts, by region: to check, with notes (species.js)
│   └── film.html            every species on film, by group, look and finish
├── AGENTS.md                for AI agents: what every change needs
└── .claude/                 rules/: the rules and traps per subject; launch.json: the preview server
```

Outside this folder: `../data/geospotter-farms/farms.json` (the verified farms) and the script that makes it, `../tools/build_geospotter_farms.py`.

**The layering rule:** `core/` holds the rules, `services/` talks to the outside world, `render/` and `ui/` only draw, `app/` decides what happens and when. AGENTS.md has a checklist for adding a feature.

## How it works

### The living world (no server)

- **Wildlife** (`core/spawns.js`): the world is cut into ~35 m cells with one fixed spawn point each, hashed from a **world seed**. A point spawns with a chance set by the real **biome** under it (never inside buildings, zoos or closed ground; water life stands on the bank), more often near a stop. Every 30 minutes, staggered, it re-rolls *which* species is there, from the catalogue entries that fit the region, biome, season and time of day, weighted by rarity. Biomes and stops come from the OpenFreeMap tiles at a fixed zoom, so everyone gets the same answer. Which species can come up follows from the **regions** the place is in (`core/regions.js`): the nearer its home, the more often.
- **In chunks:** the wildlife is made in blocks of 280 m, nearest first, a few milliseconds per frame, and kept while you're near. So walking only adds what comes into view.
- **Symbolic scenes** (`core/scenes.js`) work the same way, with 500 m cells and three-hour slots. The land decides what fits: a snare in a forest, a ghost net on a shore, a truck or a fur shop in town.
- **Farms** (`core/farms.js`): 18,294 verified sites in one file (about 100 KB over the wire): a position and a type each, no names.
- Same seed + catalogue version + map data + clock = the same world.
- **Open land** (`core/open-land.js`, `OPEN_LAND`): a place whose point lies in water moves to the nearest bank; one on closed ground isn't shown, except vegan places, farms, captive places and sanctuaries. What's closed comes from the same map tiles, so it's only as complete as OpenStreetMap: a police station or ministry is usually just a point there, so a circle around it is kept free.

### Rescue and care

Which animal waits at a place is seeded by the place's id, so it's the same for everyone: a pig at a pig farm, a hen in an egg shed, a wild animal in a snare. It joins your care (three slots, plus foster slots from levels and the 25 km goal), recovers with your distance, and then leaves for the wild or a sanctuary. With eight patients your care is full: a sanctuary takes the next one in and you get a little extra XP.

### Drawing a lot of real things

`core/render-set.js` picks what to draw and how: the nearest things and everything in reach as a full model with moving parts, everything else within 600 m as a lighter one-piece copy, and the rest up to 2,400 m in a low-res version without marks on the ground. All copies of one model are one draw call and move on the GPU, so around 2,000 things cost 110 to 140 draw calls and hardly any work per frame. Within 600 m every species has a model painted in its own colours (`coat` in the catalogue); on the horizon the plain shape in its main colour will do, so there it's one draw call per shape. Ground marks (shadows, rings) and light beams are one draw call each. While nothing much moves, the game draws 30 frames a second instead of 60.

| Regent's Park, on a fast Mac at phone size (zoomed in → out) | Build 14 | Build 15 | Build 16 | Build 18* |
|---|---|---|---|---|
| Real models around you | 110 (+ 312 pins) | 696 (+ 5 pins) | 224 + 1,526 low-res | 288 + 1,733 low-res |
| Draw calls | 139 → 852 | 51 → 52 | 62 → 67 | 138 → 140 |
| CPU per frame | up to 2.4 ms | 0.3 ms | 0.3 ms | 0.3 → 0.4 ms |
| Whole frame with GPU | 2.3 → 4.5 ms | 1.6 → 2.4 ms | 2.8 → 3.0 ms | – |
| Slowest frame while walking | – | 90 ms** | 6 ms | – |

*On a summer's day, when more plants are out: build 16 had 85 draw calls and 255,000 triangles there, build 18 has 420,000. **With build 16's circle, before the chunks.

Build 20 against build 19, at the same spot and moment: 2.00 → 1.91 ms per frame, 115 → 110 draw calls, and the longest step after a jump to another part of town 30 → 7 ms.

Build 21 costs about the same per thing: 10 whole animals, 274 models and 1,906 far ones in 146 draw calls and 0.78 ms (build 20, fewer things: 1,474 in 134 calls and 0.73 ms).

Not measured on a phone yet.

### The photo

The screen (`ui/photo/`) draws what one encounter (`core/photo-session.js`) says and passes in what the player does. The scene (`render/photo/`) is a small diorama of the animal's biome around its own 3D model: sky with the real sun, ground, hills or a town edge, water, trees and flowers by season, rain or snow. Everything is made once and only repainted per opening. There's no AI: what you find is decided by the spawn, never by recognising a photo.

### The collection

`core/collection.js` keeps one record per species and, for each of its six looks, the best photo with everything about it. `core/field-guide.js` decides which species a view lists, in what order, and how far you are. Every encounter's size is seeded (`core/size.js`): the average of three rolls between the smallest and the largest a grown one gets, so most are average and a giant is rare.

The pictures themselves (your photo and its frame on film, each small and large) are in IndexedDB. The save remembers how each photo was taken: the side you stood on, the zoom, the light, the scene's seed. So when a picture is missing, or the animal has got another shape since, `app/album.js` makes it again while you look at it: a photo with the photo game's camera, a frame in the darkroom. That also gives animals you only had in care a portrait.

What a species' page tells comes from `js/data/species-info.js`: no network, the same in both apps.

### Film, and lost rolls

**A frame is drawn, never stored as a design:** the animal and its look, a biome, a time of day, a finish and a seed are enough to make it again on any device (`render/film/`). The animal is the game's own 3D model, lit like a portrait. Sky, land and plants are layers behind and in front of it that slide apart when you tilt it, and one shader does the five finishes. The collection shows flat pictures of frames; only the one you hold is live.

**What's on a roll** (`core/rolls.js`) follows from your player seed, how many you opened before, the place you choose and what you know already: five different species, something new as long as there is, and what doesn't live near you four times as often. It's decided, paid for and in your collection the moment the pouch is torn, so closing halfway loses nothing. The odds on screen are counted with that same rule.

### Movement rewards

`core/distance.js` decides which movement counts, `core/movement.js` what it gives. Only distance with the game open counts (a browser can't do more). Walking and running count fully, biking half, anything faster nothing. The native phase (HealthKit / Health Connect) is in docs/MOVEMENT-REWARDS.md and docs/UNITY.md.

### Places and their sources

| Source | What | Speed | Notes |
|---|---|---|---|
| **OpenStreetMap via Overpass** | the nature and animal places of `MAP_CLASSES` | 5–60 s, sometimes down | two public servers that welcome apps; the main one (overpass-api.de) is left out because its policy discourages apps |
| **OpenStreetMap via map tiles** | the `poi` layer of the tiles the map loads anyway | instant | fewer details |
| **Wikipedia GeoSearch** | articles whose title is a park, wood, lake or animal place itself, never a building with that in its name | < 1 s | fills in while Overpass is slow |
| **Animal Farming Atlas** | verified factory farms | one small file | never a model's guess, no names |
| **Symbolic scenes** | seeded, from the world seed and the biome | instant | not real places |

The same place from two sources becomes one (`core/places.js`). To change which features of the map count, and as what, edit `MAP_CLASSES` in `js/config.js`: the question to Overpass, the map's own tiles, Wikipedia's titles and the biomes all follow from
it (`core/map-classes.js`), and places kept from before are asked for again by themselves.

### Saves

Everything is in `localStorage` on the device (`geospotter:v1:*`), without accounts: `progress` (XP, visits, rescues), `inventory`, `collection` (species, looks, frames from rolls, and what it takes to make each picture again), `passport` (stamps), `movement` (distance, goals, buddy, care), `player` (this device's seed for shinies), `settings` (debug panel, sound), `saves` (their version), `lastpos` (rounded to ~10 m), `weather` and cached map areas. The pictures are in IndexedDB (`geospotter`); without them the game takes them again.

---

## Configuration

Everything lives in [js/config.js](js/config.js):

| Section | What |
|---|---|
| `MAP`, `CAMERA`, `TERRAIN`, `RENDER`, `PLAYER`, `COLORS` | zoom range and tilt curve, sensitivity, relief, level of detail and frame rate, colours |
| `GEO`, `SIM` | GPS filter; demo mode and test spots |
| `PROXIMITY`, `POI_KINDS`, `POI`, `GAME` | reach; every kind of place (XP, drops, colour, model, texts, who waits there); loading and drawing distances; cooldown |
| `MAP_CLASSES`, `AREAS` | what the map's features mean: places, biomes, closed ground; which names count as a neighbourhood |
| `OPEN_LAND`, `LOADING` | which ground is closed and how far around it; how long the loading card may stay |
| `SCENES`, `FARMS` | symbolic scenes (density, how often they change, what fits where); farm types and their animals |
| `BIOMES`, `WORLD`, `WEATHER`, `GROUPS`, `RARITY`, `SPAWNS`, `SKINS`, `SIZES` | labels, snow and frost temperatures, how often the weather is asked, groups of life, spawn density and rarity, looks, size classes |
| `SNAP`, `FILM` | the photo game: shots, bonuses, nerves, how each kind likes to be approached, the camera's settings; how many photos on the strip |
| `ITEMS`, `LEVEL_GIFTS`, `CLEAR`, `BLOOM` | the bag, what a level gives, clearing areas, flowers for your pollen |
| `MOVEMENT` | speed bands, markers, goals, badges, buddy, care |
| `ROLLS` | lost rolls of film: the places, how often a species comes up, the finishes |

To add a species, append to the file of its part of the world in [js/data/species/](js/data/species/) (the header of [js/data/catalog.js](js/data/catalog.js) explains the fields; ids are permanent) and to the `-info.js` file next to it. It uses one of the 128 shapes in [js/data/shapes/](js/data/shapes/) (see them all in `tools/models.html`), painted in its own colours when you give it a `coat`. Look at it in `tools/species.html`. A new shape needs an icon with the same name in `js/data/icons.js`. Then `python3 tools/check.py --save`: it says what doesn't fit yet, and writes the golden outputs and docs/CONTENT.md.

Colours of the map, the sky and the light are in [js/data/atmosphere.js](js/data/atmosphere.js), those of film in [js/data/film.js](js/data/film.js).

## API keys on a static site

None are needed. If you add a keyed provider later: treat any key in the page as **public**, only use providers that let you **restrict a key by HTTP referrer** (`https://jeroencoessens.github.io/*`), and set a usage cap. Secret keys need a backend.

## Attribution

There's no (i) button on the map. The credits (`js/data/credits.js`) are on the intro screen and at the bottom of the "where and when" popover, which the OSM attribution guideline allows. Map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles, terrain © Mapterhorn, places from OpenStreetMap and Wikipedia (CC BY-SA), farms from the Animal Farming Atlas, weather from Open-Meteo (CC BY 4.0), conservation status after the IUCN Red List. Icons are from Lucide (ISC) and Tabler (MIT), plus our own; licences in `assets/icons/LICENSES.md`.

## Known limitations

- **Phone feel is untested by the agents:** everything was checked in a desktop browser at phone size with simulated input.
- **Movement** only counts with the game open and the screen on. Demo walking counts too (handy for testing, easy to farm).
- **Real farms are rare for most players:** the verified list is dense in some countries and empty in others (about 100 within 30 km in parts of Iowa, none near most European cities). Symbolic scenes do the everyday work.
- **Catalogue:** 739 species, drafted offline with AI: where they live, their types, facts and sizes still need a person's check (`tools/species.html`). Far islands, poles and deserts have fewer than 100 to find. Regions are rough outlines: near a border you may meet the neighbours.
- **Closed ground** is only as complete as OpenStreetMap: private land, building sites and fences that aren't mapped can still have things on them.
- **Data:** the wider circle needs up to 26 map tiles around you (it was 12); they're kept by the browser, so a second visit loads much less.
- **Biomes:** unmapped land and private gardens count as town.
- **Overpass:** public servers are slow or down at times; a big park is one *place* point (wildlife spawns all over it).
- **The letters on film** are in the narrow font the phone happens to have, so they differ a little per phone.
- **Economy:** the numbers are counted, not played: there may be more film and meals than anybody needs ([docs/GAME-STATE.md](docs/GAME-STATE.md#2-the-economy)).
- **The two types** of every species are drafts, like the facts.

What comes next, and what's still to decide: [docs/PROJECT.md](docs/PROJECT.md#7-the-plan).
