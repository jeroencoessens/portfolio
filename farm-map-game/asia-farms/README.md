# Asia Farms

A satellite map of a machine-learning model's factory-farm predictions across
South-East Asia, built as the next-generation base for the `farm-map-game`
family of prototypes: **the goal is to turn human verification of the model's
uncertain predictions into an engaging, gamified experience**, producing a
reliable, human-checked dataset of categorized farms (poultry / pigs / cattle)
across the region.

This folder is intentionally the simplest, cleanest prototype in
`farm-map-game/` — a solid, easy-to-extend base to layer gamification on top
of, rather than another one-off experiment.

## Why this project exists

`farm-map-game/` already has several prototypes (`farm-map`, `farm-map-zones`,
`zone-quest-v2`, ...) exploring different gamification mechanics (voting,
zones, badges, points, leaderboards — see [../FEATURES.md](../FEATURES.md) and
[../README.md](../README.md)) on top of a **world-wide, all-classes** dataset.
`asia-farms` narrows scope on purpose:

- **Region**: South-East Asia only (Thailand, Indonesia, Vietnam, Malaysia,
  Philippines, Myanmar, Laos, Brunei, Singapore, Timor-Leste) — a manageable,
  high-value slice to pilot human-in-the-loop verification before scaling
  back out to the rest of the world.
- **Data model**: a single flat GeoJSON + meta file instead of the full
  multi-release/multi-format registry the reference app uses — easy to
  regenerate, easy to reason about, easy to swap for a fresher model export.
- **UI**: plain Leaflet + vanilla JS, no build step, no framework — so
  gamification features (scoring, streaks, badges, leaderboards, etc.) can be
  bolted on incrementally without fighting a framework/toolchain first.

## What it does today

- Renders every prediction as a point on a satellite basemap (`index.html`,
  `app.js`, `styles.css`).
- **Basemap panel** (bottom-left, above Categories): switch the satellite
  imagery between Esri (current, "Normal"), Google, and a verified real
  historical layer from 2014-02-20 (the earliest dated satellite imagery
  publicly available anywhere, see "Basemap options" below) — useful
  reference points to judge when/whether a structure looks like a farm.
- **Categories panel**: a checkbox per predicted class (Not
  farm / Poultry / Pigs / Cattle) to show/hide that class's dots.
- **Heatmap mode**: each farm category (not "Not farm") has a Heat toggle that
  swaps its dots for a density heatmap, plus a handful of "hotspot" circles
  marking the densest concentrations — click one to zoom in and switch that
  category back to dots so you can inspect individual points.
- **"Farms to check"**: a cross-category toggle that surfaces every
  low-confidence prediction (`tier` = `low`/`very_low`) — i.e. exactly the
  points where the model itself is unsure and a human vote would help most.
- **"Today's focus area" & Splitscreen Inspector**: a deterministic daily-rotating
  circle covering a ~100-point cluster of low-confidence predictions. Clicking it
  opens an equal 50/50 splitscreen inspector on the right zoomed into level 17 with
  the farm centered cleanly and unobstructed. All metadata, voting actions, navigation
  Prev/Next controls (keyboard `Left`/`Right`), and the close button (`✕` / `Esc`) are
  consolidated into a bottom-floating inspector card, while highlighting the inspected farm
  on the overview map with a pulsing halo.
- **Category Reference Examples (`Examples`)**: a button next to each category
  in the Categories panel that opens the splitscreen inspector on the top verified
  and highest-confidence true-positive examples (sorted descending, up to 100 farms
  for the active country filter), giving players a visual reference to compare against.
- **Cluster density slider**: filters farm predictions (Poultry/Pigs/Cattle)
  by their precomputed nearest-neighbor distance, to spot real clusters and
  hide isolated one-off points. All the way left shows every farm; all the
  way right keeps only the tightest pairs. Independent of which categories
  are toggled on (see "How the cluster density slider works" below).
- Country filter and a live point-count, both country- and category-aware.
- Clicking any dot opens a popup with predicted class, confidence %, tier,
  country, verified/original label (when the point was human-labeled during
  model training), and its source id.
