// Our own MapLibre style on top of OpenFreeMap's vector tiles (OpenMapTiles schema).
//
// Colours are organised by real-world BIOME (forest, park, meadow, wetland, farmland,
// beach, rock, snow, water, urban) and shift with the SEASON and CLIMATE ZONE, then get
// darker at twilight and night. Nature is saturated; buildings, streets and built-up
// land are muted so they recede. Zoos get a dull red "captive" tint.
//
//   paletteFor(ctx)       → colours for {season, zone, daylight}
//   buildMapStyle(…, P)   → initial style
//   applyPalette(map, P)  → recolour a running map (season / daylight changes, debug overrides)

// Nature colours per season. Built-up and water colours are shared and toned down below.
const SEASONAL = {
  spring: { land: '#a9e394', forest: '#4fb866', park: '#7fdc78', meadow: '#b4e88a', wetland: '#6cc7a5', farmland: '#cde69a', scrub: '#9fd98a' },
  summer: { land: '#9fdc88', forest: '#3a9f57', park: '#6fd472', meadow: '#a6dc78', wetland: '#5fbfa0', farmland: '#dfe396', scrub: '#8fcf78' },
  autumn: { land: '#bccf8a', forest: '#c98a3a', park: '#a9c95a', meadow: '#cfc676', wetland: '#8fb17a', farmland: '#dcbc72', scrub: '#c9a85a' },
  winter: { land: '#aebfa2', forest: '#5e7d5f', park: '#93b48c', meadow: '#b2bf9e', wetland: '#86a596', farmland: '#c2bca2', scrub: '#9aab88' },
  // Boreal / polar / alpine winters: snow. Conifers stay dark.
  snow: { land: '#eef3f6', forest: '#5b8770', park: '#e3ebee', meadow: '#f1f5f7', wetland: '#d6e4ea', farmland: '#eceeee', scrub: '#dfe7e9' },
  // Tropics: lush all year.
  lush: { land: '#86d57e', forest: '#1f9a55', park: '#52cf6b', meadow: '#93d661', wetland: '#3fb594', farmland: '#c6e07e', scrub: '#71c565' },
};

const SHARED = {
  sand: '#f1df9c',
  rock: '#c9c4b8',
  ice: '#f4f9fc',
  water: '#3fb6ec',
  waterLine: '#71cff4',
  captive: '#d9a59c', // zoos: a dull, uneasy red
  urban: '#c4d3c1', // built-up land: muted, recedes
  building: '#d6dccf',
  buildingOutline: '#bcc5b6',
  roadCasing: '#a9b8a6',
  roadMinor: '#f7f5ec',
  roadMajor: '#f3e7bd',
  path: '#fbf7e6',
  rail: '#a9b4ac',
  label: '#2f5d3a',
  labelHalo: '#effbe9',
  hillShadow: '#3f6f52',
  hillLight: '#f2ffe6',
  train: '#4f5d63',
  metro: '#2f6fe0',
  tram: '#ff7a1a',
  lightRail: '#9b51e0',
};

const SKY = {
  day: { sky: '#7ccfff', horizon: '#e4f8ff', fog: '#d4f2e2' },
  twilight: { sky: '#6f7fc4', horizon: '#ffc58f', fog: '#f2c9a8' },
  night: { sky: '#0e1d3a', horizon: '#2a3f6e', fog: '#1d2c4a' },
};
// Daytime skies by weather (and a low, grey winter sky). Twilight/night darken them further.
const WEATHER_SKY = {
  winter: { sky: '#8ea5ba', horizon: '#d9e2ea', fog: '#e4eaee' },
  cloudy: { sky: '#9fb6c8', horizon: '#dfe6ea', fog: '#dde5e3' },
  rain: { sky: '#74889a', horizon: '#b7c2ca', fog: '#b9c4c7' },
  storm: { sky: '#46525e', horizon: '#7d8890', fog: '#7f8a8e' },
  snow: { sky: '#a9b8c6', horizon: '#e9eef2', fog: '#eef2f4' },
  fog: { sky: '#c3ccd2', horizon: '#dde2e5', fog: '#d8dde0' },
};
const NIGHT_INK = '#101c33';

/** Mix two #rrggbb colours: t = 0 → a, 1 → b. */
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p, s) => (p >> s) & 255;
  const c = (s) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}

/**
 * Pick the palette for a context.
 * @param {{season?:string, zone?:string, daylight?:string}} ctx
 */
