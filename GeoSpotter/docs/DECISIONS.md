# GeoSpotter: Phase 1 decisions

Researched and checked on **29 Nov 2026** against official docs. I live-tested the CORS and latency figures with real requests. Anything I couldn't confirm is marked *(unverified)*.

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

**Tiles: [OpenFreeMap](https://openfreemap.org)** vector tiles (OpenMapTiles schema) with **our own style** (`js/render/map-style.js`): bright and label-free.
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
| eBird, xeno-canto, Mapillary | Birds, bird song, street photos | keys (eBird's is personal) | — | non-commercial / CC | later |
| WDPA / Protected Planet | Protected areas | token, no redistribution | — | non-commercial | avoid (use OSM/OpenFreeMap parks) |