- **[`globe/`](globe/)**: an experimental 3D-globe view of the same dataset
  (see "3D globe experiment" below), reachable via the "3D Globe" button.

## Project structure

```
asia-farms/
├── index.html            # Map page, panel markup
├── app.js                # All map/UI logic (no build step, no framework)
├── styles.css            # All styling
├── globe/                 # Experimental 3D-globe view of the same data (MapLibre GL JS)
│   ├── index.html
│   ├── app.js
│   └── styles.css
├── scripts/
│   └── extract_data.py   # Regenerates data/ from the reference dataset
└── data/
    ├── asia_farms.geojson  # Slimmed-down SEA-only points (generated)
    └── meta.json            # Classes, source dataset info, per-country counts (generated)
```

## How the data was created

The source of truth is the `farm-mapping` model's own reference frontend,
vendored here at [`../farm-mapping-web-main`](../farm-mapping-web-main). That
project publishes each model release as `public/data/<id>/points.geojson` +
`meta.json`, registered in `public/data/registry.json`; the entry at index 0
of that registry is what its frontend loads by default, i.e. the
current "best"/latest release.

[`scripts/extract_data.py`](scripts/extract_data.py):
1. Reads `points.geojson` + `meta.json` from that default release
   (currently `world_v10_fourclass_v9` — a 4-class SoftCon/ResNet-50 model:
   Not farm / Poultry / Pigs / Cattle).
2. Filters points down to the 10 SE Asia countries/territories the source
   dataset has coverage for.
3. Trims each feature's properties down to only what the UI needs (id,
   country, predicted class index `pl`, confidence `score`/`tier`, and the
   ground-truth `final_label`/`original_label`/`split` where available).
4. Computes each farm point's (`pl != 0`) nearest-neighbor distance in km
   (`nn_dist_km`, grid-bucketed brute force, no scipy/sklearn dependency —
   see "How the cluster density slider works") and writes the min/p50/p90/p99/max
   of that distribution into `meta.json` for the slider's scale.
5. Writes `data/asia_farms.geojson` (points) and `data/meta.json` (classes,
   source dataset provenance, per-country counts, `nn_dist_km_range`).

To regenerate after a new model release lands in `farm-mapping-web-main`:

```bash
cd farm-map-game/asia-farms
python3 scripts/extract_data.py
```

No third-party Python packages required — it only depends on the reference
project's already-exported GeoJSON. If a future release changes id/location,
update `SOURCE_DATASET_DIR` (or `SEA_COUNTRIES`, if country coding changes)
at the top of the script.

## How the daily focus area works

`computeFocusArea()` in `app.js`:
1. Takes every low-confidence point in the *entire* dataset (not filtered by
   country/category — the focus area is a single global target).
2. Bins them into a ~1°×1° lat/lng grid and keeps cells with roughly 60–150
   points (a "human can meaningfully clear this in a day" size, ~100).
3. Picks one of the top 10 candidate cells (closest to exactly 100 points)
   using a hash of **today's local date** (`YYYY-MM-DD`) as a seed.

Because the seed is the calendar date, every visitor sees the same focus
area all day, and it rotates automatically at local midnight without any
backend — no server, cron job, or database required. The trade-off: it's
computed client-side from whatever data shipped in `data/asia_farms.geojson`,
so it's only ever as fresh as the last `extract_data.py` run, and "midnight"
is each visitor's own local midnight, not a single global one.

## How the cluster density slider works

The goal is to let a player dial from "show everything" down to "only real,
tight clusters of farms", ignoring one-off isolated predictions — without
recomputing anything expensive in the browser on every slider move.

- **Metric**: for every farm prediction (`pl != 0`, so "Not farm" points are
  exempt from filtering and always shown), `scripts/extract_data.py`
  precomputes the great-circle distance in km to its single nearest *other*
  farm point (`nn_dist_km`), using a grid-bucketed brute-force search (bin
  points into a lat/lng grid, expand outward ring by ring until a neighbor is
  found, check one extra ring to be safe) — no scipy/sklearn/KD-tree needed,
  and it comfortably runs in under a second for ~10k farm points.
