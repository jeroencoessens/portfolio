// Asia Farms - 3D globe experiment.
// Same data as the 2D map (../data/asia_farms.geojson + meta.json), rendered
// with MapLibre GL JS's built-in "globe" projection instead of flat tiles.
// Kept intentionally simple: satellite globe + clickable, category-colored
// points + popups. Pan/zoom/rotate all come from MapLibre's default touch
// and mouse handlers, no extra code needed.

// "historical" is Esri's World Imagery Wayback archive, release #10 --
// verified (via direct tile comparison) to be the real, earliest available
// dated satellite release, from 2014-02-20. See ../README.md "Basemap
// options" for why a commonly-suggested Bing "archive" endpoint isn't used
// (tested and found to just return current imagery, not 2010-2014).
const map = new maplibregl.Map({
  container: "globe",
  style: {
    version: 8,
    projection: { type: "globe" },
    sources: {
      esri: {
        type: "raster",
        tiles: [
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        ],
        tileSize: 256,
        attribution: "Tiles &copy; Esri",
      },
      google: {
        type: "raster",
        tiles: ["https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"],
        tileSize: 256,
        attribution: "Tiles &copy; Google",
      },
      historical: {
        type: "raster",
        tiles: [
          "https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/10/{z}/{y}/{x}",
        ],
        tileSize: 256,
        attribution: "Tiles &copy; Esri (World Imagery Wayback, 2014-02-20)",
      },
    },
    layers: [
      { id: "esri", type: "raster", source: "esri" },
      { id: "google", type: "raster", source: "google", layout: { visibility: "none" } },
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

function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function classForIndex(index) {
  return classes.find((c) => c.index === index) || { name: "Unknown", color: "#95a5a6" };
}

// Player votes on whether a point is really a farm, saved locally only for
// now -- same localStorage key as the 2D map, so votes are shared.
const VOTES_KEY = "asiaFarmsVotes";
const votes = JSON.parse(localStorage.getItem(VOTES_KEY) || "{}");

function saveVotes() {
  localStorage.setItem(VOTES_KEY, JSON.stringify(votes));
}

function voteColor(vote) {
  if (vote === "yes") return "#16a34a";
  if (vote === "no") return "#ef4444";
  return "#1e293b";
}

function popupHTML(props) {
  const cls = classForIndex(props.pl);
  const pct = Math.round((props.score || 0) * 100);
  const verified = props.final_label
    ? `<div class="popup-row"><span class="label">Verified label:</span> ${escapeHtml(props.final_label)}</div>`
    : "";
  const original = props.original_label
    ? `<div class="popup-row"><span class="label">Source note:</span> ${escapeHtml(props.original_label)}</div>`
    : "";
  const vote = votes[props.id];
  return `
    <div class="popup">
      <h3><span class="swatch" style="background:${cls.color}"></span> ${escapeHtml(cls.name)}</h3>
      <div class="popup-row"><span class="label">Country:</span> ${escapeHtml(props.country || "—")}</div>
      <div class="popup-row"><span class="label">Confidence:</span> ${pct}% (${escapeHtml(props.tier || "—")})</div>
      <div class="confidence-bar"><div class="confidence-bar-fill" style="width:${pct}%; background:${cls.color}"></div></div>
      ${verified}
      ${original}
      <div class="popup-row"><span class="label">ID:</span> ${escapeHtml(props.id)}</div>
      <div class="vote-question">Is this really a farm?</div>
      <div class="popup-actions">
        <button class="vote-btn af-pill-btn vote-yes ${vote === "yes" ? "active" : ""}" data-vote="yes">\u2705 Yes</button>
        <button class="vote-btn af-pill-btn vote-no ${vote === "no" ? "active" : ""}" data-vote="no">\u274c No</button>
      </div>
      <button class="zoom-btn af-pill-btn">\ud83d\udd0d Zoom in</button>
    </div>
  `;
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

const basemapLayers = ["esri", "google", "historical"];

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
    fetch("../data/meta.json").then((r) => r.json()),
    fetch("../data/asia_farms.geojson").then((r) => r.json()),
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
