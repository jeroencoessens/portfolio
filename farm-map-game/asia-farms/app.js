// Asia Farms — unified MapLibre map (flat + globe projection).
// Filter / vote / check-mode logic lives here; shared helpers in shared.js.

"use strict";

const {
  BASEMAP_CONFIGS,
  votes,
  saveVotes,
  escapeHtml,
  voteColor,
  classForIndex: sharedClassForIndex,
  popupHTML: sharedPopupHTML,
  pointInBbox,
  defaultCheckRegion,
} = window.AsiaFarmsShared;

/* ==================== CONFIGURATION ==================== */

// Model confidence threshold for dot color saturation.
// Values range from 0.0 to 1.0 (e.g. 0.80 = 80%).
// Farms with confidence >= CONFIDENCE_SATURATION_THRESHOLD are shown with full vibrant color.
// Farms with confidence < CONFIDENCE_SATURATION_THRESHOLD are shown slightly desaturated.
// TWEAK THIS EASILY HERE:
const CONFIDENCE_SATURATION_THRESHOLD = 0.80; // < 80% desaturated, >= 80% full saturation

/**
 * Blend a hex color towards its luminance grayscale value to desaturate it.
 * @param {string} hex - e.g. "#e67e22"
 * @param {number} amount - 0.0 (no change) to 1.0 (full grayscale)
 */
