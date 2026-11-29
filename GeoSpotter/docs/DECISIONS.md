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
