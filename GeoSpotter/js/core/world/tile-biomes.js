// What one map tile says about the ground: can something stand at a point, which biome is it, and which of our places are there?
// It takes a tile as @mapbox/vector-tile decodes it, always of this one zoom: the seeded world depends on the answers.

import { alongLine } from '../base/maths.js';
import { BoxFinder, isOpenWay } from './boxes.js';
import { biomeOf, placeOfTile, tilePlaceId } from './map-classes.js';
import { pixelsPerMetre, tilePixelToLatLng, tileXY } from './tile-math.js';

export const BIOME_ZOOM = 14;
const [POINT, LINE, POLYGON] = [1, 2, 3]; // types of features
const CELLS = 16; // 16 × 16 per tile: a point only looks at what touches its own
const BANDS = 64;
const PAUSE_EVERY = 100; // features

const slot = (v, below) => Math.min(below - 1, Math.max(0, Math.floor(v)));

/** Things in a tile, by the cells they touch. */
class Cells {
  constructor(extent) {
    this.size = extent / CELLS;
    this.lists = [];
  }

  add(thing, [x1, y1, x2, y2]) {
    const cell = (v) => slot(v / this.size, CELLS);
    for (let y = cell(y1); y <= cell(y2); y++) for (let x = cell(x1); x <= cell(x2); x++) (this.lists[y * CELLS + x] ??= []).push(thing);
  }

  at(px, py) {
    return this.lists[slot(py / this.size, CELLS) * CELLS + slot(px / this.size, CELLS)] ?? [];
  }
}

/** Polygons, with their edges in horizontal bands: one can have thousands. */
class Polygons {
  constructor(extent) {
    this.extent = extent;
    this.cells = new Cells(extent);
  }

  add(feature) {
    const box = feature.bbox();
    this.cells.add({ feature, box, bands: null }, box);
  }

  /** The properties of the first one that holds a point, in the order of the tile. */
  at(px, py) {
    for (const p of this.cells.at(px, py)) {
      const [x1, y1, x2, y2] = p.box;
      if (px < x1 || px > x2 || py < y1 || py > y2) continue;
      p.bands ??= this.#bandsOf(p.feature.loadGeometry());
      if (isInside(p.bands[this.#band(py)], px, py)) return p.feature.properties;
    }
    return undefined;
  }

  #band(y) {
    return slot((y / this.extent) * BANDS, BANDS);
  }

  /** The edges in every band, of all rings together: so holes and multipolygons work out by themselves. */
  #bandsOf(rings) {
    const bands = Array.from({ length: BANDS }, () => []);
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = [ring[i], ring[j]];
        if (a.y === b.y) continue; // level: a line to the right never crosses it
        for (let k = this.#band(Math.min(a.y, b.y)); k <= this.#band(Math.max(a.y, b.y)); k++) bands[k].push(a.x, a.y, b.x, b.y);
      }
    }
    return bands;
  }
}

/** Counts the edges that a line from the point to the right crosses: odd = inside. */
function isInside(edges, px, py) {
  let inside = false;
  for (let i = 0; i < edges.length; i += 4) {
    const ay = edges[i + 1];
    const by = edges[i + 3];
    if (ay > py !== by > py && px < ((edges[i + 2] - edges[i]) * (py - ay)) / (by - ay) + edges[i]) inside = !inside;
  }
  return inside;
}

/** Lines, each with a width on both sides. */
class Strips {
  constructor(extent) {
    this.cells = new Cells(extent);
  }

  add(line, width) {
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1], line[k]];
      this.cells.add({ a, b, width }, [Math.min(a.x, b.x) - width, Math.min(a.y, b.y) - width, Math.max(a.x, b.x) + width, Math.max(a.y, b.y) + width]);
    }
  }

  has(px, py) {
    return this.cells.at(px, py).some(({ a, b, width }) => {
      const t = alongLine(a, b, px, py);
      return (px - a.x - t * (b.x - a.x)) ** 2 + (py - a.y - t * (b.y - a.y)) ** 2 <= width * width;
    });
  }
}

/** Every feature of one type in a layer. It yields now and then: a tile has thousands. */
function* each(layer, type, then) {
  for (let i = 0; layer && i < layer.length; i++) {
    if (i % PAUSE_EVERY === 0) yield;
    const feature = layer.feature(i);
    if (feature.type === type) then(feature, feature.properties);
  }
}

