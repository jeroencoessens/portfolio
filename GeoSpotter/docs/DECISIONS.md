# GeoSpotter: decisions and research

Why things are the way they are, oldest first. Prices, limits and terms were checked against official pages on the date of each section; what couldn't be confirmed is
marked *(unverified)*. What's still to decide is in [PROJECT.md](PROJECT.md#8-decisions-for-the-owner).

| Subject | Look in |
|---|---|
| Map data, licences, alternatives | 1, "Data sources, round 2", updates 3, 10, 15 |
| Engine and libraries | 2, 3 |
| Camera and feel, zooming with one finger | updates 2 to 5, 7, 22 |
| The seeded world, wildlife | updates 3, 11, 15 |
| Which places, businesses, vegan places, open land | updates 3, 14, 15 |
| Rescue, farms, symbolic scenes, care | updates 6, 7, 14, 20 |
| The photo game | updates 5, 7, 9, 10, 12, 13, 20, 24 to 27 |
| Collection, looks, size, facts, searching | updates 12, 16, 20, 22 |
| The two types of a species, respect for wildlife | update 20 |
| Film, meals, pollen, XP: what each is for | updates 20, 27 |
| Pairs, looking out for a species, a wild corner | update 27, and [PAIRS.md](PAIRS.md) |
| What's on a screen, and how it looks: style, colours, typeface, swiping, upright only | updates 20, 22, 24, 26, 27, and [UI.md](UI.md) |
| Shapes and colours of the animals | update 17 |
| Drawing and performance | updates 11, 14, 15, 17 |
| Walking, stamps | updates 6, 8, and [MOVEMENT-REWARDS.md](MOVEMENT-REWARDS.md) |
| Lost rolls, frames of film, seen or met | updates 17, 18, 24, and [FILM-PACKS.md](FILM-PACKS.md) |
| Where a species lives, how many there are, what they cost | update 21 |
| How web and app stay the same | updates 19, 23 |
| How the code is divided, what's left out of it | update 23 |

**Overtaken since:** dragging to walk round the animal and pinching to come closer, flowers that open by themselves at 500 pollen, layouts for a phone on its side (build 28), crayons as bright as they go with ink on all of them, a dashed target round the animal, a red pencil ring round what's new, negatives you could leave behind (build 25), one long `config.js`, golden cases in four files, a feature per file in `app/` that calls the others (build 24), colours and edges chosen screen by screen, three views of the collection (one style, search and filters, build 23), six parts of the world as the only regions (rings, build 22), berries, seed packets, rolls for pollen and the bubbles that carried rewards (build 21), the photo as an instant print and the film pack as a page of its own (build 19), pins for far things (models to the horizon, build 16), the sticker book (the collection, build 17), animals that run off (they startle and stay, build 13),
butcher and organic shops (gone, builds 15 and 16), overpass-api.de (left out, build 11), `.glb` models (models are data, build 15).

## 1. POI data source

| Source | Data for a game | Browser use (CORS, key) | Limits and cost | Licence and terms | Verdict |
|---|---|---|---|---|---|
| **OSM Overpass API** | Best tags for this kind of game: artwork, memorials, fountains, parks, viewpoints. Global, density varies. | CORS `*` (tested). No key. | Guideline of ~10k requests/day and <1 GB/day. 2 slots per IP. 429/504 when busy. Free. | ODbL: credit "© OpenStreetMap contributors". Showing it in-game counts as a *Produced Work*, so share-alike doesn't apply *(my reading; no official ruling for games)*. | **Primary** |
| **Wikipedia GeoSearch** | Only notable, geotagged articles: fewer and bigger landmarks. | CORS with `origin=*` (tested). No key. Send an `Api-User-Agent` header. | Radius ≤10 km, ≤500 results. 200 req/min for anonymous browsers. Fast (0.3–0.8 s). | Article text is CC BY-SA. We only use titles and coordinates. | **Fallback and interim** |
| Wikidata SPARQL | Good for landmarks; data is CC0. | CORS `*` (tested). No key. | 60 s per query. | `wikibase:around` is unsupported in WDQS v2; v1 ends June 2027. | Skip (being retired) |
| Geoapify Places | OSM-derived, with clean categories. | CORS. The key can be restricted by referrer. | 3,000 credits/day free. Commercial use allowed. | ODbL. Free plan requires "Powered by Geoapify". | Good keyed alternative |
| Foursquare Places | Mostly businesses. | The CORS preflight failed in my test, and a key in the page would be exposed. | 500 free calls *(the pricing page contradicts this; unverified)*. | "Powered by Foursquare" on every screen. No harvesting. | Needs a backend |
| Google Places (New) | Excellent data. | Key would be exposed in the page. | 5k free Nearby Search calls/month, then $32 per 1,000. | **The terms forbid using it with a non-Google map** (§15.2). Only place IDs may be cached long-term. | Rejected |
| Overture Places | ~88M places, mostly businesses (from Meta). | A 20 GB PMTiles file with CORS and range requests. | Free and static. | CDLA-Permissive 2.0, no share-alike. | Later, for scale |

**Caching:** the world is split into a fixed grid of 0.01° cells, about 1.1 × 0.7 km at 50°N. The service keeps every cell within 500 m of the player loaded and checks again every 25 m moved. All missing cells are fetched in **one** Overpass request for their bounding rectangle. Results are stored per cell in `localStorage` for 7 days (Wikipedia-only cells for 1 h), keeping at most 80 cells.

A grid gives deterministic cache keys, so revisiting a street costs no network request. You also only fetch when entering new cells, rather than "every X metres".

**Reliability:** on test day, `overpass-api.de` took **27–38 s per query**, even for trivial ones, and sometimes returned 502. `overpass.private.coffee` timed out. So the game:
- shows Wikipedia landmarks after 4 s,
- tries three Overpass endpoints,
- backs off (15 s, doubling to 5 min) and keeps Wikipedia data in the meantime.

## 2. Map and rendering stack

| Option | Tilted 3D camera | 3D models at lat/lng | Licence and keys | Verdict |
|---|---|---|---|---|
| **MapLibre GL JS 6.x + three.js custom layer** | Yes. `maxPitch` accepts 0–180; we use 40–72. | Yes: three.js shares the map's WebGL context and uses `defaultProjectionData.mainMatrix`. | BSD, no key. v6 is ESM-only and needs WebGL2. iOS fixes landed in 6.15–6.17. | **Chosen** |
| Mapbox GL JS v3 | Yes | Yes | Proprietary licence. Token required. 50k loads/month free. | No: lock-in |
| deck.gl `MapLibreOverlay` + ScenegraphLayer | Yes | Yes, declarative glTF | MIT. Maintained but a heavy dependency. | Later, if needed |
| Leaflet + overlay | No pitch | Awkward | BSD | No |
| Pure three.js + tile loader | Yes | Yes | — | You'd rebuild tiling, LOD and styling yourself |
| Threebox | — | — | Unmaintained since 2022. Relies on `map.transform`, which v6 removed. | No |

