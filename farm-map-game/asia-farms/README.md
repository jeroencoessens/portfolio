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

- Renders every prediction as a point on an Esri World Imagery satellite
  basemap (`index.html`, `app.js`, `styles.css`).
- **Categories panel** (bottom-left): a checkbox per predicted class (Not
  farm / Poultry / Pigs / Cattle) to show/hide that class's dots.
- **Heatmap mode**: each farm category (not "Not farm") has a 🔥 toggle that
  swaps its dots for a density heatmap, plus a handful of "hotspot" circles
  marking the densest concentrations — click one to zoom in and switch that
  category back to dots so you can inspect individual points.
- **"Farms to check"**: a cross-category toggle that surfaces every
  low-confidence prediction (`tier` = `low`/`very_low`) — i.e. exactly the
  points where the model itself is unsure and a human vote would help most.
- **"Today's focus area"**: a deterministic daily-rotating circle covering a
  ~100-point cluster of low-confidence predictions, meant to concentrate
  many participants' attention on the same area during the same day (see
  "How the daily focus area works" below). This is the seed of the future
  "daily quest" gamification loop.
- Country filter and a live point-count, both country- and category-aware.
- Clicking any dot opens a popup with predicted class, confidence %, tier,
  country, verified/original label (when the point was human-labeled during
  model training), and its source id.

## Project structure

```
asia-farms/
├── index.html            # Map page, panel markup
├── app.js                # All map/UI logic (no build step, no framework)
├── styles.css            # All styling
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
4. Writes `data/asia_farms.geojson` (points) and `data/meta.json` (classes,
   source dataset provenance, per-country counts).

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
