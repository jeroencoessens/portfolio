// Asia Farms - simple satellite map of the model's South-East Asia predictions.
// Shared UI/data helpers live in shared.js so 2D and globe stay consistent.

"use strict";

const {
  BASEMAP_CONFIGS,
  votes,
  saveVotes,
  escapeHtml,
  voteColor,
  classForIndex: sharedClassForIndex,
  popupHTML: sharedPopupHTML,
} = window.AsiaFarmsShared;

const map = L.map("map", { preferCanvas: true }).setView([10, 108], 5);

function createBasemapLayers() {
  return {
    esri: L.tileLayer(BASEMAP_CONFIGS.esri.url, BASEMAP_CONFIGS.esri.options),
    google: L.tileLayer(BASEMAP_CONFIGS.google.url, BASEMAP_CONFIGS.google.options),
    google_labels: L.tileLayer(BASEMAP_CONFIGS.google_labels.url, BASEMAP_CONFIGS.google_labels.options),
    historical: L.tileLayer(BASEMAP_CONFIGS.historical.url, BASEMAP_CONFIGS.historical.options),
  };
}

const basemaps = createBasemapLayers();
const splitBasemaps = createBasemapLayers();

let currentBasemap = "esri";
let labelsEnabled = false;
basemaps[currentBasemap].addTo(map);

function isMobile() {
  return window.matchMedia("(max-width: 768px)").matches;
}

// Resolve which actual tile key to use, based on basemap + labels state
function resolvedTileKey(basemapId) {
  if (basemapId === "google" && labelsEnabled) return "google_labels";
  return basemapId;
}

function switchBasemap(id) {
  if (id === currentBasemap || !basemaps[id]) return;
  const oldKey = resolvedTileKey(currentBasemap);
  map.removeLayer(basemaps[oldKey]);
  if (splitMap && splitBasemaps[oldKey]) {
    splitMap.removeLayer(splitBasemaps[oldKey]);
  }
  currentBasemap = id;
  const newKey = resolvedTileKey(id);
  basemaps[newKey].addTo(map);
  if (splitMap && splitBasemaps[newKey]) {
    splitBasemaps[newKey].addTo(splitMap);
  }
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.basemap === id);
  });
  updateLabelsToggleState();
}

function updateLabelsToggleState() {
  const label = document.querySelector(".labels-toggle-label");
  if (label) {
    label.classList.toggle("disabled", currentBasemap !== "google");
  }
}

function applyLabelsToggle(enabled) {
  if (currentBasemap !== "google") return;
  const oldKey = enabled ? "google" : "google_labels";
  const newKey = enabled ? "google_labels" : "google";
  if (map.hasLayer(basemaps[oldKey])) {
    map.removeLayer(basemaps[oldKey]);
    basemaps[newKey].addTo(map);
  }
  if (splitMap) {
    if (splitMap.hasLayer(splitBasemaps[oldKey])) {
      splitMap.removeLayer(splitBasemaps[oldKey]);
      splitBasemaps[newKey].addTo(splitMap);
    }
  }
}

function initBasemapPanel() {
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchBasemap(btn.dataset.basemap));
  });
}

let classes = [];
let allFeatures = [];
const featuresByCategory = {}; // index -> array of features
const featureById = new Map(); // id -> feature object
let reviewCandidates = []; // low/very_low confidence features
let selectedCountry = ""; // cached from country-filter dropdown
const categoryCounts = {}; // index -> current visible point count
let sliderRafId = null; // for requestAnimationFrame throttling

// Per-category UI/layer state, keyed by class index.
// enabled: shown at all. heatmap: dots vs. heatmap+hotspot display (not used for "Not farm").
const categoryState = {};
const categoryLayers = {}; // { dots, heat, hotspots } layer groups, created lazily per category

function classForIndex(index) {
  return sharedClassForIndex(classes, index);
}

