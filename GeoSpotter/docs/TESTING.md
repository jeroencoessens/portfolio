# Testing the web version (for agents)

What to run, how to drive the game from a script, and what misleads you on the way. The steps for a person are in the [README](../README.md#testing-steps);
what must always pass is in [PROJECT.md](PROJECT.md#what-must-always-pass).

## After every change

- **`python3 GeoSpotter/tools/check.py`** (two seconds; macOS's own JavaScriptCore, no Node needed): imports, layers and parts, circles, names nobody made, what nothing uses, whether species, models, icons, places, words and colours fit
  together, whether the app can make every piece of `css/pieces.css`, the golden outputs, docs/CONTENT.md, links, and whether docs/FEATURES.md has every part and names only files that exist. A deliberate change: read the differences it names, then `--save`, mention it in the history,
  sync the app. The golden outputs alone: `/GeoSpotter/tools/golden.html` (`window.goldenSummary`).
- **After touching a page, its CSS, or how film is drawn:** `await addSamplePhotos(60)`, then `await (await import('./tools/ui-check.js')).checkPages()` in the game: it opens every page, every tab,
  every look and a species in 3D (half a minute; the window has to be in view, and the map there), `[]` = all well. It also counts words (`MOST_WORDS`) and gold buttons, tries every filter, swipes, opens a place of every kind, puts every name on the map's sign, measures whether you can tell each word and pictogram
  from what's behind it, and looks at the map's colours. Also at 320 × 568, 360 × 640 (many Androids) and 820 × 1180 (a tablet). Add a few rolls and `rescue('sanctuary')` first for more to look at. Changed that script? Put a mistake in on purpose and see whether it says so.
- **After touching the style:** [`tools/style.html`](../tools/style.html) shows every piece in every crayon; `check.py --save` writes `css/theme.css`, and says it when a word can't be read on its colour.
- **Is a rule guarded?** `python3 GeoSpotter/tools/mutate.py photo` changes the rules in `js/core/photo/` one bit at a time and lists what no golden answer notices. It keeps the computer busy for minutes: one part at a time.
- **After changing what you can earn or what it costs:** `jsc -m tools/economy.js` (below where `jsc` is) plays twelve weeks for six kinds of players; `-- regular` says where everything comes from. What it says goes in [GAME-STATE.md](GAME-STATE.md#2-the-economy).

## Opening the game

- Start `portfolio-static` (`.claude/launch.json`, port 8123) and open
  `http://127.0.0.1:8123/GeoSpotter/?sim=1&debug=1&lat=51.5313&lng=-0.1600`. `?debug=1` exposes `window.geospotter`:
  `CONFIG, app, game, progress, poiService, filter, spawnService, collection, inventory, movement, passport, world, photoGame, playerSeed, map,
  layer` and the helpers `act(), select(id), openPlace(id), checkClears(), zoneStatus(stop), teleport(lat, lng), walk(m, {favourite}),
  buddy(id), rescue(source), release(uid), forceLook({shiny} | {skin}), openSpecies(id), addSamplePhotos(count, days),
  openRolls(), rollView, holdFilm(id, look, finish), flight, corner()`.
- **Test spots:** Regent's Park `51.5313,-0.1600` (wildlife, a zoo next door), Amsterdam Centraal `52.3779,4.8995`, Telegraph Hill
  `37.8024,-122.4058` (relief), Umbria `43.0415,12.506` (two factory farms). Decoys (debug panel) find the limit of a phone.
- **Overrides:** the debug panel's World section (season, time of day, weather, temperature), or `#debug [data-override=…]` + a `change` event.
- **Fake GPS:** before clicking "Use my location", replace `navigator.geolocation.watchPosition`/`clearWatch` with a `setInterval` that calls the success
  callback. **Gestures:** `PointerEvent`s on `map.getCanvasContainer()`. Zooming with one finger: a tap (down, up), within 0.3 s a `pointerdown` close to it, `pointermove`s up or down, `pointerup`; read `map.getZoom()`
  a moment later (it eases).
- **Stale JS while testing:** use `tools/serve.py` (no caching); else switch between `127.0.0.1` and `localhost`. GitHub Pages caches 10 minutes.
- **Trying something without a browser:** `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m file.mjs` runs modules that need no DOM (`core/`, config, data).

## What looks like a bug and isn't

- **A hidden preview pane:** frames drop to 3–4 a second, or stop altogether: then nothing loads and the map stays bare ("0 % of the map data"). Take a screenshot of the tab (that wakes it), show the
  pane, or call `map.redraw()` in a loop, which is also how to measure (time `layer.renderer.render`). One script call has to end within about 30 s: start a longer one without awaiting it, and look
  for its result later. Never `await act()` on wildlife: it resolves when the photo screen closes.
- **An empty frame in a screenshot** can be the fade between two species: take another.

## By subject

- **Menus:** `const { menus } = await import('./js/app/app.js')`; `menus.open('profile', 'me' | 'buddy' | 'walks')`, `menus.open('bag', 'collection' | 'items' | 'care' | 'stamps')`, `menus.close()`.
- **Photo game:** `select(id)`, `act()`, wait for `photoGame.phase === 'aim'` and `photoGame.overlay.radius`; dispatch `pointerdown`/`pointerup` on `#photo-ui` as the ring lands (`Math.abs(photoGame.session.ring - 1) < 0.05`);
  `WheelEvent`s zoom; walking round it is a drag on the wheel `#photo-round`, coming closer one on `#photo-near`. `photoGame.session` has `nervous, moving, orbitSpeed, seen, calm, shy, scented, tries, moment, posing`; `session.momentUntil = session.t + 1.6` starts a moment;
  `session.rand = () => 0` makes every photo sharp, `() => 0.999` lets the animal move, `session.chance(aim)` is what the ring shows. `photoGame.phase`: `aim`, `shutter`, `moved`, `done`, `closed`; `photoGame.vf.memory`.
  **A circle:** its middle is `photoGame.vf.subjectOnScreen()`, its size `photoGame.overlay.radius`: `pointerdown` on the line, then `pointermove`s all the way round, some 60 of them in 0.6 to 1 s, by a timer and not by frames (a hidden pane has too few). It's taken as it closes. Make it an oval, or shake it, for a lower grade.
  `photoGame.open({entry, known, shy, calm, tries, yawDeg, seed, photos, drawn, best, scented, newApproach, tint, shiny, env, onScent, onTry})` shows any species in any biome, season, weather and light (its comment says what each is); `env` is what `sceneWorld()` in `core/photo/photo-scene.js` gives, all of it.
- **Lost rolls:** `inventory.add({roll: 3})`, `await openRolls()`. `rollView.stage.run(seconds)` plays on without frames (the hidden pane); `rollView.pouches.choose(i)` and `.tear()`, wait for `rollView.strip.slots.length`, then
  `rollView.strip.next(1)`, or a click on `[data-do=all]`; `rollView.step` says where you are, `rollView.strip.slots` how far each frame is (`develop`, 1 = done). `holdFilm('red-fox', 'shiny')` or `holdFilm(id, 'classic', finish)` holds any frame. Less motion:
  `const real = window.matchMedia; window.matchMedia = (q) => (q.includes('reduced-motion') ? { matches: true } : real.call(window, q))` before you open anything.
- **Swiping:** `PointerEvent`s on what's under the finger in `#menu` (`isPrimary: true`), or a `WheelEvent` with `deltaX`. `menus.body` and `menus.page` are another element after each one: ask for them again. A click within 80 ms after a swipe is its end, not a tap.
- **Collection:** `await addSamplePhotos(60)`, then `openSpecies('red-fox')`; `collection.data`. A search: `const { menus } = await import('./js/app/app.js'); menus.openCollection('region', 'birds & rare')`. An old save: edit the keys `geospotter:v1:…` on `tools/golden.html`, then open the game.
  Pictures come in as they scroll into view (about one a second in the hidden pane). Taken again the same? Take one from the side (`photoGame.yaw += 110`), delete its
  records in IndexedDB (`geospotter` → `photos`), open the page. After that `checkPages()` may say once that a picture "isn't there": it's still being made. Run it again; and `ERR_FILE_NOT_FOUND` in the console is a page that closed before its last picture was read.
- **Pairs and looking out:** `const { menus, pairs, lookout } = await import('./js/app/app.js')`; `menus.openCollection('pairs')`, `menus.openPair('eurasian-jay+english-oak')`, `lookout.toggle('red-fox')`. The first two of `addSamplePhotos()` are always both halves of a pair that lives here.
- **A wild corner:** `await corner()` fills the pollen and lets one grow where you are; `progress.data.corner.at -= 180000` brings the next guest (at the next look, every 10 s). Who comes and when: `guestsOf(progress.corner)` in `app/wildlife/clearing.js`.
- **The shop:** `inventory.offer('film', progress.level)` says what it costs and what's in the way; on a page every button has `data-buy`. An empty kind of film: `inventory.use('film800', inventory.count('film800'))`. How often you missed a species: `collection.triesOf('red-fox')`, one more: `collection.tried('red-fox')`.
- **A species in 3D:** open one you photographed, click `[data-act=solid]`; `menus.speciesPage.stand.table` is what turns. The button and the tab (`[data-tab]`) stay as they were on the next page. A hidden pane draws nothing: take a screenshot.
- **Film boxes:** `[...game.pois.values()].filter((p) => p.kind === 'box')`; `openPlace(id)` opens one like any stop.
- **Places:** `openPlace(id)` takes the id; on `#place-disc` swipe ≥ 24 px (a stop) or hold ≥ 1.1 s (a rescue). In reach: `game.isNear(id)`.
- **On open land?** `spawnService.groundAt(lat, lng)` for everything in `game.pois`: no `water`, and `closed` only for `ALWAYS_OPEN` kinds.
- **What's drawn:** `layer.objects.counts` (`full, model, low`), `layer.objects.list`, `layer.objects.lit` (ids with a beam), `layer.objects.changing` and
  `.leaving` (0 when it's quiet), `layer.gpuStats`.
- **What stays behind:** teleport back and forth a few times; `layer.renderer.info.memory.geometries` (about 200 at the start, 300 once
  you've been around) and the heap (60–80 MB in Chrome) must stay flat.
- **Species, shapes and film:** `tools/species.html`, `tools/models.html`, `tools/film.html` (see `.claude/rules/species.md`). A copy of the library as one file: in `species.html`,
  `const m = await import('./species.js'); await fetch('species-library.html', { method: 'PUT', body: await m.asOneFile() })`; `tools/serve.py` takes it (10 MB, and git leaves it out).
- **What lives around you:** `spawnService.spawns` (`.entry.id`), `world.ctx.regions`; `homeHere(entry, world.ctx.regions)` from `core/world/regions.js` says why. Another region: the debug panel's *Go to*, or `?lat=66.5&lng=25.73` (Lapland).

## What only a phone shows

The owner plays each build there (deploy → Extra projects → Play). When something is odd: Debug › Log › Copy log; when movement feels off: Export GPS log.
