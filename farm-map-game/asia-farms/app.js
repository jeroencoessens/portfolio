// Asia Farms - simple satellite map of the model's South-East Asia predictions.
// Data is pre-extracted (see scripts/extract_data.py) from the farm-mapping
// reference dataset into data/asia_farms.geojson + data/meta.json.

const map = L.map("map", { preferCanvas: true }).setView([10, 108], 5);

L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Tiles &copy; Esri",
    maxZoom: 18,
  }
).addTo(map);

let classes = [];
let allFeatures = [];

// Per-category UI/layer state, keyed by class index.
// enabled: shown at all. heatmap: dots vs. heatmap+hotspot display (not used for "Not farm").
const categoryState = {};
const categoryLayers = {}; // { dots, heat, hotspots } layer groups, created lazily per category

function classForIndex(index) {
  return classes.find((c) => c.index === index) || { name: "Unknown", color: "#95a5a6" };
}

function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + amount);
  const g = Math.min(255, ((n >> 8) & 255) + amount);
  const b = Math.min(255, (n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

function popupHTML(props) {
  const cls = classForIndex(props.pl);
  const pct = Math.round((props.score || 0) * 100);
  const verified = props.final_label
    ? `<div class="popup-row"><span class="label">Verified label:</span> ${props.final_label}</div>`
    : "";
  const original = props.original_label
    ? `<div class="popup-row"><span class="label">Source note:</span> ${props.original_label}</div>`
    : "";
  return `
    <div class="popup">
      <h3><span class="swatch" style="background:${cls.color}"></span> ${cls.name}</h3>
      <div class="popup-row"><span class="label">Country:</span> ${props.country}</div>
      <div class="popup-row"><span class="label">Confidence:</span> ${pct}% (${props.tier})</div>
      <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>
      ${verified}
      ${original}
      <div class="popup-row"><span class="label">ID:</span> ${props.id}</div>
    </div>
  `;
}

function currentCountry() {
  return document.getElementById("country-filter").value;
}

function featuresForCategory(index) {
  const country = currentCountry();
  return allFeatures.filter(
    (f) => f.properties.pl === index && (!country || f.properties.country === country)
  );
}

// Bin features into a lat/lng grid to find hotspots when a category is in heatmap mode.
function computeHotspots(features, cellSizeDeg = 0.75, maxCircles = 12, minCount = 4) {
  const bins = new Map();
  for (const f of features) {
    const [lng, lat] = f.geometry.coordinates;
    const gx = Math.floor(lng / cellSizeDeg);
    const gy = Math.floor(lat / cellSizeDeg);
    const key = `${gx}_${gy}`;
    const bin = bins.get(key) || { count: 0, latSum: 0, lngSum: 0, gx, gy };
    bin.count += 1;
    bin.latSum += lat;
    bin.lngSum += lng;
    bins.set(key, bin);
  }
  return Array.from(bins.values())
    .filter((b) => b.count >= minCount)
    .sort((a, b) => b.count - a.count)
    .slice(0, maxCircles)
    .map((b) => ({
      lat: b.latSum / b.count,
      lng: b.lngSum / b.count,
      count: b.count,
      bounds: [
        [b.gy * cellSizeDeg, b.gx * cellSizeDeg],
        [(b.gy + 1) * cellSizeDeg, (b.gx + 1) * cellSizeDeg],
      ],
    }));
}

function buildDotsLayer(index, features) {
  const cls = classForIndex(index);
  const group = L.layerGroup();
  for (const f of features) {
    const [lng, lat] = f.geometry.coordinates;
    L.circleMarker([lat, lng], {
      radius: 5,
      weight: 1,
      color: "#263238",
      fillColor: cls.color,
      fillOpacity: 0.85,
    })
      .bindPopup(popupHTML(f.properties))
      .addTo(group);
  }
  return group;
}

function buildHeatLayer(index, features) {
  const cls = classForIndex(index);
  const points = features.map((f) => {
    const [lng, lat] = f.geometry.coordinates;
    return [lat, lng, 0.6];
  });
  const layer = L.heatLayer(points, {
    radius: 22,
    blur: 18,
    maxZoom: 10,
    gradient: { 0.2: lighten(cls.color, 60), 0.6: cls.color, 1.0: cls.color },
  });
  // The heat canvas sits above the vector renderer's canvas and, unlike Leaflet's
  // own Path layers, doesn't disable pointer events -- it silently swallows every
  // click meant for the hotspot circles drawn on top of it. Let clicks pass through.
  layer.on("add", () => {
    const canvas = layer._canvas;
    if (canvas) canvas.style.pointerEvents = "none";
  });
  return layer;
}

function buildHotspotsLayer(index, features) {
  const cls = classForIndex(index);
  const group = L.layerGroup();
  for (const spot of computeHotspots(features)) {
    const radius = 15000 + Math.sqrt(spot.count) * 6000;
    L.circle([spot.lat, spot.lng], {
      radius,
      color: cls.color,
      weight: 2,
      fillColor: cls.color,
      fillOpacity: 0.15,
    })
      .bindTooltip(`${cls.name} hotspot: ${spot.count} points — click to explore`)
      .on("click", () => {
        // Deferred: mutating/removing the layer that's still dispatching this
        // click (inside the same tick) left Leaflet's drag handler stuck.
        setTimeout(() => {
          categoryState[index].heatmap = false;
          updateHeatButton(index);
          renderCategory(index);
          map.fitBounds(spot.bounds, { maxZoom: 12 });
        }, 0);
      })
      .addTo(group);
  }
  return group;
}

function clearCategoryLayers(index) {
  const layers = categoryLayers[index];
  if (!layers) return;
  for (const key of Object.keys(layers)) {
    if (layers[key]) map.removeLayer(layers[key]);
  }
  categoryLayers[index] = {};
}

function renderCategory(index) {
  clearCategoryLayers(index);
  const state = categoryState[index];
  if (!state.enabled) {
    updatePointCount();
    return;
  }

  const features = featuresForCategory(index);
  const layers = {};
  if (state.heatmap) {
    layers.heat = buildHeatLayer(index, features).addTo(map);
    layers.hotspots = buildHotspotsLayer(index, features).addTo(map);
  } else {
    layers.dots = buildDotsLayer(index, features).addTo(map);
  }
  categoryLayers[index] = layers;
  updatePointCount();
}

function renderAllCategories() {
  classes.forEach((c) => renderCategory(c.index));
}

function updatePointCount() {
  const total = classes.reduce((sum, c) => {
    if (!categoryState[c.index].enabled) return sum;
    return sum + featuresForCategory(c.index).length;
  }, 0);
  document.getElementById("point-count").textContent = `${total.toLocaleString()} points`;
}

function updateHeatButton(index) {
  const btn = document.querySelector(`.heat-toggle[data-index="${index}"]`);
  if (btn) btn.classList.toggle("active", categoryState[index].heatmap);
}

function renderLegend() {
  const el = document.getElementById("legend");
  el.innerHTML = "<h3>Categories</h3>";
  classes.forEach((c) => {
    const state = categoryState[c.index];
    const row = document.createElement("div");
    row.className = "legend-row";
    row.innerHTML = `
      <label>
        <input type="checkbox" data-index="${c.index}" class="category-checkbox" ${state.enabled ? "checked" : ""} />
        <span class="swatch" style="background:${c.color}"></span>
        ${c.name}
      </label>
      ${c.index !== 0 ? `<button class="heat-toggle" data-index="${c.index}" title="Toggle heatmap">🔥</button>` : ""}
    `;
    el.appendChild(row);
  });

  el.querySelectorAll(".category-checkbox").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      const index = Number(e.target.dataset.index);
      categoryState[index].enabled = e.target.checked;
      renderCategory(index);
    });
  });

  el.querySelectorAll(".heat-toggle").forEach((btn) => {
    const index = Number(btn.dataset.index);
    btn.classList.toggle("active", categoryState[index].heatmap);
    btn.addEventListener("click", () => {
      categoryState[index].heatmap = !categoryState[index].heatmap;
      updateHeatButton(index);
      renderCategory(index);
    });
  });
}

