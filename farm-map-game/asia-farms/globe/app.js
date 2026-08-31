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

function classForIndex(index) {
  return classes.find((c) => c.index === index) || { name: "Unknown", color: "#95a5a6" };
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
        ${c.name}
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
    map.addSource("points", { type: "geojson", data });
    map.addLayer({
      id: "points",
      type: "circle",
      source: "points",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 2, 8, 6],
        "circle-color": ["match", ["get", "pl"], ...classes.flatMap((c) => [c.index, c.color]), "#95a5a6"],
        "circle-stroke-width": 1,
        "circle-stroke-color": "#263238",
        "circle-opacity": 0.85,
      },
    });

    map.on("mouseenter", "points", () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", "points", () => (map.getCanvas().style.cursor = ""));
    map.on("click", "points", (e) => {
      const feature = e.features[0];
      new maplibregl.Popup()
        .setLngLat(feature.geometry.coordinates)
        .setHTML(popupHTML(feature.properties))
        .addTo(map);
    });
  });
}

init();
