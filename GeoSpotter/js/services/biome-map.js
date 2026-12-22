// What real-world biome is at a point? Answered from the OpenFreeMap vector tiles at a
// fixed zoom (z14, the most detailed level they have), decoded here with point-in-polygon.
//
// Why not ask the rendered map (queryRenderedFeatures)? That depends on what's on screen
// and at which zoom, so two players would get different answers. Fixed-zoom tile data is
// the same for everyone, which the seeded spawns need. The tile URLs are the same ones
// MapLibre loads, so they usually come straight from the browser cache.
//
// Biomes (closed list, shared with the catalogue): forest, park, meadow, wetland, water,
// beach, farmland, mountain, urban. null = no wildlife spawns here (buildings, zoos, closed ground).
//
// Closed ground (CONFIG.OPEN_LAND) = where you can't or shouldn't go: barracks, prisons, airfields, railways,
// motorways, schools…, and a circle around what the map only has as a point (a police station, a ministry).
//
// The same tiles also give the places in their `poi` layer (placesAround), as places on the map and for the
// spawn boost near stops: the same for everyone too (Overpass and the map on screen differ from phone to phone).

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { fetchTile, tilePixelToLatLng, tileXY as tileAt } from './vector-tiles.js';
import { breathe } from './pace.js';
import { osmIdOf } from '../core/places.js';
import { tilePlace } from './tile-pois.js';

const Z = 14;
const AT_ONCE = 4; // tiles on their way at the same time: the nearest are in first, and a slow connection isn't flooded
const KEEP_TILES = 0.6; // a tile stays until it's this much further away (in tiles) than what's needed: walking to and fro loads nothing again
const GRID = 16; // per-tile spatial index: 16 × 16 buckets

/** OpenMapTiles landcover/landuse/water classes → biome. Order of checks = priority. */
const PARK_SUBCLASSES = new Set(['park', 'garden', 'recreation_ground', 'village_green', 'golf_course', 'allotments', 'cemetery', 'grave_yard']);
const URBAN_LANDUSE = new Set([
  'residential', 'commercial', 'industrial', 'retail', 'railway', 'garages', 'military', 'school', 'university',
  'college', 'kindergarten', 'hospital', 'library', 'bus_station', 'quarry', 'stadium', 'theme_park', 'construction',
]);

const tileXY = (lat, lng) => tileAt(lat, lng, Z); // fractional tile coordinates

const NEIGHBOURHOODS = new Set(['suburb', 'quarter', 'neighbourhood']); // names for an area, not what's there
const EARTH_M = 40075016.686;

const BANDS = 64;

/**
 * A polygon's edges per horizontal band of the tile, all its rings together (holes and multipolygons work out by
 * themselves). Some polygons have thousands of edges (a city's residential area); a point only looks at its own band.
 */
function edgeBands(rings, extent) {
  const bands = Array.from({ length: BANDS }, () => []);
  const bandOf = (y) => Math.min(BANDS - 1, Math.max(0, Math.floor((y / extent) * BANDS)));
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i];
      const b = ring[j];
      if (a.y === b.y) continue; // never crossed by a horizontal line
      for (let k = bandOf(Math.min(a.y, b.y)); k <= bandOf(Math.max(a.y, b.y)); k++) bands[k].push(a.x, a.y, b.x, b.y);
    }
  }
  return bands;
}

/** Even-odd test: how many edges does a line from the point to the right cross? */
function insideBand(edges, px, py) {
  let inside = false;
  for (let i = 0; i < edges.length; i += 4) {
    const ay = edges[i + 1];
    const by = edges[i + 3];
    if (ay > py !== by > py && px < ((edges[i + 2] - edges[i]) * (py - ay)) / (by - ay) + edges[i]) inside = !inside;
  }
  return inside;
}

