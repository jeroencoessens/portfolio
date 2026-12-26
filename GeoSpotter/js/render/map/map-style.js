// Our own MapLibre style on top of OpenFreeMap's vector tiles: the layers of CONFIG.MAP_LAYERS, with relief, sky and, when
// they're switched on, train and metro lines.
//
// Its colours are by real-world biome, and shift with the season, the weather and the time of day: the palette P comes
// from core/world/atmosphere.js paletteFor.
//
//   buildMapStyle(P)      → initial style
//   applyPalette(map, P)  → recolour a running map

import { CONFIG } from '../../config.js';

const LAYERS = CONFIG.MAP_LAYERS;

// Width that grows with zoom; values are line widths in px at zoom 14 and 20.
const widthByZoom = ([z14, z20]) => ['interpolate', ['exponential', 1.6], ['zoom'], 14, z14, 20, z20];

const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const is = (key, ...values) => ['match', ['get', key], values, true, false];
const ROUND = { 'line-cap': 'round', 'line-join': 'round' };

/** A layer's colour of the palette, by class where it has several. */
function colourOf({ colours, grass, colour }, P) {
  if (!colour) return P[Object.keys(colours)[0]]; // only its classes are drawn, in one colour
  const by = (key, table) => ['match', ['get', key], ...Object.entries(table).flatMap(([name, values]) => [values, P[name]])];
  return colours ? [...by('class', colours), ...(grass ? ['grass', [...by('subclass', grass), P[colour]]] : []), P[colour]] : P[colour];
}

/** Paint properties that carry palette colours, per layer id. */
const palettePaint = (P) => ({
  background: { 'background-color': P.land },
  hillshade: { 'hillshade-shadow-color': P.hillShadow, 'hillshade-highlight-color': P.hillLight, 'hillshade-accent-color': P.hillShadow },
  ...Object.fromEntries(LAYERS.map((l) => [l.id, l.width ? { 'line-color': colourOf(l, P) } : { 'fill-color': colourOf(l, P), ...(l.outline && { 'fill-outline-color': P[l.outline] }) }])),
});

const skySpec = (P) => ({
  'sky-color': P.sky,
  'horizon-color': P.horizon,
  'fog-color': P.fog,
  'fog-ground-blend': P.fogFrom,
  'horizon-fog-blend': P.horizonFrom,
  'sky-horizon-blend': 0.6,
  'atmosphere-blend': 0,
});

/** Recolour a running map (no reload, no flicker). */
export function applyPalette(map, P) {
  for (const [id, paint] of Object.entries(palettePaint(P))) {
    for (const [prop, value] of Object.entries(paint)) map.setPaintProperty(id, prop, value);
  }
  map.setSky(skySpec(P));
}

/** A layer from the vector tiles. */
const layer = (id, type, from, paint, more) => ({ id, type, source: 'omt', 'source-layer': from, ...more, paint });

/**
 * Train, metro and tram lines plus stations, straight from the OpenMapTiles data the
 * map already loads (transportation: class rail/transit with subclass subway, tram,
 * light_rail; poi: class railway with subclass station, subway, tram_stop). Hidden until
 * switched on (MapView.setTransitVisible). The tiles carry no line numbers or official
 * colours; those need OSM route relations or Transitous (see docs/DECISIONS.md).
 */
function transitLayers(P) {
  const bySub = (...pairs) => ['match', ['get', 'subclass'], ...pairs];
  const lineColor = bySub('subway', P.metro, 'tram', P.tram, 'light_rail', P.lightRail, P.train);
  const line = (id, cls, where, width, paint, look) =>
    layer(`transit-${id}`, 'line', 'transportation', { 'line-color': lineColor, 'line-width': widthByZoom(width), ...paint }, { filter: ['all', isLine, where, ['==', ['get', 'class'], cls]], layout: { visibility: 'none', ...look } });
  const stop = (id, type, paint, more, look) =>
    layer(`transit-${id}`, type, 'poi', paint, { ...more, filter: ['all', ['==', ['get', 'class'], 'railway'], is('subclass', 'station', 'halt', 'subway', 'tram_stop')], layout: { visibility: 'none', ...look } });
  return [
    line('tunnels', 'transit', ['==', ['get', 'brunnel'], 'tunnel'], [1.5, 10], { 'line-opacity': 0.45, 'line-dasharray': [1, 1.5] }, { 'line-cap': 'round' }),
    line('rail-casing', 'rail', notTunnel, [2.5, 16], { 'line-color': P.train }),
    line('rail-dashes', 'rail', notTunnel, [1, 7], { 'line-color': '#ffffff', 'line-dasharray': [3, 3] }),
    line('lines', 'transit', notTunnel, [2, 14], {}, ROUND),
    stop('stops', 'circle', { 'circle-color': bySub('subway', P.metro, 'tram_stop', P.tram, P.train), 'circle-radius': bySub('tram_stop', 5, 8), 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 }),
    stop('stop-names', 'symbol', { 'text-color': '#1f2d33', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 }, { minzoom: 15 }, {
      'text-field': ['coalesce', ['get', 'name:latin'], ['get', 'name']],
      'text-font': ['Noto Sans Regular'],
      'text-size': bySub('tram_stop', 11, 13),
      'text-offset': [0, 1.1],
      'text-anchor': 'top',
      'text-optional': true,
    }),
  ];
}

/** One of CONFIG.MAP_LAYERS. */
function ownLayer({ id, from, colours, colour, opacity, width, dash, round }, paint) {
  const type = width ? 'line' : 'fill';
  const filter = [
    ...(colour ? [] : [isLine, is('class', ...Object.values(colours).flat())]), // squares are roads too, but not lines
    ...(['waterway', 'water', 'transportation'].includes(from) ? [notTunnel] : []),
  ];
  return layer(id, type, from, {
    ...paint[id], ...(opacity && { [`${type}-opacity`]: opacity }), ...(width && { 'line-width': widthByZoom(width) }), ...(dash && { 'line-dasharray': dash }),
  }, { ...(filter.length && { filter: ['all', ...filter] }), ...(round && { layout: ROUND }), ...(from === 'building' && { minzoom: 14 }) });
}

export function buildMapStyle(P) {
  const { MAP, TERRAIN } = CONFIG;
  const paint = palettePaint(P);
  // The TileJSON doesn't tell how far its tiles go: without a maxzoom of our own MapLibre asks for ones that aren't there.
  const dem = { type: 'raster-dem', url: TERRAIN.DEM_TILEJSON_URL, maxzoom: TERRAIN.DEM_MAX_ZOOM };
  const relief = { id: 'hillshade', type: 'hillshade', source: 'dem-hillshade', paint: { ...paint.hillshade, 'hillshade-exaggeration': TERRAIN.HILLSHADE_EXAGGERATION } };
  return {
    version: 8,
    name: 'GeoSpotter',
    glyphs: MAP.GLYPHS_URL,
    sources: { omt: { type: 'vector', url: MAP.TILEJSON_URL }, 'dem-terrain': dem, 'dem-hillshade': dem },
    terrain: { source: 'dem-terrain', exaggeration: TERRAIN.EXAGGERATION },
    sky: skySpec(P),
    layers: [
      { id: 'background', type: 'background', paint: paint.background },
      ...LAYERS.flatMap((l) => [...(l.id === 'waterway' ? [relief] : []), ownLayer(l, paint)]), // over the land, under the water
      ...transitLayers(P),
    ],
  };
}
