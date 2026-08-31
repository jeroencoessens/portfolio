import type { Map as MlMap, StyleSpecification } from "maplibre-gl";

// Raster basemaps with attribution. Avoids Google-tile ToS concerns for the
// public site (Google Maps is still offered as a per-point deep link).
// CARTO retired keyless access to its raster tiles: without ?key= the tiles are
// served with an "API KEY REQUIRED" watermark burned in. The key is a
// client-side basemap key (fair-use limited, restrictable per domain in CARTO's
// dashboard), so shipping it in the bundle is the intended use.
const CARTO_KEY = import.meta.env.CARTO_BASEMAP_API_KEY as string | undefined;
const CARTO_LIGHT =
  "https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png" +
  (CARTO_KEY ? `?key=${CARTO_KEY}` : "");
const ESRI_SAT =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

const CARTO_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
const ESRI_ATTR = "Imagery &copy; Esri, Maxar, Earthstar Geographics";

export type BasemapKind = "light" | "satellite";

/** Style carrying BOTH basemaps as raster layers; toggle via {@link setBasemap}
 *  so switching never tears down the data layers on top. */
export function baseStyle(initial: BasemapKind = "light"): StyleSpecification {
  return {
    version: 8,
    // Glyphs are required for the cluster-count text layer to render.
    glyphs: "https://fonts.openmaptiles.org/{fontstack}/{range}.pbf",
    sources: {
      "base-light": { type: "raster", tiles: [CARTO_LIGHT], tileSize: 256, attribution: CARTO_ATTR, maxzoom: 19 },
      "base-sat": { type: "raster", tiles: [ESRI_SAT], tileSize: 256, attribution: ESRI_ATTR, maxzoom: 19 },
    },
    layers: [
      {
        id: "base-light",
        type: "raster",
        source: "base-light",
        layout: { visibility: initial === "light" ? "visible" : "none" },
      },
      {
        id: "base-sat",
        type: "raster",
        source: "base-sat",
        layout: { visibility: initial === "satellite" ? "visible" : "none" },
      },
    ],
  };
}

export function setBasemap(map: MlMap, kind: BasemapKind): void {
  map.setLayoutProperty("base-light", "visibility", kind === "light" ? "visible" : "none");
  map.setLayoutProperty("base-sat", "visibility", kind === "satellite" ? "visible" : "none");
}

/** Minimal satellite-only style for the detail-panel mini map. */
export function satelliteMiniStyle(): StyleSpecification {
  return {
    version: 8,
    sources: { sat: { type: "raster", tiles: [ESRI_SAT], tileSize: 256, attribution: ESRI_ATTR, maxzoom: 19 } },
    layers: [{ id: "sat", type: "raster", source: "sat" }],
  };
}