/** The points of a tile's `poi` layer that are one of our place kinds. */
async function tilePlaces(layer, x, y) {
  const out = [];
  for (let i = 0; layer && i < layer.length; i++) {
    if (i % 100 === 0) await breathe();
    const f = layer.feature(i);
    if (f.type !== 1) continue; // points only
    const place = tilePlace(f.properties);
    const pt = place && f.loadGeometry()[0]?.[0];
    if (!pt) continue;
    const at = tilePixelToLatLng(Z, x, y, pt.x, pt.y, layer.extent);
    out.push({ id: osmIdOf(f.id) || `tile:${place.kind}:${at.lat.toFixed(5)},${at.lng.toFixed(5)}`, ...place, ...at });
  }
  return out;
}

/** Closed sites the map only has as a point: circles in tile pixels. (Tiles repeat the points up to a quarter tile around them.) */
function closedSites(layer, radiusM, pxPerM) {
  const out = [];
  for (let i = 0; layer && i < layer.length; i++) {
    const f = layer.feature(i);
    const r = radiusM[f.properties.subclass];
    const pt = r && f.type === 1 && f.loadGeometry()[0]?.[0];
    if (pt) out.push({ x: pt.x, y: pt.y, r: r * pxPerM });
  }
  return out;
}

/** Motorways and railways above ground, as a strip on both sides of their line, bucketed by where they run. */
class StripIndex {
  constructor(extent) {
    this.cell = extent / GRID;
    this.buckets = Array.from({ length: GRID * GRID }, () => []);
  }

  static async of(layer, extent, widthM, pxPerM) {
    const strips = new StripIndex(extent);
    for (let i = 0; layer && i < layer.length; i++) {
      if (i % 100 === 0) await breathe();
      const f = layer.feature(i);
      const p = f.properties;
      const w = f.type === 2 && p.brunnel !== 'tunnel' && (widthM[p.subclass] || widthM[p.class]) * pxPerM;
      if (!w) continue;
      for (const line of f.loadGeometry()) for (let k = 1; k < line.length; k++) strips.#add(line[k - 1], line[k], w);
    }
    return strips;
  }

  #add(a, b, w) {
    const at = (v) => Math.floor(v / this.cell);
    for (let by = Math.max(0, at(Math.min(a.y, b.y) - w)); by <= Math.min(GRID - 1, at(Math.max(a.y, b.y) + w)); by++)
      for (let bx = Math.max(0, at(Math.min(a.x, b.x) - w)); bx <= Math.min(GRID - 1, at(Math.max(a.x, b.x) + w)); bx++) this.buckets[by * GRID + bx].push({ a, b, w });
  }

  has(px, py) {
    return this.buckets[Math.floor(py / this.cell) * GRID + Math.floor(px / this.cell)].some(({ a, b, w }) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const u = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
      return (px - a.x - u * dx) ** 2 + (py - a.y - u * dy) ** 2 <= w * w;
    });
  }
}

/** Decoded polygons of one layer, bucketed by bounding box for quick lookups. */
class LayerIndex {
  constructor(extent) {
    this.features = [];
    this.buckets = Array.from({ length: GRID * GRID }, () => []);
    this.cell = extent / GRID;
    this.extent = extent;
  }

  static async of(layer, extent, keep) {
    const index = new LayerIndex(extent);
    const { cell } = index;
    for (let i = 0; layer && i < layer.length; i++) {
      if (i % 100 === 0) await breathe();
      const f = layer.feature(i);
      if (f.type !== 3) continue; // polygons only
      const props = f.properties;
      if (!keep(props)) continue;
      const [x1, y1, x2, y2] = f.bbox();
      const idx = index.features.push({ f, props, bbox: [x1, y1, x2, y2], bands: null }) - 1;
      const bx1 = Math.max(0, Math.floor(x1 / cell));
      const bx2 = Math.min(GRID - 1, Math.floor(x2 / cell));
      const by1 = Math.max(0, Math.floor(y1 / cell));
      const by2 = Math.min(GRID - 1, Math.floor(y2 / cell));
      for (let by = by1; by <= by2; by++) for (let bx = bx1; bx <= bx2; bx++) index.buckets[by * GRID + bx].push(idx);
    }
    return index;
  }

