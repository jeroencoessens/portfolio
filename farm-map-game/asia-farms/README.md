# Asia Farms

A satellite map of machine-learning factory-farm predictions across South-East Asia, built as the next-generation base for the `farm-map-game` family of prototypes: **the goal is to turn human verification of the model's predictions into an engaging, gamified experience**, producing a reliable, human-checked dataset of categorized farms (poultry / pigs / cattle) across the region.

This folder is intentionally the cleanest, most capable prototype in `farm-map-game/` — a GPU-accelerated MapLibre GL JS map supporting both **flat (Mercator)** and **3D globe** views, region-focused farm checking, geocoding place search, confidence-aware visual styling, and human-in-the-loop voting.

---

## Why this project exists

`farm-map-game/` has several prototypes exploring different gamification mechanics (voting, zones, badges, points, leaderboards — see [../FEATURES.md](../FEATURES.md) and [../README.md](../README.md)) on top of a world-wide dataset. `asia-farms` narrows scope on purpose:

- **Region**: South-East Asia (Thailand, Indonesia, Vietnam, Malaysia, Philippines, Myanmar, Laos, Brunei, Singapore, Timor-Leste) — a manageable, high-value slice to pilot human-in-the-loop verification before scaling back out globally.
- **Data model**: A single flat GeoJSON (`../../data/asia-farms/asia_farms.geojson`, 15,487 points; 9,796 farm predictions + 5,691 non-farm points) and metadata file (`meta.json` beside it) — easy to regenerate, inspect, and update when new model releases land.
- **Unified MapLibre GL JS architecture**: Fast WebGL GPU rendering with instant switching between flat Mercator and full 3D Globe projections. No heavy frameworks or build steps required.

---

## Key Features

### 1. Unified 2D Flat Map & 3D Globe Projections
- Switch seamlessly between **Flat** (Mercator) and **Globe** (3D sphere) projections via the Basemap panel in the bottom-left corner.
- Powered by **MapLibre GL JS v5.0.0**, rendering all ~15.5k points in a single GPU-accelerated circle layer with smooth panning, tilting (pitch), and rotation.
- Deep-linkable: passing `?projection=globe` (e.g. via `globe/index.html` redirect) automatically starts the map in 3D globe mode.

### 2. Multi-Provider Basemap Switcher
Switch between satellite imagery sources to cross-reference and verify structures:
- **current (Google Hybrid)**: High-resolution satellite imagery with built-in road and place labels (`lyrs=y`), serving as the default basemap.
- **alternative (Esri World Imagery)**: Alternative satellite capture from Esri.
- **2014 data (Esri Wayback 2014-02-20)**: Verified real historical satellite imagery from release #10 of Esri's World Imagery Wayback archive — the earliest publicly accessible dated satellite release at farm-inspection resolution.

### 3. Categories & Confidence-Aware Styling
- **Categories**: Predicted classes include **Not farm** (grey), **Poultry** (orange), **Pigs** (blue), and **Cattle** (green).
- **Default Selection**: On website load, **"Not farm" points are automatically deselected** so players see suspected factory farms immediately. You can re-enable "Not farm" at any time via its checkbox.
- **Model Confidence & Visual Desaturation**:
  - Popups and the inspector card display the model's confidence percentage (`score * 100%`), tier (`high`, `medium`, `low`, `very_low`), and a proportional color-coded confidence bar.
  - **Dot Color Desaturation**: Dots with confidence score **< 80%** are automatically rendered slightly desaturated/muted, while dots with confidence **≥ 80%** render in full vivid saturation.
  - **Easy configuration**: The threshold is defined as `CONFIDENCE_SATURATION_THRESHOLD = 0.80;` at the top of [`app.js`](app.js) and can be changed in seconds.

### 4. Interactive Popups & Local Verification Voting
- Clicking any dot opens a popup displaying:
  - Category name and color swatch
  - Country
  - Model confidence percentage and tier with a confidence bar
  - Ground-truth label and source notes (if verified during training)
  - Point ID and coordinates
  - Quick **"Zoom in"** button to jump directly to zoom 18
  - **Google Maps** external satellite link
  - **"Is this really a farm?" Yes / No voting buttons**
- Votes are saved to `localStorage` (`asiaFarmsVotes`) and visually reflected directly on the map dots with colored stroke outlines (green for Yes, red for No).

### 5. "Start Checking Farms Here!" (Region-Focused Inspector)
- Click **"Start checking farms here!"** to enter focused checking mode without leaving the map:
  - Filters farms in the active inspection region (default: Jakarta area, 80 km radius).
  - Flies directly to each farm at close zoom level (≥ 17) and highlights it with an amber halo.
  - Presents a clean floating inspector panel with farm details, verified labels, Google Maps satellite link, and **Yes / No** voting buttons.
  - Navigate between farms using **Prev** / **Next** buttons or keyboard shortcuts (**Left Arrow** / **Right Arrow**). Exit anytime with **✕** or **Esc**.