function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + amount);
  const g = Math.min(255, ((n >> 8) & 255) + amount);
  const b = Math.min(255, (n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

function popupHTML(props, coords) {
  return sharedPopupHTML(props, classes, coords);
}

// O(1) marker styling update using featureById Map lookup instead of 15,000-marker scan
function updateLeftMarkerStyle(id, vote) {
  const f = featureById.get(id);
  if (!f) return;
  if (f._marker) {
    f._marker.setStyle({ color: voteColor(vote), weight: vote ? 3 : 1 });
  }
  if (f._reviewMarker) {
    f._reviewMarker.setStyle({ color: vote ? voteColor(vote) : "#f59e0b", weight: vote ? 3 : 2 });
  }
}

// Applies a vote, restyles the marker in place, and refreshes its (still
// open) popup content -- avoids rebuilding the whole layer mid-interaction.
function castVote(marker, voteValue) {
  const id = marker.feature.properties.id;
  votes[id] = votes[id] === voteValue ? undefined : voteValue; // click again to un-vote
  if (votes[id] === undefined) delete votes[id];
  saveVotes();
  const vote = votes[id];
  marker.setStyle({ color: voteColor(vote), weight: vote ? 3 : 1 });
  const [mLng, mLat] = marker.feature.geometry.coordinates;
  marker.setPopupContent(popupHTML(marker.feature.properties, { lat: mLat, lng: mLng }));
  // setPopupContent replaces the DOM, so buttons need their listeners re-wired.
  wirePopupButtons(marker);

  // Synchronize styling with the corresponding marker on the left map
  updateLeftMarkerStyle(id, vote);

  // If voting on main map while splitscreen is inspecting the same farm, update split card & marker
  if (splitState.active && splitMarker && splitMarker.feature.properties.id === id) {
    splitMarker.setStyle({ color: vote ? voteColor(vote) : "#ffffff", weight: vote ? 3 : 2 });
    renderSplitCardDetails(splitMarker.feature.properties);
  }
}

function wirePopupButtons(marker) {
  const popup = marker.getPopup();
  const root = popup && popup._contentNode;
  if (!root) return;
  root.querySelectorAll(".vote-btn").forEach((btn) => {
    // Leaflet's popup click-guard only blocks mousedown/touchstart, not the
    // native "click" -- without stopping it here it bubbles up to the map
    // and its default closePopupOnClick behavior closes the popup we're
    // trying to update.
    btn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      castVote(marker, btn.dataset.vote);
    });
  });
  const zoomBtn = root.querySelector(".zoom-btn");
  if (zoomBtn) {
    zoomBtn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      const [lng, lat] = marker.feature.geometry.coordinates;
      map.setView([lat, lng], 18);
    });
  }
}

function initVoting() {
  map.on("popupopen", (e) => {
    const marker = e.popup._source;
    if (!marker || !marker.feature) return;
    wirePopupButtons(marker);
  });
}

function currentCountry() {
  return selectedCountry;
}

// "Cluster density" slider: filters farm points (not "Not farm") by their
// precomputed nearest-neighbor distance (data/asia_farms.geojson `nn_dist_km`,
// see scripts/extract_data.py). Independent of country/category selection --
// the threshold itself never changes based on what's currently toggled on.
let nnDistRange = { min: 0.01, max: 1000 };
let distanceThresholdKm = Infinity;

function sliderToThresholdKm(value) {
  if (value <= 0) return Infinity;
  if (value >= 100) return nnDistRange.min;
  const t = value / 100;
  const logMin = Math.log(nnDistRange.min);
  const logMax = Math.log(nnDistRange.max);
  return Math.exp(logMax + (logMin - logMax) * t);
}

function formatThresholdLabel(value, km) {
  if (value <= 0) return "All farms";
  if (km < 1) return `\u2264 ${Math.round(km * 1000)} m`;
  return `\u2264 ${km.toFixed(1)} km`;
}

function passesDistanceFilter(props) {
  if (props.pl === 0) return true; // "Not farm" is exempt, no nn_dist_km computed
  return props.nn_dist_km != null && props.nn_dist_km <= distanceThresholdKm;
}