- **Slider → threshold**: the slider (0–100) maps log-scale onto
  `[meta.nn_dist_km_range.max, meta.nn_dist_km_range.min]` — 0 always means
  "no filtering at all" (threshold = infinity) regardless of the data range,
  100 means "only the single tightest pair in the dataset qualifies".
- **Filtering**: a farm point passes if `nn_dist_km <= threshold`. This is
  applied consistently everywhere farm points are drawn (category dots,
  heatmap/hotspots, and the "farms to check" layer), and — per design — the
  threshold itself doesn't depend on which categories/country are currently
  toggled, so the slider always measures density against the *whole* farm
  dataset, not just what's currently visible.

## 3D globe experiment

[`globe/`](globe/) is a separate, deliberately minimal experiment: the same
`data/asia_farms.geojson` rendered on an actual 3D globe instead of a flat
web-mercator map, using [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)
(open-source, no API key, WebGL-accelerated):

- Same Esri World Imagery raster tiles as the 2D map, just reprojected onto
  a sphere via the style spec's `projection: { type: "globe" }`.
- Points rendered as a single GPU-accelerated GeoJSON circle layer (color
  driven by a `match` expression on `pl`), not per-point DOM/canvas markers —
  scales comfortably past the ~15k points here.
- Pan (drag), zoom (scroll/pinch), and rotate all come for free from
  MapLibre's default interaction handlers — no custom touch/mouse code was
  needed for it to work on both desktop and mobile.
- Deliberately simpler than the 2D map for now: category checkboxes +
  clickable popups only (no heatmap, no "farms to check", no cluster-density
  slider yet) — a foundation to extend once the globe view proves useful,
  not a port of every 2D feature on day one.

**Version pin matters here**: `maplibre-gl@4.7.1` (the newest 4.x on unpkg at
the time of writing) has no globe support at all — `projection` in the style
is silently ignored and it just renders flat Mercator. Globe projection
needs `maplibre-gl@5.x`+ (pinned to `5.0.0` in `globe/index.html`); the style
JSON's root-level `projection: { type: "globe" }` is what actually enables
it, not a `Map` constructor option.

## Basemap options

