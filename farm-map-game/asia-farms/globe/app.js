// Asia Farms - 3D globe experiment.
// Same data as the 2D map (data/asia-farms/ at the repository root), rendered
// with MapLibre GL JS's built-in "globe" projection instead of flat tiles.
// Kept intentionally simple: satellite globe + clickable, category-colored
// points + popups. Pan/zoom/rotate all come from MapLibre's default touch
// and mouse handlers, no extra code needed.

// "historical" is Esri's World Imagery Wayback archive, release #10 --
// verified (via direct tile comparison) to be the real, earliest available
// dated satellite release, from 2014-02-20. See ../README.md "Basemap
// options" for why a commonly-suggested Bing "archive" endpoint isn't used
// (tested and found to just return current imagery, not 2010-2014).
"use strict";

const {
  BASEMAP_CONFIGS,
  votes,
  saveVotes,
  escapeHtml,
  classForIndex: sharedClassForIndex,
  popupHTML: sharedPopupHTML,
} = window.AsiaFarmsShared;

const map = new maplibregl.Map({
  container: "globe",
  style: {
    version: 8,
    projection: { type: "globe" },
    sources: {
      esri: {
        type: "raster",
        tiles: [BASEMAP_CONFIGS.esri.url],
        tileSize: 256,
        attribution: BASEMAP_CONFIGS.esri.options.attribution,
      },
      google: {
        type: "raster",
        // Hybrid tiles so place labels match the 2D map's default Google basemap.
        tiles: [BASEMAP_CONFIGS.google_labels.url],
        tileSize: 256,
        attribution: BASEMAP_CONFIGS.google_labels.options.attribution,
      },
      historical: {
        type: "raster",
        tiles: [BASEMAP_CONFIGS.historical.url],
        tileSize: 256,
        attribution: BASEMAP_CONFIGS.historical.options.attribution,
      },
    },
    layers: [
      { id: "google", type: "raster", source: "google" },
      { id: "esri", type: "raster", source: "esri", layout: { visibility: "none" } },
      { id: "historical", type: "raster", source: "historical", layout: { visibility: "none" } },
    ],
  },
  center: [108, 10],
  zoom: 3,
  attributionControl: { compact: true },
});

map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
map.touchPitch.enable();

let classes = [];
const categoryEnabled = {};

function classForIndex(index) {
  return sharedClassForIndex(classes, index);
}

function popupHTML(props) {
  return sharedPopupHTML(props, classes);
}

// Re-attach button listeners after every popup.setHTML() call, since it
// replaces the DOM (a fresh set of buttons has no listeners of its own).
function wirePopupButtons(popup, feature) {
  const root = popup.getElement();
  if (!root) return;
  root.querySelectorAll(".vote-btn").forEach((btn) => {
    btn.addEventListener("click", () => castVote(feature, btn.dataset.vote, popup));
  });
  const zoomBtn = root.querySelector(".zoom-btn");
  if (zoomBtn) {
    zoomBtn.addEventListener("click", () => {
      map.flyTo({ center: feature.geometry.coordinates, zoom: 18 });
    });
  }
}

function castVote(feature, voteValue, popup) {
  const id = feature.properties.id;
  votes[id] = votes[id] === voteValue ? undefined : voteValue; // click again to un-vote
  if (votes[id] === undefined) delete votes[id];
  saveVotes();
  map.setFeatureState({ source: "points", id }, { vote: votes[id] || null });
  popup.setHTML(popupHTML(feature.properties));
  wirePopupButtons(popup, feature);
}

function applyCategoryFilter() {
  const visible = classes.filter((c) => categoryEnabled[c.index]).map((c) => c.index);
  map.setFilter("points", ["in", ["get", "pl"], ["literal", visible]]);
}

const basemapLayers = ["google", "esri", "historical"];

function switchBasemap(id) {
  if (!basemapLayers.includes(id)) return;
  basemapLayers.forEach((layerId) => {
    map.setLayoutProperty(layerId, "visibility", layerId === id ? "visible" : "none");
  });
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.basemap === id);
  });
}

function initBasemapPanel() {
  document.querySelectorAll(".basemap-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchBasemap(btn.dataset.basemap));
  });
}

function renderLegend() {
  const el = document.getElementById("legend");
  el.innerHTML = "<h3>Categories</h3>";
  classes.forEach((c) => {
    const row = document.createElement("div");
    row.className = "legend-row";
    row.innerHTML = `
      <label>
        <input type="checkbox" data-index="${c.index}" class="category-checkbox" checked />
        <span class="swatch" style="background:${c.color}"></span>
        ${escapeHtml(c.name)}
      </label>
    `;
    el.appendChild(row);
  });
  el.querySelectorAll(".category-checkbox").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      categoryEnabled[Number(e.target.dataset.index)] = e.target.checked;
      applyCategoryFilter();
    });
  });
}

async function init() {
  const [meta, data] = await Promise.all([
    fetch("../../../data/asia-farms/meta.json").then((r) => r.json()),
    fetch("../../../data/asia-farms/asia_farms.geojson").then((r) => r.json()),
  ]);

  classes = meta.classes;
  classes.forEach((c) => {
    categoryEnabled[c.index] = true;
  });
  renderLegend();
  initBasemapPanel();

  map.on("load", () => {
    map.addSource("points", { type: "geojson", data, promoteId: "id" });
    map.addLayer({
      id: "points",
      type: "circle",
      source: "points",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 2, 8, 6],
        "circle-color": ["match", ["get", "pl"], ...classes.flatMap((c) => [c.index, c.color]), "#95a5a6"],
        "circle-stroke-width": ["case", ["!=", ["feature-state", "vote"], null], 3, 1],
        "circle-stroke-color": [
          "case",
          ["==", ["feature-state", "vote"], "yes"],
          "#16a34a",
          ["==", ["feature-state", "vote"], "no"],
          "#ef4444",
          "#1e293b",
        ],
        "circle-opacity": 0.85,
      },
    });

    // Restore vote coloring for whatever was already voted on in a past session.
    Object.keys(votes).forEach((id) => {
      map.setFeatureState({ source: "points", id }, { vote: votes[id] });
    });

    map.on("mouseenter", "points", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "points", () => (map.getCanvas().style.cursor = ""));
    map.on("click", "points", (e) => {
      const feature = e.features[0];
      const popup = new maplibregl.Popup()
        .setLngLat(feature.geometry.coordinates)
        .setHTML(popupHTML(feature.properties))
        .addTo(map);
      wirePopupButtons(popup, feature);
    });
  });
}

init();