  /** Properties of the first polygon containing (px, py) that passes `match`, else null. */
  find(px, py, match = () => true) {
    if (!this.features.length) return null;
    const b = this.buckets[Math.min(GRID - 1, Math.max(0, Math.floor(py / this.cell))) * GRID + Math.min(GRID - 1, Math.max(0, Math.floor(px / this.cell)))];
    for (const idx of b) {
      const it = this.features[idx];
      const [x1, y1, x2, y2] = it.bbox;
      if (px < x1 || px > x2 || py < y1 || py > y2 || !match(it.props)) continue;
      it.bands ??= edgeBands(it.f.loadGeometry(), this.extent);
      if (insideBand(it.bands[Math.min(BANDS - 1, Math.max(0, Math.floor((py / this.extent) * BANDS)))], px, py)) return it.props;
    }
    return null;
  }
}

export class BiomeMap extends Emitter {
  /** @param {{tileJsonUrl: string, openLand: object}} opts  openLand = CONFIG.OPEN_LAND */
  constructor({ tileJsonUrl, openLand }) {
    super();
    this.tileJsonUrl = tileJsonUrl;
    this.openLand = openLand;
    this.closedLand = new Set(openLand.CLOSED_LAND);
    this.tiles = new Map(); // "x/y" → {status: 'loading'|'ready'|'error', layers}
    this.wanted = []; // the tiles around you as asked for last, nearest first: {key, x, y}[]
    this.fetching = 0;
  }

  /** Make sure the z14 tiles covering a circle are loaded (fire and forget), and forget those far outside it. */
  ensureAround(lat, lng, radiusM) {
    const dLat = radiusM / 111320;
    const dLng = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
    const a = tileXY(lat + dLat, lng - dLng);
    const b = tileXY(lat - dLat, lng + dLng);
    const c = tileXY(lat, lng);
    const tiles = [];
    for (let y = Math.floor(a.y); y <= Math.floor(b.y); y++) {
      for (let x = Math.floor(a.x); x <= Math.floor(b.x); x++) {
        const d = Math.hypot(c.x - Math.min(x + 1, Math.max(x, c.x)), c.y - Math.min(y + 1, Math.max(y, c.y)));
        if (d <= c.y - a.y) tiles.push({ x, y, d }); // not the corners outside the circle
      }
    }
    this.wanted = tiles.sort((p, q) => p.d - q.d).map(({ x, y }) => ({ key: `${x}/${y}`, x, y }));
    for (const [key, t] of this.tiles) {
      const d = Math.hypot(c.x - Math.min(t.x + 1, Math.max(t.x, c.x)), c.y - Math.min(t.y + 1, Math.max(t.y, c.y)));
      if (d > c.y - a.y + KEEP_TILES && t.status !== 'loading') this.tiles.delete(key);
    }
    this.#loadNext();
  }

  /** How much of the map data around you has arrived, 0…1 (a tile that failed counts: it's tried again later). */
  get loaded() {
    let n = 0;
    for (const { key } of this.wanted) if (this.tiles.has(key) && this.tiles.get(key).status !== 'loading') n++;
    return this.wanted.length ? n / this.wanted.length : 0;
  }

