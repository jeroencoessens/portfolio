// What real-world biome is at a point? Answered from the OpenFreeMap vector tiles at a
// fixed zoom (z14, the most detailed level they have), decoded here with point-in-polygon.
//
// Why not ask the rendered map (queryRenderedFeatures)? That depends on what's on screen
// and at which zoom, so two players would get different answers. Fixed-zoom tile data is
// the same for everyone, which the seeded spawns need. The tile URLs are the same ones
// MapLibre loads, so they usually come straight from the browser cache.
//
// Biomes (closed list, shared with the catalogue): forest, park, meadow, wetland, water,
// beach, farmland, mountain, urban. null = no wildlife spawns here (buildings, zoos).
//
// The same tiles also give the places in their `poi` layer (placesAround): the spawn boost near
// stops reads them from here, so it is the same for everyone too (not from Overpass or the map
// on screen, which differ from phone to phone).

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { fetchTile, tilePixelToLatLng, tileXY as tileAt } from './vector-tiles.js';
import { tilePoiKind } from './tile-pois.js';

const Z = 14;
const GRID = 16; // per-tile spatial index: 16 × 16 buckets

/** OpenMapTiles landcover/landuse/water classes → biome. Order of checks = priority. */
const PARK_SUBCLASSES = new Set(['park', 'garden', 'recreation_ground', 'village_green', 'golf_course', 'allotments', 'cemetery', 'grave_yard']);
const URBAN_LANDUSE = new Set([
  'residential', 'commercial', 'industrial', 'retail', 'railway', 'garages', 'military', 'school', 'university',
  'college', 'kindergarten', 'hospital', 'library', 'bus_station', 'quarry', 'stadium', 'theme_park', 'construction',
]);

const tileXY = (lat, lng) => tileAt(lat, lng, Z); // fractional tile coordinates

/** Even-odd test over every ring of a polygon feature (handles holes and multipolygons). */
function insideRings(rings, px, py) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
  }
  return inside;
}

/** The points of a tile's `poi` layer that are one of our place kinds. */
function tilePlaces(layer, x, y) {
  const out = [];
  for (let i = 0; layer && i < layer.length; i++) {
    const f = layer.feature(i);
    if (f.type !== 1) continue; // points only
    const kind = tilePoiKind(f.properties);
    const pt = kind && f.loadGeometry()[0]?.[0];
    if (pt) out.push({ kind, ...tilePixelToLatLng(Z, x, y, pt.x, pt.y, layer.extent) });
  }
  return out;
}

/** Decoded polygons of one layer, bucketed by bounding box for quick lookups. */
class LayerIndex {
  constructor(layer, extent, keep) {
    this.features = [];
    this.buckets = Array.from({ length: GRID * GRID }, () => []);
    if (!layer) return;
    const cell = extent / GRID;
    for (let i = 0; i < layer.length; i++) {
      const f = layer.feature(i);
      if (f.type !== 3) continue; // polygons only
      const props = f.properties;
      if (!keep(props)) continue;
      const [x1, y1, x2, y2] = f.bbox();
      const idx = this.features.push({ f, props, bbox: [x1, y1, x2, y2], rings: null }) - 1;
      const bx1 = Math.max(0, Math.floor(x1 / cell));
      const bx2 = Math.min(GRID - 1, Math.floor(x2 / cell));
      const by1 = Math.max(0, Math.floor(y1 / cell));
      const by2 = Math.min(GRID - 1, Math.floor(y2 / cell));
      for (let by = by1; by <= by2; by++) for (let bx = bx1; bx <= bx2; bx++) this.buckets[by * GRID + bx].push(idx);
    }
    this.cell = cell;
  }

  /** Properties of the first polygon containing (px, py) that passes `match`, else null. */
  find(px, py, match = () => true) {
    if (!this.features.length) return null;
    const b = this.buckets[Math.min(GRID - 1, Math.max(0, Math.floor(py / this.cell))) * GRID + Math.min(GRID - 1, Math.max(0, Math.floor(px / this.cell)))];
    for (const idx of b) {
      const it = this.features[idx];
      const [x1, y1, x2, y2] = it.bbox;
      if (px < x1 || px > x2 || py < y1 || py > y2 || !match(it.props)) continue;
      it.rings ??= it.f.loadGeometry();
      if (insideRings(it.rings, px, py)) return it.props;
    }
    return null;
  }
}

export class BiomeMap extends Emitter {
  /** @param {{tileJsonUrl: string}} opts */
  constructor({ tileJsonUrl }) {
    super();
    this.tileJsonUrl = tileJsonUrl;
    this.tiles = new Map(); // "x/y" → {status: 'loading'|'ready'|'error', layers}
    this.maxTiles = 12;
  }