function desaturateColor(hex, amount = 0.55) {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const gray = 0.299 * r + 0.587 * g + 0.114 * b;
  const nr = Math.round(r * (1 - amount) + gray * amount);
  const ng = Math.round(g * (1 - amount) + gray * amount);
  const nb = Math.round(b * (1 - amount) + gray * amount);
  return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`;
}

/* ==================== MAP SETUP ==================== */

const BASEMAP_IDS = ["google", "esri", "historical"];
let currentBasemap = "google";
const urlProjection = new URLSearchParams(window.location.search).get("projection");
let currentProjection = urlProjection === "globe" ? "globe" : "mercator";

function buildStyle() {
  const sources = {};
  const layers = [];
  for (const id of BASEMAP_IDS) {
    const cfg = BASEMAP_CONFIGS[id];
    sources[id] = {
      type: "raster",
      tiles: [cfg.url],
      tileSize: 256,
      attribution: cfg.attribution,
      maxzoom: cfg.maxZoom || 18,
    };
    layers.push({
      id,
      type: "raster",
      source: id,
      layout: { visibility: id === currentBasemap ? "visible" : "none" },
    });
  }
  return {
    version: 8,
    projection: { type: currentProjection },
    sources,
    layers,
  };
}

const map = new maplibregl.Map({
  container: "map",
  style: buildStyle(),
  center: [108, 10],
  zoom: 4.5,
  attributionControl: { compact: true },
});

map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
map.touchPitch.enable();

let classes = [];
let allFeatures = [];
const featuresByCategory = {};
const featureById = new Map();
let selectedCountry = "";
let nnDistRange = { min: 0.01, max: 1000 };
let distanceThresholdKm = Infinity;
let sliderRafId = null;

/** Region used by "Start checking farms here!" — country, place bbox, or default. */
let activeRegion = defaultCheckRegion();

const categoryEnabled = {};

const checkState = {
  active: false,
  mode: null, // "region" | "examples"
  title: "",
  badge: "",
  farms: [],
  currentIndex: 0,
  highlightId: null,
};

let activePopup = null;

function classForIndex(index) {
  return sharedClassForIndex(classes, index);
}

function popupHTML(props, coords) {
  return sharedPopupHTML(props, classes, coords);
}

/* ==================== BASEMAP + PROJECTION ==================== */

function switchBasemap(id) {
  if (!BASEMAP_IDS.includes(id) || id === currentBasemap) return;
  BASEMAP_IDS.forEach((layerId) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, "visibility", layerId === id ? "visible" : "none");
    }
  });
  currentBasemap = id;
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.basemap === id);
  });
}

function switchProjection(type) {
  if (type !== "globe" && type !== "mercator") return;
  currentProjection = type;
  map.setProjection({ type });
  document.querySelectorAll(".projection-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.projection === type);
  });
}

function initBasemapPanel() {
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.basemap === currentBasemap);
    btn.addEventListener("click", () => switchBasemap(btn.dataset.basemap));
  });
  document.querySelectorAll(".projection-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.projection === currentProjection);
    btn.addEventListener("click", () => switchProjection(btn.dataset.projection));
  });
}

/* ==================== FILTERS ==================== */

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
  if (props.pl === 0) return true;
  if (distanceThresholdKm === Infinity) return true;
  return props.nn_dist_km != null && props.nn_dist_km <= distanceThresholdKm;
}

function passesMapFilters(feature) {
  const props = feature.properties;
  if (!categoryEnabled[props.pl]) return false;
  if (selectedCountry && props.country !== selectedCountry) return false;
  if (!passesDistanceFilter(props)) return false;
  return true;
}

/** MapLibre filter for the points layer (categories + country + density). */
function buildMapFilter() {
  const enabled = classes.filter((c) => categoryEnabled[c.index]).map((c) => c.index);
  const parts = [["in", ["get", "pl"], ["literal", enabled.length ? enabled : [-1]]]];

  if (selectedCountry) {
    parts.push(["==", ["get", "country"], selectedCountry]);
  }

  if (distanceThresholdKm !== Infinity) {
    parts.push([
      "any",
      ["==", ["get", "pl"], 0],
      ["<=", ["coalesce", ["get", "nn_dist_km"], 99999], distanceThresholdKm],
    ]);
  }

  return parts.length === 1 ? parts[0] : ["all", ...parts];
}

function applyMapFilter() {
  if (!map.getLayer("points")) return;
  map.setFilter("points", buildMapFilter());
  updatePointCount();
}

function updatePointCount() {
  let total = 0;
  for (let i = 0; i < allFeatures.length; i++) {
    if (passesMapFilters(allFeatures[i])) total += 1;
  }
  const el = document.getElementById("point-count");
  if (el) el.textContent = `${total.toLocaleString()} points`;
}

function updateRegionHint() {
  const el = document.getElementById("check-region-hint");
  if (!el) return;
  el.textContent = `Current Region: ${activeRegion.label}`;
}

/* ==================== REGION / PLACE SEARCH ==================== */

function setActiveRegion(region) {
  activeRegion = region;
  updateRegionHint();
}

function setCountryRegion(countryName) {
  if (!countryName) {
    setActiveRegion(defaultCheckRegion());
    return;
  }
  const farms = allFeatures.filter((f) => f.properties.country === countryName);
  let bbox = null;
  if (farms.length) {
    let west = Infinity;
    let south = Infinity;
    let east = -Infinity;
    let north = -Infinity;
    for (const f of farms) {
      const [lng, lat] = f.geometry.coordinates;
      if (lng < west) west = lng;
      if (lng > east) east = lng;
      if (lat < south) south = lat;
      if (lat > north) north = lat;
    }
    bbox = { west, south, east, north };
  }
  setActiveRegion({
    type: "country",
    label: countryName,
    country: countryName,
    bbox,
  });
}

function flyToRegion(region) {
  if (region.bbox) {
    map.fitBounds(
      [
        [region.bbox.west, region.bbox.south],
        [region.bbox.east, region.bbox.north],
      ],
      { padding: 48, duration: 1200, maxZoom: 12 }
    );
    return;
  }
  if (region.center) {
    map.flyTo({
      center: [region.center.lng, region.center.lat],
      zoom: 9,
      duration: 1200,
    });
  }
}

function nominatimBbox(result) {
  // Nominatim: boundingbox = [south, north, west, east] as strings
  if (!result.boundingbox || result.boundingbox.length < 4) return null;
  const [south, north, west, east] = result.boundingbox.map(Number);
  return { west, south, east, north };
}

async function searchPlaces(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const url =
    "https://nominatim.openstreetmap.org/search?" +
    new URLSearchParams({
      q,
      format: "json",
      addressdetails: "1",
      limit: "6",
      // SE Asia focus — still allows typing any place for testing.
      countrycodes: "id,th,vn,my,ph,mm,la,bn,sg,tl,kh",
    });
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return [];
  return res.json();
}

function initPlaceSearch() {
  const input = document.getElementById("place-search");
  const list = document.getElementById("place-suggestions");
  let debounceId = null;
  let latestQuery = "";

  function hideSuggestions() {
    list.classList.add("hidden");
    list.innerHTML = "";
  }

  function showSuggestions(results) {
    list.innerHTML = "";
    if (!results.length) {
      hideSuggestions();
      return;
    }
    results.forEach((r) => {
      const li = document.createElement("li");
      li.className = "place-suggestion";
      li.setAttribute("role", "option");
      li.textContent = r.display_name;
      li.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectPlace(r);
      });
      list.appendChild(li);
    });
    list.classList.remove("hidden");
  }

  function selectPlace(result) {
    const bbox = nominatimBbox(result);
    const lat = Number(result.lat);
    const lng = Number(result.lon);
    const label = result.display_name.split(",").slice(0, 2).join(",").trim() || result.display_name;

    input.value = label;
    hideSuggestions();

    // If Nominatim result is a country that matches our dropdown, sync filters.
    const select = document.getElementById("country-filter");
    let matchedCountry = "";
    const display = (result.display_name || "").toLowerCase();
    const addrCountry = (result.address && (result.address.country || "")).toLowerCase();
    for (const opt of select.options) {
      if (!opt.value) continue;
      const name = opt.value.toLowerCase();
      if (display.startsWith(name) || addrCountry === name || addrCountry.includes(name)) {
        matchedCountry = opt.value;
        break;
      }
    }

    const isCountryResult =
      result.addresstype === "country" ||
      result.type === "administrative" ||
      result.class === "boundary";

    if (matchedCountry && isCountryResult) {
      select.value = matchedCountry;
      selectedCountry = matchedCountry;
      setCountryRegion(matchedCountry);
      applyMapFilter();
      flyToRegion(activeRegion);
      return;
    }

    // City / area: use geocoder bbox for the checking list; don't force country filter.
    setActiveRegion({
      type: "bbox",
      label,
      center: { lat, lng },
      bbox: bbox || null,
    });
    if (bbox) {
      flyToRegion(activeRegion);
    } else {
      map.flyTo({ center: [lng, lat], zoom: 11, duration: 1200 });
    }
  }

  input.addEventListener("input", () => {
    const q = input.value;
    latestQuery = q;
    clearTimeout(debounceId);
    if (q.trim().length < 2) {
      hideSuggestions();
      return;
    }
    debounceId = setTimeout(async () => {
      try {
        const results = await searchPlaces(q);
        if (latestQuery !== q) return;
        showSuggestions(results);
      } catch {
        hideSuggestions();
      }
    }, 280);
  });

  input.addEventListener("keydown", async (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    try {
      const results = await searchPlaces(q);
      if (results.length) selectPlace(results[0]);
      else hideSuggestions();
    } catch {
      hideSuggestions();
    }
  });

  input.addEventListener("blur", () => {
    setTimeout(hideSuggestions, 150);
  });
}

/* ==================== CHECKING LIST ==================== */

function farmsInActiveRegion() {
  const region = activeRegion || defaultCheckRegion();
  const out = [];
  for (let i = 0; i < allFeatures.length; i++) {
    const f = allFeatures[i];
    if (!passesMapFilters(f)) continue;

    if (region.type === "country" && region.country) {
      if (f.properties.country === region.country) out.push(f);
      continue;
    }

    const [lng, lat] = f.geometry.coordinates;
    if (region.bbox && pointInBbox(lng, lat, region.bbox)) {
      out.push(f);
    }
  }
  return out;
}

function getCategoryExampleFarms(clsIndex) {
  const list = featuresByCategory[clsIndex] || [];
  const candidates = selectedCountry
    ? list.filter((f) => f.properties.country === selectedCountry)
    : list.slice();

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

/* ==================== CHECK MODE UI ==================== */

function clearHighlight() {
  if (checkState.highlightId != null && map.getSource("points")) {
    try {
      map.setFeatureState({ source: "points", id: checkState.highlightId }, { highlight: false });
    } catch {
      /* source may not be ready */
    }
  }
  checkState.highlightId = null;
}

function setHighlight(feature) {
  clearHighlight();
  const id = feature.properties.id;
  checkState.highlightId = id;
  map.setFeatureState({ source: "points", id }, { highlight: true });
}

function closePopup() {
  if (activePopup) {
    activePopup.remove();
    activePopup = null;
  }
}

function renderCheckCard() {
  if (!checkState.active || !checkState.farms.length) return;
  const farm = checkState.farms[checkState.currentIndex];
  const props = farm.properties;
  const cls = classForIndex(props.pl);
  const vote = votes[props.id];
  const [lng, lat] = farm.geometry.coordinates;

  document.getElementById("check-badge").textContent = checkState.badge;
  document.getElementById("check-counter").textContent =
    `${checkState.currentIndex + 1} / ${checkState.farms.length}`;

  const verified = props.final_label
    ? `<div class="popup-row" title="${escapeHtml(props.final_label)}"><span class="label">Verified:</span> ${escapeHtml(props.final_label)}</div>`
    : `<div class="popup-row empty-row"><span class="label">Verified:</span> <span class="muted-val">Unlabeled</span></div>`;
  const original = props.original_label
    ? `<div class="popup-row" title="${escapeHtml(props.original_label)}"><span class="label">Source:</span> ${escapeHtml(props.original_label)}</div>`
    : `<div class="popup-row empty-row"><span class="label">Source:</span> <span class="muted-val">—</span></div>`;

  const pct = props.score != null ? Math.round(props.score * 100) : null;
  const tier = props.tier ? ` (${escapeHtml(props.tier)})` : "";
  const confidenceHtml = pct != null
    ? `<div class="popup-row"><span class="label">Confidence:</span> ${pct}%${tier}</div>
       <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>`
    : "";
  //${confidenceHtml}

  document.getElementById("check-card-body").innerHTML = `
    <div class="check-card-title">
      <span class="swatch" style="background:${cls.color}"></span>
      <strong>${escapeHtml(cls.name)}</strong>
      <span class="check-card-id">${escapeHtml(props.id)}</span>
    </div>
    <div class="popup-row"><span class="label">Country:</span> ${escapeHtml(props.country || "—")}</div>
    ${verified}
    ${original}
  `;

  document.getElementById("check-card-links").innerHTML = `
    <a class="ext-link-btn af-pill-btn" href="https://www.google.com/maps/@${lat},${lng},17z" target="_blank" rel="noopener" title="Open location in Google Maps satellite view">📍 Google Maps</a>
  `;

  document.getElementById("check-vote-yes").classList.toggle("active", vote === "yes");
  document.getElementById("check-vote-no").classList.toggle("active", vote === "no");
}

function showCheckFarm(index) {
  if (!checkState.farms.length) return;
  checkState.currentIndex = (index + checkState.farms.length) % checkState.farms.length;
  const farm = checkState.farms[checkState.currentIndex];
  const [lng, lat] = farm.geometry.coordinates;

  // Ensure category is visible so the highlighted point is on the map.
  if (!categoryEnabled[farm.properties.pl]) {
    categoryEnabled[farm.properties.pl] = true;
    const cb = document.querySelector(`.category-checkbox[data-index="${farm.properties.pl}"]`);
    if (cb) cb.checked = true;
    applyMapFilter();
  }

  setHighlight(farm);
  renderCheckCard();
  map.flyTo({
    center: [lng, lat],
    zoom: Math.max(map.getZoom(), 17),
    duration: 800,
  });
}

function openCheckMode({ mode, title, badge, farms, startIndex = 0 }) {
  if (!farms.length) {
    alert("No farms found in this region with the current filters.");
    return;
  }
  closePopup();
  checkState.active = true;
  checkState.mode = mode;
  checkState.title = title;
  checkState.badge = badge;
  checkState.farms = farms;
  document.getElementById("check-card").classList.remove("hidden");
  document.body.classList.add("check-mode-active");
  showCheckFarm(startIndex);
}

function closeCheckMode() {
  if (!checkState.active) return;
  checkState.active = false;
  checkState.farms = [];
  clearHighlight();
  document.getElementById("check-card").classList.add("hidden");
  document.body.classList.remove("check-mode-active");
}

function castCheckVote(voteValue) {
  if (!checkState.active || !checkState.farms.length) return;
  const farm = checkState.farms[checkState.currentIndex];
  const id = farm.properties.id;
  votes[id] = votes[id] === voteValue ? undefined : voteValue;
  if (votes[id] === undefined) delete votes[id];
  saveVotes();
  map.setFeatureState({ source: "points", id }, { vote: votes[id] || null });
  renderCheckCard();
}

function initCheckControls() {
  document.getElementById("start-check-btn").addEventListener("click", () => {
    if (!activeRegion) setActiveRegion(defaultCheckRegion());
    const farms = farmsInActiveRegion();
    openCheckMode({
      mode: "region",
      title: activeRegion.label,
      badge: activeRegion.label,
      farms,
      startIndex: 0,
    });
  });

  document.getElementById("check-prev-btn").addEventListener("click", () => {
    showCheckFarm(checkState.currentIndex - 1);
  });
  document.getElementById("check-next-btn").addEventListener("click", () => {
    showCheckFarm(checkState.currentIndex + 1);
  });
  document.getElementById("check-close-btn").addEventListener("click", closeCheckMode);

  document.getElementById("check-vote-yes").addEventListener("click", () => castCheckVote("yes"));
  document.getElementById("check-vote-no").addEventListener("click", () => castCheckVote("no"));

  document.addEventListener("keydown", (e) => {
    if (!checkState.active) return;
    if (e.key === "Escape") closeCheckMode();
    if (e.key === "ArrowLeft") showCheckFarm(checkState.currentIndex - 1);
    if (e.key === "ArrowRight") showCheckFarm(checkState.currentIndex + 1);
  });
}

/* ==================== LEGEND / COUNTRY / SLIDER ==================== */

function renderLegend() {
  const el = document.getElementById("legend");
  el.innerHTML = "<h3>Categories</h3>";
  classes.forEach((c) => {
    const row = document.createElement("div");
    row.className = "legend-row";
    row.innerHTML = `
      <label>
        <input type="checkbox" data-index="${c.index}" class="category-checkbox" ${categoryEnabled[c.index] ? "checked" : ""} />
        <span class="swatch" style="background:${c.color}"></span>
        ${escapeHtml(c.name)}
      </label>
      <div class="legend-actions">
        <button class="example-btn af-pill-btn" data-index="${c.index}" title="Browse top verified ${escapeHtml(c.name)} examples">Examples</button>
      </div>
    `;
    el.appendChild(row);
  });

  el.querySelectorAll(".category-checkbox").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      categoryEnabled[Number(e.target.dataset.index)] = e.target.checked;
      applyMapFilter();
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
      openCheckMode({
        mode: "examples",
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
    if (selectedCountry) {
      setCountryRegion(selectedCountry);
      flyToRegion(activeRegion);
    } else {
      setActiveRegion(defaultCheckRegion());
    }
    applyMapFilter();
  });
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
      applyMapFilter();
    });
  });
}

/* ==================== POINTS LAYER + POPUPS ==================== */

function wirePopupButtons(popup, feature) {
  const root = popup.getElement();
  if (!root) return;
  root.querySelectorAll(".vote-btn").forEach((btn) => {
    btn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      castPopupVote(feature, btn.dataset.vote, popup);
    });
  });
  const zoomBtn = root.querySelector(".zoom-btn");
  if (zoomBtn) {
    zoomBtn.addEventListener("click", (evt) => {
      evt.stopPropagation();
      map.flyTo({ center: feature.geometry.coordinates, zoom: 18, duration: 800 });
    });
  }
}

function castPopupVote(feature, voteValue, popup) {
  const id = feature.properties.id;
  votes[id] = votes[id] === voteValue ? undefined : voteValue;
  if (votes[id] === undefined) delete votes[id];
  saveVotes();
  map.setFeatureState({ source: "points", id }, { vote: votes[id] || null });
  const [lng, lat] = feature.geometry.coordinates;
  popup.setHTML(popupHTML(feature.properties, { lat, lng }));
  wirePopupButtons(popup, feature);

  if (checkState.active && checkState.farms[checkState.currentIndex]?.properties.id === id) {
    renderCheckCard();
  }
}

function addPointsLayer(geojson) {
  map.addSource("points", {
    type: "geojson",
    data: geojson,
    promoteId: "id",
  });

  const saturatedColors = classes.flatMap((c) => [c.index, c.color]);
  const desaturatedColors = classes.flatMap((c) => [c.index, desaturateColor(c.color, 0.55)]);

  map.addLayer({
    id: "points",
    type: "circle",
    source: "points",
    paint: {
      "circle-radius": [
        "interpolate",
        ["linear"],
        ["zoom"],
        3,
        ["case", ["boolean", ["feature-state", "highlight"], false], 10, 3],
        10,
        ["case", ["boolean", ["feature-state", "highlight"], false], 12, 6],
        16,
        ["case", ["boolean", ["feature-state", "highlight"], false], 14, 8],
      ],
      "circle-color": [
        "case",
        ["<", ["coalesce", ["get", "score"], 0], CONFIDENCE_SATURATION_THRESHOLD],
        ["match", ["get", "pl"], ...desaturatedColors, "#9ba2a3"],
        ["match", ["get", "pl"], ...saturatedColors, "#95a5a6"],
      ],
      "circle-stroke-width": [
        "case",
        ["boolean", ["feature-state", "highlight"], false],
        3,
        ["case", ["!=", ["feature-state", "vote"], null], 3, 1],
      ],
      "circle-stroke-color": [
        "case",
        ["boolean", ["feature-state", "highlight"], false],
        "#f59e0b",
        [
          "match",
          ["feature-state", "vote"],
          "yes",
          voteColor("yes"),
          "no",
          voteColor("no"),
          "#1e293b",
        ],
      ],
      "circle-opacity": 0.9,
    },
  });

  // Restore saved votes onto feature-state.
  Object.keys(votes).forEach((id) => {
    map.setFeatureState({ source: "points", id }, { vote: votes[id] });
  });

  applyMapFilter();

  map.on("mouseenter", "points", () => {
    map.getCanvas().style.cursor = "pointer";
  });
  map.on("mouseleave", "points", () => {
    map.getCanvas().style.cursor = "";
  });

  map.on("click", "points", (e) => {
    if (!e.features?.length) return;
    if (checkState.active) return; // use the check panel while checking
    const feature = e.features[0];
    const full = featureById.get(feature.properties.id) || feature;
    const [lng, lat] = full.geometry.coordinates;
    closePopup();
    activePopup = new maplibregl.Popup({ offset: 12, maxWidth: "300px" })
      .setLngLat([lng, lat])
      .setHTML(popupHTML(full.properties, { lat, lng }))
      .addTo(map);
    wirePopupButtons(activePopup, full);
  });
}

/* ==================== MOBILE MENU ==================== */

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
    if (e.key === "Escape" && stack.classList.contains("open")) toggleMenu(false);
  });
}

/* ==================== INIT ==================== */

async function init() {
  const [meta, data] = await Promise.all([
    fetch("../../data/asia-farms/meta.json").then((r) => r.json()),
    fetch("../../data/asia-farms/asia_farms.geojson").then((r) => r.json()),
  ]);

  classes = meta.classes;
  allFeatures = data.features;
  classes.forEach((c) => {
    // Automatically deselect "Not farm" from categories on website load
    const isNotFarm = c.index === 0 || /not[\s_-]*farm/i.test(c.name);
    categoryEnabled[c.index] = !isNotFarm;
    featuresByCategory[c.index] = [];
  });

  for (let i = 0; i < allFeatures.length; i++) {
    const f = allFeatures[i];
    featureById.set(f.properties.id, f);
    const list = featuresByCategory[f.properties.pl];
    if (list) list.push(f);
  }

  if (meta.nn_dist_km_range?.min && meta.nn_dist_km_range?.max) {
    nnDistRange = { min: meta.nn_dist_km_range.min, max: meta.nn_dist_km_range.max };
  }

  setActiveRegion(defaultCheckRegion());
  renderLegend();
  populateCountryFilter(meta.countries);
  initDistanceSlider();
  initBasemapPanel();
  initPlaceSearch();
  initCheckControls();
  initMobileMenu();

  function onMapReady() {
    if (map.getSource("points")) return;
    addPointsLayer(data);
  }

  if (map.isStyleLoaded() || map.loaded()) {
    onMapReady();
  } else {
    map.on("load", onMapReady);
  }
}

init();