**Tiles: [OpenFreeMap](https://openfreemap.org)** vector tiles (OpenMapTiles schema) with **our own style** (`js/render/map/map-style.js`): bright and label-free.
- No key, no registration and no request limits. Commercial use is allowed.
- Provided as-is, with no SLA.

Fallbacks:
- **Best:** a self-hosted Protomaps PMTiles city extract on GitHub Pages. Pages answered range requests in testing; limits are 1 GB per site and 100 GB/month soft bandwidth.
- **Keyed alternatives:** MapTiler (5k sessions/month, non-commercial) or Stadia (200k credits/month, non-commercial, domain auth).
- **Avoid `tile.openstreetmap.org`:** raster only, its policy bans preloading tiles around the player, and it can block apps.

## 3. Engine

| | three.js web (this prototype) | Unity 6 Web | Unity native | Godot 4.7 web / native |
|---|---|---|---|---|
| Rendering quality | Good, low-poly toon | Better (URP) | Best | Good (Compatibility renderer on web) |
| Load size | ~0.7 MB of JS (Brotli) from CDN, plus tiles | ~10 MB Brotli for the URP template *(community figure)* | App store | ~6 MB web |
| GPS / compass | Browser APIs, works today | `Input.location` works on Web per the docs *(iOS reliability unverified)*. No compass without a `.jslib` bridge. | Full: background location, compass | No built-in location API. JS bridge on web; third-party Android plugin. |
| Map SDK | MapLibre | Mapbox Unity SDK v3 is **iOS/Android only**. Cesium Web needs COOP/COEP headers, which GitHub Pages can't send. | **Mapbox Unity SDK v3.2** (Oct 2026, has a "LocationBasedGame" sample), ArcGIS, Cesium. Niantic Lightship Maps shut down Oct 2025. | None maintained (a raster plugin and 3D Tiles only) |
| GitHub Pages | Works as-is | Needs decompression fallback (no custom headers) | n/a | Single-threaded export works (C# can't export to web) |
| Iteration and sharing | Save, refresh, send a link | Slow builds; link sharing works | Store or TestFlight | Fast; link sharing works |

**Recommendation**
- **Prototype:** stay web-native (this repo). It gives the fastest loop and you can share it with a link.
- **Real game:** **Unity, native iOS/Android**, with Mapbox Unity SDK v3. ArcGIS or Cesium are fallbacks. A location game lives or dies on background GPS, compass, battery and store distribution, and the map and location SDKs exist only in Unity.
- **Godot** only if you're willing to build the map and GPS layers yourself.

**Built to port:** `js/core/` (geodesy, Kalman filter, game state and proximity rules, events) has no DOM, map or three.js code. It maps 1:1 onto C# classes or GDScript. `js/services/` (Overpass queries, cell cache) ports with only the HTTP call swapped. Only `render/` and `ui/` get thrown away.

## Update (29 Nov 2026): additions for field testing

| Need | Choice | Why |
|---|---|---|
| More POIs and an instant first load | Read the `poi` layer of the OpenFreeMap vector tiles the map already loads (`querySourceFeatures`) | No extra requests, no rate limit, and it's OSM data too. It has fewer tags than Overpass, so it supplements rather than replaces it. A "Dense" switch keeps every shop and café for testing. |
| Gentle relief | [Mapterhorn](https://mapterhorn.com) terrarium DEM tiles + MapLibre terrain (×1.3) + hillshade | Free, no key, "currently no rate-limiting", commercial use allowed. CORS and TileJSON checked live. |
| Search any place in the debug panel | OSM Nominatim | No key, CORS. Policy: at most 1 request/s and no autocomplete, so we search on submit only. |
| Pro-animal places | OSM tags checked on taginfo: `tourism=zoo/aquarium`, `attraction=animal`, `shop=butcher`, `industrial=slaughterhouse`, `amenity=hunting_stand`, `building=cowshed/sty`, `landuse=aquaculture` (bad); `amenity=animal_shelter`, `leisure=nature_reserve`, `boundary=national_park`, `leisure=bird_hide`, `diet:vegan=yes/only`, named parks and woods (good) | All in common use worldwide (hundreds to 300k+ uses each). `shop=fur` and `amenity=circus` have under 10 uses, so I skipped them. |
| Horizon glitch | Replaced MapLibre `padding` with a camera centre placed ahead of the player | Top padding plus a steep pitch left an undrawn band between map and sky. |

## Update 2 (29 Nov 2026): after the first phone test

### Camera jitter

| Cause | Fix | Evidence |
|---|---|---|
| ~1 GPS fix per second, a position-only filter and an exponential glide: the avatar dashed to each fix and stopped, and the locked camera shook the whole screen | Constant-velocity Kalman filter (`ACCEL_NOISE_MPS2` 0.3), `predict()` between fixes, display on a critically damped spring (`FOLLOW_SMOOTH_TIME_S` 1.0) | Simulated 1 Hz walk, ±5 m white and drifting noise: on-screen jerk 22–36 → 1.3–2.1 m/s²; speed 1.60 ± 0.80 m/s for a true 1.40 (was 1.97 ± 3.40); position error unchanged |
| Look-ahead measured with `map.unproject()`, which with terrain reads last frame's depth buffer | Computed from zoom, pitch, field of view and viewport height (`MapView.lookAheadM`) | Matches unproject on flat ground to 0.1 % |
| MapLibre clamps the camera centre to the terrain under the screen centre: the view bobs on slopes and when finer DEM tiles arrive | `setCenterClampedToGround(false)` and `jumpTo({elevation})` with the player's smoothed ground height; snap on jumps over 15 m | Player stays at 68.0 % of screen height on Telegraph Hill (SF) |

Rejected: a dead zone while standing still (no measurable gain), and a stiffer filter (smoother, but 5–7 m overshoot when you stop).

### Elevation tiles

Mapterhorn's TileJSON lists no `maxzoom`, but tiles exist up to z16 (z17 in Paris; tested London, Paris, Antwerp, SF). MapLibre requested up to z22, so the console filled with 404s. The style now sets `maxzoom: 14` on both DEM sources (`TERRAIN.DEM_MAX_ZOOM`). That's ~5 m detail, plenty for 1.3× gentle relief, with far fewer downloads.

### Draw budget

- Each object is ~5 meshes. three.js frustum culling leaves about 1.4 draw calls per object on screen: 1042 objects drew in 1445 calls (129k triangles) on a desktop GPU.
- Max drawn, draw radius and render-only test objects are debug sliders, so the limit can be measured per device instead of guessed.
- The data load radius follows the draw radius, capped at 1 km, because bigger Overpass areas time out. The Overpass result cap scales with the number of cells (200 per cell), so big rectangles aren't truncated into half-empty cached cells.
- If phones top out low, the next step is one `InstancedMesh` per kind and part.

### Transit lines

The OpenFreeMap (OpenMapTiles) tiles already carry what's needed for a Google-like overlay without extra requests. I checked this at Amsterdam Centraal with `querySourceFeatures`:
- **Lines:** `transportation` `class=rail` (railways) and `class=transit` with subclass `subway`, `tram` or `light_rail` (`brunnel=tunnel` for underground runs).
- **Stops:** the `poi` layer has `class=railway` with subclass `station`, `subway` or `tram_stop`, plus `entrance/subway_entrance`, `bus/bus_stop` and ferry terminals.

Not in the tiles: line numbers, route names, official colours, timetables. See the next section for where to get those.

## Data sources, round 2 (29 Nov 2026)

Researched today against official docs and pricing pages. I tested CORS with curl from a neutral origin. I re-checked these myself: Transitous, iNaturalist, Overture PMTiles (range requests), TfL without a key, and Open-Meteo all send `Access-Control-Allow-Origin: *`; `v6.db.transport.rest` no longer resolves. No accounts or keys were created. *(unverified)* marks what couldn't be confirmed.

### Small parks, public spaces and water

**Done now:** the Overpass query and tile scan include squares (`place=square`, named pedestrian areas → new neutral kind **Square**), `amenity=drinking_water`, named ponds/lakes, and `leisure=dog_park` (→ Nature). Fountains, springs and named parks/gardens/playgrounds were already in. Cache prefix bumped to `cell:v3:`.

| Source | What it adds | Browser use | Free / paid | Licence | Verdict |
|---|---|---|---|---|---|
| OpenFreeMap tiles (already loaded) | `poi`: park, garden, playground, dog_park, drinking_water; `landcover`: park/garden/village_green; `transportation` polygons subclass `pedestrian` (plazas); `water` class pond/lake/river. **No fountains or `place=square`.** | `querySourceFeatures`, no requests | free | ODbL | **using** (points); polygons are a next step |
| [Overture base PMTiles](https://docs.overturemaps.org/examples/overture-tiles/) | `land_use` plaza, pedestrian, dog_park, zoo, **animal_keeping**; `water` pond, reflecting_pool; `infrastructure` **fountain, drinking_water**, bench, viewpoint (z13). One z13 city tile ≈ 0.7 MB | CORS `*`, range requests, no key; the URL changes every monthly release (old ones get deleted) | free | ODbL + Overture | **next**: add as a second vector source via the `pmtiles` protocol, release pinned in config |
| Overture places PMTiles | 6k places per z14 city tile, categories incl. park, public_plaza, dog_park, nature_reserve, with `confidence` | CORS `*` | free | CDLA-Permissive-2.0 / Apache-2.0 / CC0 | later |
| City open data | Paris drinking fountains / green spaces / 220k trees; NYC drinking fountains, parks, tree census; Antwerp ArcGIS (drinking fountains, squares, dog zones, 135k trees) | CORS OK, no key | free | Paris ODbL, others *(unverified)* | showcase cities only |
| [Geoapify Places](https://www.geoapify.com/pricing/) | OSM categories incl. fountain, drinking water, plaza, shelter, vegan | key in page, referrer-restricted | 3k credits/day free; $59/mo for 10k/day | ODbL + "Powered by Geoapify" | **best paid fallback** if Overpass gets in the way |
| [LocationIQ](https://locationiq.com/pricing) | Nearby POIs by OSM tag (beta, max 50) | key in page; referrer lock only from $45/mo | 5k/day free | ODbL | later |
| Foursquare (OS Places dataset / Places API) | Mostly businesses; weak for parks and water | dataset gated (login); API preflight fails, key must stay secret | API $15 per 1k | Apache-2.0 / proprietary | needs a backend |
| Google Places (New), Mapbox Search, HERE, TomTom, Esri, Radar | Commercial POIs | keys in page | $1.50–$32 per 1k after small free tiers; Radar has no free tier | Google and Mapbox require their own maps | avoid |
| OpenTripMap | OSM/Wikidata POIs | key | 5k/day, **non-commercial**, looks unmaintained | ODbL | avoid |

OSM tag sizes (taginfo, today): `leisure=park` 1.3M, `leisure=garden` 1.6M, `leisure=playground` 1.0M, `place=square` 115k, `highway=pedestrian` 899k (310k areas), `amenity=fountain` 205k, `amenity=drinking_water` 373k, `water=pond` 2.45M, `leisure=dog_park` 31k, `natural=tree` 35M, `amenity=animal_shelter` 8.5k (no common "sanctuary" tag).

### Public transport like Google Maps

Google draws agency GTFS feeds. Without a backend there are three layers of fidelity:

| Need | Source | Browser use | Terms | Verdict |
|---|---|---|---|---|
| Track geometry + stations | OpenFreeMap tiles (`transportation` rail/transit, `poi` railway) | already loaded | ODbL | **done** (debug toggle) |
| Line colours, shapes, moving vehicles | [Transitous](https://transitous.org/api/) (MOTIS 2): `/api/experimental/map/routes` (GTFS colours), `/api/v1/map/stops`, `/api/v1/map/trips` | CORS `*`, no key; send a Referer | **open-source, non-commercial apps**; ask first above ~720 `/plan` calls/day; link transitous.org/sources | **next** for live lines; zoom ≥ 13 and cache, because central Antwerp routes are 4.8 MB |
| Line colours (static) | Overpass `relation[route~"^(train|subway|tram|light_rail)$"]` with `colour`/`ref` | CORS OK | ODbL | works, but ~40 s / 1.1 MB for central Antwerp; skip buses |
| Robust static lines | [Mobility Database](https://mobilitydatabase.org) GTFS mirrors (CORS `*`) → GeoJSON/PMTiles in a GitHub Action | build step | per-feed licence | best long-term, needs a build step |
| Railway infrastructure | OpenRailwayMap raster tiles | CORS `*`, real Referer required | non-commercial, no bulk | optional overlay |
| Departure boards | iRail (Belgium, no key, 3 req/s), TfL Unified (London, worked without a key), vbb.transport.rest (Berlin) | CORS OK | open terms | fun extras |
| Paid/keyed | Transitland v2 (10k calls/mo free, then $200/mo), NS, IDFM PRIM | key visible in page | — | later |

Gone: `v6.db.transport.rest` (DNS fails; DB blocked datacenter IPs in May 2026, maintainers point to Transitous). Raw GTFS-Realtime feeds mostly have no CORS, so they need a backend.

### Other open data for a pro-animal game

| Source | Idea | Browser use | Limits | Licence |
|---|---|---|---|---|
| **[iNaturalist](https://api.inaturalist.org/v1/docs/)** | "Spotted near you": real wildlife observations around the player, heatmap tiles, species challenges | CORS `*`, no key | ≤60 req/min, <10k/day | per observation (often CC BY-NC); credit observers |
| **[GBIF](https://techdocs.gbif.org)** | Biodiversity hotspot tiles, species richness per area | CORS `*`, no key | fair use | CC0 / BY / BY-NC per dataset |
| **[Open-Meteo](https://open-meteo.com)** | Weather, air quality, pollen that change gameplay (frogs after rain) | CORS `*`, no key | 10k/day non-commercial | CC BY 4.0 |
| Wikimedia Commons geosearch | Photos of nearby places | `origin=*` | fair use | per file |
| City tree inventories / OSM `natural=tree` | "Hug a tree", shade, birds | CORS OK | — | per city |
| ESA WorldCover WMTS | 10 m land cover overlay | CORS OK (WMTS) | free | CC BY 4.0 |
| eBird, xeno-canto, Mapillary (later) | Birds, bird song, street photos | keys (eBird's is personal) | — | non-commercial / CC |
| WDPA / Protected Planet (avoid: use OSM/OpenFreeMap parks) | Protected areas | token, no redistribution | — | non-commercial |

## Update 3 (3 Dec 2026): a living, nature-first world

### Review of the two design briefs

**Photo Garden** (snap real plants, an album, a farm):

| Idea | Verdict for GeoSpotter | Why |
|---|---|---|
| Album with empty slots that show what's still out there | **Adopted**: the field guide | The strongest collection driver, and cheap |
| Closed list of visual types (18 plant types), variety by tint/size/season | **Adopted**: 30 art archetypes + tint per species | Consistent art without per-species assets |
| Reveal card: name, fact, place, season | **Adopted** | Most of the "magic" is here, not in recognition |
| No dead ends ("mystery seed") | **Adopted in spirit**: a failed snap just says "a bit blurry", retry freely | Cozy, no frustration |
| AI vision per photo to identify plants | **Not now** | A key can't live in a static page (needs a backend proxy); every scan costs money; wrong IDs need an "that's wrong" flow; photos of people and screens need handling; and the result must still map to a closed list for consistent art. Pl@ntNet's free tier (500 IDs/day per the brief, *unverified*) doesn't remove the backend need |
| Farm that grows over days | **Later** | A good return reason, but a separate game loop |
| Privacy rules (no faces, strip GPS) | Kept for later, if photos ever come in | |

**Walk to Build** (area types give resources by distance walked, build a home):

| Idea | Verdict | Why |
|---|---|---|
| Area type decides what you get | **Adopted** as biomes → which species spawn | Same idea, aimed at nature instead of building materials |
| Distance walked per area type | **Adopted (light)**: the field guide logs km per biome | The data for a resource layer later, without an economy yet |
| Weather/night/season modify yields, never the only source | **Adopted**: season and daylight pick the pool; rain/snow add *bonus* spawns on top | Keeps the base world the same for everyone |
| Anti-cheat speed cap ~12 km/h | **Adopted**: no observing above 3.4 m/s in GPS mode | Walking game, not a driving game |
| Precomputed H3 hex grid of area types | **Replaced** by decoding the same OpenFreeMap z14 tiles in the browser | No build step today. A pre-built grid stays the scalable path |
| House, buildings, needs, workshop, trading | **Later / probably a different game** | Big scope; it pulls focus from nature |
| Browsers stop GPS with the screen off → GPX upload for testing | Agreed limitation; the Wake Lock keeps the screen on while playing | |

### Scan and collect without AI

The question: how to "scan and collect" in a nature game without AI recognition and its cost, setup and inconsistent art.

**Answer: decide what's there from data, and make the scan a moment rather than a recognition step.**

1. **A static, curated catalogue** (`js/data/wildlife/catalog.js`). Each species has: realm, biomes, local seasons, day/twilight/night, optional weather, rarity, art archetype, tint and one true fact. AI is useful *offline* to draft entries against this schema; a human then checks them. It's not used at runtime.
2. **Real-world context** works out where you are: realm, biome from map data, season, daylight, weather.
3. **A world seed** decides where and when each species appears, so everyone shares one world (below).
4. **Observe** is a short focus game (timing a breathing ring), followed by the reveal card. There's no camera and no API cost, and every result is a catalogue entry with consistent art.

The real camera can come back later as a **keepsake** (your photo as the album sticker, as in Photo Garden) without being the identification step.

### Seeded spawns: the same world for everyone, with no server

| Question | Choice |
|---|---|
| Where can things spawn? | One point per ~35 m grid cell, at `hash(WORLD_SEED, row, column)`. Rows are latitude bands, each with its own longitude step, so cells stay square |
| Is that point natural? | The biome under it, from OpenFreeMap **z14** tiles decoded in the browser (`@mapbox/vector-tile` + `pbf`) with point-in-polygon. This is the same data at a fixed zoom for everyone, unlike `queryRenderedFeatures`, which depends on the view. Buildings and zoos → no wildlife |
| How many? | `DENSITY[biome]`: forest 0.45 … town 0.035, using the same hash's dice roll |
| What is there now? | Every 30 min (staggered per point by a hashed phase), `hash(seed, cell, slot)` picks from the catalogue entries that fit the realm, biome, season and daylight. The pick is weighted by rarity, plus an implicit "nothing" weight so a rare-only pool usually stays empty |
| Weather | Only adds *bonus* spawns on top, so a phone without weather data still sees the same base world |
| Verified | A fresh `BiomeMap` (a "second phone") produced the identical 51 spawns. After 31 min, 33 points showed different species. Over 12 h of slots in Regent's Park in winter daytime: ~88 % common, ~11 % uncommon, <1 % rare. The rare weights were then raised |

The world changes when the seed, the catalogue or the OSM data changes. That's the same property Pokémon GO's OSM-driven spawns have. Bumping the seed is a "world reset".

### Camera rebuild (Pokémon GO feel)

- **Cause of the remaining jitter:** MapLibre's own scroll/pinch handlers ran their own easing while our follow code called `jumpTo` every frame, so the two fought, worst while pinching.
- **Fix:**
  - `interactive: false`, with every gesture ours.
  - Gestures only change a rig state, applied with one `jumpTo` per frame.
- **Gestures:**
  - Drag rotates the world around the player like a turntable (the ground under your finger follows it, reversing the previous direction as requested), with flick inertia.
  - Pinch, wheel and trackpad zoom, with the tilt coupled to the zoom (45° zoomed out → 70° zoomed in).
  - Two-finger twist rotates.
- **Standing still:** the GPS display spring softens to 2.5 s, to calm the drift.
- **Tested** with synthetic pointer events:
  - A drag to the right above the player turned the view −35°.
  - A pinch went from zoom 17.8 to 18.86, with the tilt following.
  - The wheel zoomed from 17.8 to 19.3 and tilted from 58° to 70°.
- **Gotcha:** `setPointerCapture` throws for unknown pointer ids, so it's wrapped in try/catch.

### Nature-first map and places

- **Places:** only nature and animal kinds remain:
  - **Bad for animals:** captivity, exploitation.
  - **Good:** sanctuary, plant-based/organic, forest, park & garden, water, wild place.
  - **Neutral:** drinking water and fountains.
  - Monuments, art, culture, squares, generic Wikipedia landmarks and the "Dense" shop mode are gone.
  - The cache is now `cell:v4:`.
- **Map palette:** grouped by biome (forest, park, meadow, scrub, wetland, farmland, sand, rock, ice, water, town).
  - Seasonal sets: spring, summer, autumn, temperate winter, snow (boreal, polar and alpine winters), and lush (tropics).
  - Twilight and night darken everything toward ink blue and dim the 3D lights.
  - Built-up land and buildings are muted, and zoos are tinted a dull red.
- **Weather:** Open-Meteo (CORS `*`, no key, CC BY 4.0, 10k calls/day for non-commercial use). It gets a position rounded to 0.1°, cached for 30 min, and is credited in the attribution.

## Update 4 (4 Dec 2026): the Pokéstop loop, 3D wildlife, a text-light HUD

The owner made two design calls:
- **Items:** film is used up when you observe, berries make focusing easier, and seed packets are kept for a future garden.
- **Clearing:** a nature stop counts as cleared once you've visited it and observed every spawn within ~80 m of it; then animals roam there.

| Topic | Decision | Why |
|---|---|---|
| Camera tilt | One curve couples zoom and tilt (`MAP.PITCH_CURVE`): 79° at max zoom, so the horizon and sky show; 0° at zoom 13.2, straight down | That's how Pokémon GO feels (closer = lower, toward the horizon). It goes further out so you can plan a walk from a bird's-eye view. Objects scale up as you zoom out, so they stay visible |
| Wildlife art | 30 procedural low-poly archetypes in `render/creatures.js`, tinted per species, with idle animations (hop, flutter, graze, jump, sway) | Matches the toon places. A closed list keeps the art consistent and cheap. Still parts are merged per material and cached, so each creature costs ~3–6 draw calls |
| Terrain clipping | Ground decals on three.js layer 1, drawn in a first pass with `depthTest: false`; models lifted 0.25 m | Rings no longer clip into slopes. A first attempt with `depthTest: false` alone made rings draw over models, because three.js renders transparent objects last |
| Stops | Explicit **Visit** (no more pay-on-arrival), XP plus a drop table per kind. The visited colour (lavender) fades back over the 10 min cooldown | The Pokéstop pattern the owner asked for; the fading colour shows when a stop is ready again |
| Rewards | Bubbles pop out of the object, hover, then fly into the bag/profile on their own (Web Animations); the button bumps | Clear feedback without text, like items flying out of a Pokéstop |
| Economy | 15 film to start; 1 per Snap (misses too); stops give 1–5. Berries widen the focus window ×1.8 and slow the ring. Levels at 100·L·(L−1) XP, each with +10 film +3 berries | A reason to visit stops between observations. First guesses, to tune in the field |
| Clearing | Visit + observe all current base spawns within 80 m. Gives 100 XP, items, and 3–5 roamers for 30 min, derived from (stop, time cleared) so they survive a reload | Always clearable in minutes, even in huge parks (no park outlines needed). Roamers favour rarer animals |
| HUD | Context top-left (season icon + daylight/weather badge), a small debug button top-right, profile bottom-left (level + XP ring), bag bottom-right (film count). The bottom-centre pill + action button appear only when something is in reach | The owner's direction: no information about far-away things (it encourages exploring), and as little text as possible on the main view. Words live in the menus |
| Target choice | The nearest actionable thing in reach wins; tapping an object selects it | With "wildlife first", a stop next to an animal couldn't be visited from the button |

## Update 5 (4 Dec 2026): camera feel, clear states, photo quality, a visible world

| Topic | Decision | Why |
|---|---|---|
| Tilt curve | Tilt starts early: 26° at z14.2, 45° at z15.2, 64° at z17.2, 79° at the max zoom 19.2 (lowered from 19.6, where the avatar filled a phone screen) | The owner wanted it "closer to Pokémon GO", which is already well tilted at its farthest zoom |
| Sensitivity | Drag and zoom ×0.7 by default, debug sliders, more spin friction | Felt too twitchy on the phone |
| Heading | The camera no longer turns with the phone (one-time reset of old saved settings); the compass only turns the avatar | The owner's request |
| Three states | Out of reach / in reach + ready (gold, pulse, bobbing chevron, ground ripple) / visited (lavender, fading back; never gold while cooling down) | Before, "in reach" turned anything gold, even a stop you couldn't use |
| Shot quality | Clear / Sharp / Perfect from ring accuracy; +5 / +20 / +50 XP and ×1 / 1.3 / 1.7 pollen | Pokémon GO's Nice/Great/Excellent feedback, in our own words |
| Escape | Base 12–40 % by rarity, ×0.6 Sharp, ×0.3 Perfect, ×0.65 / ×0.4 for better film, ×0.6 with a berry; plants ×0.4 ("wind"); the film is spent and you can retry | A fail state like breaking out of a ball, which skill and items reduce |
| Film tiers + pollen | Film roll / Fine-grain (L3+) / Pro (L6+) from stops; pollen as the soft currency per photo | More to collect and consume; pollen will fund the garden and upgrades later |
| Winter | `WORLD.SNOW_COVER = 'season'`: snow cover, ice, snow caps and a grey sky all winter (a game's winter map). `'cold'` = only at ≤ 3 °C or in snowfall | The owner asked for winter to look like winter; real December in Belgium is often mild |
| Weather in 3D | Rain/storm streaks, snowflakes, weather-tinted skies, MapLibre fog for fog, dimmer light when overcast | Make the real weather felt, not just listed |
| Movement rewards | Designed in docs/MOVEMENT-REWARDS.md, not built: a walking buddy (web), rescue & recovery + milestones with the app closed (native, HealthKit / Health Connect) | A browser can't count anything while closed |

## Update 6 (5 Dec 2026): weather-driven snow, movement rewards, a cleaner codebase

The owner's calls: snow should follow the current weather, not the season; the reach should grow by 20 %; build the web-possible parts of the movement design ("I agree with all your recommendations"), mobile first; clean up the code; write a full README and a Unity guide.

| Topic | Decision | Why |
|---|---|---|
| Winter look | Replaces `WORLD.SNOW_COVER`. Snow when it's snowing or ≤ 0 °C (`SNOW_BELOW_C`), frost ≤ 5 °C (`FROST_BELOW_C`), otherwise the season's greens. Snow is white with light-blue ice and darker slate streets; no grey winter sky by default | A mild December with snow on the map felt wrong in the field. The old snow palette read as grey |
| Lost palette updates | MapView tracks its own "style ready" flag instead of `isStyleLoaded()` | `isStyleLoaded()` is false while tiles load, and waiting for `style.load` (which fires once) dropped the change, which was part of why snow looked grey |
| Reach | 30 → 36 m | Owner request |
| What counts as movement | In-game distance only, in steps ≥ 5 m; jumps ≥ 60 m and drift (< 0.25 m/s) ignored; demo mode counts (for testing) | Browsers can't count while closed (MOVEMENT-REWARDS §2). The filters keep GPS noise and teleports out |
| Speed bands | Walk/run 100 %, bike 50 %, vehicle 0; a pill after 20 s above walking pace says what still counts | From the research numbers; wildlife stays a walking activity |
| Buddy | Animals only; hearts per km by rarity, ×2 in its favourite biome; 4 bond levels with perks (gifts, sensing, calmer encounters, best-friend stickers); moods without text (hops when happy, curls up when idle) | The open-app reward the web can actually offer, tied to the sticker book and the biomes |
| Rescue & recovery on the web | Patients recover with in-game km; Liberate always gives one (seeded per place), sanctuaries 25 %, cleared areas 30 %; 1 home slot + foster slots | Proves the loop before native, and gives Liberate a lasting consequence |
| Milestones on the web | Trail markers (signpost + bubbles, 15/day), weekly goals 5/25/50 km (Monday, local), calendar without streaks, distance and biome badges | Cheap to build on in-game distance; the proposal had goals native-only |
| Feedback | One queued "moment card" style for level up, weekly goal, rescue, release and bond level; everything else is bubbles, the signpost and small toasts | Few words on the main view, and bursts of events (a km can bring several) don't pile up |
| Code layout | main.js (1,300 lines) split into `js/app/*` around a shared `app.js`; `core/walking/movement.js` new; `ui/walks-ui.js`, `ui/screens/moment.js`, `ui/base/format.js` new; unused builders, CSS and legacy fields removed | Readable modules for the next agents, and a clear line between rules (`core/`), glue (`app/`) and drawing (`render/`, `ui/`) |
| Native plan | docs/UNITY.md: what must stay identical, what the web skipped, P0/P1/P2 priorities, choices for map rendering and the data pipeline | So the Unity work starts from the same direction and doesn't lose the deterministic world |

## Update 7 (6 Dec 2026): camera defaults, physical claiming, a deeper photo game, rescue landmarks

From playtest feedback the owner passed on.

| Topic | Decision | Why |
|---|---|---|
| Camera defaults | Reach 100 m; drag and zoom sensitivity 1.0 (settings v3 resets saved values once); start zoom 17.1 (25 % further back); the tilt curve's zoom stops compressed by 1.25, so it reaches the horizon at z18 | The owner's numbers. 100 m is far larger than Pokémon GO's reach: it's listed as hypothesis H1 in GAME-STATE.md to watch in playtests |
| Stops | Tapping a stop opens a full-screen card: spin the disc (a turntable that follows the finger and coasts after a flick; about one turn claims). The quick Visit button stays (one stop per tap, ×N shown). Captive places: press and hold the disc (1.1 s) to open the gate | Pokémon GO's spin is satisfying because it's physical; the quick button keeps collecting several stops in a big reach fast. Hold-to-open suits "opening a gate" better than a spin |
| Photo game | Full screen, the animal's own 3D model, tap anywhere (no Snap button) | The owner asked for an uncluttered, centred action; the 3D model makes the moment feel like meeting the animal |
| Depth | Three bonuses: **Moment** (timing: it looks at you), **Close-up** (distance: pinch / drag up, raises nervousness), **Good light** (angle: walk around until the real sun is behind you). Nervousness drives the escape chance. Tips unlock one at a time as you play | Pokémon GO's throw has three skills (timing, distance, curve) that beginners can ignore. Ours has three too, each visible on screen (sparkles, the zoom bar, the sun icon), and ties to the real world (the sun). Close-up vs calm is a real trade-off |
| Keepsakes | The reveal card shows the photo you took; the sticker book keeps your best photo per species (tier + bonuses) | Photos as keepsakes (from the Photo Garden brief); a reason to photograph a species again |
| Rescue clarity | Captive places and sanctuaries are landmarks: bigger, with light beams drawn from 1.5 km (beyond the draw limit), bright while an animal waits. Sanctuaries give one patient per day (was a 25 % chance). Bag → Care lists the nearest rescue places | The owner hadn't met a rescue in a playtest. Rare places are fine, but they must be easy to find (like gyms), and a fixed daily rule is clearer than a hidden chance |
| Battery | The map stops updating while a full-screen view (photo game, place card) covers it | Two WebGL scenes at once are heavy on phones |
| Research | docs/ROOST.md: what Roost does and what to borrow (camera gear as the pollen sink, no-loss daily notes, a field passport, postcards from released animals, seasonal expeditions; not loot boxes, resetting streaks, AI art or leaderboards). docs/GAME-STATE.md: inventory, content numbers, gaps, and a playtest plan with hypotheses | The owner asked for both |

## Update 8 / build 9 (6 Dec 2026): stamps, credits, build numbers, a clean structure

| Topic | Decision | Why |
|---|---|---|
| Build number | `js/version.js` (`BUILD.number`, shown in the debug panel header and logged at start); bumped with every pass the owner commits, matching the History in AGENTS.md. This pass is **build 9** (history items 1–8 were the earlier passes) | The owner needs to see on the phone whether a deploy arrived (Pages caches for 10 minutes) |
| Map credits | No (i) on the map. Credits on the intro screen, in the context popover and in the debug panel (`data/screens/credits.js`) | The owner wanted the (i) gone or closed. The OSM attribution guideline allows a start-screen credit plus licence links in an easy-to-find menu; a debug-only credit would not be "easily locatable", so the popover has them too |
| Stamps (field passport) | Place stamps (one per real place claimed) and area postmarks (neighbourhood, village or town) that list the places stamped and species photographed there. Bag → Places became Bag → Stamps (its stats kept). Greyed stamps for places nearby without a stamp | ROOST.md recommendation 3, chosen by the owner: a collection of places "akin to the animals we snap" |
| Area names | From the `place` labels in the OpenFreeMap tiles (z12 for the area, z10 for the city), not from a geocoder | Nominatim's usage policy forbids automatic reverse lookups ("periodic requests from apps", "reverse queries in a grid") and limits the whole app to 1 req/s. Tile labels are free, already cached, and the same for every player (useful for any future social feature) |
| Code structure | `js/app/` one module per feature; `ui/` split into screens, HUD, menus + one module per tab, place card, photo game, bubbles; `data/world/world-labels.js`; shared `services/world/vector-tiles.js`; `config.js` grouped by feature with a table of contents; one stylesheet per feature | The owner asked for a clean, readable, maintainable codebase "split clearly between the features", ready for additions. No features were changed; config values were checked identical before and after |
| Small unifications | Group nouns in one place (`CONFIG.GROUP_NOUNS`, so fungi are "mushroom" everywhere, as the photo game already said); place-kind icons in `POI_KINDS[k].icon` | The same lists lived in two or three files |

## Update 9 / build 10 (7 Dec 2026): plants are studied, an effortless spin, the home-screen status bar

| Topic | Decision | Why |
|---|---|---|
| Plants, trees, fungi | A separate calm photo mode (`SNAP.PLANT`): focus brackets that pull in and out slowly, no blur (any tap is at least Clear), no escapes (the old "Wind!" is gone), no nervousness, moments or berries; the tier and Good light still count. The map button says **Study** with a leaf | The owner saw the nervous "!" on trees. Plants don't flee, so the player should feel the difference: animals are a skill game, plants a calm study that still rewards a good photo |
| Stop spin | Any swipe of 24 px across the disc claims and spins the stop | The turntable needed about a full turn and felt heavy on a phone; the owner wants no challenge here, like Pokéstops |
| iOS home-screen bar | `apple-mobile-web-app-status-bar-style: black-translucent` (the map runs under the status bar), a soft top shade in standalone mode, and `theme-color` following the sky | iOS painted the static `theme-color` as a blue bar in the home-screen app. Unverified on a phone: iOS may only pick up the tag when the app is re-added |

## Update 10 / build 11 (7 Dec 2026): a solid photo game, the iOS status bar, quiet Overpass failures, a copyable log

| Topic | Decision | Why |
|---|---|---|
| Photo drag | Sideways drag turns the animal with the finger (`yaw += dx`) | The owner found the old direction reversed |
| Photo timing | A dashed target ring (the outline) plus the breathing ring, which lingers near it (`SNAP.RING.DWELL` 1.5). The tap is judged on what was on screen at touch-down (best of the last 60 ms), not at lift-off | With only a colour change, players react instead of anticipate. Measuring at lift-off (~100 ms after the touch) turned "I tapped on green" into "Blurry". Green time per crossing went from 0.29 s to 0.48 s for commons, and from 0.09 s to 0.19 s for very rare |
| Repeatability | A session counter guards every `await`; `phase` gates input; a 380 ms rest after a miss; the flow closes the screen on any error; every 3D resource is built once (tested flat over 120 open/close cycles) | "Solid and repeatable thousands of times" (owner): no stale shot resolving the next one, no double film on a double tap, no stuck screens, no GPU leak |
| Photo look | Eye-level camera fitted to the animal's size; a sky dome with the real sun's glare (Good light becomes visible); clouds by weather; stars at night; a soft shadow; a dappled ground; biome scenery (trees in forests, reeds by water, rocks on mountains), instanced; shutter blink, blur on a miss, fading hints, a polaroid that develops | The scene was a flat green plane seen from above with a tiny animal. A wildlife photo is taken at eye level against a background. The reveal for species you've met is shorter (no fact), with "Best photo yet" when it beats your record, because players repeat this most |
| iOS status bar | `<body>`'s background and `theme-color` follow the map's sampled top-edge colour; full-screen views set their own; overlays get a solid colour under their gradients | Build 10's `black-translucent` didn't remove the blue bar. Community findings that agree with the WebKit source (not Apple docs): Safari 26 colours its bars from the page (a full-width fixed element's background, else `<body>`'s), not from `theme-color`, and some iOS 26.x/27 builds draw an opaque bar in home-screen apps anyway (WebKit bug 301994). Whatever iOS does, the bar now matches the top of the screen. Unverified on an iPhone. Sources: joe-bell/skills `apple-web-app` references (theme-color-and-status-bar, ios-26-notes) |
| Overpass | Endpoints: overpass.private.coffee and maps.vk.com (the new host of maps.mail.ru). overpass-api.de removed. An HTML answer is a failure; the endpoint that answered last goes first; failures are log lines, not toasts | The owner's start-up error was private.coffee answering 200 with an HTML page. The OSM wiki (Dec 2026) says the main instance's policy discourages "websites and apps that only use OpenStreetMap data"; private.coffee and VK welcome any project. Both failed once in testing (HTML, 504), so OSM detail remains at the mercy of public servers; tile places and Wikipedia fill in |
| Debug log | `services/debug/console-log.js` records console calls, uncaught errors and rejections (600 lines, plus 300 from the last session in localStorage); Debug › Log › Copy log adds a device header | The home-screen app has no developer tools. The owner asked for a log they can paste into the chat |

## Update 11 / build 12 (8 Dec 2026): a fuller map, more wildlife, a sturdier codebase

| Topic | Decision | Why |
|---|---|---|
| Vanishing pins | Draw radius 1200 m (more when zoomed out), at most 360 objects; beyond 220 m things are pins (two instanced meshes, colour per instance, size grows with √distance); places get at least half the budget | The owner saw pins disappear while zooming in. The radius was 400 m and only grew when zooming out, but zooming in tilts toward the horizon. Measured at zoom 18.8: 3 objects on screen before, 25 after |
| Spawn density | Higher base densities (towns 0.035 → 0.16, parks 0.36 → 0.38, active 0.75 → 0.85); points within 70 m of a stop spawn at ≥ 0.75; plants, trees and fungi at night too; generated 700 m out | "Like Pokémon GO, especially in towns and near the stops." Central London went from 1 spawn within 300 m to 24; a winter night in Regent's Park from 24 to 72 within 320 m. Each point still re-rolls every 30 min (unphotographed ones are replaced) |
| Stops for the boost | From the z14 tiles' `poi` layer (`BiomeMap.placesAround`), not from Overpass or the rendered map | Overpass answers and on-screen tiles differ per phone; the seeded world must not. Checked with two fresh tile loads |
| Clearing | Radius 80 → 50 m; a spot counts once photographed after the visit, even if it re-rolled | Stops now draw ~9 spawns within 80 m that rotate while you work; 50 m keeps the effort at the old ~4 |
| Code review | A fresh-eyes review (agent) found 25 issues; fixed: frozen roamers and stale models, rewards paid only when their card played, double level ups, tile fetches without timeout, the buddy jumping on re-centring, photo rules and the snow rule outside core/, drawing code in app/, duplicated helpers and dead code | The owner wants a clean codebase for the Unity port. Left for a follow-up: clearing, rescue, distance filter and buddy perks into core/, label-as-key checks, golden-output tests |
| Unity | Not yet: validate the loop on real walks, finish the port contract (all rules in core/, golden tests), then start P0 while the web stays the sandbox | The web is still the fastest way to find the fun; native wins on background distance, notifications, screen control and performance |
| Port contract | Every game rule now lives in core/: clearing and roamers (`core/wildlife/clearing.js`, with the biome and context saved at clear time), rescue (`core/care/rescue.js`), the distance filter (`core/walking/distance.js`), buddy perks and moods (`core/walking/buddy.js`), groups (`core/wildlife/groups.js` over one `CONFIG.GROUPS` table), drops by level (`core/progress/inventory.js`); place kinds carry their action texts and rescue role; movement takes its clock everywhere. `tools/golden.html` runs 16 golden cases against `tools/golden/*.json` | The owner asked to do the follow-up from the review here. A C# port needs one place for the rules and something exact to diff against; the golden files are that reference, and they also catch accidental rule changes in refactors |


## Update 12 / build 13 (10 Dec 2026): names for the Unity models, a calmer photo screen, collectible skins

The owner's decisions of 10 Dec 2026, made for the web and the Unity port together. The web is the reference: the rules
are in core/ with golden cases, and the Unity port follows them exactly (docs/UNITY.md).

| Topic | Decision | Why |
|---|---|---|
| Catalogue v3 | Nine real wild species added: European wildcat (rare, forest), golden jackal (rare; palearctic and indomalayan farmland, wetland, forest), konik (uncommon; meadow, wetland), grey wolf (very rare; palearctic and nearctic forest, mountain, meadow), European pond turtle (rare; wetland, water, sunny days), chimpanzee (rare; afrotropic forest), red junglefowl (common; indomalayan forest), Bengal tiger (very rare; indomalayan forest, wetland), little penguin (rare; australasian beach and water at twilight and night). Mute swan and roe deer already existed. Each uses the closest existing archetype on the web (cats, dogs, wolves, tigers → carnivore; konik → deer; junglefowl → songbird; penguin → waterbird; chimpanzee → squirrel; turtle → reptile) | The Unity prototype has animal models (Kitty, Dog, Horse, Chicken, Tiger, Pinguin, Chimp, Swan, Deer, Wolf, Turtle) whose names must match what spawns. Real wild species keep the field-guide promise (the konik is the semi-wild horse used to graze reserves). Adding species changes the seeded picks wherever they fit: a deliberate, one-off reshuffle |
| The animal stays put | In the photo scene the animal keeps the heading it opens with (a seeded three-quarter view): no turning to face the camera, no wandering, no dash out of frame. A Moment is its pose (stands taller) and the sparkles. Dragging sideways still orbits the camera (scenery and sun move; Good light still works) | The turning and dashing looked odd: an animal that spins to follow the camera and sprints off-screen doesn't read as wildlife. Unity has real models and animations; one simple rule keeps both apps alike |
| Moving startles it | `nervousnessStep` gets `moving` (0…1, the orbit speed over `NERVOUS.MOVE_FULL_DEG_S` = 120°/s): nervousness rises by `moving × MOVE_RATE` (0.3/s, halved with a berry) and settles only while neither close nor moving. Without `moving` the old rule is unchanged | Walking around for good light needed a cost, or the best move is to spin wildly. With these numbers, orbiting slower than ~30°/s still calms it (break-even where 0.4·moving = 0.1); a half circle costs ~0.3 at 60°/s and ~0.45 at full speed |
| Startled! | An escape no longer animates: the shot shows "Startled!" (the scene smeared as if it moved), the film is used, nothing is recorded, and the player can shoot again after ~1 s | With the animal staying put there is nothing to run off; a lost, blurred shot is the honest fail state and stays quick to retry |
| Skins | Five colour skins for every catalogue entry (plants too: colour variants of flowers, trees and fungi read naturally): Classic 50, Golden 20, Dusky 20, Ember 5, Frost 5 (weights). Seeded per encounter: `skinOf(worldSeed, instance)` = weighted pick with `unit(hash32(worldSeed, hashString(instance), 7))`. Spawns and roamers carry `skin`. The look is the species tint blended toward the skin's colour by its `mix` (per RGB channel, rounded half up), listed in `CONFIG.SKINS` so Unity can match | A bigger collection without more art: every species gains five things to find. Seeding keeps the world shared (two friends at one spot see the same Ember fox). A blend toward a named colour keeps each label true (a golden fox is golden-ish) and is exact integer maths in any language |
| Shiny | A local roll per player, not seeded from the world: `isShiny(playerSeed, instance)` = `unit(hash32(playerSeed, hashString(instance), 8)) < 1/256`; `playerSeed` is a random uint32 made once per device and saved (`player`). Its look is the tint's complement, shown in the photo scene with twinkling stars (on the map the spot shows its seeded skin, so the shiny is a surprise up close). It replaces the look; the encounter's skin is still recorded | Stable for that player and encounter (reopening can't re-roll it), but nobody can predict another player's shinies or share a "shiny spot" |
| Collection | `observe()` records `data.skins[species]` (skin ids in first-seen order) and `data.shiny[species]` (first time); both absent until something is recorded. The reveal card names the look ("Dusky look", "New look!", "Shiny!"); the sticker book shows five skin dots and a shiny star per found species. No XP for skins yet | Old saves and the golden `collection` output stay valid; rewards for looks can come later once the collection proves fun |
| Shared hashes | The hashes and the weighted pick moved to `core/base/hash.js` (spawns.js re-exports them) | spawns.js attaches the skin and skins.js needs the hashes; a shared module avoids the two importing each other |
| Golden cases | `photo` gains a `moving` sequence and `orbitMoving`; a new `skins` case (skins of fixed ids, the counts over 10,000 ids, shinies for a fixed player seed and over 100,000 ids, the look tints, a collection with skins and a shiny). The golden page now compares the output before the catalogue version, so a catalogue bump shows "same output" for untouched rules | The Unity port must reproduce these numbers exactly; the catalogue bump would otherwise flag every case and hide the real differences |

## Update 13 / build 14 (11 Dec 2026): one close button, a nervousness meter, a seasonal photo backdrop

| Topic | Decision | Why |
|---|---|---|
| Closing | One round white X at the bottom centre for every sheet, card and full-screen view, in both apps | The owner's request (Pokémon GO style): one place for the thumb, one thing to learn |
| Nervousness meter | A slim bar under the photo screen's title, green → amber → red, with a beating heart | The Unity app had it first, and it reads better than a "!" that appears too late |
| Photo backdrop | The Unity app's layered landscape, ported: ground, hills or a town edge, water, tree lines, flowers by season, rain and snow. Built once, repainted per opening | A photo needs a background; the biome and the season should show in it |

## Update 14 / build 15 (22 Dec 2026): real models everywhere, rescue places everywhere, a full clean-up

The owner's request: clean the project up, improve the performance, show "as many real ones as possible rather than dummy
points of interest", and make rescue places much less rare. The owner's choices on 22 Dec: no real businesses, only
symbolic spots for kinds of business; symbolic scenes; the farms of their own Animal Farming Atlas; farm animals as
patients; about three rescue places within 500 m. Rules are shared with the Unity app.

### Drawing hundreds of real models

| Topic | Decision | Why |
|---|---|---|
| Where the time went | Measured in Regent's Park at phone size: 110 full models + ~310 pins took 70 draw calls zoomed in and **852 zoomed out** (2.4 ms of CPU a frame) | Every model was a handful of meshes with its own materials, plus a shadow, a ring and a marker each. The dots were cheap; the models weren't |
| One mesh per model | Every model is data; its parts are merged into one mesh, each vertex carrying its own paint. The object's own colour (tint, skin) is mixed in by the shader | One material for everything, so copies can be drawn together |
| Three levels | Full (moving parts, effects) within 130 m or in reach, at most 32; a one-piece copy with about half the triangles up to 1,200 m; a pin beyond | You can only tell moving wings from a still pair up close. All copies of a kind are one draw call, and the GPU moves them (hop, sway, float), so they cost no work per frame |
| Result | ~700 models in ~50 draw calls; 0.3 ms of CPU a frame zoomed out (was 2.4), the whole frame 1.8 ms (was 4.5). Zoomed in the frame costs the same as before with six times as many real models. 3,300 decoys still drew in 3.2 ms | Not measured on a phone. The debug panel has decoys and limits to find one's ceiling |
| How many | At most 800 things within 1,200 m (places get at least half), wildlife generated to 1,000 m instead of 700 | In a park that's everything there is |
| Beams | One per 90 m of rescue places | London Zoo's thirty enclosures were a wall of light |
| Frame rate | 60 a second while you touch the map or something big moves, 30 otherwise | Most of a walk is standing or walking calmly; fewer frames save battery and heat |
| Terrain | Height tiles at z12 | Finer ones exist only in some countries: elsewhere every request was a 404, again and again (42 requests → 16) |

### More rescue places

| Option | Verdict | Why |
|---|---|---|
| **Symbolic scenes** (seeded, like the wildlife) | **Built** | Works everywhere, for everyone the same, without data or a server. It's honest as long as it always says it's a symbol, so the card says so every time and the scenes look like props, not like the building next to them |
| **Factory farms** from the owner's Animal Farming Atlas | **Built, verified sites only** | 18,294 sites with a label from official registers, permits, farm-transparency lists or a look at the satellite image. The model's own guesses stay out: pointing at an innocent farmer would be wrong. No names, only a position (~10 m) and a type; freed from 250 m, so nobody enters private land. They're clustered in a few countries, so they're a bonus, not the everyday source |
| Real businesses (butchers, fast food, fur shops, pet shops) from OpenStreetMap | **No** (owner) | Kinds of business exist only as symbolic scenes; accusing a named shop is a legal and moral risk, and the game's direction is no businesses. Butcher shops, on the map since the first builds, were removed; slaughterhouses and farm sheds stay, without a name |
| Animal testing, transport and slaughter statistics per area | Later | "The state of the area" could weight which scenes appear (more trucks near slaughterhouses, more nets by fishing ports). It needs a data set per region |

- **Density:** one scene per 500 m cell gives about three within 500 m; a new set every three hours, staggered per cell so
  they don't all change at once.
- **Which animal:** decided by the place (a pig farm has a pig; a snare a fox, deer, hare or mouse that lives in this region).
- **Farm animals** are their own group with six new models (hen, turkey, pig, cow, sheep, goat; ducks, rabbits, minks and carp
  use existing ones). They never spawn as wildlife. They leave for a sanctuary, because a hen can't be released into a forest.
- **Care** got three permanent slots (was one) and a ceiling of eight patients; beyond that a sanctuary takes the animal in and
  you get 25 XP, so a rescue is never wasted and never blocked.

### Clean-up

| Topic | Decision | Why |
|---|---|---|
| Models as data | `js/data/models/models.js` replaces the building code in `creatures.js` and `assets.js`; the Unity app reads the same file | Two apps, one set of models: a new animal is made once. The optional `.glb` loading went with it (nobody used it) |
| One id per place | The map tiles' feature ids turned out to be OSM ids × 10 + a type digit, so a place has the same id whichever source saw it first | Before, visiting a park known from the tiles didn't count once Overpass answered, and the animal waiting there could differ between two phones. Old saves are renamed once |
| The photo game | The encounter (ring, nerves, moments, berry, shots) is one core class with a golden case; the screen only draws it | It was the last big piece of rules inside a UI file |
| Docs | The history moved to HISTORY.md; AGENTS.md went from 65 KB to 28 KB | Agents read it at every start; it has to be short enough to be read whole |

---

## Update 15 / build 16 (22 Dec 2026): open land only, a wider circle, smooth loading

The owner's request: nothing in water or in inaccessible areas ("prisons, police, military, government areas etc."), a larger circle of
low-res points of interest on the horizon, keep the vegan businesses, and a loading screen if it helps. Then: only fully vegan places ("no
Starbucks"), and loading that isn't "super frequent and harsh" ("chunks or specific loading groups?").

| Topic | Decision | Why |
|---|---|---|
| Where closed ground comes from | The z14 map tiles the game loads anyway: land polygons (military, prison, railway, quarry, landfill, dam, school, hospital), aeroway polygons, road and railway lines, and points of interest | No extra service, instant, and the same for everyone, which the seeded world needs. Checked in real tiles: a barracks is a polygon, but most prisons, and all police stations and government offices, are only a point |
| Points become circles | Prison 200 m, court 50, police, town hall and government 40, embassy and fire station 30 | The tiles have no outline for them. Wide enough for the building and its yard; a wider circle would empty city centres |
| Overpass for exact outlines | Not used | Its public servers are too slow and too often down to decide what may be shown |
| Trams | Not closed | They run through streets and parks where everyone walks |
| A place on closed ground | Not shown, except vegan places, farms, captive places and sanctuaries | A shop next to an embassy is open to everyone; a farm is freed from 250 m away and a zoo from its gate |
| A place in water | Moves to the nearest bank with 50 m of land behind it, else 8 m | A lake's point is its middle. Without the 50 m, the Serpentine's stop landed on an islet |
| Water life | Stands on the bank: a spawn point on land with water within 30 m is a water spot 65 % of the time (density 0.5, was 0.32) | Water points themselves are empty now; the numbers keep about as many ducks as before, where you can reach them |
| Low-res models instead of pins | From 600 m: 30 % of the segments, parts under 16 % of the height left out | 36 animals stay recognisable at a fraction of the triangles; a pin says nothing |
| Size far away | Grows with distance *or* with zooming out, whichever is more | Both together made the far things bigger than the near ones |
| Loading card | Until the tiles around you are in: at least 0.7 s, at most 7 s | Making the spawns takes milliseconds; the wait is for downloads. The card hides things popping in one tile at a time. The limit keeps a slow connection from locking anyone out |
| Vegan places | Only fully vegan ones (`diet:vegan=only`), with their names (owner) | They're the friendly side of the game: naming them does them good. `diet:vegan=yes` only means there's something vegan on the menu, which let in coffee chains; an organic shop can sell meat |
| Loading | In chunks of 8 × 8 cells (280 m), nearest first, with a time limit per frame; a chunk is kept until you're 300 m past the edge | Everything was made again every 40 m or 15 s in one frame, and about 25 things came or went at once. Chunks of this size take well under a millisecond each and hold about ten animals |
| Growing, shrinking, fading | 0.45 s, 0.3 s, about 0.3 s | Even one new animal on time looks like a glitch when it pops |
| A web worker for the map tiles | Not now | It would have to copy the ground data back and forth, and pausing every 4 ms already removed every long frame. The next step if a phone still stutters |
| Checked | 0 of about 1,600 things in water or on closed ground in Regent's Park, at Wellington Barracks and in Amsterdam; the same in Pentonville, Venice, Heathrow and Paris | |
| Cost | Up to 26 map tiles around you (was 12); the page's memory 70–80 MB (was 50) | Not measured on a phone |

---

## Update 16 / build 17 (23 Dec 2026): the collection

The owner's request: "a proper collection panel … where you can see all the species you've encountered as a collection of film shots", a
page per species "with all the variants you've filmed encountered minus duplicates", with everything there is to tell (educational and
from the game: where and when, which variant, shiny, weight and height), and the whole menu made coherent, prettier and easier to navigate,
full screen if that helps. The direction below is mine; the owner left it to me.

| Topic | Decision | Why |
|---|---|---|
| The idea | The page is a photographer's light table: dark film on a light surface, amber numbers on the edge, a red pencil circle around the look you picked, prints lying on it | You collect with a camera, so the collection should look like what a camera makes. It also makes a half-empty collection attractive: a frame that isn't developed says "still to come", where a grey card says "missing" |
| Full screen | Both menus (Bag and Profile), with the tabs on top and the round X at the bottom, one level back at a time | A sheet left room for two rows of film. The X stays the only way out, as everywhere |
| Three views | My photos · Region · Here & now, as one switch with group chips under it | They answer three questions: what have I got, what's left, what can I find right now. The old book had region as the main list and "here & now" as a filter in it, and no view of only your own |
| Order in My photos | Newest first; the frame number is the order in which you met the species, and stays | The film grows at the top, so today's walk is the first thing you see. A number that never changes is something to remember ("my number 1 was a robin") |
| No duplicates | One photo per **look**: five colours + shiny = six per species. A better shot (tier + bonuses) replaces the picture; an equal one doesn't; every photo counts in the numbers | The owner's "minus duplicates, so only unique encounters". Size isn't a variant: it's continuous, so everything would be unique. Your smallest and largest are kept per species |
| Size and weight | Seeded per encounter: the average of three rolls between the smallest and largest a grown one gets, and one roll for the build, which moves the weight a little | Everyone measures the same heron at the same spot. Three rolls make most of them average and a giant (1 in 45) worth telling. No XP, like the looks |
| Facts | A curated file next to the catalogue: size, weight, family, status, life span, food, how to find it, two more facts. Statuses that sources disagree on are left out | Educational, offline and the same in both apps. No live look-ups (Wikipedia, iNaturalist): no network needed in the woods, no licence questions, nothing we haven't read. Drafted with AI, so a person should spot-check it |
| Unmet species | "Unknown bird": shape, rarity, biomes, season and time of day; no name, no facts | The hint is what makes you look for it; the name is the reward |
| Keeping the pictures | The JPEGs in IndexedDB (~50 KB per look, two sizes); what it takes to take them again in the save itself (`view`) | localStorage holds 5 MB in all. A browser may clear IndexedDB when it needs the space, so losing it must not matter |
| Taking a picture again | With the photo game's own camera and scene, one at a time, only while its frame is on screen (~10 ms each on a fast Mac) | It gives photos from before build 17 and animals from care a picture too, without any drawn images |
| Two crops | The print shows what you framed; the film gets a closer cut around the animal | At 105 px a robin in a park is an orange dot |
| Region counts farm animals | In every region | They live nowhere in the wild; you can rescue one anywhere |
| The map behind a menu | Not drawn | Nobody sees it. It saves battery, and leaves the graphics chip to the photos |

Checked in a desktop browser at 320, 375, 812 (landscape) and 1,280 px wide; not on a phone.

---

## Update 17 / build 18 (23 Dec 2026): every animal looks like itself

In the collection a photo is all there is to look at, and there a seal that was a grey fox stood out. The owner first agreed to give the animals behind the fox and the
ladybird their own shapes, then asked for "the correct and cool visuals for our animals", in simple shapes, before anything like cards.

| Topic | Decision | Why |
|---|---|---|
| How many shapes | 77, a closed list, made by hand | One per *kind* of animal, not per species: a jackal is a small wolf, a mink a dark otter. A new species mostly needs only colours |
| Colours | `coat` in the catalogue: `main` plus fixed colours for what differs (`light`, `head`, `cheek`, `dark`, `bar`, `beak`, `leg`…) | One tint made every songbird the same bird. Now a robin, a blue tit and a goldfinch are one shape in three coats |
| `tint` stays | The accent of icons, dots, rings and pages | It's picked to be readable on white; a swan's white isn't |
| Looks | A skin or a shiny changes `main` only | You keep recognising the animal: a blue shiny badger still has its stripes, a golden robin its red breast. No extra textures or materials |
| What a coat doesn't say | `cheek` and `crest` follow the head, `bar` follows the wing (`PAINT_LIKE`) | A coat only lists what's special about a species |
| On the horizon | The plain shape in the main colour | One draw call per shape there. Nearer, one per species with a coat: 140 draw calls instead of 85 in all, worth it |
| Names | `carnivore` and `bug` are gone: `fox` and `ladybird` | A shape is named after what it shows. "Carnivore" had taken in everything from a seal to a hedgehog |
| Size | Built to their own proportions, about as big on the map as before | Real sizes would hide a hedgehog. How big one really was is on its card |
| Spines, stripes, petals | Small functions in `models.js` that give a list of parts | They run at export, so the Unity app gets plain parts and needs no code for them |
| Quick wings | One new movement, `buzz`, for the bee and the dragonfly | A bee that flaps like a butterfly looks wrong |
| Rescue filters | Lists of shapes in one place (`ON_FOOT`, `PERCHING`, `ON_THE_SHORE` in `config.js`), for exactly the same species as before | The rule stays what it was; the golden case `rescue` guards it |
| Photos from before | Each picture is kept with a number made from its shape and coat; a different number = take it again | Otherwise your seal stays a fox for good. It works for every redraw after this one too, without a version to remember |
| Our own icons | One absolute path each (since build 23 those from Lucide and Tabler too) | The Unity app can draw a path, so it copies ours and no longer has 44 of them in C# as well |

### Film packs: tried out next to the game first (in the game since build 19, see update 18)

The owner asked how the art, facts and pack opening of the trading card game LIFE TCG could work here, and what we think. The answer, with the research, is
[FILM-PACKS.md](FILM-PACKS.md); in short: **a lost roll of film is our pack and a frame of film our card**, earned by walking, never for money.

| Topic | Decision | Why |
|---|---|---|
| In the game or not | A page of its own in `tools/film-pack/` | It changes what a collection means (seen or met), so the owner decides after trying it |
| Frames are drawn, not stored | Every frame is made from a few words of data (which animal, look, place, light, finish) | The same frame on every device, nothing to download, and it can travel in a link later |
| The shine | One shader, moved by tilting or dragging, never by the clock | A frame that lies still is still; and a phone only draws when something moves |
| Rarity | Finishes from the history of photography | A reason to be special that's also something to learn, instead of gold borders |

---

## Update 18 / build 19 (24 Dec 2026): lost rolls of film

The owner's answer to the try-out: **"Build them in"**, with the choices recommended in [FILM-PACKS.md](FILM-PACKS.md#decisions). That page has the idea, the odds and the research. This is what was
decided while building.

| Topic | Decision | Why |
|---|---|---|
| When a roll is decided | All of it is fixed, paid for and saved the moment the pouch is torn. The view only plays it | A reload or an empty battery can't lose it, and there's nothing to win by closing it |
| The luck | hash(player seed, rolls opened before, 40), plus the place and what you know | No `Math.random` in the rules: the app will give the same roll for the same save |
| Something new on each | The first of the five is picked from what you don't know yet: species first, then looks | A roll without anything new is the worst there is, and doubles are what people hold against real packs |
| Your own part of the world | Isn't among the places | What lives around you, you photograph yourself. A roll is a window to somewhere else |
| Seen and met apart | `found` next to `looks` in the save, `knows()` next to `has()` | Nothing that was there changes, an old save needs no conversion, and a found frame can't be taken for your own photo |
| A Perfect shot counts for good | Kept on the look (`perfect`), not read from the photo | A Sharp shot with two bonuses scores higher than a bare Perfect one. A *better* photo must never put you on plainer film |
| Frames everywhere | The collection, the looks and the buddy picker show the portrait on its film; your photo is large on the species page and on the back | Portraits read at 105 px; a robin in a park is an orange dot |
| Only what you hold is live | The pages show flat pictures of frames, kept like the photos. The light that slides over them while you scroll is CSS | A page of a hundred live frames is a page of five hundred textures |
| When a picture is made again | It's kept with a number made of everything on it (film, place, light, size, frame number) | A frame changes when you take a better photo; nobody has to remember to throw the old picture away |
| Its own canvas | Made when a roll opens, given back when it closes | The map, the photo game and the darkroom have one each, and browsers allow only a handful |
| The room | Red and dark for the film, white for the light table | It's a darkroom. It also sets this apart from the bright menus, so opening a roll feels like going somewhere |
| Sounds | Made in code, one button to switch them off, remembered | Nothing to download, nothing to license. The app can have recorded ones |
| Where you see that you have one | A canister on the bag, and a card on top of every view of the collection | A new player's collection opens on "Here & now". On "My film" alone they'd have missed their first roll |
| Names | The item "Film roll" is just **Film** now | "3 film rolls and 1 lost roll" asks for a mix-up |
| The try-out page | Gone; `tools/film.html` remains as the contact sheet | Two copies of one thing drift apart |
| The price | 500 pollen, as agreed | Counted with the real numbers it gives nearly nine rolls a week, not the five the design aimed at. The owner decides ([PROJECT.md](PROJECT.md#8-decisions-for-the-owner)) |

Checked in a desktop browser at 375, 390, 844 (landscape) and 1,280 px wide, with mouse, touch events, keys and reduced motion; not on a phone.

---

## Update 19 / build 20 (24 Dec 2026): both apps in step

The owner asked for a thorough check of both versions, with the web as the place where ideas start and the app following its rules. The app was two builds and a list of gaps behind. While closing those, the
question was each time: how do we make sure this doesn't have to be found out again?

| Topic | Decision | Why |
|---|---|---|
| What's written twice | Only drawing and the network. Every colour, shape, number, word, query and class of map feature is shared data, every choice a rule in `core/` | What isn't shared drifts: the app had its own icons, sky colours, texts and list of closed ground, each a little different |
| Golden cases that carry their questions | `tables`, `stories` and `tile`: the inputs are in the files, next to the answers | The other cases have their inputs in code, twice. A row added on the web is now a test in the app without anybody writing C# |
| Is a rule really guarded? | `tools/mutate.py` changes one operator or number in `core/` at a time and runs the golden cases | 638 of 2,465 such changes went unnoticed; now 234, many of them harmless |
| One command | `python3 tools/check.py`, with macOS's own JavaScriptCore | There's no build step to catch a wrong import, an unused function or a species without an icon. No Node needed, one second |
| What the map means | `CONFIG.MAP_CLASSES`: which tags are a park, a forest, a closed area; which articles are a place. Queries, tiles and biomes all read it | It was spread over several modules in both apps. The places a phone keeps are filed under a hash of the classes, so a change asks for them again by itself |
| Articles from Wikipedia | Only when the title *is* the place ("Primrose Hill"), not when it contains its name ("Queen's Hotel, Primrose Hill") | No real businesses or buildings in the game (owner) |
| How the world looks | Data (`atmosphere.js`) plus one rule that mixes it (`core/world/atmosphere.js`) | Season × weather × light × biome is a big table. 302,232 colours compared between the apps: none differs |
| The photo scene | Stays drawing code, but the app's files mirror the web's one by one, with the same seeds in the same order | As data it would be a language of its own. Mirrored, the same spot gives the same trees, stones and clouds in both: 21 scenes compared |
| Symbolic scenes | Where one stands is looked up once and remembered; what comes and goes is worked out from that | A look-up asks the map up to 30 times. Doing a hundred of them whenever a bird appeared was the longest frame after a jump, in both apps |
| `drawPage` keeps pictures | …and copies one that's on the page twice | Moving an `<img>` empties the place it was in. That was the empty frame the owner saw |
| Pictures of a page | The ones nearest to the middle of the screen first; not those off screen | A page of thirty frames shows what you look at first |
| Looking at every page | A script that opens them all (`tools/ui-check.js`), not pictures to compare | It says *what* is wrong (no picture, text cut off, a button under another), and doesn't fail when a colour changes on purpose |
| Lists of features and content | One page of features for both apps, checked against the files; one of content, written from the data | Lists kept by hand in five documents contradicted each other |
| In the app | One object with every part of the game (`AppParts`), one class per feature with the web's names | Someone who knows one app finds their way in the other |
| Letters in the app | The phone's own fonts | The web does the same; no licence, no download |
| Light in the app | No lamps in the scene: every shader asks one function | The map, the photo and the film each have their own light, as on the web; a lamp would shine on all three |
| Sharpness in the app | As many pixels as the web draws (`MAP.MAX_PIXEL_RATIO`), with 4× anti-aliasing | At 0.8 of the pixels without it, the app looked rougher than the web. With fewer draw calls it's still faster than before |
| Models from the animal pack | Five stay, six are gone | Only where it's the right animal in its right colours: a black house cat isn't a wildcat |

---

## Update 20 / build 21 (25 Dec 2026): a photo is enough

The owner played build 20 on a phone and asked six things: hide who an animal is until you're close, cut the tiny texts, something like Pokémon's types that also teaches photography, film that teaches respect for wildlife, currencies
that explain themselves, and rewards that fly without holding you up. They're one idea, really: *slow down, look, and let the photo be enough*. What was decided:

### Who's that?

| Topic | Decision | Why |
|---|---|---|
| Dark from where | 100 m, your reach (`RENDER.KNOW_M`) | It shows itself at the moment you can do something. Nothing to explain, one distance to learn |
| How dark | Its own shape in dark grey, with a grey ring | You can guess, and guessing is looking: is that a heron or a stork? One general shape for all would hide more, but teach nothing. The owner decides on the phone |
| What stays visible | Plants, trees, fungi, places, and your buddy's kind further out (*Senses its own kind*) | As asked. A buddy's sense finally does something you see |
| Once recognised, always recognised | For as long as it's there | An animal that goes dark again when you step back would look like a fault |
| From high above | Dark animals grow less when you zoom out (`QUIET_GROWTH`), and so do zoo enclosures without a beam | Two thousand grey blots hid the map |

### Two types for every species

| Topic | Decision | Why |
|---|---|---|
| Strong against, weak against | No. A role says what a species does for the others: it feeds, pollinates, hunts, recycles, builds a home | Pokémon's types are for fighting. In nature the interesting question is who needs whom, and that's what we want to teach. Together they go round in a circle, so no role is worth more |
| How many | Ten roles | Few enough to know by heart, enough to say something. Each has 9 to 27 species, so a filter always shows a good handful |
| Farm animals | A role of their own: **Free**. "Owes nobody anything" | Every other word would say what they're for. That's the point of the game in one chip |
| The second type | How you photograph it with respect, as a mode of a real camera (long lens, fast shutter, macro, night, portrait, landscape) | It ties the animal to the camera: whoever learns the animals learns to photograph. And it's what a wildlife photographer asks first: how close may I come? |
| It changes how it plays | `SNAP.APPROACH`: a wary animal gets nervous sooner when you come close, a tiny one hardly; a quick one has a faster ring | A label that does nothing isn't learned |
| Next to rarity and group | The chips took the place of other words, on every screen | It had to get calmer, not fuller |
| The words | Drafts, like the facts. A poppy has no nectar, so "Nectar bar" became "Bee café" | A person has to check them |
| Kept for later | Who belongs with whom (nettle and peacock butterfly, jay and oak), native or brought here, sounds, tracks and signs | The next layer: first know what each one does, then see it happen. It needs facts that somebody checked |

### Film that teaches respect

| Topic | Decision | Why |
|---|---|---|
| **At ease**, the bonus that pays most of the four | Its heart stayed green from the first moment to the shot | The best photo is the one the animal didn't mind. The game now pays for distance and patience, and the collection counts it: how many didn't mind you |
| Berries | Gone | Feeding a wild animal for a photo is what a photographer shouldn't do. It was the strongest button on the screen |
| The white flash | Gone | We say "no flash" and then flashed |
| At night | The photo is exposed longer than what you see (`EXPOSURE_AT_NIGHT` 4) | That's what a camera does. You see on the photo what you hardly saw through the viewfinder, and that's a small wonder |
| The camera's settings under every photo | Worked out from the approach, the zoom, the light, the weather and the film (`core/photo/exposure.js`), not saved | "420 mm · f/5.6 · 1/500 s" under a heron on a grey day, "130 mm · f/2 · 1/60 s · ISO 3200" under an owl at night: after twenty photos you see the pattern. Old photos have it too |
| Film by its speed | 200, 800, 3200, instead of Film, Fine and Pro | The better film was called "fine-grain", which is the opposite of what fast film is. Now it's true, and the number means something |
| The collection opens on your last photos | One strip of 36, a whole roll, in place of the statistics | Looking back is the reward. The numbers were asking for more |
| Freeing animals gives film | The first captive place each day has a lost roll | *Film instead of cages:* that's how you see animals from the other side of the world. Once a day, because a zoo has dozens of enclosures on the map |
| Kept for later | Watching without taking a photo, an exhibition of your favourites, giving a print away | Good ideas for the same goal; first see whether this lands |

### One use for everything

| Topic | Decision | Why |
|---|---|---|
| Pollen | Fills a ring round the bag. At 500 it empties by itself and flowers open around you, and animals come | It was a number that bought rolls in a menu. Now you carry it from photo to photo, like a bee, and see on the map what it's for. Nothing to press, nothing to explain |
| Where and when flowers open | Only after a photo on the map, on open land. A full ring waits, and glows | A bloom you can't see is a bloom wasted |
| Berries and seeds | Gone. **Meals** are for the animals in your care | Two things nobody understood, against one that says what it is. Feeding a patient is right, feeding a wild animal isn't |
| Lost rolls | From walking, the weekly goals, every second level, and once a day from a captive place; not for sale any more | Counted with the real rules: 7 in the first week, then 5 a week for somebody who walks 15 km and takes 40 photos. That's what the design wanted; with pollen it was 9 |
| What a level gives | A table (`LEVEL_GIFTS`): always film and meals, every 2nd level a roll, every 5th a foster place | A roll with every level emptied the catalogue in under three weeks. The profile shows what the next level brings |
| Old saves | A berry becomes a meal; seeds and saved pollen become the lost rolls they could have bought, 10 at most | Nobody loses what they had |

### What flies, and doesn't hold you up

| Topic | Decision | Why |
|---|---|---|
| Paid first, shown after | Everything is yours before the show starts. `rewardFlow` starts it, nobody waits for it | The map was blocked for up to three seconds after every photo |
| A tap ends it | On the map, a button, or when anything opens: it all lands at once | The owner: "should skip the animation" |
| How it looks | XP as sparks into the ring round your profile, pollen as grains into the ring round the bag, film and meals as things, in arcs, with one number that counts up | Bubbles with "+40" were labels that moved. Now you see where it goes and what it fills |
| Cards | A new level, a rescue, a stamp wait for a quiet moment (`later()`) | One message at a time |

### Fewer words

[UI.md](UI.md) has the rules and every screen. Why a budget: every line was good on its own, and together they were noise. A number per page, checked by a script, makes whoever adds a line take one away. Counted with the same collection in
both versions, the seven pages that aren't a list went from 902 to 376 words.

**A bug from build 20, found on the way:** the map kept the colours it started with, whatever the light or the weather did later. The colours had moved to a rule that no longer said which light they were for, and the check "did they change?" compared exactly
that. `tools/ui-check.js` looks at it now.

Checked in a desktop browser at 390 × 844, 320 × 568 and 844 × 390; not on a phone.

## Update 21 / build 22 (25 Dec 2026): wildlife from where you are

The owner: "local players should have about 100 species to discover if they're lucky (some species should come very rarely through migrations)", and: "real local differentiation (almost country-based, but preferably
subregion/climate-based or both) … a player from Lapland would get the Lapland-specific species most of the time, as well as a lot of Finland-specific species, Europe-specific species less often and then broader Eurasia species very
rarely. So there should be overlap and players can compare their collections."

Until now there were six parts of the world, and a player in Tokyo met Europe's animals.

### How many species are there?

| | Described | In the game |
|---|---|---|
| All | about 2.17 million | 739 |
| Insects | 1,003,000 | 51 |
| Flowering plants | 369,000 | 138 plants and trees (a few ferns, mosses and conifers among them) |
| Mushrooms, lichens | 158,000 | 15 |
| Spiders and their kin | 97,000 | 5 |
| Fish | 37,300 | 9 |
| Reptiles | 12,500 | 52 |
| Birds | 11,200 | 266 |
| Amphibians | 8,900 | 18 |
| Mammals | 6,800 | 162 |

Described: IUCN's count of 2025, as shown by Our World in Data. How many there really are nobody knows; the estimate most people use is 8.7 million, give or take 1.3 (Mora and others, 2011). So no list is ever complete, and the question is which ones a walker can
see and would know again. That's why the game has 1 in 42 mammals and 1 in 20,000 insects.

### Where a species lives

| Topic | Decision | Why |
|---|---|---|
| Rings, not one list per country | Around every place: a landscape with its own climate, a country or a few, a continent, the rest. A species counts for the nearest one it's at home in | It's what the owner described, and how nature works: reindeer in Lapland, but robins too. Nobody has to keep 200 lists |
| Countries | Only where they are a landscape of their own. Usually a few together ("Spain & Portugal") | Animals don't know borders. A list per country would be long and mostly the same |
| How often | Weights 8, 5, 1 and 0.3 per ring | Counted in 220 cities: in Lapland 58 % of what you meet is of the first ring, 16 % Nordic, 23 % European, 2 % the rest |
| Outlines drawn by hand | 60 rough shapes in 23 KB | A real map of ecoregions exists, but is hundreds of times bigger, has its own licence, and is finer than 739 species need. Both apps do the same sum with these |
| Regions on a border | They belong to one part of the world first. What lives nowhere but on borders counts for both sides | China is in two of Wallace's regions, so a roll from Southeast Asia had mallards and red squirrels on it. The panda is on both |
| Islands | `apart`: the continent around them doesn't count | Iceland has no frogs, squirrels or snakes. With Europe's list it would have had all of them |
| Not live from iNaturalist or GBIF | No | It needs a server or their limits, it can't be checked by a person, and two phones would see two worlds. They're a good way to *check* our lists later |
| Rare visitors | 1 % of the spots, a list with seasons per species | Rare enough to call somebody over. A visitor is never "around now" on its page: you can't go and look for one |
| Winter | `winters` for guests, `away` for who leaves or sleeps | Without it cranes stood in Siberia at −30 °C |
| Plants | Four picks in ten, between 0.3 and 2 times their own weight | With many more species, a winter night in Tokyo was 79 % plants |
| How many per place | Median 125 of 220 cities; 22 have fewer than 100 | Those are far islands, poles and deserts. Adding species there that don't live there would be wrong |

### How it's stored, and what it costs

| | Files | Compressed |
|---|---|---|
| Species: names, homes, times, types, colours, one fact | 374 KB | 93 KB |
| What the pages tell: sizes, food, family, facts | 298 KB | 87 KB |
| 128 shapes | 183 KB | 39 KB |
| Regions | 23 KB | 7 KB |

- **No pictures.** A frame of film is drawn on the phone from the shape, the colours and the place. Ready-made pictures only 200 pixels wide, of one look of the six, would already be 7 MB; this is 0.23 MB.
- **One shape, many species.** A new species costs a quarter of a kilobyte, a new shape about 330 bytes. Parts that only some of them have (a crest, a leopard's spots) are drawn when the colours name them.
- **Only what's around you is built.** Whatever the catalogue holds, 60 to 90 species stand within 2 km. In Amsterdam: 95 draw calls, 338,000 triangles, 3.5 MB of geometry.
- **What can come up is worked out once per moment and region** (0.5 ms with 739 species, 1.7 ms with 4,700), then every spot only draws a lot.
- So the ceiling isn't the phone, it's **the people who check the facts**. That's why there's a page to review them.

### Written by an AI, checked by a person

The new species, their homes, types and facts were drafted with an AI from what is generally known, as before: curated lists, nothing generated while you play. Statuses that seemed to have changed were looked up. `tools/species.html` is there to check the rest. What to look at first: is it really
there (the homes), would a walker recognise it (the picture), is the fact true.

Sources: [species described](https://ourworldindata.org/grapher/number-of-described-species?tab=table), [how many there are](https://ourworldindata.org/how-many-species-are-there), [Mora and others, 2011](https://journals.plos.org/plosbiology/article/info:doi/10.1371/journal.pbio.1001127).

### Instructions for agents, for newer models

AGENTS.md had grown to 498 lines, all of them read in every session. Now it holds what every change needs, in 150 lines, and nine tenths of the rest loads only with the code it's about. What went: history told as rules, words that only add pressure, the same fact in two places. What stayed: every prohibition with
its reason, and the owner's own words.


## Update 22 / build 23 (25 Dec 2026): one style

The owner: "another full-focussed pass on cleaning up and simplifying the UI of the entire game, every panel and screen … pick a style, colour-theme and font group and stick with it", because it looked "too AI-looking"; and "add filters so that players
themselves can quickly toggle between categories or search with text strings in their collection (like pokemon go)", and "the googlemaps and pokemon go double tap and hold to zoom in and out for easy one finger-use".

### What made it look like that

Not one thing, but a dozen habits at once, and all of them are what a generator reaches for first: a pale gradient behind white cards, soft shadows, an icon in a pale circle in front of every line, tiles with a number each, little headings in
spaced capitals, a pink pill next to a mint button, the system's own typeface in five weights, everything in the middle. Nothing said *this* game. Leaving out a few wouldn't have helped: a style has to say what it is.

### First answer: trail signs

Flat black and white, one yellow, corners of 6 px, letters after the signs in American parks. Clear, and it didn't look generated. But the owner found it "a bit stiff": "find something more playful and rounded, like the previous style but more
coherent. Make it robust and clean in the structure so that it's easy to modify in the future and consistent between the web and app prototypes". So what was good about the old look had to come back, without what made it a jumble:

| The look of build 22 | Signs | Now |
|---|---|---|
| **Good:** thick round buttons you want to press, a friendly green | lost | back: that *is* the style |
| **A jumble:** green, pink, gold, violet and blue wherever it looked empty | nearly no colour | ten crayons, and each has a reason: the page, what an animal does, the kind of a place |
| **A jumble:** every edge, corner and size chosen on the spot | one set | one set |
| **Stiff:** – | black bands, sharp corners, thin lines, boxes in boxes | bands in colour, round corners, thick edges, a few things a little crooked |

### The style: toys

| Topic | Decision | Why |
|---|---|---|
| The idea | What you press is a toy: thick, round, and it goes down | The world of the game is one of small bright toys, and the buttons lie on it. A style that's one sentence can be followed by whoever makes the next screen |
| Thick or flat | Only what you can press is thick | You see what's a button without an outline, a shadow or an arrow |
| Yellow | Means "you can do this now", and nothing else. One yellow button per screen | You find what to do without reading. As soon as a second thing is yellow it stops working, so a script counts them |
| What's chosen | Stays down, in the bright colour | As on a cassette player: you see which one is in |
| A crayon for every page | The band, the page and the edges of its buttons | You know where you are without reading, and it's the one place where the game may be as colourful as the animals |
| How the colours are mixed | In [Oklab](https://bottosson.github.io/posts/oklab/): five tones by the same recipe, each crayon at the lightness where it's at its best (`data/screens/crayons.js`) | With the same lightness for all, yellow came out as mustard and red as salmon. And a new colour is two numbers |
| Words on a colour | Always ink | White on yellow, lime or a light blue can't be read in the sun. `check.py` measures every pair (4.5 : 1) |
| Over the map | The same buttons with a darker edge | On snow a pale edge disappears |
| The typeface | [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c), 500 and 900. Free, SIL Open Font License | Compared on real screens with Grandstander, Sour Gummy, Baloo 2 and Zen Maru Gothic. It's playful without being a comic, it has a really heavy weight, and its strokes end like those of the pictograms. 42 KB for both weights |
| On film | Its own letters stay: narrow capitals, typewriter numbers | "The film collection looks amazing" (owner). A roll of film is an object in the game, not a screen |
| Things you carry | Ink pictograms, no colours of their own | Six more colours that meant nothing |
| The darkroom | Stays dark, with the same buttons | It's special because it's only there |

Looked at and left out: a naturalist's field guide (cream paper, serif letters: lovely, and the other thing every generated page does now; thin letters outside are hard to read) and a darkroom everywhere (gloomy, and hard to read in the sun).

### One source for two apps

| Topic | Decision | Why |
|---|---|---|
| Colours, corners, sizes | `data/screens/theme.js`, from which both style sheets are written | The app had a copy of every colour. That's how they drift apart |
| What a button is made of | `css/pieces.css`, for both: the app's sheet is translated from it (`tools/uss.js`) | Unity's style sheets are nearly CSS. What they don't have (distance between things, `:disabled`, chosen, unfolded) is written differently, by the same rules every time |
| What the app can't do | A check says so, on the web | You find out while you're drawing, not weeks later in the other repository |
| Seeing it | `tools/style.html`: every piece, a knob for every number, and the lines to keep | Nobody can judge a colour from its number |
| The words | `data/screens/words.js` | The same sentence in both, and all of them on one page to read through |
| The pictograms | One list, `data/screens/icons.js`. Those from Lucide and Tabler are written out as plain paths like our own (arcs became curves; every one compared with the original, dot by dot) | The app had its own drawing of some seventy, so a backpack, a paw or a roll of film looked different in each |

### Folded up, not thrown away

"Everything else (animal description, geotagging, camera info) can be hidden behind their respective collapsable fields": five folds on a species' page, named after the question you'd have (*Where and when*, *How to photograph it*). What you open stays open on the
next animal, so who likes to read about the camera sees it every time.

### Search and filters, as in Pokémon GO

| Topic | Decision | Why |
|---|---|---|
| The signs | `&` or `\|` = all of these, `,` `:` `;` = one of these, `!` = not | The same as [there](https://scopelyexplore.helpshift.com/hc/faq/1126-searching-filtering-your-pokemon-inventory/): who knows them, knows them here |
| Buttons | They write their word in the search field | One state instead of two, and pressing buttons teaches you the words |
| Two views, no third | *Here & now* became the filter **Now**, which goes with every other: `now & birds & !met` | A view for every question would never end |
| Half a word | Counts as the first word it could become, when nothing has that name | "mush" gave nothing, on the way to "mushrooms" |
| A filter without results | Isn't shown | An empty list is a dead end |
| Saved searches, like Pokémon GO's | Not yet | First see whether people search at all |

### Zoom with one finger

| Topic | Decision | Why |
|---|---|---|
| Which way | Down = closer, up = further | [Google Maps](https://developers.google.com/maps/documentation/android-sdk/controls) and [MapLibre](https://raw.githubusercontent.com/maplibre/maplibre-gl-js/main/src/ui/handler/tap_drag_zoom.ts) do it this way. Pokémon GO's [help](https://scopelyexplore.helpshift.com/hc/faq/1085-how-do-i-zoom-and-rotate/) only says "up and down"; Apple's maps go the other way |
| How fast | 96 px per level (MapLibre: 128) | From the closest to the furthest within the reach of a thumb |
| A double tap | One step closer | As everywhere |
| A tap on something | Works at once, as before | Waiting to see whether a second tap comes makes a game feel slow. Only walking in demo mode waits, 0.3 s |

Checked in a desktop browser at 390 × 844, 320 × 568, 844 × 390 and 1280 × 800, the zoom with simulated touches; not on a phone.

## Update 23 / build 24 (26 Dec 2026): a structure to grow in

The owner: "This app is now quite big in size and scope and we need to be able to handle it in chunks of functionality in content for future expansion", "clean up and remove any unnecessary code and assets", "too much code can lead to bloat and unmanageability,
check if you can refactor to make the code and structure more concise without losing features or content".

### What was in the way

Both apps were read whole, file by file, before anything moved. The layers held, but for a handful of small rules that had stayed in a screen. Inside a layer, though, there was no order. The web had 41 files of rules next to each other in one folder; the app had divided the same rules in seventeen folders with names of its own. In the glue, 15 of the 25
features were tied into one knot (in the app 17 classes): each called others, which called it back, so nothing could be read, tried or taken out by itself. And much of the app was in between: classes that carried words from one place to the next, a second version of what Core already said, tests that wrote the web's questions out again.

### Decisions

| Question | Decision | Why |
|---|---|---|
| Divide by layer or by feature? | **Both: layers on top, in each the same fourteen parts** | A folder per feature with everything in it reads nicely, but then nothing stops a rule from drawing. In Unity a layer is an assembly, so the compiler guards it; on the web `check.py` does. With the same names in every layer, a part is still found in one look |
| Which parts? | What a player would call them (wildlife, places, photo, film…), and base, models, screens and debug for what serves all of them | Names that came from the code ("spawns", "movement") meant something else in each app |
| In what order? | base → world → map → wildlife → places → photo → care → walking → film → progress → collection. A rule only uses parts before its own | Then the first parts can be understood, and changed, without the later ones. The collection knows about photos; a photo doesn't know there's a collection |
| How do features work together? | **Who has news says so (an event); who cares listens** | A stop that's visited doesn't know there's a HUD. A new feature that wants to know about visits needs no change to the stop |
| One list of numbers | A file per part, still one `CONFIG` | Nobody read 883 lines to find one; the app gets the same single JSON |
| Shared questions for the rules | A file per part, asked **by name** in the app | A new rule needed its question on the web, and a line in the app to ask it. The second was the one that got forgotten |
| Pages of the menus | A function that returns a page, and a row in a table | Each page had a way of its own to be opened, counted and drawn again |
| What did *not* get shorter | The content, the comments that say why, code that draws something different in each app | Shorter isn't clearer there. Nothing was squeezed onto one line to count less |
| TypeScript, a bundler, a framework | Still none | They'd bring a build step and packages to keep up with; the guards that matter fit in `check.py`, which takes two seconds |

### How we know nothing changed

Before the first change everything was recorded: 94 views of the web's pages at three sizes, with the place and look of every element; the style of the map in 216 combinations of season, weather and light; 233 pictures of film and photos; in the app 116 pictures of all species, places and photo scenes, and every step of
the play-through. Afterwards they were laid next to each other. What differs is in the history of build 24, each on purpose.

| | Web before | after | App before | after |
|---|---|---|---|---|
| Code, without content and tests (lines) | 19,974 | 19,511 | 40,922 | 34,446 |
| Content (lines) | 10,588 | 10,582 | the web's | the web's |
| Tests and tools (lines) | 4,198 | 3,924 | 3,977 | 1,951 |
| Features tied in a knot | 15 | 0 | 17 | 0 |
| In the repository | 3.2 MB | 3.0 MB | 71 MB | 40 MB |

**Longer than most, and left so:** the 3D scenes (`scenery.js`, `strip.js`, `map-objects.js`: 430 to 450 lines each) and their twins in the app. Each is one thing that only makes sense together.

## Update 24 / build 25 (26 Dec 2026): calmer, clearer, quicker

The owner, about builds 23 and 24: the colours are "a bit too bright and harsh and don't fit well together, find a suitable calming nature-inspired palette with colours that complement each other and the font(s)"; the circle of the photo game "doesn't always seem accurate", and it should
"showcase somehow which film-type was used (like in pokemon go you can see which pokeball you're throwing)"; "swiping between tabs in the inventory screen and swiping between species one by one"; the negatives of a lost roll take "too long to switch and can have some bugs where it doesn't switch"; the red line round what's new "looks amateurish".

| Topic | Decision | Why |
|---|---|---|
| Why the colours were harsh | Every crayon had as much colour as a screen can show, at nearly the same lightness | Ten colours that all want to be looked at first. Bright green next to pink next to orange is a toy shop, not a walk |
| The palette | Leaf, moss, gold, amber, auburn, blossom, bramble, heather, river, lake: a third to two thirds of the colour, and from dark to light instead of all alike | They come from the same place, so they go together. Gold has the most colour left, because that's the one you look for |
| Cream, not white | The paper, the pages and the words on dark crayons | White next to soft colours is the harshest thing on the screen. Build 23 had left cream out, as part of a field guide with thin serif letters; under these thick round buttons it's paper to draw on |
| Words on a colour | Cream on a dark crayon, ink on a light one; which, follows from the colour | "Always ink" only worked because every crayon was light. `check.py` still measures every pair |
| Pokémon GO's ball | The canister of the film, in its colour, is the button to change it; a strip of it closes round the animal as you shoot; it lies beside the photo afterwards | You see the choice before, during and after. Film is what this game throws, and it winds instead of flying at the animal |
| Why the ring didn't seem accurate | Three reasons. It breathed on while your finger was down, so you saw another moment than the one that counted. The target was a dashed line, without a width. And a better film made the window wider without showing it | The sums were right all along; the picture wasn't |
| The ring now | It holds still from the moment you touch, where it was at its best in the last 60 ms. The target is drawn from the same number as the rule (`window`), in its three parts. The ring is cream with a dark edge, and gold only on the gold | What you see is what counts, so a miss is yours, and you can learn from it. First the ring took the colour of the part it was over: then you couldn't see where in it the ring had stopped |
| Which way a swipe on a species goes | To the next species. A look is chosen by tapping its frame | The owner asked for "one by one". Two kinds of swipes on one picture would each be right half the time |
| A swipe, or a jump | The page follows your finger, with the next one drawn right beside it | You see where you're going before you let go, and can change your mind |
| How fast a negative develops | 0.2 s as a negative, then 0.5 to 1.1 s, by finish | Long enough to see what it is about, and short enough to do five times in a row. A finer frame may still take a little longer |
| When it develops | From when you've seen it, wherever it goes next; what's left does so on the light table | It used to depend on being in the gate at the right time, with no finger on it. Every way to be quick was a way to break it |
| What's new | A golden flower with one word, like a sticker on fruit | Gold means "look here" everywhere else, and a flower is what this game gives you. Left out: a glow (harsh), a ribbon (a shop), a coloured edge (that's how film says how rare it is) |
| Contrast, measured in the browser | Every word and pictogram on every page, against what's really behind it | `check.py` knows which colours *may* go together, not which ones do. It found pictures in cream on cream |
| The app waits | Only the web gets this now | The owner: "focus on the web for now to allow for faster prototyping and iterating" |

## Update 25 / build 26 (26 Dec 2026): a photo you feel

The owner: the circle "still doesn't feel very satisfying, can you work in a levelling and rarity system for the circle like pokemon does so that higher level and rarer pokemon get redder circles"; the slow motion near the middle "might be throwing off my capture"; "a sort of curve-ball equivalent"; "deep yet easy to understand,
easy to figure out but hard to master"; berries, "maybe more in the realm of smells", but "I wouldn't want to promote feeding wild animals". And sorting by newest: whatever you photograph again "should count as newest".

### One ring, two questions

What was missing wasn't an effect. The ring asked one thing, *when*, and the answer was always the same. In Pokémon GO it asks two: its size is about your throw, its colour about the Pokémon, and everything you can do changes the second one before your eyes. Its sum is known: the chance to get away is multiplied by itself for everything
that helps [1][2]. That fits photography well: rare and shy animals don't hold still, and what a photographer does about it is real.

| Topic | Decision | Why |
|---|---|---|
| What the colour means | How likely the photo comes out sharp: green, gold, orange, red | It's what a photographer worries about. Not "will I catch it": nothing is caught |
| The sum | 1 − (1 − start) ^ (everything that helps, multiplied) | As theirs: each thing always helps, the most where it's hardest, and nothing makes it certain. One number to tune per thing |
| "Level" of an animal | **How shy it is,** one to five, seeded per animal: bold, curious, careful, shy, very shy | A level is about fighting. That animals in towns let people come much closer than the same species in the country is well measured (75 studies, 212 species of birds) [3][4], so a town has the bold ones and a forest the shy ones. The shyest come only from level 7, so the circles get redder as you grow |
| What a shy one gives | 1 to 1.8 times as much XP and pollen | Harder has to be worth it. First it was up to 2 times; with everything else that came along, a photo paid a third more than before |
| The names of a tap | Good, Great, Perfect | *Sharp* now says how the photo came out, so it can't also be a kind of tap |
| When it goes wrong | "It moved!": a smear on the film, and what would have helped most | "Startled!" said you had scared it. This is an ordinary thing that happens to every photographer, and it teaches: come from the light, take a faster film, wait until it's calm |
| Why the ring slowed down | It was drawn as breath, a smooth wave, so it was slowest at its smallest: just where you had to act | The owner felt it before we saw it. Now it closes in at one pace and lands on the line, like a beat of music you can tap along with |
| The line at the end of the way, not in the middle of it | The ring lands on it and starts again | You see it coming all the way. With a line half-way you guess |
| **The curveball: turning the lens** | A finger on the ring goes round it, all the way; letting go is the shot, and only Great or Perfect will do | A throw makes no sense for a camera, but focusing by hand does: you turn a ring. The same three things that make a curveball good: a gesture that builds up, a risk, and something better if it works. It clicks, fills with gold, and the photo looks different for ever: the world behind is out of focus |
| How that looks | An average of 32 photos from all over a wide-open lens, all aimed at the animal | That *is* what a lens does, so it's right around every hair. A blur filter gives hard edges where the land meets the sky, and Safari has none |
| **The berry: a scent** | From photographing plants. You smell of the place, and an animal minds you less: calm at once, half the nerves, a pose soon | It gives plants a use for who only looks at animals, it costs a walk, and it changes *you*, not the animal. Left out: food, water, calls, lures of any kind. What photographers agree on is: no bait, no playback of calls [5][6][7]. **That hiding your smell helps is a game idea:** we found no source we could check. What is known is prettier: blue tits on Corsica line their nest with lavender, mint and yarrow [8] |
| A film for everything | 200 pays a fifth more; 800 and 3200 are surer, and see in the dark | Faster was simply better, so there was nothing to choose. Now a green ring asks for 200 and a red one for 3200 |
| The photo develops | In up to three steps, then sharp, or not | The wobble of a ball, in our own words. It's decided before the first step, a tap goes on, and one that was as good as certain is there at once |
| How much of it you're told | One tip at a time, first about what's different here, then about what you never did; after twelve photos hardly any | Easy to figure out is not the same as explained |
| Not only colour | The word by its name says how shy, the bar beside its heart fills up, the tip names what helps | Not everybody can tell red from green |
| Sorting by newest | By the last photo you took of a species or the last look you found, new or not; its frame shows that look | What you look for is what you just did. It went by the day you first met it |
| Sound on or off | A small round button on *Me* | There is sound in two places now, and it could only be turned off with a roll open |

### Counted before it was played

2,000 animals as they come, rare ones as rare as they are, for three kinds of players: somebody new, somebody who takes their time, and somebody who's good at it and uses everything.

| | Somebody new | Regular | Good at it |
|---|---|---|---|
| Films for a photo | 1.7 | 1.4 | 1.04 |
| XP for a photo (build 25) | 112 (87) | 114 (94) | 160 (111) |
| Pollen for a photo (build 25) | 124 (97) | 123 (103) | 163 (118) |
| First try sharp: common, bold to very shy | 91 to 63 % | 96 to 79 % | 97 % and up |
| First try sharp: very rare, bold to very shy | 29 to 16 % | 44 to 24 % | 89 to 79 % |

There's film enough for it: about 115 a week come in for somebody who uses 52 ([GAME-STATE.md](GAME-STATE.md#2-the-economy)). What can't be counted is whether it *feels* good: that's for a phone.

### Learning, and saving species: a plan first

The owner asked how the game could "focus even more on educating", with "what threatens them, how can I help". That's a direction, not a tweak, so it's written down with its evidence, seven ideas and an order in [CONSERVATION.md](CONSERVATION.md), for the owner to choose from.

### Sources (read as summaries, 26 Dec 2026)

1. [GamePress: catch mechanics](https://pogo.gamepress.gg/node/14516) · 2. [Pokémon GO Hub: catching](https://pokemongohub.net/post/guide/go-hub-guide-to-mastering-the-art-of-catching-pokemon/)
3. [Birds let people come closer in towns, Nature Communications](https://www.nature.com/articles/ncomms9877.pdf) · 4. [the same, a summary](https://www.eurekalert.org/news-releases/818418)
5. [Audubon: ethical bird photography](https://www.audubon.org/get-outside/audubons-guide-ethical-bird-photography) · 6. [National Wildlife Federation](https://nwf.org/Magazines/National-Wildlife/2016/JuneJuly/PhotoZone/Photography-Ethics) · 7. [Expert Photography](https://expertphotography.com/wildlife-photography-ethics)
8. [Blue tits and aromatic plants, University of Bergen](https://www.uib.no/en/node/59056) · [the study](https://bio.uib.no/te/papers/Mennerat_2008_Blue_tits_respond.pdf)

## Update 26 / build 27 (26 Dec 2026): draw a circle, and the animals first

The owner: "don't show the circle to capture by hand". Instead "a little tutorial the first time", in which you "draw on the screen a circle … and the app should grade the circle based on how good it is compared to a perfect circle. Then give extra points and extra capturing probability based on that, but a really bad circle should be worse
than just tapping at the right time"; it should "take the time into account so the circle finishes when the circle is at the *perfect* spot", but "an okay circle even when the timing is off should still be quite good". And about teaching: facts are "just for the curious few", never "shoved down anyone's throat, it comes off as condescending";
the view of the game is "the satisfying, quirky, cute animals and species collecting and feeling the dopamine of finding rare stuff and progressing".

### The circle

| Topic | Decision | Why |
|---|---|---|
| Two ways to take it | A tap is as good as its timing. A circle is as good as it's round, and never a miss | One clear question each. Somebody who can't time it can learn to draw, and the other way round |
| What a grade is | How far the line is off the circle that fits it best, on average, in parts of its radius; what's missing at the end counts too. An oval of 9 by 10 has 85 %, a square 58 % | It has to feel fair: small shakes cost little, a wrong shape a lot. The size and the place don't matter, only the shape, as on paper |
| What it gives | × 0.5 surer at 50 % and less, × 1.2 at 70 %, × 1.7 at 80 %, × 2.4 at 90 %, × 3.4 at 100 %; a tap gives × 1, × 1.5 or × 2.2 | The owner's own order: a bad one below any tap, an okay one above a Great tap also when it's off the beat, a good one above everything |
| On the beat | × 1.35, and a bonus of its own, when it closes where a tap would be Great | The thing to master once your circles are round. It can't save a bad one |
| Nothing on the screen asks for it | No handle, no ring to grab. A hand draws one, once each time you play, until you've done it | What build 26 had was a second thing to look at, all the time, for something you do now and then |
| A circle or a drag? | It's told from how it bends, after a sixth of the screen's width. Until then the line is only faint | The same finger walks around the animal and zooms. The one that was hard to tell: a thumb that swings along the edge. That bends as well, but the circle it's part of would be wider than half the screen |
| A second finger, half a circle, a call that comes in | Nothing happens, and no film is used | You never lose something by trying |
| What you see | The line in the colour of how round it is so far; as it closes it jumps into the perfect circle, with its percents. *Your best!* when it is | The grade is the reward, also when the animal moves |
| On the photo | A good circle opens the lens: the world behind is out of focus | From build 26, where it was the prize for turning the lens |

**Of a hundred first tries at a rare, curious animal, on the film everybody has, so many are sharp:**

| | Good · scribble | Great · okay (80 %) | Perfect · good (90 %) | excellent (96 %) |
|---|---|---|---|---|
| A tap | 28 | 39 | 51 | |
| A circle, whenever it closes | 15 | 43 | 54 | 62 |
| A circle, on the beat | 20 | 53 | 65 | 73 |

Counted again over 2,000 animals as they come, with players who draw as well as they'd likely draw: films for a photo 1.7 for somebody new, 1.3 for a regular, 1.03 for who's good at it (1.7, 1.4 and 1.04 in build 26); 112, 120 and 152 XP (112, 114, 160). So it's about as hard as it was, and pays about as much. How round people really draw on a phone, nobody has measured yet: these are made-up lines, from careful to careless.

### The animals first

| Topic | Decision | Why |
|---|---|---|
| Three places on every screen | The animal (who, how rare, new?), then what's next, then what there is to read: folded up, last | One order for all of them, so you never have to look for it ([UI.md](UI.md#what-comes-first)) |
| **Rare shows from afar** | A slim gold light over the rarest animal within 400 m, four diamonds on the sign, *Rare!* with a few notes as it opens | You felt nothing when something rare was near: it was one more dark shape. The light doesn't say who it is, so the surprise stays. One per 400 m: with all of them there were 38 lights in London, now 15 |
| **Quirks** | Eleven little movements, one for each shape of animal, as a few keys in the data | Cute is in how something moves. A *moment* used to be the same for all of them, a bit taller; now a Moment photo of an owl is one with its head tilted. Eleven, not 96: they cost a line each |
| **The shot list** | The six bonuses, per species, as pictograms you fill; all of them make its film one step finer | A reason to photograph a robin again, and it's the learning that pays: how near you can come, where the sun has to be. No new currency: the bonuses were there, nobody kept them |
| One thing you're getting further with, on the card after a photo | Of a new species the bar of your region, after that its shot list | Both at once pushed the animal off a small phone |
| *Me* shows your finest finds | Twelve frames, the finest film first, where your last photos were | To be proud of. The last ones are on top of the collection already |
| Teaching | *Field notes*: folded, last, on the page of a species and on the card. 131 species have a line for what goes wrong, with what helps in the same line, as something that's true: "Every one that stays helps, however small" | The research said the same as the owner, from the other side: facts alone hardly do anything, and a threat works better with what helps next to it ([CONSERVATION.md](CONSERVATION.md)). So it's there for who looks for it, short, and it never tells you what to do |
| When it does come by itself | Only when you can do something with it now: how to approach one that minds you, what would have helped after a smear, where to look for one you don't have | That's guiding. All the rest is teaching |
| Not done | Notes that open one by one, a list of who's at risk, promises, a quiz | Each of them makes reading a task |

### What I'd add next

1. **Who belongs together:** photograph a jay and an oak, and you have a pair. It's collecting first, and the only kind of knowing that leads you to a find. 2. **Lost rolls with a story:** five frames that belong together, like *They came back*. 3. **Guests of the season** as rare finds, by nature's own calendar. 4. **Two collections side by side.** In the plan: [PROJECT.md](PROJECT.md#7-the-plan).

## Update 27 / build 28 (26 Dec 2026): room to draw, pairs, and a wild corner

The owner, after playing build 27: "The new circle mechanic is good but the other mechanics of the capturing now get in the way (to get the sun right and get closer or further) … maybe need their designated dials". "I like the pairs, we can probably do a lot with that … Reward the player properly for finding pairs and add a way to *keep a look out* for a pair partner". "A basic implementation of a pokemon go style lure to get animals specifically
to show up around the player, in a more thought-out way". And: keep the code clean, look after the older parts, "Portrait is our focus", and don't make the photo screen "too busy, especially on low DPI phones … cut out the unnecessary bloat, or scale it appropriately".

### The photo screen

| Topic | Decision | Why |
|---|---|---|
| Who gets the picture | Only tapping and drawing | One finger that could mean three things was guessing, every time. Now what you draw on the picture is always a circle, or nothing |
| Two wheels at the bottom | One for walking round it, one for coming closer | Where your thumbs are already, and like the wheels of a real camera. Not a slider: that has an end, and walking round an animal has none |
| A lamp beside each | It lights up when a bonus waits: the sun behind you, close enough | You turn until it lights up, without a word to read. The gold on the wheel says which way |
| What went | The meter of its heart, the sun in the corner, the scale for how close you are, the corners of a frame, the large name | The wheels show how close and where the sun is; the heart lies on the ring's own line, where you look anyway; and "the name of the species can be quite small" |
| One hint at a time | After a drag on the picture: what the wheels are for | Who played 27 will try to drag. They get told once it happens, not before |
| **The sky** | Worked out for every dot on the screen, with a grain over it | The coloured stripes and squares came from painting the sky on a small picture, with the sun's glow added on top. A screen shows 256 steps of a colour, a sky has fewer than that from top to bottom, so every step was a stripe, each of the three colours at another height: pink, green. Grain hides the steps, as film does. The clouds were soft white blobs: with a wheel that finds the sun, you'd take one for it. They have an edge and a dark side now |

### Upright only

"Should we force everything to portrait now?" **Yes, as far as a phone lets us.** Every screen had a second layout for a phone on its side, and each new screen had to be looked at twice. They're gone; on a computer it's the same page in the middle.

- **Android:** the app on the home screen stays upright by itself (`orientation` in the manifest).
- **iPhone:** no web page can do that, in Safari or on the home screen: [caniuse](https://caniuse.com/mdn-manifests_webapp_orientation) and [firt.dev](https://firt.dev/notes/pwa-ios/) say iOS doesn't follow the manifest's [orientation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/orientation). So a card asks you to turn the phone back, and the game waits under it.
- **The Unity app** can simply lock it, when it gets this build.

### Pairs

| Topic | Decision | Why |
|---|---|---|
| What counts | Two species you *met*, also long ago | A roll shows you an animal, a walk makes you meet it. And an old collection should have something to put together at once |
| The other half stays secret | A riddle instead of a name, plus where and when to look | With its name it's a shopping list. A riddle you can solve while you walk, and *who* it is stays the surprise it always is |
| You put them together yourself | A button, two frames that slide together, a click | It's the moment the whole search was for. Done by itself, it would be one more message |
| What it pays | 250, 400, 600 or 1,000 XP by the rarest half, a lost roll, 1,000 pollen; both frames one step finer | "Properly": at level 5 that's a quarter of a level to a whole one. The pollen is one wild corner, so one pair helps you look for the next |
| Why they're one | Comes right then, in two or three sentences | You asked for it by looking. Before that it would be a lesson |
| Six bonds, not "friends" | Good for both, can't do without, a home, in balance, tags along, not what it seems | A lynx and a deer aren't friends, a hoverfly and a wasp aren't family. Each has its pictogram and one line, folded up at the end of the page |
| 82 of them | 147 of the 739 species | Checked one by one ([PAIRS.md](PAIRS.md)); three were dropped because the story wasn't true. Around London 23 can be finished, in Helsinki 21, New York 7, Nairobi 7, Tokyo 8, Sydney 8, São Paulo 3, Perth 1 |

### Looking out for a species

Three at a time, from any species' page or half a pair. It does three things and no more: a light on the map, first in a wild corner, a word on the card. **Why only three:** you should know them by heart, and they lie over the map. **Why the oldest makes room** instead of "take one off first": a list you have to tidy up is work.

### A wild corner: our lure

| Topic | Decision | Why |
|---|---|---|
| What a lure is here | Pollen lets flowers open where you stand, and animals walk in | Pokémon GO's lure and incense bring them to you by smell or by magic. Here nothing is called, fed or baited: it's a good place, so they come. That's also what's true about a corner of a park nobody mows |
| Why pollen | It was the only thing you carried that did something by itself | At 500 it emptied and flowers opened, wherever you happened to be. Now you choose when and where, and it's worth saving for |
| 1,000 pollen | A photo gives about 125: one corner in seven or eight photos, five or six a week for a regular | Often enough to plan with, seldom enough to choose the place |
| Who comes | Eight, one every three minutes; first the ones you look out for | One after another is a reason to stay and look. All at once you'd photograph them and leave |
| Never for certain | The chance by how rare: 100, 80, 50, 20 %. Every corner it stays away from adds as much again | With certainty rare isn't rare. With luck alone somebody loses five times in a row: now the fifth is sure |
| Only what could be there | Its region, its ground within 45 m, its season, its time of day; no trees, fish or crabs | You learn where it lives by choosing a better spot. The card says what's wrong *before* you pay |
| Guests give no pollen | XP and film's use as always | Eight guests would pay for the next corner, and you'd never have to walk |
| Not done | A lure on a stop for everyone (needs a server), a scent or a call (that's luring) | |

### The older parts, looked at one by one

What was still right: the seasons on both halves of the world, winter guests, the weather, goals, badges, signposts, rescue and care, stamps, clearing. What wasn't:

- **The tropics had a winter:** a snowflake, sleeping hedgehogs, snow on the hills. Now a climate without a winter says *Tropical*, and a note is only there where it's true.
- **Palms** stood on a beach in Scotland in July, and trees in warm countries were bare in January.
- **Your buddy** gave meals nobody needed; it gives pollen now, and senses the other half of its pair. **Green stops** give pollen too: with a full bag there was no reason to go there.
- **Care and Stamps** told how far a place is and in which direction, in words. Now you tap it and the map turns there. **Me** had numbers that went nowhere: each is a button.
- **When a file didn't arrive** the game said your phone couldn't show 3D. It loads again by itself, once a minute at most, and then says what's wrong.
- **At night almost half of the animals are one species.** Counted over the world, in every season: by day the commonest one is 16 % of what you meet, out of 19 species; at twilight 30 % of 9; at night 42 to 47 % of 6. Making "lives nearby" count for less when few are about brings that to 35 % only, and your own country's from 76 to 61 %. So the rule stays, and what the night needs is more animals.

### What I'd add next

1. **Animals of the night,** where a place has few. 2. **Pairs outside Europe.** 3. **Lost rolls with a story.** 4. **Two collections side by side.** In the plan: [PROJECT.md](PROJECT.md#7-the-plan).
