// Our own MapLibre style on top of OpenFreeMap's vector tiles (OpenMapTiles schema).
//
// Its colours are by real-world biome, and shift with the season, the weather and the time of day: the palette P comes
// from core/atmosphere.js paletteFor.
//
//   buildMapStyle(…, P)   → initial style
//   applyPalette(map, P)  → recolour a running map

import { CONFIG } from '../config.js';

// Width that grows with zoom; values are line widths in px at zoom 14 and 20.
const widthByZoom = (z14, z20) => ['interpolate', ['exponential', 1.6], ['zoom'], 14, z14, 20, z20];

const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const roadClass = (...classes) => ['all', isLine, notTunnel, ['match', ['get', 'class'], classes, true, false]];

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const MINOR = ['minor', 'service', 'track', 'busway', 'raceway'];
const PATH = ['path', 'pedestrian'];

// --- colour expressions (shared by buildMapStyle and applyPalette) --------------------

const landcoverColor = (P) => [
  'match',
  ['get', 'class'],
  'wood', P.forest,
  'wetland', P.wetland,
  'farmland', P.farmland,
  'sand', P.sand,
  'rock', P.rock,
  'ice', P.ice,
  'grass', ['match', ['get', 'subclass'], CONFIG.MAP_CLASSES.PARK_GRASS, P.park, ['scrub', 'heath', 'fell'], P.scrub, P.meadow],
  P.meadow,
];

const landuseColor = (P) => [
  'match',
  ['get', 'class'],
  ['pitch', 'playground', 'cemetery', 'park'], P.park,
  'zoo', P.captive,
  ['farmland', 'farmyard', 'orchard', 'vineyard'], P.farmland,
  P.urban,
];

/** Paint properties that carry palette colours, per layer id. */
function palettePaint(P) {
  return {
    background: { 'background-color': P.land },
    landcover: { 'fill-color': landcoverColor(P) },
    landuse: { 'fill-color': landuseColor(P) },
    'nature-reserve': { 'fill-color': P.meadow },
    'nature-reserve-edge': { 'line-color': P.forest },
    hillshade: { 'hillshade-shadow-color': P.hillShadow, 'hillshade-highlight-color': P.hillLight, 'hillshade-accent-color': P.hillShadow },
    waterway: { 'line-color': P.waterLine },
    water: { 'fill-color': P.water, 'fill-outline-color': P.waterLine },
    building: { 'fill-color': P.building, 'fill-outline-color': P.buildingOutline },
    'road-major-casing': { 'line-color': P.roadCasing },
    'road-minor-casing': { 'line-color': P.roadCasing },
    path: { 'line-color': P.path },
    rail: { 'line-color': P.rail },
    'road-minor': { 'line-color': P.roadMinor },
    'road-major': { 'line-color': P.roadMajor },
  };
}

function skySpec(P) {
  return {
    'sky-color': P.sky,
    'horizon-color': P.horizon,
    'fog-color': P.fog,
    'fog-ground-blend': P.fogFrom,
    'horizon-fog-blend': P.horizonFrom,
    'sky-horizon-blend': 0.6,
    'atmosphere-blend': 0,
  };
}

/** Recolour a running map (no reload, no flicker). */
export function applyPalette(map, P) {
  for (const [id, paint] of Object.entries(palettePaint(P))) {
    if (!map.getLayer(id)) continue;
    for (const [prop, value] of Object.entries(paint)) map.setPaintProperty(id, prop, value);
  }
  map.setSky(skySpec(P));
}

/**
 * Train, metro and tram lines plus stations, straight from the OpenMapTiles data the
 * map already loads (transportation: class rail/transit with subclass subway, tram,
 * light_rail; poi: class railway with subclass station, subway, tram_stop). Hidden until
 * switched on (MapView.setTransitVisible). The tiles carry no line numbers or official
 * colours; those need OSM route relations or Transitous (see docs/DECISIONS.md).
 */