The Esri/Google/Historical switcher exists so a player has visual reference
points (older imagery, a different provider's cloud/color correction) to help
judge whether a spot really looks like a farm.

**How old can "old" get?** Verified by direct testing (fetching and visually
comparing actual tiles, not just trusting documentation) before building this:

- **Esri World Imagery Wayback** publishes a new dated, versioned release of
  the World Imagery basemap periodically, and keeps every past release
  browsable forever. Its own config
  (`https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json`)
  lists 196 releases at the time of writing; sorting by date confirms the
  *earliest* is release `10`, **2014-02-20** — fetching that exact release's
  tile over Ho Chi Minh City and comparing it byte-for-byte and visually
  against today's tile confirmed it's real, different, older imagery (visibly
  less built-up, with cloud cover the current tile doesn't have). This is the
  layer used for "2014 (oldest)" here, via
  `.../World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}`
  (a standard `{z}/{y}/{x}` template, works directly in Leaflet and MapLibre).
  **2014-02-20 is the genuine earliest release** — World Imagery Wayback does
  not go back to 2010 or earlier.
- **A Bing "g=854" quadkey endpoint** is commonly cited online (and was
  previously used here, copying `zone-quest-v2`) as serving a "2010-2014
  archive". Testing it the same way (same coordinates, same zoom) shows it
  returns imagery that's visually identical in building/road density to
  *today's* imagery, not older imagery — i.e. this claim doesn't hold up, and
  the endpoint has been removed here. Worth flagging if `zone-quest-v2` is
  revisited, since it likely has the same issue.
- No free, unauthenticated, non-API-key tile service was found that goes
  further back than 2014-02-20 at farm-inspection resolution (sub-meter to a
  few meters). Older-still imagery exists (Landsat back to the 1970s-1980s,
  via NASA GIBS or USGS EarthExplorer) but tops out around 30 m resolution —
  nowhere near enough to make out individual farm buildings, so it isn't
  useful for this project's purpose even though it's technically "older".

**Other providers worth adding later**, roughly in order of usefulness for
this project (spotting/confirming farms in SE Asia):
- **More Wayback releases** — since the whole Wayback archive is just a
  `releaseNum` swap in the same URL template, adding a few more historical
  checkpoints (e.g. one every year or two) instead of only the single oldest
  one is a very cheap follow-up and the most genuinely useful "time travel"
  option available, and a good candidate for a future proper Historical
  Mode/time slider (as `zone-quest-v2` does with its provider timeline).
- **Sentinel-2 Cloudless (EOx)** — free, no key, 10 m resolution, good color
  for vegetation vs. built structures; `maxZoom` is capped around 15 so it's
  a "context" layer more than a close-inspection one.
- **OpenStreetMap** — free, shows roads/village labels, useful to confirm
  "is this rural enough to be a farm" without any imagery interpretation.
- **USGS Imagery** — free, another independent satellite source/cloud pass
  for cross-checking an ambiguous Esri/Google tile.
- **Sentinel Hub** — real historical Sentinel-2 imagery from 2015-present
  (see `zone-quest-v2`'s implementation), but requires a free API signup, so
  it's a bigger lift than the others and best done if/when historical
  time-travel becomes a real feature here rather than just a reference tile.

## Running locally

Plain static files — any static server works. From the repo root:

```bash
cd farm-map-game
python3 -m http.server 8765
# then open http://localhost:8765/asia-farms/index.html
```

(A `fetch()` of local JSON/GeoJSON files needs http(s), not `file://` — see
[../README.md](../README.md) for other server options.)

## Design principles for this prototype

- **No build step.** Plain `<script>` tags (Leaflet + leaflet.heat from a
  CDN) and vanilla JS. Keeps the barrier to hacking on it near zero.
- **One flat data file pair**, not a release registry. If/when multiple
  model versions need to be compared here, that's a deliberate future step,
  not something to preemptively build out now.
- **State lives in a few plain objects** (`categoryState`, `reviewState`,
  `focusArea`) rendered imperatively into Leaflet layers — no framework,
  no virtual DOM. Good enough at this data scale (~15k points) and keeps
  the mental model small while gamification mechanics are still being
  designed.

## Known gotchas (see also inline comments in `app.js`)

- `leaflet.heat`'s canvas sits above the vector-renderer canvas and doesn't
  disable pointer events by default — it silently swallows clicks meant for
  layers drawn on top of it (e.g. hotspot circles). Fixed by setting
  `pointerEvents = "none"` on the heat canvas once added.
- Never mutate/remove the Leaflet layer that is *currently dispatching* the
  click event you're handling (e.g. clicking a hotspot circle that then
  gets removed as part of the same handler) — do it via `setTimeout(fn, 0)`
  or the map can get stuck in a "dragging" cursor state.
- MapLibre GL JS's globe projection needs v5.x+ — see "3D globe experiment"
  above.

## Future intentions

This is meant to become the **primary, ongoing** farm-verification game,
replacing the older world-wide prototypes as the main product once proven
out on the SE Asia slice. Planned direction, in roughly the order it makes
sense to build:

1. **Voting / labeling loop**: let a participant confirm or correct a
   point's predicted class (not just view it), starting with the "Farms to
   check" set — this is the actual human-in-the-loop data collection this
   whole project exists for.
2. **Persistence**: votes need to go somewhere (a lightweight backend or
   serverless function + database) so they can (a) be aggregated into a
   clean, exportable dataset and (b) eventually retrain/fine-tune the model.
3. **Gamification on top of voting**: points, streaks, badges, per-country
   leaderboards — reusing proven ideas from `../farm-map-zones` and
   `../zone-quest-v2` ([../FEATURES.md](../FEATURES.md)), but wired to real
   votes instead of static data.
4. **Make "today's focus area" a real daily quest**: surface it more
   prominently, show progress toward clearing it, and reward participants
   who help clear it, since it already concentrates attention where the
   model needs help most.
5. **Feed verified labels back into `farm-mapping`**: once enough
   consensus-backed votes exist, they become new ground truth for the next
   training round — closing the loop between this game and the model that
   powers it.
6. **Expand region coverage** once the SE Asia loop works end-to-end, using
   the same `extract_data.py` pattern for other regions.