  /** Make sure the z14 tiles covering a circle are loaded (fire and forget). */
  ensureAround(lat, lng, radiusM) {
    const dLat = radiusM / 111320;
    const dLng = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
    const a = tileXY(lat + dLat, lng - dLng);
    const b = tileXY(lat - dLat, lng + dLng);
    const wanted = new Set();
    for (let y = Math.floor(a.y); y <= Math.floor(b.y); y++) {
      for (let x = Math.floor(a.x); x <= Math.floor(b.x); x++) {
        wanted.add(`${x}/${y}`);
        this.#load(x, y);
      }
    }
    this.#evict(lat, lng, wanted);
  }

  async #load(x, y) {
    const key = `${x}/${y}`;
    if (this.tiles.has(key)) return;
    const entry = { status: 'loading', x, y, layers: null };
    this.tiles.set(key, entry);
    try {
      const vt = await fetchTile(this.tileJsonUrl, Z, x, y);
      const extent = vt.layers.landcover?.extent || vt.layers.building?.extent || 4096;
      entry.extent = extent;
      entry.layers = {
        water: new LayerIndex(vt.layers.water, extent, (p) => p.class !== 'swimming_pool' && p.brunnel !== 'tunnel'),
        landcover: new LayerIndex(vt.layers.landcover, extent, () => true),
        landuse: new LayerIndex(vt.layers.landuse, extent, () => true),
        park: new LayerIndex(vt.layers.park, extent, () => true),
        building: new LayerIndex(vt.layers.building, extent, () => true),
      };
      entry.places = tilePlaces(vt.layers.poi, x, y);
      entry.status = 'ready';
      this.emit('tile', { key });
    } catch (err) {
      entry.status = 'error';
      console.warn('[biome] tile', key, err.message);
      setTimeout(() => this.tiles.delete(key), 30000); // try again later
    }
  }

  /**
   * Forget the farthest tiles, but none of the wanted ones: they would be loaded again at once, for ever. (Tiles get
   * smaller towards the poles, so in the far north a circle needs more of them than `maxTiles`.)
   */
  #evict(lat, lng, wanted) {
    const extra = this.tiles.size - this.maxTiles;
    if (extra <= 0) return;
    const c = tileXY(lat, lng);
    const away = (t) => Math.hypot(t.x - c.x, t.y - c.y);
    const far = [...this.tiles].filter(([key]) => !wanted.has(key)).sort(([, p], [, q]) => away(q) - away(p));
    for (const [key] of far.slice(0, extra)) this.tiles.delete(key);
  }

  /**
   * Biome at a point: a biome id, null (no wildlife: building, zoo, motorway…),
   * or undefined if that tile isn't loaded yet.
   */
  biomeAt(lat, lng) {
    const t = tileXY(lat, lng);
    const entry = this.tiles.get(`${Math.floor(t.x)}/${Math.floor(t.y)}`);
    if (!entry || entry.status !== 'ready') return undefined;
    const px = (t.x - Math.floor(t.x)) * entry.extent;
    const py = (t.y - Math.floor(t.y)) * entry.extent;
    const L = entry.layers;

    if (L.water.find(px, py)) return 'water';
    const lu = L.landuse.find(px, py);
    if (lu?.class === 'zoo') return null; // captivity: no wild spawns inside zoos
    const lc = L.landcover.find(px, py);
    if (L.building.find(px, py)) return null;
    if (lc) {
      if (lc.class === 'wetland') return 'wetland';
      if (lc.class === 'wood') return 'forest';
      if (lc.class === 'sand') return 'beach';
      if (lc.class === 'rock' || lc.class === 'ice') return 'mountain';
      if (lc.class === 'farmland') return 'farmland';
      if (lc.class === 'grass') return PARK_SUBCLASSES.has(lc.subclass) ? 'park' : 'meadow';
    }
    if (lu) {
      if (lu.class === 'cemetery' || lu.class === 'park') return 'park';
      if (lu.class === 'pitch' || lu.class === 'playground') return 'park';
      if (URBAN_LANDUSE.has(lu.class)) return 'urban';
    }
    if (L.park.find(px, py)) return 'meadow'; // inside a nature reserve with no finer data
    return 'urban';
  }

  /** Our kinds of places (park, water, drinking water…) in the loaded tiles within `radiusM`: {kind, lat, lng}[]. */
  placesAround(lat, lng, radiusM) {
    const out = [];
    for (const t of this.tiles.values()) {
      if (t.status !== 'ready') continue;
      for (const p of t.places) if (haversineM(lat, lng, p.lat, p.lng) <= radiusM) out.push(p);
    }
    return out;
  }
}