function populateCountryFilter(countries) {
  const select = document.getElementById("country-filter");
  Object.keys(countries)
    .sort()
    .forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = `${name} (${countries[name]})`;
      select.appendChild(opt);
    });
  select.addEventListener("change", () => {
    renderAllCategories();
    renderReviewLayer();
  });
}

// "Farms to check": low-confidence points across every category, i.e. the
// ones the model itself can't resolve and needs a human vote on.
const reviewState = { enabled: false };
let reviewLayer = null;
let focusLayer = null;
let focusArea = null;

function isReviewCandidate(props) {
  return props.tier === "low" || props.tier === "very_low";
}

function reviewFeaturesFiltered() {
  const country = currentCountry();
  return allFeatures.filter(
    (f) => isReviewCandidate(f.properties) && (!country || f.properties.country === country)
  );
}

function renderReviewLayer() {
  if (reviewLayer) {
    map.removeLayer(reviewLayer);
    reviewLayer = null;
  }
  if (!reviewState.enabled) return;

  const group = L.layerGroup();
  for (const f of reviewFeaturesFiltered()) {
    const [lng, lat] = f.geometry.coordinates;
    L.circleMarker([lat, lng], {
      radius: 6,
      weight: 2,
      color: "#c62828",
      fillColor: "#ffca28",
      fillOpacity: 0.9,
    })
      .bindPopup(popupHTML(f.properties))
      .addTo(group);
  }
  reviewLayer = group.addTo(map);
}