export function paletteFor({ season = 'summer', zone = 'temperate', daylight = 'day', weather = null, tempC = null, snowCover = 'season' } = {}) {
  let key = season;
  const cold = snowCover !== 'cold' || tempC === null || tempC <= 3;
  if (zone === 'tropical') key = 'lush';
  else if (season === 'winter' && zone !== 'subtropical') key = cold ? 'snow' : 'winter'; // winter looks like winter: snow and ice
  else if (season === 'winter') key = 'autumn'; // subtropical winters: dry, golden
  if (weather === 'snow' && zone !== 'tropical') key = 'snow';
  const P = { ...SHARED, ...SEASONAL[key], key };
  if (key === 'snow') {
    // Snow on the ground, ice on the water.
    Object.assign(P, { urban: '#dfe5e8', building: '#e7ebee', roadMinor: '#ffffff', roadMajor: '#f2f0ea', roadCasing: '#b7c3cb', path: '#ffffff', water: '#cfe7f2', waterLine: '#e6f3f8', hillShadow: '#8aa3b5' });
  }
  if (weather === 'rain' || weather === 'storm') {
    // Wet ground reads a little darker.
    for (const k of ['land', 'forest', 'park', 'meadow', 'farmland', 'scrub', 'urban', 'roadMinor', 'roadMajor', 'path']) P[k] = mix(P[k], '#25323a', 0.12);
  }
  // Twilight and night: pull every colour toward a deep blue ink.
  const dark = daylight === 'night' ? 0.45 : daylight === 'twilight' ? 0.2 : 0;
  if (dark) for (const k of Object.keys(P)) if (typeof P[k] === 'string' && P[k][0] === '#') P[k] = mix(P[k], NIGHT_INK, dark);
  // Sky: weather (or a grey winter sky) by day, darkened at twilight and night.
  const base = WEATHER_SKY[weather] || (key === 'snow' || key === 'winter' ? WEATHER_SKY.winter : null); // low, grey winter sky
  const sky = { ...(SKY[daylight] || SKY.day) };
  if (base) for (const k of ['sky', 'horizon', 'fog']) sky[k] = daylight === 'day' ? base[k] : mix(base[k], sky[k], daylight === 'night' ? 0.75 : 0.5);
  Object.assign(P, sky, { daylight, weather, fogGround: weather === 'fog' ? 0.12 : weather === 'rain' || weather === 'storm' || weather === 'snow' ? 0.45 : 0.7, fogHorizon: weather === 'fog' ? 1 : 0.6 });
  return P;
}

// Width that grows with zoom; values are line widths in px at zoom 14 and 20.
const widthByZoom = (z14, z20) => ['interpolate', ['exponential', 1.6], ['zoom'], 14, z14, 20, z20];

const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const roadClass = (...classes) => ['all', isLine, notTunnel, ['match', ['get', 'class'], classes, true, false]];

const MAJOR = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const MINOR = ['minor', 'service', 'track', 'busway', 'raceway'];
const PATH = ['path', 'pedestrian'];
const PARKLIKE = ['park', 'garden', 'recreation_ground', 'village_green', 'golf_course', 'allotments', 'cemetery', 'grave_yard'];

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
  'grass', ['match', ['get', 'subclass'], PARKLIKE, P.park, ['scrub', 'heath', 'fell'], P.scrub, P.meadow],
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
    'fog-ground-blend': P.fogGround ?? 0.7,
    'horizon-fog-blend': P.fogHorizon ?? 0.6,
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
export function buildMapStyle(mapCfg, terrainCfg = {}, P = paletteFor()) {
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
      ? [{ id: 'hillshade', type: 'hillshade', source: 'dem-hillshade', paint: { ...paint.hillshade, 'hillshade-exaggeration': terrainCfg.HILLSHADE_EXAGGERATION ?? 0.25 } }]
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
    // Explicit source options win over the TileJSON. Its tiles exist up to z16 (z17 in
    // some regions) but it doesn't say so, so MapLibre asked for z17–22 and got 404s.
    const dem = { type: 'raster-dem', url: terrainCfg.DEM_TILEJSON_URL, maxzoom: terrainCfg.DEM_MAX_ZOOM ?? 14 };
    sources['dem-terrain'] = { ...dem };
    sources['dem-hillshade'] = { ...dem };
  }

  return {
    version: 8,
    name: 'GeoSpotter',
    glyphs: mapCfg.GLYPHS_URL,
    sources,
    ...(withTerrain ? { terrain: { source: 'dem-terrain', exaggeration: terrainCfg.EXAGGERATION ?? 1 } } : {}),
    sky: skySpec(P),
    layers,
  };
}
