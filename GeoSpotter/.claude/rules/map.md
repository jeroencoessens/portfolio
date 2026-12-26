---
paths:
  - "js/*/map/**"
  - "js/render/{models,wildlife,walking}/**"
  - "js/config/map.js"
  - "js/core/world/atmosphere.js"
  - "js/data/world/{atmosphere,world-labels}.js"
  - "js/services/{base,world,wildlife}/**"
  - "js/app/{world,map}/**"
  - "js/app/app.js"
  - "js/main.js"
---

# The map: what's drawn, the camera, loading

`render/models/model-kit.js` → `model.js` (one, close by) / `many.js` (copies); `map-objects.js` draws everything that stands on the map, `companions.js` what moves with you,
`decals.js` ground marks and beams, `blooms.js` the flowers.

## What's drawn (`core/map/render-set.js`, `CONFIG.RENDER`; owner: "as many real ones as possible", "a larger circle on the horizon")

- Everything within 2,400 m is a **real model**, at any zoom: `full` (moving parts, effects) for what's in reach, what roams and the nearest within
  130 m, up to 32; `model` (one piece, fewer triangles, still moving) up to 600 m; `low` beyond (the fewest triangles you
  can recognise it by, no ring, shadow or gem). There are no pins.
- **An animal further away than `KNOW_M`** (100, your reach) **is a dark shape** (owner): its own shape, `COLORS.HIDDEN`, no gem, a grey ring; no name anywhere. Plants, trees and fungi, places, and your
  buddy's kind (`SENSE_RADIUS_M`) show. Once recognised it stays so as long as it's around (`recognised`).
- **A rare animal has a light over it** (rare and very rare: `CONFIG.RARE_FROM`): slim and gold, the rarest within every `RARE_SPACING_M` (`beamsFor`; without that a park was a forest of lights). It says *something rare is there*, never what: under it stands the same dark shape. The wider lights are rescue places. On the sign it's four diamonds over the name.
- **What you look out for has a blue ring and a pin over it** (`COLORS.SOUGHT`), and the nearest of each species a blue light (`led`). It stays a dark shape until you're close, but its button (`app/wildlife/lookout.js`, once the loading card is gone) names what kind it is, says how far the nearest is, points there, and turns the map (`faceTo`). By day a light more than a kilometre off is hardly to be seen: then the button is what helps.
- **Now and then an animal does its quirk** (`quirkAt`, `CONFIG.QUIRKS`; every 9 s, each in its own time), only when you know it, it stands still and it's near enough to be a whole model. Your buddy too.
- **Size** (`sizeAt`): bigger with distance *or* with zooming out, whichever is more; never both. Dark animals without a light, and rescue places without a beam, take only `QUIET_GROWTH` of the zoom's part, or they'd
  cover the map.