export class TileBiomes {
  /** @param {{openLand:object, classes:object, boxes:object}} rules  CONFIG.OPEN_LAND, CONFIG.MAP_CLASSES and CONFIG.BOXES with its `seed` */
  constructor(x, y, { openLand, classes, boxes }) {
    Object.assign(this, { x, y, openLand, classes, boxes });
    this.places = []; // {id, kind, name, source, lat, lng}
  }

  /** In steps: every yield is a chance to do something else. */
  *read({ layers }) {
    const { x, y, openLand, classes } = this;
    const extent = (layers.landcover || layers.building)?.extent ?? 4096;
    this.extent = extent;
    const metre = pixelsPerMetre(BIOME_ZOOM, x, y, extent);

    function* polygons(layer, keep) {
      const all = new Polygons(extent);
      yield* each(layer, POLYGON, (f, is) => keep(is) && all.add(f));
      return all;
    }
    const any = () => true;
    this.water = yield* polygons(layers.water, (is) => is.brunnel !== 'tunnel');
    this.closed = yield* polygons(layers.landuse, (is) => openLand.CLOSED_LAND.includes(is.class));
    this.airfields = yield* polygons(layers.aeroway, any);
    this.cover = yield* polygons(layers.landcover, any);
    this.use = yield* polygons(layers.landuse, (is) => !classes.ONLY_NAMES.includes(is.class));
    this.reserves = yield* polygons(layers.park, any);
    this.buildings = yield* polygons(layers.building, any);

    this.strips = new Strips(extent);
    const finder = new BoxFinder({ z: BIOME_ZOOM, x, y, extent }, this.boxes);
    yield* each(layers.transportation, LINE, (f, is) => {
      const width = openLand.CLOSED_BESIDE_M[is.subclass] || openLand.CLOSED_BESIDE_M[is.class];
      if (width && is.brunnel !== 'tunnel') for (const line of f.loadGeometry()) this.strips.add(line, width * metre);
      if (isOpenWay(is, this.boxes)) for (const line of f.loadGeometry()) finder.addWay(line, is);
    });

    this.sites = []; // closed, but only a point. Tiles repeat points up to a quarter tile over their edge, so no circle stops there
    yield* each(layers.poi, POINT, (f, is) => {
      const radius = openLand.CLOSED_AROUND_M[is.subclass];
      const place = placeOfTile(is, classes);
      if (!radius && !place) return;
      const [[at]] = f.loadGeometry();
      if (radius) this.sites.push({ x: at.x, y: at.y, r: radius * metre });
      if (!place) return;
      const { lat, lng } = tilePixelToLatLng(BIOME_ZOOM, x, y, at.x, at.y, extent);
      this.places.push({ id: tilePlaceId(f.id, place.kind, lat, lng), ...place, source: 'tiles', lat, lng });
    });
    this.places.push(...finder.found((lat, lng) => this.biomeAt(lat, lng), this.places));
  }

  #pixel(lat, lng) {
    const { x, y } = tileXY(lat, lng, BIOME_ZOOM);
    return [(x - this.x) * this.extent, (y - this.y) * this.extent];
  }

  #ground(px, py) {
    const water = this.water.at(px, py);
    if (water) return this.openLand.CLOSED_WATER.includes(water.class) ? 'closed' : 'water';
    const closed = this.closed.at(px, py) || this.airfields.at(px, py) || this.sites.some((s) => (px - s.x) ** 2 + (py - s.y) ** 2 <= s.r * s.r) || this.strips.has(px, py);
    return closed ? 'closed' : 'land';
  }

  /** @returns {'land'|'water'|'closed'} */
  groundAt(lat, lng) {
    return this.#ground(...this.#pixel(lat, lng));
  }

  /** The biome, or null: no wildlife (a building, a zoo, closed ground). */
  biomeAt(lat, lng) {
    const at = this.#pixel(lat, lng);
    const ground = this.#ground(...at);
    if (ground !== 'land') return ground === 'water' ? 'water' : null;
    const cover = this.cover.at(...at);
    return biomeOf({ use: this.use.at(...at)?.class, cover: cover?.class, grass: cover?.subclass, building: !!this.buildings.at(...at), reserve: !!this.reserves.at(...at) }, this.classes);
  }
}