  #loadNext() {
    for (const { key, x, y } of this.wanted) {
      if (this.fetching >= AT_ONCE) return;
      if (!this.tiles.has(key)) this.#load(key, x, y);
    }
  }

  async #load(key, x, y) {
    this.fetching++;
    const entry = { status: 'loading', x, y, layers: null };
    this.tiles.set(key, entry);
    try {
      const vt = await fetchTile(this.tileJsonUrl, Z, x, y);
      const extent = vt.layers.landcover?.extent || vt.layers.building?.extent || 4096;
      entry.extent = extent;
      entry.layers = {
        water: await LayerIndex.of(vt.layers.water, extent, (p) => p.brunnel !== 'tunnel'),
        closed: await LayerIndex.of(vt.layers.landuse, extent, (p) => this.closedLand.has(p.class)),
        airfield: await LayerIndex.of(vt.layers.aeroway, extent, () => true),
        landcover: await LayerIndex.of(vt.layers.landcover, extent, () => true),
        landuse: await LayerIndex.of(vt.layers.landuse, extent, (p) => !NEIGHBOURHOODS.has(p.class)),
        park: await LayerIndex.of(vt.layers.park, extent, () => true),
        building: await LayerIndex.of(vt.layers.building, extent, () => true),
      };
      const lat = tilePixelToLatLng(Z, x, y, 0, extent / 2, extent).lat;
      const pxPerM = extent / ((EARTH_M * Math.cos((lat * Math.PI) / 180)) / 2 ** Z);
      entry.sites = closedSites(vt.layers.poi, this.openLand.CLOSED_AROUND_M, pxPerM);
      entry.strips = await StripIndex.of(vt.layers.transportation, extent, this.openLand.CLOSED_BESIDE_M, pxPerM);
      entry.places = await tilePlaces(vt.layers.poi, x, y);
      entry.status = 'ready';
      this.emit('tile', { key });
    } catch (err) {
      entry.status = 'error';
      console.warn('[biome] tile', key, err.message);
      setTimeout(() => {
        this.tiles.delete(key); // try again
        this.#loadNext();
      }, 30000);
    }
    this.fetching--;
    this.#loadNext();
  }

  /** The tile under a point and where in it, or undefined while it isn't loaded. */
  #at(lat, lng) {
    const t = tileXY(lat, lng);
    const entry = this.tiles.get(`${Math.floor(t.x)}/${Math.floor(t.y)}`);
    if (!entry || entry.status !== 'ready') return undefined;
    return { entry, px: (t.x - Math.floor(t.x)) * entry.extent, py: (t.y - Math.floor(t.y)) * entry.extent };
  }

  #ground({ entry, px, py }) {
    const L = entry.layers;
    const water = L.water.find(px, py);
    if (water) return water.class === 'swimming_pool' ? 'closed' : 'water';
    const closed = L.closed.find(px, py) || L.airfield.find(px, py) || entry.sites.some((s) => (px - s.x) ** 2 + (py - s.y) ** 2 <= s.r * s.r) || entry.strips.has(px, py);
    return closed ? 'closed' : 'land';
  }

  /** Can something stand here? 'land' | 'water' | 'closed' (OPEN_LAND), or undefined if that tile isn't loaded yet. */
  groundAt(lat, lng) {
    const at = this.#at(lat, lng);
    return at && this.#ground(at);
  }

  /**
   * Biome at a point: a biome id, null (no wildlife: building, zoo, closed ground),
   * or undefined if that tile isn't loaded yet.
   */
  biomeAt(lat, lng) {
    const at = this.#at(lat, lng);
    if (!at) return undefined;
    const ground = this.#ground(at);
    if (ground !== 'land') return ground === 'water' ? 'water' : null;
    const { px, py } = at;
    const L = at.entry.layers;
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

  /** Our kinds of places (park, water, drinking water…) in the loaded tiles within `radiusM`: {id, kind, name, lat, lng…}[]. */
  placesAround(lat, lng, radiusM) {
    const out = new Map(); // tiles overlap a little: the same place has one id
    for (const t of this.tiles.values()) {
      if (t.status !== 'ready') continue;
      for (const p of t.places) if (!out.has(p.id) && haversineM(lat, lng, p.lat, p.lng) <= radiusM) out.set(p.id, p);
    }
    return [...out.values()];
  }
}
