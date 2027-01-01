# GeoSpotter: project memory for agents

What isn't obvious from the code: the decisions, the rules and where the traps are. This file is loaded in every session, so it holds only what every change needs. The rest is in [.claude/rules/](.claude/rules/), next to the code it's about: see [Before you change…](#before-you-change).

**Keep both up to date** in the same change when you alter behaviour, fix a non-obvious bug or learn something about an outside service. **Write what's true now,** never what it was before or how it came about: that's for docs/HISTORY.md (what changed) and docs/DECISIONS.md (why). The same goes for comments in the code: only what the code can't say itself. *(owner)* behind a rule means they decided it: don't undo it without asking.

| Where | What |
|---|---|
| [docs/PROJECT.md](docs/PROJECT.md) | **the whole project:** vision, both apps, how the work goes, the plan, the owner's open decisions, words we use |
| [docs/FEATURES.md](docs/FEATURES.md) | **the game part by part: what it does, where its code is in both apps, how to add to it; what still differs** |
| [docs/CONTENT.md](docs/CONTENT.md) | every species, shape, place, item and reward (written from the data: don't edit it) |
| [README.md](README.md) · [docs/TESTING.md](docs/TESTING.md) | running and testing it, for a person · for an agent: commands, debug helpers, what looks like a bug and isn't |
| [docs/UI.md](docs/UI.md) | the style, and every screen: its one job, its budget of words, the rules for a new one |
| [docs/GAME-STATE.md](docs/GAME-STATE.md) | the economy, what may go wrong, how to find out with players |
| [docs/DECISIONS.md](docs/DECISIONS.md) · [docs/IDEAS.md](docs/IDEAS.md) | why it is like this, and what was turned down · what was worked out and isn't built |
| [docs/UNITY.md](docs/UNITY.md) | how web and app stay the same, what only an app can do |
| [docs/PAIRS.md](docs/PAIRS.md) | the 82 pairs: what was checked of each, and its source |
| [docs/HISTORY.md](docs/HISTORY.md) | what changed in each build |

## What it is

A browser location game (Pokémon GO meets a field guide) with a **pro-animal, nature-first theme**: a tilted, stylised 3D map around your GPS position, coloured by the real biome, season, climate, daylight and weather.

- **Photograph wildlife that really lives where you are** (739 species in 60 regions; seeded, the same for everyone), and fill the **collection**: your best photo of every look of every species, as film. **The best photo is the one the animal didn't mind.** You never feed, bait, call, catch or touch a wild animal.
- **Find pairs** of species that belong together, **look out for** a species, and let **a wild corner** grow for your pollen.
- **Open lost rolls of film** (found on walks): five species from another part of the world. You've *seen* those, not *met* them.
- **Visit stops** for film: parks, forests, water, wild places, sanctuaries, vegan food, drinking water, and **film boxes** of our own wherever the map has none. **Pollen** (a photo of a plant gives the most) buys more film and meals.
- **Rescue animals** at zoos and other captive places, factory farms, symbolic scenes and sanctuaries. They recover while you walk; then wild animals go back to the wild and farm animals to a sanctuary.
- **Walk:** a buddy from your collection, a signpost every km, weekly goals, a calendar, badges, stamps per place and area.

It lives in the owner's portfolio repository as `GeoSpotter/`, hosted on GitHub Pages (https://jeroencoessens.github.io/portfolio/GeoSpotter/, case-sensitive) and linked from the portfolio's **Extra projects** section (`../index.html`, `../styles.css`, `../images/geospotter.jpg`).

## Working agreements (from the owner)

- **The owner commits and deploys.** Don't commit or push unless asked. End each change with clear testing steps (computer and phone) and say what you could not verify (usually: a real phone).
- **Build number:** every pass the owner commits gets the next `BUILD.number` in `js/version.js` and an entry with the same number in docs/HISTORY.md. Tell the owner which build a pass is. When the direction, the structure or the plan changes, so does docs/PROJECT.md.
- Ask when the direction is unclear; otherwise state assumptions and continue.
- **No more code than it takes:** before you write something, look whether it's there; take out what nothing uses. **No quick fixes left for later:** do it properly, or say what's open under [Open threads](#open-threads).
- **Constraints:** no build step (plain ES modules, CDN versions pinned in the import map: MapLibre GL JS 6.18.0, three.js r187, @mapbox/vector-tile 2.0.4, pbf 4.0.1); no backend, no secrets (a future key must be referrer-restricted and treated as public).
- **This repository is public.** Nothing private goes in it, documents and rule files included; `../data/README.md` says what data may.
- **No runtime AI** (cost, setup, inconsistent art): curated lists plus context plus the seed. AI is fine *offline* to draft catalogue entries that a human checks.
- **No real businesses, brands, buildings or monuments in the game**, with one exception: **fully vegan places stay, with their names**: `diet:vegan=only`, never `yes`, no organic shops. Kinds of business (fast food, fur, pet trade…) exist only as **symbolic scenes**, which never claim anything about the spot they stand on. Real places that do harm to animals: only captive places, slaughterhouses, hunting stands and farm sheds from OpenStreetMap, and *verified* factory farms. Except for the captive ones they're shown by **what they are, never by a company's name** (`placeName`); no butcher shops. An article on Wikipedia counts only when its title *is* the place (`MAP_CLASSES.TITLES`).
- **Verify external APIs against current docs** and mark anything unverified. Check a provider's usage policy first.

## Two apps, one set of rules

This web version is the **reference**; the **Unity app** (repository `geospotter_unity`) follows it. A rule or design direction changes here first: the number in `js/config/`, the rule in `js/core/` with its golden answer, and the rule file that describes it. Then `Tools/sync-web.sh` in the Unity project copies the config, everything in `js/data/`, the golden outputs and the farms file, and the C# port has to match the golden outputs. Native-only things (HealthKit, notifications) stay in the app. **The web is at build 31, the app at 29.** What differs is in docs/FEATURES.md; how a build gets there in docs/UNITY.md.

- **Only drawing and the network are written twice.** A colour, a word, a number, a shape, a query, "which of these is a park": data in `js/data/` or `js/config/`, or a rule in `core/`. Never in `render/`, `ui/` or `services/`, where the app would need its own copy.
- **Golden outputs** (`tools/golden/<part>.json`) are the contract. The questions are in `<part>.js` next to it: a row for a rule, a step in a story for an object that lives through things. The app asks the same questions by the same names, so a new one needs no C# there.
- **`js/data/`** has only constants, besides small helpers that run at export: the content of the game (species, shapes, regions, how it all looks) and its words.

## Architecture

```
GpsProvider/SimProvider ─fix─► PositionFilter ─► GameState ─events─► map objects (3D), HUD
  places: Overpass → Wikipedia · map tiles: poi layer, film boxes along the ways · verified farms ─► mergePlaces ─► onOpenLand ─┬─► GameState
                                                                          symbolic scenes, wildlife ─┘
  world.js context (season, daylight, zone, regions) + weather ─┐   (─► core/world/atmosphere.js: how it looks)
  BiomeMap (decoded z14 tiles: biome, ground, places) ─► SpawnService ─► core/wildlife/spawns.js, core/places/scenes.js (seeded) ─┘
  how shy (core/wildlife/shyness.js) ─► photo game (core/photo/photo-session.js) ─► Collection (+ app/collection/album.js: its pictures) ─► field guide ─► collection and species pages
  distance walked, a level, a captive place, a pair ─► a lost roll ─► core/film/rolls.js ─► Collection (seen, not met) ─► ui/film/ plays it
  photos, stops ─► pollen ─┬─► the shop (core/progress/inventory.js): film, meals
                           └─► core/wildlife/corner.js ─► a wild corner: flowers, and animals that walk in
  what you met ─► core/collection/pairs.js ─► half a pair ─► core/collection/lookout.js ─► lit up on the map, first in a corner
  whatever you earn ─► yours at once ─► ui/progress/flight.js shows where it goes
  claims + photos ─► Passport ◄─ AreaNames (tile labels)
  distance walked ─► core/walking/distance.js ─► Movement ─► markers, goals, buddy, care ─► moment cards
```

**A folder for each layer, in it one for each part of the game** (base, world, map, wildlife, places, photo, care, walking, film, progress, collection, models, screens, debug: docs/FEATURES.md). The same names in both apps. So a feature is what's in the folders with its name, and a new file goes in one of them. `tools/check.py` guards all of this, and reports what nothing uses:

| Layer | What goes there | Must not |
|---|---|---|
| `js/config/`, `js/data/` | the numbers you can turn · the content, colours and words | do anything |
| `js/core/` | **every** game rule: pure classes and functions, events, `{load, save}` adapters; clocks (`now`) and luck (`rand`) are parameters. Ports 1:1 to C# | touch the DOM, MapLibre, three.js or the network; read the clock or `Math.random` without a parameter to override it; use a part that comes after its own |
| `js/services/` | the outside world: GPS, places, tiles, farms, weather, storage, the console log. Every fetch goes through `http.js` (time limit) | hold game rules, or read the config (what they need comes in through the constructor) |
| `js/render/`, `js/ui/` | drawing: the map and 3D scenes; the DOM. Data in, taps out through handlers | decide rules or call app/ modules |
| `js/app/` | the glue: what happens when | draw |

- `main.js` = boot and the frame loop. Each file starts with what it does.
- **`app/app.js`** creates every service and screen once and holds the shared state (`app`, `world`, `view`, `sources`). **No two modules need each other,** also not in a circle: who has news emits an event, and the map (`app/map/`), the HUD and the menus (`app/screens/`) listen. A feature never tells them what to draw.

**Adding a feature,** or only content: docs/FEATURES.md says where, for each part. Then `tools/check.py --save`, the rule file, docs/HISTORY.md, README testing steps, DECISIONS for the reasons, and the app (docs/UNITY.md).

## Before you change…

Claude Code loads these by itself when a file they're about is opened. With any other tool, read the one you need first.

| …this | read | which has |
|---|---|---|
| places, stops, rescue, scenes, farms, wildlife, the seed, map data, an outside service | [world.md](.claude/rules/world.md) | reach, open land, rescue, the seeded world and its salts, what the tiles know, each provider's limits |
| a species, its facts, types, colours, a shape, an icon | [species.md](.claude/rules/species.md) | the catalogue's rules, the closed list of shapes, how to look at one |
| the photo game | [photo-game.md](.claude/rules/photo-game.md) | the ring and its colour, the circle you draw, the two wheels, scents, nerves, bonuses, pay, the scene |
| film, lost rolls, the collection, pairs, looking out for a species, a page with pictures | [film-and-collection.md](.claude/rules/film-and-collection.md) | what's on a roll, seen or met, one photo per look, what a pair is and pays, how film is drawn |
| what you carry, animals in care, a wild corner, walking, levels, rewards, saves | [progress.md](.claude/rules/progress.md) | what each thing is for and where it comes from, distance, goals, buddy, how old saves are brought up to date |
| the map, the camera, 3D drawing, loading | [map.md](.claude/rules/map.md) | what's drawn at which distance, MapLibre and three.js traps, smooth loading |
| a screen, a style | [screens.md](.claude/rules/screens.md) | the HUD's rules, one close button, iOS and browser traps |

## What no change may break

- **The same world for everyone:** the same seed, catalogue, map data and clock give the same spawns, scenes and patients on every device. No `Math.random()` in the seeded files.
- **Respect is the message:** nothing to feed, bait, call or startle a wild animal with (a wild corner is a good place that grows, not a lure), no gore, and nothing that pays more for coming closer than the animal likes.
- **Nothing stands in water or on closed ground**, symbolic scenes always say they are one, and only verified farms are shown.
- **The animal first, then one good fact about it, then what's next** (owner; docs/UI.md, "What comes first"). The fact is large and short. Everything else there is to read is under a tab; no quiz, no pop-up, and reading pays nothing.
- **Nothing for money, nothing that expires, no streaks.** The shop takes pollen only, and never sells lost rolls (owner).
- **One use for each thing you carry, and pollen buys the others; one job for each screen, as little text as possible on the map.** A new one replaces one of these, or it's one too many. Nobody should run out of film, or keep finding what they can't use: `tools/economy.js` counts it.
- **Playable everywhere** (owner): a stop and an animal within a few minutes' walk, in the middle of a city and in a village alike. That never hangs on a public server.
- **One style** (docs/UI.md): toys. What you press is thick and round, in the calm colours of a walk: every page has its own, one gold button for what you can do now; the rest folded up. Its colours, sizes and pieces are in two files, for both apps.
- **Upright, on phones and tablets** (owner): 320 to 820 wide. Desktop has to be playable, no more.
- **Smooth, never harsh:** never the whole circle in one frame, never replace what didn't change; nothing you earned holds you up.
- **What's saved keeps working:** a change to a save comes with the step that brings old ones up to date, in both apps.

## Testing

After every change: `python3 GeoSpotter/tools/check.py` (two seconds, no browser). A deliberate change to a rule or the data: read the differences it names, then `--save`, and say so in the history.
After touching a page or film, also the page check in the browser. How to open the game, drive it from a script and read what you see: [docs/TESTING.md](docs/TESTING.md).

## Open threads

- **On a phone, not judged yet:** the map after dark on a dimmed screen, which pictograms you have to guess, the wheels under a thumb, the sky in a photo, whether half a pair makes you go and look, what a wild corner is worth, whether film boxes are too many or too few, whether *Surer now!* takes the sting out of a miss, and the economy: do you ever need the shop? Also: how a species in 3D turns under a finger, the frame rate and battery on a long walk, every screen in the sun, whether iOS keeps the collection's pictures, the light on film when you lean the phone, the sounds. The app has never been on a real phone.
- **Species and pairs are drafts,** made with an AI: where all 739 live, their facts, types and pictures, and why the 82 pairs are one. A person has to check them in `tools/species.html` (a tick or a note each, one button copies the notes); the notes come back to you.
- **At night almost half of the animals you meet are one species** (docs/GAME-STATE.md), and outside Europe there are few pairs: both need more content, not another rule.
- **100 m reach:** is everything always "in reach"?
- **Symbolic scenes:** are they understood as symbols, and is 3 within 500 m right?
- **Lost rolls:** a find or a wage? They have something new for more than a year.
- **Closed ground** is as complete as OpenStreetMap; unmapped land counts as town. Big parks are one *place* point (wildlife covers the area).
- **The iOS status bar** ([screens.md](.claude/rules/screens.md)) and **Overpass reliability**.
- **A narrow font of our own** for the words on film: one has to be downloaded for both apps, which the owner decides.
- **Is it local enough?** Regions are rough outlines, and rarity is one number for the whole world.