function featuresForCategory(index) {
  const list = featuresByCategory[index] || [];
  const country = selectedCountry;
  const isNoDistanceFilter = distanceThresholdKm === Infinity;
  const isNotFarm = index === 0;

  // Fast path: if no country filter and no distance filter applies
  if (!country && (isNoDistanceFilter || isNotFarm)) {
    return list;
  }

  const result = [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    const props = f.properties;
    if (country && props.country !== country) continue;
    if (!isNotFarm && props.nn_dist_km != null && props.nn_dist_km > distanceThresholdKm) continue;
    result.push(f);
  }
  return result;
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

// Uses pre-instantiated, pre-bound markers for instant zero-allocation layer updates
function buildDotsLayer(index, features) {
  const count = features.length;
  const markers = new Array(count);
  for (let i = 0; i < count; i++) {
    markers[i] = features[i]._marker;
  }
  return L.layerGroup(markers);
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
    const circle = L.circle([spot.lat, spot.lng], {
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
    // Push behind any dots sharing the canvas renderer, so a dot at the same
    // pixel always wins hit-testing and stays clickable underneath the circle.
    circle.bringToBack();
  }
  return group;
}

function clearCategoryLayers(index) {
  const layers = categoryLayers[index];
  if (!layers) return;
  if (layers.dots) map.removeLayer(layers.dots);
  if (layers.heat) map.removeLayer(layers.heat);
  if (layers.hotspots) map.removeLayer(layers.hotspots);
  categoryLayers[index] = {};
}

function renderCategory(index, updateCount = true) {
  clearCategoryLayers(index);
  const state = categoryState[index];
  if (!state || !state.enabled) {
    categoryCounts[index] = 0;
    if (updateCount) updatePointCount();
    return;
  }

  const features = featuresForCategory(index);
  categoryCounts[index] = features.length;
  const layers = {};
  if (state.heatmap) {
    layers.heat = buildHeatLayer(index, features).addTo(map);
    layers.hotspots = buildHotspotsLayer(index, features).addTo(map);
  } else {
    layers.dots = buildDotsLayer(index, features).addTo(map);
  }
  categoryLayers[index] = layers;
  if (updateCount) updatePointCount();
}

function renderAllCategories() {
  for (let i = 0; i < classes.length; i++) {
    renderCategory(classes[i].index, false);
  }
  updatePointCount();
}

// O(1) count summation using cached category counts instead of re-filtering the entire dataset
function updatePointCount() {
  let total = 0;
  for (let i = 0; i < classes.length; i++) {
    const idx = classes[i].index;
    if (categoryState[idx]?.enabled) {
      total += categoryCounts[idx] || 0;
    }
  }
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
      <div class="legend-actions">
        ${c.index !== 0 ? `<button class="heat-toggle af-pill-btn" data-index="${c.index}" title="Toggle heatmap">Heat</button>` : ""}
        <button class="example-btn af-pill-btn" data-index="${c.index}" title="Browse top verified & high-confidence ${c.name} examples in split screen">Examples</button>
      </div>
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

  el.querySelectorAll(".example-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.dataset.index);
      const cls = classForIndex(index);
      const exampleFarms = getCategoryExampleFarms(index);
      if (!exampleFarms.length) {
        alert(`No examples found for ${cls.name}.`);
        return;
      }
      if (!categoryState[index].enabled) {
        categoryState[index].enabled = true;
        const cb = el.querySelector(`.category-checkbox[data-index="${index}"]`);
        if (cb) cb.checked = true;
        renderCategory(index);
      }
      openSplitscreen({
        mode: "category",
        title: `${cls.name} Examples`,
        badge: `${cls.name} Examples`,
        farms: exampleFarms,
        startIndex: 0,
      });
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
  select.addEventListener("change", (e) => {
    selectedCountry = e.target.value;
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
  const country = selectedCountry;
  const isNoDistanceFilter = distanceThresholdKm === Infinity;
  const result = [];
  for (let i = 0; i < reviewCandidates.length; i++) {
    const f = reviewCandidates[i];
    const props = f.properties;
    if (country && props.country !== country) continue;
    if (!isNoDistanceFilter && props.pl !== 0 && props.nn_dist_km != null && props.nn_dist_km > distanceThresholdKm) continue;
    result.push(f);
  }
  return result;
}

function renderReviewLayer() {
  if (reviewLayer) {
    map.removeLayer(reviewLayer);
    reviewLayer = null;
  }
  if (!reviewState.enabled) return;

  const features = reviewFeaturesFiltered();
  const count = features.length;
  const markers = new Array(count);
  for (let i = 0; i < count; i++) {
    markers[i] = features[i]._reviewMarker;
  }
  reviewLayer = L.layerGroup(markers).addTo(map);
}

// Deterministic "today's focus area": bin every low-confidence point across
// the whole region into a grid, keep cells with roughly ~100 points, then
// pick one seeded by today's local date so it's stable all day and rotates
// at local midnight.
function computeFocusArea() {
  const bins = computeHotspots(reviewCandidates, 1.0, 9999, 30);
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
    color: "#f59e0b",
    weight: 3,
    dashArray: "8,6",
    fillColor: "#f59e0b",
    fillOpacity: 0.08,
  })
    .bindTooltip(`Today's focus area — ~${focusArea.count} dots need your help. Refreshes at midnight.`)
    .addTo(map);
  // Push behind any dots sharing the canvas renderer, so a dot at the same
  // pixel always wins hit-testing and stays clickable underneath the circle.
  focusLayer.bringToBack();
}

function getFocusAreaFarms() {
  if (!focusArea) return [];
  const [[s, w], [n, e]] = focusArea.bounds;
  const inBounds = reviewCandidates.filter((f) => {
    const [lng, lat] = f.geometry.coordinates;
    return lat >= s && lat <= n && lng >= w && lng <= e;
  });
  return inBounds.length ? inBounds : reviewFeaturesFiltered();
}

function getCategoryExampleFarms(clsIndex) {
  const country = selectedCountry;
  const list = featuresByCategory[clsIndex] || [];
  const candidates = country ? list.filter((f) => f.properties.country === country) : list.slice();

  function isVerifiedPositive(props) {
    if (!props.final_label) return 0;
    const label = props.final_label.toLowerCase();
    if (clsIndex === 0 && label === "notfarm") return 2;
    if (clsIndex === 1 && label.includes("poultry")) return 2;
    if (clsIndex === 2 && label.includes("pig")) return 2;
    if (clsIndex === 3 && label.includes("cattle")) return 2;
    if (clsIndex > 0 && label.startsWith("farm:")) return 1;
    return 0;
  }

  candidates.sort((a, b) => {
    const vA = isVerifiedPositive(a.properties);
    const vB = isVerifiedPositive(b.properties);
    if (vA !== vB) return vB - vA;
    return (b.properties.score || 0) - (a.properties.score || 0);
  });

  return candidates.slice(0, 100);
}

/* ==================== SPLITSCREEN INSPECTOR ==================== */

const splitState = {
  active: false,
  mode: null,
  title: "",
  badge: "",
  farms: [],
  currentIndex: 0,
};

let splitMap = null;
let splitMarker = null;
let leftHighlightLayer = null;

function initSplitMap() {
  splitMap = L.map("split-map", {
    preferCanvas: true,
    zoomControl: true,
  }).setView([10, 108], 17);

  splitBasemaps[resolvedTileKey(currentBasemap)].addTo(splitMap);
}

function updateLeftMapHighlight(lat, lng, color) {
  if (leftHighlightLayer) {
    map.removeLayer(leftHighlightLayer);
    leftHighlightLayer = null;
  }
  const halo = L.circleMarker([lat, lng], {
    radius: 16,
    weight: 3,
    color: "#f59e0b",
    fillColor: "#f59e0b",
    fillOpacity: 0.25,
    className: "active-farm-halo",
  });
  const centerDot = L.circleMarker([lat, lng], {
    radius: 7,
    weight: 2,
    color: "#ffffff",
    fillColor: color || "#f59e0b",
    fillOpacity: 1.0,
  });
  leftHighlightLayer = L.layerGroup([halo, centerDot]).addTo(map);
}

function renderSplitCardDetails(props) {
  const cls = classForIndex(props.pl);
  const pct = Math.round((props.score || 0) * 100);
  const verified = props.final_label
    ? `<div class="popup-row" title="${escapeHtml(props.final_label)}"><span class="label">Verified:</span> ${escapeHtml(props.final_label)}</div>`
    : `<div class="popup-row empty-row"><span class="label">Verified:</span> <span class="muted-val">Unlabeled</span></div>`;
  const original = props.original_label
    ? `<div class="popup-row" title="${escapeHtml(props.original_label)}"><span class="label">Source:</span> ${escapeHtml(props.original_label)}</div>`
    : `<div class="popup-row empty-row"><span class="label">Source:</span> <span class="muted-val">—</span></div>`;
  const vote = votes[props.id];

  const bodyEl = document.getElementById("split-card-body");
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="split-card-title">
        <span class="swatch" style="background:${cls.color}"></span>
        <strong>${escapeHtml(cls.name)}</strong>
        <span class="split-card-id">${escapeHtml(props.id)}</span>
      </div>
      <div class="popup-row"><span class="label">Country:</span> ${escapeHtml(props.country || "—")}</div>
      <div class="popup-row"><span class="label">Confidence:</span> ${pct}% (${escapeHtml(props.tier || "—")})</div>
      <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>
      ${verified}
      ${original}
    `;
  }

  const linksEl = document.getElementById("split-card-links");
  if (linksEl) {
    if (splitState.active && splitState.farms.length) {
      const farm = splitState.farms[splitState.currentIndex];
      const [lng, lat] = farm.geometry.coordinates;
      linksEl.innerHTML = `
        <a class="ext-link-btn af-pill-btn" href="https://www.google.com/maps/@${lat},${lng},17z" target="_blank" rel="noopener" title="Open location in Google Maps satellite view">📍 Google Maps</a>
        <a class="ext-link-btn af-pill-btn" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}" target="_blank" rel="noopener" title="Open Google Street View (if road coverage exists nearby)">🔭 Street View</a>
      `;
    } else {
      linksEl.innerHTML = "";
    }
  }

  const yesBtn = document.getElementById("split-vote-yes");
  const noBtn = document.getElementById("split-vote-no");
  if (yesBtn && noBtn) {
    yesBtn.classList.toggle("active", vote === "yes");
    noBtn.classList.toggle("active", vote === "no");
  }
}

function castSplitCardVote(voteValue) {
  if (!splitState.active || !splitState.farms.length) return;
  const farm = splitState.farms[splitState.currentIndex];
  const id = farm.properties.id;
  votes[id] = votes[id] === voteValue ? undefined : voteValue;
  if (votes[id] === undefined) delete votes[id];
  saveVotes();
  const vote = votes[id];

  if (splitMarker) {
    splitMarker.setStyle({ color: vote ? voteColor(vote) : "#1e293b", weight: vote ? 3 : 2 });
  }

  const yesBtn = document.getElementById("split-vote-yes");
  const noBtn = document.getElementById("split-vote-no");
  if (yesBtn && noBtn) {
    yesBtn.classList.toggle("active", vote === "yes");
    noBtn.classList.toggle("active", vote === "no");
  }

  updateLeftMarkerStyle(id, vote);
}

function showSplitFarm(index) {
  if (!splitState.active || !splitState.farms.length) return;
  if (index < 0) index = splitState.farms.length - 1;
  if (index >= splitState.farms.length) index = 0;
  splitState.currentIndex = index;

  const farm = splitState.farms[index];
  const [lng, lat] = farm.geometry.coordinates;

  document.getElementById("split-counter").textContent = `${index + 1} / ${splitState.farms.length}`;

  splitMap.invalidateSize({ pan: false });
  splitMap.setView([lat, lng], 17, { animate: false });

  const cls = classForIndex(farm.properties.pl);
  const vote = votes[farm.properties.id];

  if (splitMarker) {
    splitMap.removeLayer(splitMarker);
  }

  splitMarker = L.circleMarker([lat, lng], {
    radius: 8,
    weight: vote ? 3 : 2,
    color: vote ? voteColor(vote) : "#1e293b",
    fillColor: cls.color,
    fillOpacity: 0.9,
  }).addTo(splitMap);
  splitMarker.feature = farm;

  renderSplitCardDetails(farm.properties);

  updateLeftMapHighlight(lat, lng, cls.color);

  map.invalidateSize({ pan: false });
  if (!map.getBounds().contains([lat, lng])) {
    map.panTo([lat, lng], { animate: true });
  }
}

function openSplitscreen({ mode, title, badge, farms, startIndex = 0 }) {
  if (!farms || farms.length === 0) {
    alert("No farms found for this selection.");
    return;
  }

  splitState.active = true;
  splitState.mode = mode;
  splitState.title = title;
  splitState.badge = badge;
  splitState.farms = farms;
  splitState.currentIndex = startIndex;

  document.body.classList.add("splitscreen-active");
  document.getElementById("split-view").classList.remove("hidden");
  document.getElementById("split-badge").textContent = badge;

  // On mobile, default to inspector tab and show tab bar
  if (isMobile()) {
    document.body.classList.remove("tab-map");
    document.body.classList.add("tab-inspector");
    document.getElementById("split-tabs").classList.remove("hidden");
    setActiveTab("inspector");
  }

  if (!splitMap) {
    initSplitMap();
  }

  map.invalidateSize({ pan: false });
  splitMap.invalidateSize({ pan: false });

  setTimeout(() => {
    map.invalidateSize({ pan: false });
    splitMap.invalidateSize({ pan: false });
    showSplitFarm(startIndex);
  }, 50);
}

function closeSplitscreen() {
  splitState.active = false;
  splitState.farms = [];
  document.body.classList.remove("splitscreen-active", "tab-map", "tab-inspector");
  document.getElementById("split-view").classList.add("hidden");
  document.getElementById("split-tabs").classList.add("hidden");

  if (leftHighlightLayer) {
    map.removeLayer(leftHighlightLayer);
    leftHighlightLayer = null;
  }

  if (splitMarker && splitMap) {
    splitMap.removeLayer(splitMarker);
    splitMarker = null;
  }

  setTimeout(() => {
    map.invalidateSize({ pan: false });
  }, 50);
}

function initSplitControls() {
  document.getElementById("split-prev-btn").addEventListener("click", () => {
    showSplitFarm(splitState.currentIndex - 1);
  });
  document.getElementById("split-next-btn").addEventListener("click", () => {
    showSplitFarm(splitState.currentIndex + 1);
  });
  document.getElementById("split-close-btn").addEventListener("click", () => {
    closeSplitscreen();
  });

  const splitVoteYes = document.getElementById("split-vote-yes");
  const splitVoteNo = document.getElementById("split-vote-no");
  if (splitVoteYes) {
    splitVoteYes.addEventListener("click", () => castSplitCardVote("yes"));
  }
  if (splitVoteNo) {
    splitVoteNo.addEventListener("click", () => castSplitCardVote("no"));
  }

  document.addEventListener("keydown", (e) => {
    if (!splitState.active) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showSplitFarm(splitState.currentIndex - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      showSplitFarm(splitState.currentIndex + 1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeSplitscreen();
    }
  });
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

    const focusFarms = getFocusAreaFarms();
    openSplitscreen({
      mode: "focus",
      title: "Today's Focus Area",
      badge: "Today's Focus",
      farms: focusFarms,
      startIndex: 0,
    });
  });
}

function renderDistanceFilteredLayers() {
  // Category 0 ("Not farm") is exempt from nn_dist_km, so only re-render categories 1..N
  for (let i = 0; i < classes.length; i++) {
    const idx = classes[i].index;
    if (idx !== 0 && categoryState[idx]?.enabled) {
      renderCategory(idx, false);
    }
  }
  updatePointCount();
  if (reviewState.enabled) {
    renderReviewLayer();
  }
}

function initDistanceSlider() {
  const slider = document.getElementById("distance-slider");
  const label = document.getElementById("distance-value");
  slider.addEventListener("input", (e) => {
    const value = Number(e.target.value);
    distanceThresholdKm = sliderToThresholdKm(value);
    label.textContent = formatThresholdLabel(value, distanceThresholdKm);

    if (sliderRafId) cancelAnimationFrame(sliderRafId);
    sliderRafId = requestAnimationFrame(() => {
      sliderRafId = null;
      renderDistanceFilteredLayers();
    });
  });
}

/* ==================== LABELS TOGGLE ==================== */

function initLabelsToggle() {
  const checkbox = document.getElementById("labels-toggle");
  updateLabelsToggleState(); // disable if not on google basemap initially
  checkbox.addEventListener("change", (e) => {
    labelsEnabled = e.target.checked;
    applyLabelsToggle(labelsEnabled);
  });
}

/* ==================== MOBILE HAMBURGER MENU ==================== */

function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const backdrop = document.getElementById("mobile-menu-backdrop");
  const stack = document.getElementById("bottom-left-stack");

  function toggleMenu(open) {
    const isOpen = typeof open === "boolean" ? open : !stack.classList.contains("open");
    stack.classList.toggle("open", isOpen);
    backdrop.classList.toggle("open", isOpen);
    btn.classList.toggle("open", isOpen);
    btn.textContent = isOpen ? "✕" : "☰";
  }

  btn.addEventListener("click", () => toggleMenu());
  backdrop.addEventListener("click", () => toggleMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.classList.contains("open")) {
      toggleMenu(false);
    }
  });
}

/* ==================== SWIPEABLE SPLIT TABS (mobile) ==================== */

function setActiveTab(tabName) {
  document.querySelectorAll(".split-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === tabName);
  });
  document.body.classList.remove("tab-map", "tab-inspector");
  document.body.classList.add(`tab-${tabName}`);

  // After switching tab, let both maps recalculate their sizes
  setTimeout(() => {
    map.invalidateSize({ pan: false });
    if (splitMap) splitMap.invalidateSize({ pan: false });
  }, 60);
}

function initSplitTabs() {
  document.querySelectorAll(".split-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!splitState.active) return;
      setActiveTab(tab.dataset.tab);
    });
  });

  // Swipe detection on map-wrapper
  let touchStartX = 0;
  let touchStartY = 0;
  const wrapper = document.getElementById("map-wrapper");

  wrapper.addEventListener("touchstart", (e) => {
    if (!splitState.active || !isMobile()) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  wrapper.addEventListener("touchend", (e) => {
    if (!splitState.active || !isMobile()) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    // Only trigger if horizontal swipe > 50px and more horizontal than vertical
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) {
        // swipe left → inspector
        setActiveTab("inspector");
      } else {
        // swipe right → map
        setActiveTab("map");
      }
    }
  }, { passive: true });
}

/* ==================== INIT ==================== */

async function init() {
  const [meta, data] = await Promise.all([
    fetch("data/meta.json").then((r) => r.json()),
    fetch("data/asia_farms.geojson").then((r) => r.json()),
  ]);

  classes = meta.classes;
  allFeatures = data.features;
  classes.forEach((c) => {
    categoryState[c.index] = { enabled: true, heatmap: false };
    featuresByCategory[c.index] = [];
    categoryCounts[c.index] = 0;
  });

  // Pre-create circle markers and build lookups once for 60fps zero-allocation runtime performance
  for (let i = 0; i < allFeatures.length; i++) {
    const f = allFeatures[i];
    const props = f.properties;
    const [lng, lat] = f.geometry.coordinates;
    const cls = classForIndex(props.pl);
    const vote = votes[props.id];

    // Regular dot marker (lazy popup evaluation on click)
    const marker = L.circleMarker([lat, lng], {
      radius: 5,
      weight: vote ? 3 : 1,
      color: voteColor(vote),
      fillColor: cls.color,
      fillOpacity: 0.85,
    });
    marker.feature = f;
    marker.bindPopup((layer) => {
      const [mLng, mLat] = layer.feature.geometry.coordinates;
      return popupHTML(layer.feature.properties, { lat: mLat, lng: mLng });
    });
    f._marker = marker;

    // Review marker (for low / very_low confidence points)
    if (isReviewCandidate(props)) {
      const rMarker = L.circleMarker([lat, lng], {
        radius: 6,
        weight: vote ? 3 : 2,
        color: vote ? voteColor(vote) : "#f59e0b",
        fillColor: "#fde68a",
        fillOpacity: 0.9,
      });
      rMarker.feature = f;
      rMarker.bindPopup((layer) => {
        const [mLng, mLat] = layer.feature.geometry.coordinates;
        return popupHTML(layer.feature.properties, { lat: mLat, lng: mLng });
      });
      f._reviewMarker = rMarker;
      reviewCandidates.push(f);
    }

    if (featuresByCategory[props.pl]) {
      featuresByCategory[props.pl].push(f);
    }
    featureById.set(props.id, f);
  }

  if (meta.nn_dist_km_range?.min && meta.nn_dist_km_range?.max) {
    nnDistRange = { min: meta.nn_dist_km_range.min, max: meta.nn_dist_km_range.max };
  }
  focusArea = computeFocusArea();

  renderLegend();
  populateCountryFilter(meta.countries);
  renderAllCategories();
  initReviewControls();
  initDistanceSlider();
  initBasemapPanel();
  initVoting();
  initSplitControls();
  initLabelsToggle();
  initMobileMenu();
  initSplitTabs();
}

init();
