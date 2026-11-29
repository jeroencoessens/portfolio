// Our own MapLibre style on top of OpenFreeMap's vector tiles (OpenMapTiles schema).
// Bright, flat, label-free colours so the map reads like a game board, not a road atlas.
// Change the PALETTE to restyle everything.

export const PALETTE = {
  land: '#9fe08c',
  urban: '#8fd6a0', // residential / commercial / industrial areas
  park: '#6fd472',
  wood: '#55c165',
  farmland: '#b9e690',
  sand: '#f2e09a',
  pitch: '#86de8f',
  water: '#3fbdf0',
  waterLine: '#6fd0f5',
  building: '#b4e4aa',
  buildingOutline: '#8acb8c',
  roadCasing: '#5fae7a',
  roadMinor: '#fff9e0',
  roadMajor: '#ffe592',
  path: '#f3fbdf',
  rail: '#a9c2b4',
  label: '#2f5d3a',
  labelHalo: '#effbe9',
  hillShadow: '#3f8a55',
  hillLight: '#f2ffe6',
  sky: '#7ccfff',
  horizon: '#e4f8ff',
  fog: '#d4f2e2',
};

// Width that grows with zoom; values are line widths in px at zoom 14 and 20.
const widthByZoom = (z14, z20) => ['interpolate', ['exponential', 1.6], ['zoom'], 14, z14, 20, z20];

const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const roadClass = (...classes) => ['all', isLine, notTunnel, ['match', ['get', 'class'], classes, true, false]];

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const MINOR = ['minor', 'service', 'track', 'busway', 'raceway'];
const PATH = ['path', 'pedestrian'];

/** Build the style object from CONFIG.MAP and CONFIG.TERRAIN. */
export function buildMapStyle(mapCfg, terrainCfg = {}) {
  const P = PALETTE;
  const withTerrain = terrainCfg.ENABLED && terrainCfg.DEM_TILEJSON_URL;
  const layers = [
    { id: 'background', type: 'background', paint: { 'background-color': P.land } },

    // --- ground cover ---
    {
      id: 'landcover',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landcover',
      paint: {
        'fill-color': [
          'match',
          ['get', 'class'],
          'wood', P.wood,
          'grass', P.park,
          'farmland', P.farmland,
          'sand', P.sand,
          'wetland', P.park,
          P.park,
        ],
      },
    },
    {
      id: 'landuse',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landuse',
      paint: {
        'fill-color': [
          'match',
          ['get', 'class'],
          ['pitch', 'playground'], P.pitch,
          ['cemetery'], P.park,
          P.urban,
        ],
        'fill-opacity': 0.9,
      },
    },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': P.park } },

    // --- soft relief shading (only if terrain is configured) ---
    ...(withTerrain && terrainCfg.HILLSHADE
      ? [
          {
            id: 'hillshade',
            type: 'hillshade',
            source: 'dem-hillshade',
            paint: {
              'hillshade-exaggeration': terrainCfg.HILLSHADE_EXAGGERATION ?? 0.25,
              'hillshade-shadow-color': P.hillShadow,
              'hillshade-highlight-color': P.hillLight,
              'hillshade-accent-color': P.hillShadow,
            },
          },
        ]
      : []),

    // --- water ---
    {
      id: 'waterway',
      type: 'line',
      source: 'omt',
      'source-layer': 'waterway',
      filter: notTunnel,
      paint: { 'line-color': P.waterLine, 'line-width': widthByZoom(1, 10) },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'omt',
      'source-layer': 'water',
      filter: notTunnel,
      paint: { 'fill-color': P.water, 'fill-outline-color': P.waterLine },
    },

    // --- buildings: flat and pale, so 3D objects stand out ---
    {
      id: 'building',
      type: 'fill',
      source: 'omt',
      'source-layer': 'building',
      minzoom: 14,
      paint: { 'fill-color': P.building, 'fill-outline-color': P.buildingOutline, 'fill-opacity': 0.85 },
    },

    // --- roads: casings first, then fills ---
    {
      id: 'road-major-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MAJOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': P.roadCasing, 'line-width': widthByZoom(4, 64) },
    },
    {
      id: 'road-minor-casing',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MINOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': P.roadCasing, 'line-width': widthByZoom(2.5, 44) },
    },
    {
      id: 'path',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...PATH),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': P.path, 'line-width': widthByZoom(1, 12), 'line-opacity': 0.9 },
    },
    {
      id: 'rail',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass('rail', 'transit'),
      paint: { 'line-color': P.rail, 'line-width': widthByZoom(1, 6), 'line-dasharray': [2, 2] },
    },
    {
      id: 'road-minor',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MINOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': P.roadMinor, 'line-width': widthByZoom(1.5, 36) },
    },
    {
      id: 'road-major',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass(...MAJOR),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': P.roadMajor, 'line-width': widthByZoom(3, 54) },
    },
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
    // MapLibre recommends separate sources for terrain and hillshade (different tile needs).
    sources['dem-terrain'] = { type: 'raster-dem', url: terrainCfg.DEM_TILEJSON_URL };
    sources['dem-hillshade'] = { type: 'raster-dem', url: terrainCfg.DEM_TILEJSON_URL };
  }

  return {
    version: 8,
    name: 'GeoSpotter',
    glyphs: mapCfg.GLYPHS_URL,
    sources,
    ...(withTerrain ? { terrain: { source: 'dem-terrain', exaggeration: terrainCfg.EXAGGERATION ?? 1 } } : {}),
    // Sky + fog make the tilted horizon look like a game world instead of a grey void.
    sky: {
      'sky-color': P.sky,
      'horizon-color': P.horizon,
      'fog-color': P.fog,
      'fog-ground-blend': 0.7,
      'horizon-fog-blend': 0.6,
      'sky-horizon-blend': 0.6,
      'atmosphere-blend': 0,
    },
    layers,
  };
}