function transitLayers(P) {
  const hidden = { visibility: 'none' };
  const sub = (...values) => ['match', ['get', 'subclass'], values, true, false];
  const tunnel = ['==', ['get', 'brunnel'], 'tunnel'];
  const lineColor = ['match', ['get', 'subclass'], 'subway', P.metro, 'tram', P.tram, 'light_rail', P.lightRail, P.train];
  return [
    {
      id: 'transit-tunnels',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['all', isLine, ['==', ['get', 'class'], 'transit'], tunnel],
      layout: { ...hidden, 'line-cap': 'round' },
      paint: { 'line-color': lineColor, 'line-width': widthByZoom(1.5, 10), 'line-opacity': 0.45, 'line-dasharray': [1, 1.5] },
    },
    {
      id: 'transit-rail-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['all', isLine, notTunnel, ['==', ['get', 'class'], 'rail']],
      layout: hidden,
      paint: { 'line-color': P.train, 'line-width': widthByZoom(2.5, 16) },
    },
    {
      id: 'transit-rail-dashes',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['all', isLine, notTunnel, ['==', ['get', 'class'], 'rail']],
      layout: hidden,
      paint: { 'line-color': '#ffffff', 'line-width': widthByZoom(1, 7), 'line-dasharray': [3, 3] },
    },
    {
      id: 'transit-lines',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['all', isLine, notTunnel, ['==', ['get', 'class'], 'transit']],
      layout: { ...hidden, 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': lineColor, 'line-width': widthByZoom(2, 14) },
    },
    {
      id: 'transit-stops',
      type: 'circle',
      source: 'omt',
      'source-layer': 'poi',
      filter: ['all', ['==', ['get', 'class'], 'railway'], sub('station', 'halt', 'subway', 'tram_stop')],
      layout: hidden,
      paint: {
        'circle-color': ['match', ['get', 'subclass'], 'subway', P.metro, 'tram_stop', P.tram, P.train],
        'circle-radius': ['match', ['get', 'subclass'], 'tram_stop', 5, 8],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    },
    {
      id: 'transit-stop-names',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'poi',
      minzoom: 15,
      filter: ['all', ['==', ['get', 'class'], 'railway'], sub('station', 'halt', 'subway', 'tram_stop')],
      layout: {
        ...hidden,
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['match', ['get', 'subclass'], 'tram_stop', 11, 13],
        'text-offset': [0, 1.1],
        'text-anchor': 'top',
        'text-optional': true,
      },
      paint: { 'text-color': '#1f2d33', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
    },
  ];
}

/** Build the style object from CONFIG.MAP, CONFIG.TERRAIN and a palette (paletteFor()). */
export function buildMapStyle(mapCfg, terrainCfg, P) {
  const withTerrain = terrainCfg.ENABLED && terrainCfg.DEM_TILEJSON_URL;
  const paint = palettePaint(P);
  const layers = [
    { id: 'background', type: 'background', paint: paint.background },

    // --- ground cover: the biomes ---
    { id: 'landuse', type: 'fill', source: 'omt', 'source-layer': 'landuse', paint: { ...paint.landuse, 'fill-opacity': 0.9 } },
    { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', paint: paint.landcover },
    // Nature reserves and national parks: a soft wash plus a dashed edge, so you can see you're inside one.
    { id: 'nature-reserve', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { ...paint['nature-reserve'], 'fill-opacity': 0.25 } },
    {
      id: 'nature-reserve-edge',
      type: 'line',
      source: 'omt',
      'source-layer': 'park',
      paint: { ...paint['nature-reserve-edge'], 'line-width': widthByZoom(1, 4), 'line-dasharray': [3, 2], 'line-opacity': 0.7 },
    },

    // --- soft relief shading (only if terrain is configured) ---
    ...(withTerrain && terrainCfg.HILLSHADE
      ? [{ id: 'hillshade', type: 'hillshade', source: 'dem-hillshade', paint: { ...paint.hillshade, 'hillshade-exaggeration': terrainCfg.HILLSHADE_EXAGGERATION } }]
      : []),

    // --- water: vivid, it's a habitat ---
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', filter: notTunnel, paint: { ...paint.waterway, 'line-width': widthByZoom(1.5, 12) } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: notTunnel, paint: paint.water },

    // --- buildings: flat and muted, so nature and 3D objects stand out ---
    { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: { ...paint.building, 'fill-opacity': 0.7 } },

    // --- roads: casings first, then fills ---
    {
      id: 'road-major-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MAJOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { ...paint['road-major-casing'], 'line-width': widthByZoom(4, 64) },
    },
    {
      id: 'road-minor-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MINOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { ...paint['road-minor-casing'], 'line-width': widthByZoom(2.5, 44) },
    },
    {
      id: 'path',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...PATH),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { ...paint.path, 'line-width': widthByZoom(1, 12), 'line-opacity': 0.9 },
    },
    {
      id: 'rail',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass('rail', 'transit'),
      paint: { ...paint.rail, 'line-width': widthByZoom(1, 6), 'line-dasharray': [2, 2] },
    },
    {
      id: 'road-minor',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MINOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { ...paint['road-minor'], 'line-width': widthByZoom(1.5, 36) },
    },
    {
      id: 'road-major',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MAJOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { ...paint['road-major'], 'line-width': widthByZoom(3, 54) },
    },
    ...transitLayers(P),
  ];

  if (mapCfg.SHOW_STREET_NAMES) {
    layers.push({
      id: 'street-names',
      type: 'symbol',
      source: 'omt',
      'source-layer': 'transportation_name',
      minzoom: 15,
      filter: isLine,
      layout: {
        'symbol-placement': 'line',
        'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
        'text-pitch-alignment': 'viewport',
      },
      paint: { 'text-color': P.label, 'text-halo-color': P.labelHalo, 'text-halo-width': 1.5 },
    });
  }

  const sources = { omt: { type: 'vector', url: mapCfg.TILEJSON_URL } };
  if (withTerrain) {
    // The TileJSON doesn't tell how far its tiles go: without a maxzoom of our own MapLibre asks for ones that aren't there.
    const dem = { type: 'raster-dem', url: terrainCfg.DEM_TILEJSON_URL, maxzoom: terrainCfg.DEM_MAX_ZOOM };
    sources['dem-terrain'] = { ...dem };
    sources['dem-hillshade'] = { ...dem };
  }

  return {
    version: 8,
    name: 'GeoSpotter',
    glyphs: mapCfg.GLYPHS_URL,
    sources,
    ...(withTerrain ? { terrain: { source: 'dem-terrain', exaggeration: terrainCfg.EXAGGERATION } } : {}),
    sky: skySpec(P),
    layers,
  };
}
