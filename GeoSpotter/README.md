# GeoSpotter

A location-based game prototype in the style of Pokémon GO or geocaching, about walking your city for the animals. It shows a tilted, stylised 3D map with your avatar at your real position, with nearby real-world places as 3D objects:

- **Good for animals** (parks, forests, nature reserves, animal shelters, vegan food): walk into range and you earn points.
- **Bad for animals** (zoos, aquariums, zoo enclosures, butchers, slaughterhouses, hunting stands, cow and pig sheds, fish farms): walk up and tap **Liberate** or **Bear witness** for points. This is symbolic, in-game only.
- **Everything else** (monuments, art, fountains, landmarks): it still lights up when you're near, but gives no points.

Links:
- **Live:** https://jeroencoessens.github.io/portfolio/GeoSpotter/ (the folder name is case-sensitive). It's also linked from the portfolio's **Field tests** section.
- **Demo at a desk:** add `?sim=1&debug=1` to the URL.
- **Why it's built this way:** see [docs/DECISIONS.md](docs/DECISIONS.md).

There's no build step, no backend and no API keys. It's static ES modules, with MapLibre GL JS 6.18.0 and three.js r187 pinned on jsDelivr.

## Files

```
GeoSpotter/
├── index.html               page shell, import map with pinned CDN versions, HUD, screens
├── manifest.webmanifest     "Add to Home Screen" app (full screen, own icon)
├── css/style.css            HUD, screens, debug panel (safe-area aware, landscape-friendly)
├── js/
│   ├── config.js            ★ every tunable: kinds & points, radius, colours, camera, terrain, sources…
│   ├── main.js              wires location → game state → rendering/UI; frame loop
│   ├── core/                engine-agnostic game logic (port this to Unity/Godot)
│   │   ├── events.js          tiny event emitter
│   │   ├── geo.js             haversine, bearings, destination point, angle helpers
│   │   ├── position-filter.js Kalman filter for GPS jitter + direction of travel
│   │   ├── game-state.js      player + POIs + proximity rule (enter/exit with hysteresis)
│   │   └── progress.js        points, visits with cooldown, liberations (saved on device)
│   ├── services/
│   │   ├── gps-provider.js    watchPosition + compass (incl. iOS permission)
│   │   ├── sim-provider.js    WASD / click-to-walk simulated location
│   │   ├── poi-sources.js     Overpass + Wikipedia fetchers, OSM tag → kind mapping
│   │   ├── poi-service.js     grid-cell loading, caching, fallback, back-off, progress
│   │   ├── tile-pois.js       POIs read from the map's own vector tiles + merge/dedupe
│   │   └── storage.js         localStorage with TTL and eviction
│   ├── render/
│   │   ├── map-style.js       our own game-like MapLibre style + terrain/hillshade
│   │   ├── map-view.js        MapLibre map + follow camera + drag-rotate/tilt + tap
│   │   ├── three-layer.js     three.js scene inside MapLibre (custom layer), on the terrain
│   │   └── assets.js          procedural low-poly assets (cage, barn, heart, sprout…) + .glb loading
│   └── ui/
│       ├── ui.js              screens, HUD, place card + action button, rewards, loading pill
│       └── debug-panel.js     readouts, teleport/search, toggles, GPS log export
├── assets/icons/            app icons (home screen)
├── assets/models/README.md  how to drop in your own .glb models
├── docs/DECISIONS.md        research and decisions
└── .claude/launch.json      local static-server config for Claude Code's preview (optional)
```

## Testing steps

### A. On your computer (5 minutes)

1. From the portfolio root (the folder above `GeoSpotter/`), start a server:
   ```bash
   python3 -m http.server 8000
   ```
   If you're inside `GeoSpotter/`, run `python3 -m http.server 8000 --directory ..` instead.
2. Open http://localhost:8000/GeoSpotter/?sim=1&debug=1 to start straight in demo mode with the debug panel open.
3. In the debug panel, open **Go to → London · Regent's Park & Zoo**:
   - The pill under the place card shows progress: map-tile POIs appear almost at once, Wikipedia after a few seconds, and full OpenStreetMap data once Overpass answers (sometimes 30 s or more).
   - Cages appear on the zoo enclosures. Walk into one (click the map, or WASD with Shift to run). The card turns red, so tap **Liberate +50**. The bars disappear, a heart floats up, and the paw counter goes up.
   - Walk to a park, tree or vegan café: you get points on arrival. It turns grey and pays again after 30 min.