// Deterministic "today's focus area": bin every low-confidence point across
// the whole region into a grid, keep cells with roughly ~100 points, then
// pick one seeded by today's local date so it's stable all day and rotates
// at local midnight.
function computeFocusArea() {
  const candidates = allFeatures.filter((f) => isReviewCandidate(f.properties));
  const bins = computeHotspots(candidates, 1.0, 9999, 30);
  const inRange = bins.filter((b) => b.count >= 60 && b.count <= 150);
  const pool = (inRange.length ? inRange : bins)
    .sort((a, b) => Math.abs(a.count - 100) - Math.abs(b.count - 100))
    .slice(0, 10);

  const dayKey = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
  let hash = 0;
  for (let i = 0; i < dayKey.length; i++) hash = (hash * 31 + dayKey.charCodeAt(i)) >>> 0;
  return { ...pool[hash % pool.length], dayKey };
}

function renderFocusArea() {
  if (focusLayer) {
    map.removeLayer(focusLayer);
    focusLayer = null;
  }
  if (!reviewState.enabled || !focusArea) return;

  const radius = 15000 + Math.sqrt(focusArea.count) * 6000;
  focusLayer = L.circle([focusArea.lat, focusArea.lng], {
    radius,
    color: "#fbc02d",
    weight: 3,
    dashArray: "8,6",
    fillColor: "#fbc02d",
    fillOpacity: 0.08,
  })
    .bindTooltip(`Today's focus area — ~${focusArea.count} dots need your help. Refreshes at midnight.`)
    .addTo(map);
}

function initReviewControls() {
  const toggle = document.getElementById("review-toggle");
  const focusBtn = document.getElementById("focus-area-btn");

  toggle.addEventListener("change", (e) => {
    reviewState.enabled = e.target.checked;
    renderReviewLayer();
    renderFocusArea();
  });

  focusBtn.addEventListener("click", () => {
    if (!reviewState.enabled) {
      reviewState.enabled = true;
      toggle.checked = true;
      renderReviewLayer();
      renderFocusArea();
    }
    map.fitBounds(focusArea.bounds, { maxZoom: 12 });
  });
}

async function init() {
  const [meta, data] = await Promise.all([
    fetch("data/meta.json").then((r) => r.json()),
    fetch("data/asia_farms.geojson").then((r) => r.json()),
  ]);

  classes = meta.classes;
  allFeatures = data.features;
  classes.forEach((c) => {
    categoryState[c.index] = { enabled: true, heatmap: false };
  });
  focusArea = computeFocusArea();

  renderLegend();
  populateCountryFilter(meta.countries);
  renderAllCategories();
  initReviewControls();
}

init();