- At most 3,000 things (places get at least half), plus every rescue place within 2,400 m on top.
- What you see is what is there: no dummy points of interest in the game (the debug panel's **decoys** are for performance tests only).
- **The map's own layers** (water, grass, roads, buildings…: `CONFIG.MAP_LAYERS`) are one list for both apps: which classes, from which zoom, how wide, and the name of the colour in the palette.

## The camera

- **MapLibre 6:** ESM-only, WebGL2; `map.transform` is gone; the custom layer uses `args.defaultProjectionData.mainMatrix`.
- **Its gesture handlers fight our per-frame follow** (jitter). The map is `interactive: false`; `MapView` owns every gesture and applies one `jumpTo` per frame.
- **Drag direction:** the world turns with the finger, settled on a phone.
- **Zoom with one finger** (`core/map/tap-zoom.js`, `CAMERA.TAP_ZOOM`; owner: "like googlemaps and pokemon go"): tap, tap again and hold, slide **down = closer**, up = further, 96 px per level; a double tap = one step closer. Such a touch never turns the map or taps
  something. A tap on a thing works at once; only walking (demo mode) waits those 0.3 s to see whether a second tap comes.
- **Zoom ↔ tilt** follow one curve (`MAP.PITCH_CURVE`: 79° from z18, 0° at z13.2; the owner asked twice for "earlier"). Start zoom 17.1,
  sensitivities 1.0. The compass only turns the avatar ("camera turns with phone heading" is off by default).
- **Never use MapLibre `padding`:** with a steep pitch it leaves an undrawn band at the horizon. `lookAheadM()` places the centre ahead,
  computed (not `unproject`, which reads a noisy depth buffer with terrain).
- **The map's colours follow the light and the weather only if `setPalette` sees that they changed:** it compares the whole palette, not named fields.
- **Camera height:** `setCenterClampedToGround(false)`, then pass the player's smoothed ground height as `elevation`; snap over 15 m.
- **`map.isStyleLoaded()` is false while tiles stream in** and `style.load` fires once, so MapView keeps its own `styleReady` flag and a pending palette.
- **Terrain heights:** Mapterhorn has z12 everywhere on land but z13+ only in some countries (elsewhere every request is a 404, asked
  again and again): `DEM_MAX_ZOOM` 12. `queryTerrainElevation` returns the height of the mesh **as drawn now** (cheap, ~1 µs; 0
  when its tile isn't loaded), so heights are measured again a few times a second.
- **GPS smoothing:** constant-velocity Kalman + `predict()` + a SmoothDamp spring (1.0 s walking, 2.5 s standing). An exponential "glide" dashes and stops at every fix.

## Drawing

- **Our camera has the view baked into `projectionMatrix`** (MapLibre's matrix), so `THREE.Sprite`, point size attenuation and frustum
  helpers don't work; project by hand (`ThreeLayer.screenOf`). Clip-space `w` is in map pixels, not metres.
- **Two passes:** ground marks are on **layer 1** and drawn first, then the models, which always cover them. Marks test depth *as if a few
  times their own size nearer to you*: a hill hides them, the slope they lie on doesn't swallow them. Never give a mark `depthTest: false` without layer 1.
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
- **Snow and ice follow the weather, not the season** (owner): snowing or ≤ 0 °C → white; ≤ 5 °C → frost; else normal greens.
- **You, the signpost and the marks are recipes too** (`MARKS` in `data/models/models.js`): change them there, for both apps.

## Loading (owner: "not super frequent and harsh")

- **A stylesheet or module that doesn't arrive** leaves half a game: no map, a position that isn't a number. So the first script in `index.html` loads the page again when that happens, once a minute at most (`sessionStorage`); without its script nothing runs, so then it goes on trying. The error screen says what's wrong: *it didn't load* or *no WebGL2*, never the one for the other (`showError` in `ui/screens/screens.js`), and stays: nothing that comes in later mends it.
- **The loading card** (owner's idea; `worldReady` in `app/world/location.js`, `CONFIG.LOADING`): until the tiles around you are in, 7 s at most. The world is built
  behind it, so the frame loop must keep running.
- **Never do the whole circle in one frame**, and never replace what didn't change. Long jobs `await breathe()` (`services/base/pace.js`: 4 ms a frame, 12 ms behind the
  loading card); `SpawnService` makes the nearest chunk first and renews one every 150 ms.
- `SpawnService` tells `'spawns'` (new chunks at most every 0.5 s, animals that come and go every 5 s) apart from `'places'` (new tiles, or 100 m further).
  `settled` = everything around you is there; what comes and goes later doesn't count.
- **What never changes is looked up once,** a few per frame *before* `'places'` is told: what lives at a spot, where a place or a scene stands (`#lookUp`).
- **What's drawn once and then remembered waits for its map tile** (`groundAt` is `undefined` until it's in), or it's drawn as nothing and never looked at again: your flowers after a slow start (`mapIsIn` in `app/wildlife/corner.js`).
- **An unchanged spawn stays the same object** (`wildlifePoi` keeps its place per spawn) until its chunk is made again, so the renderer sees that nothing happened.
- **`MapObjects`:** what's new grows (`changing`), what's gone shrinks (`leaving`), both drawn apart from the crowd, so that isn't rewritten each frame. The same
  thing at the same spot takes over without a blink.