- The button is housed in a dedicated panel (`.check-panel`) styled with generous margins and padding to ensure a clean, comfortable fit.

### 6. Place Search (City / Country Geocoder)
- Use the **"Go to"** input in the topbar to search for any city, region, or country across South-East Asia.
- Integrated with OpenStreetMap Nominatim geocoding with debounced auto-complete suggestions.
- Selecting a place automatically flies the map to the target bounding box and sets it as the **active region** for the farm-checking inspector.

### 7. Category Reference Examples
- Click the **"Examples"** button next to any category in the legend to browse the top verified, highest-confidence true-positive examples for that class.
- Gives human reviewers visual ground-truth references to compare ambiguous satellite structures against.

### 8. Cluster Density Slider
- Slide between "All farms" and tight farm clusters (logarithmic scale from nearest-neighbor distance).
- Uses precomputed distances (`nn_dist_km`) to immediately filter out isolated one-off points and highlight dense agricultural belts without browser lag.

---

## Project Structure

```
asia-farms/
├── index.html            # Main unified map application (MapLibre GL JS flat + globe)
├── app.js                # Core application logic, filters, layers, check mode, search
├── shared.js             # Shared basemap configs, default region, voting storage, popup HTML
├── styles.css            # Layout, topbar, filters, place search, check-card inspector styling
├── theme.css             # Design tokens, buttons, swatches, confidence bar, panel chrome
├── globe/
│   └── index.html        # Redirects to ../index.html?projection=globe for backward compatibility
├── scripts/
│   └── extract_data.py   # Data extraction and nearest-neighbor distance calculation script
```

The data lives in the portfolio's shared data folder, `data/asia-farms/` at the repository root
(see `data/README.md` there):

```
data/asia-farms/
├── asia_farms.geojson     # 15,487 SE Asia prediction points (generated)
└── meta.json              # Categories, source info, per-country counts, NN distance range
```

---

## How the Data Was Created

The source dataset is derived from the `farm-mapping` model repository (`world_v10_fourclass_v9` — a 4-class SoftCon/ResNet-50 model):

[`scripts/extract_data.py`](scripts/extract_data.py):
1. Reads GeoJSON predictions and metadata for the 10 South-East Asian countries.
2. Trims feature properties to essentials: `id`, `country`, predicted class `pl`, confidence `score`/`tier`, ground truth `final_label`/`original_label`/`split`.
3. Precomputes each farm's nearest-neighbor distance in km (`nn_dist_km`) using grid-bucketed spatial indexing.
4. Generates `asia_farms.geojson` and `meta.json` in the portfolio's `data/asia-farms/`.

To regenerate the dataset from updated model exports:
```bash
cd farm-map-game/asia-farms
python3 scripts/extract_data.py
```

---

## Configuration & Customization

### Confidence Saturation Threshold
To adjust the confidence cutoff for dot desaturation, edit [`app.js`](app.js):
```javascript
// Model confidence threshold for dot color saturation (0.0 to 1.0, e.g. 0.80 = 80%).
// Farms with confidence >= CONFIDENCE_SATURATION_THRESHOLD are shown with full vibrant color.
// Farms with confidence < CONFIDENCE_SATURATION_THRESHOLD are shown slightly desaturated.
const CONFIDENCE_SATURATION_THRESHOLD = 0.80;
```

### Default Checking Region
To change the default area used when clicking "Start checking farms here!" without a search active, edit [`shared.js`](shared.js):
```javascript
const DEFAULT_CHECK_REGION = {
  label: "Jakarta area",
  center: { lat: -6.2, lng: 106.8 },
  radiusKm: 80,
};
```

---

## Running Locally

Because the application fetches local GeoJSON and JSON data, it must be served over HTTP:

```bash
cd farm-map-game
python3 -m http.server 8080
# Open http://localhost:8080/asia-farms/index.html in your browser
```

---

## Technical Notes & Gotchas

1. **MapLibre Zoom Expressions**:
   - In MapLibre GL JS, any expression referencing `["zoom"]` must have `interpolate` or `step` as its **top-level** expression. Naming `["zoom"]` inside a nested `case` or `match` expression causes a runtime style-compilation error. In `app.js`, `circle-radius` places `interpolate` at the top level and nests conditional feature-state cases inside the zoom stops.
2. **Globe Projection Requirements**:
   - Globe projection requires MapLibre GL JS v5.0.0+ (`map.setProjection({ type: "globe" })`). MapLibre 4.x silently ignores the globe projection.
3. **Local Storage Votes**:
   - Votes are keyed by farm point `id` in `localStorage["asiaFarmsVotes"]`. Clearing browser cache or running in Incognito will start with a fresh vote slate.