4. Drag left or right to orbit the camera, drag up or down to tilt, and scroll to zoom. Tilt all the way up to see the horizon and sky.
5. Try the **search box**: type a place name ("Antwerp Zoo") or coordinates ("48.8584, 2.2945") and press Go.
6. Toggle **3D terrain relief**, **POIs from map tiles** and **Dense** (every shop and café becomes a grey "place") to compare.
7. To reload, use **Reload places**. To start over, use **Clear cache** (re-downloads places) and **Reset points**.

### B. On your phone (after deploying)

1. Commit and push the `GeoSpotter/` folder plus the portfolio's `index.html`, `styles.css` and `images/geospotter.jpg`. Wait a minute or two for Pages.
2. Open https://jeroencoessens.github.io/portfolio/, scroll to **Field tests** and tap **Play**.
3. Tap **Use my location**. Allow location, and on iPhone also allow **Motion & Orientation** (for the compass).
4. Check:
   - The avatar appears where you are and glides rather than jumps as you walk.
   - It faces where the phone points.
   - The badge shows GPS accuracy.
5. Walk to a park or anything nearby and watch the card, the gold highlight and the reward.
6. **Test real nearby places without walking:** open the debug panel (bug button) and tap **Walk virtually from my real position**. You switch to demo mode at your real location; tap the map to walk around your own neighbourhood. Tap **GPS** at the top of the panel to go back to real location.
7. **Test somewhere busier:** use **Go to** presets or the search box.
8. After a walk, tap **Export GPS log**. It downloads a JSON file of raw and filtered fixes, which is useful for tuning the smoothing (`GEO.PROCESS_NOISE_MPS`).
9. Optional: use **Add to Home Screen** (Safari share sheet, or Chrome's ⋮ menu) to play full-screen without the address bar.
10. Rotate the phone and check the layout.

### Testing on a phone before deploying

- **Android:** connect over USB, open `chrome://inspect` on the computer, and enable **Port forwarding** `8000 → localhost:8000`. On the phone, open `http://localhost:8000/GeoSpotter/`. It counts as localhost, so location works.
- **iPhone:** iOS needs HTTPS for location. Run the tunnel below, then open the printed `https://….trycloudflare.com` URL. It's public while it runs, so stop it afterwards.
  ```bash
  cloudflared tunnel --url http://localhost:8000
  ```
  For remote debugging, enable Settings › Safari › Advanced › Web Inspector, then use Safari on the Mac › Develop.

### Controls and URL parameters

| | Desktop | Phone |
|---|---|---|
| Walk (demo mode) | click the map, or WASD / arrow keys (Shift = run) | tap the map |
| Rotate / tilt camera | drag | one-finger drag |
| Zoom | scroll wheel | pinch |
| Debug panel | `` ` `` key or the bug button | bug button |

- `?sim=1` starts in demo mode, skipping the intro.
- `?lat=…&lng=…` sets the demo start position.
- `?debug=1` opens the debug panel and exposes `window.geospotter` in the console. For example, `geospotter.teleport(48.8584, 2.2945)` or `geospotter.progress.total`.

## How it works

### Places (POIs) and sources

| Source | What | Speed | Notes |
|---|---|---|---|
| **OpenStreetMap via Overpass** | the curated query in `OVERPASS_FILTERS` (incl. `diet:vegan`, `attraction=animal`, farm buildings) | 5–60 s on busy public servers | primary; tries 3 servers, then backs off |
| **OpenStreetMap via map tiles** | the `poi` layer inside the OpenFreeMap tiles the map already loads | instant, no extra requests | fewer details (no vegan/farm tags); **Dense** keeps every shop/café |
| **Wikipedia GeoSearch** | geotagged articles (titles guessed into kinds: "…Zoo" → captivity) | < 1 s | fills areas while Overpass is slow or down |

Sources are merged with a simple dedupe: the same name within 60 m, or the same kind within 15 m, keeps the higher-priority copy. OSM areas are cached on the device for 7 days, Wikipedia-only areas for 1 h.

To change which OSM features count, edit `OVERPASS_FILTERS` and `classifyOsm()` in [js/services/poi-sources.js](js/services/poi-sources.js). For points and actions per kind, see `POI_KINDS` in [js/config.js](js/config.js). After changing the query or classification, bump `CELL_PREFIX` in `poi-service.js` so phones drop their old cached areas.

### Terrain

Elevation tiles come from [Mapterhorn](https://mapterhorn.com): free, no key, no rate limit, commercial use OK. The map uses them for gentle 3D relief (`TERRAIN.EXAGGERATION`, default 1.3) and soft hillshading. 3D objects are lifted onto the terrain using `map.queryTerrainElevation()`. In flat cities you'll barely notice it; try San Francisco (`?sim=1&lat=37.8016&lng=-122.4058`).

### Camera

The player sits below the screen centre: the camera aims a measured distance ahead of the player rather than using MapLibre's `padding`. With a top padding and a steep pitch, MapLibre stopped drawing tiles short of the horizon, which caused the "double rendered" band at the horizon.

## Configuration

Everything lives in [js/config.js](js/config.js):
- `POI_KINDS`: alignment (`good`/`bad`/`neutral`), points, action label, colour, asset and optional `.glb`
- `GAME.VISIT_COOLDOWN_MS`
- `PROXIMITY.RADIUS_M` (30) and `HYSTERESIS_M`
- `COLORS`
- `MAP` / `CAMERA`: zoom, pitch, follow sharpness, drag direction and speed
- `TERRAIN`
- `GEO`: Kalman noise, the accuracy cut-off
- `SIM.PRESETS`: the "Go to" list
- `POI`: radii, cache, Overpass endpoints and timeouts

## API keys on a static site

None are needed. If you add a keyed provider later (MapTiler, Stadia, Geoapify):
- Treat any key in the page as **public**.
- Only use providers that let you **restrict a key by HTTP referrer or origin** (`https://jeroencoessens.github.io/*`), and set a usage cap.
- Never put secret or server keys (Google Places, Foursquare) in the page. Those need a proxy, which is a backend.

## Attribution

Shown in the map's (i) control:
- map data © OpenStreetMap contributors (ODbL), tiles by OpenFreeMap / OpenMapTiles
- terrain © Mapterhorn
- places from OpenStreetMap (ODbL) and Wikipedia (CC BY-SA)

Place search uses OpenStreetMap Nominatim: at most one search per second, never search-as-you-type. Keep these if you change the UI.

## Known limitations

- **Overpass:**
  - Public servers are slow or overloaded at times. Map-tile POIs and Wikipedia cover the wait; for a wider launch, self-host or pre-build POI tiles.
  - Big areas (a national park, a forest) are one point at their centre, so you have to walk to the middle to "visit" them.
- **Map-tile POIs:**
  - They only exist where the camera has looked, and they lack details such as vegan or farm tags.
  - Name-based dedupe can occasionally keep a duplicate or drop a distinct place with the same name.
- **Progress:** points and liberations live in `localStorage` on one device, with no accounts and no cheating protection. Teleporting in demo mode earns points too, by design for testing.
- **GPS and compass in a browser:** no background tracking. The compass varies by device; without one, the avatar faces its direction of travel.
- **Performance:**
  - Terrain adds GPU work; turn it off in the debug panel if a phone struggles.
  - Each POI costs about 5 draw calls, capped at 80 within 400 m.
- **Labels:** the "Liberate" and "Bear witness" wording is symbolic game language, not a call to act on real sites.

## Next steps

1. Field-test on iOS and Android with the GPS log export, then tune smoothing and radius.
2. Decide the long-term loop: what points buy, daily goals, or a collection of freed animal species (enclosures often carry `animal=*` tags).
3. Pre-build an animal-themed POI tileset (OSM + Overture) and host it on Pages, so you don't depend on Overpass.
4. Use point-in-polygon for big parks, so you're "in" a park anywhere inside it.
5. Replace the placeholders with your own `.glb` set, and use instancing for big crowds.

## Carrying it over to Unity or Godot

| Prototype file | Unity (C#) | Godot (GDScript) |
|---|---|---|
| `core/geo.js` | static `Geo` class (same formulas) | `geo.gd` autoload |
| `core/position-filter.js` | `PositionFilter` class, fed by `Input.location` | same, fed by a location plugin |
| `core/game-state.js` | `GameState` with C# `event`s (`PoiEntered`, `PoiExited`) | node with `signal`s |
| `core/progress.js` | `Progress` with a `PlayerPrefs`/JSON save adapter | same with `FileAccess` |
| `services/poi-sources.js` (Overpass query, tag → kind) | `UnityWebRequest` with the same query string | `HTTPRequest` with the same query string |
| `services/poi-service.js` (grid cells, TTL, back-off) | same algorithm; file cache | same |
| `config.js` | `ScriptableObject` | `Resource` |
| `render/*`, `ui/*` | replaced by the Mapbox Unity SDK + prefabs | replaced by a custom map + scenes |

Keep these exactly when porting:
- the proximity rule: enter at R, exit at R + hysteresis, using haversine distance
- the reward rules
- the cell-cache strategy
