// What one map tile says about the ground in it: can something stand at a point, which biome does it have, and which of our
// places are there? The seeded world depends on the answers, so they always come from this one zoom, the most detailed
// there is, and never from what's on the screen: the same for everyone. What the classes mean: map-classes.js.
// Pure: it takes a decoded tile (in the form of @mapbox/vector-tile); services/biome-map.js loads them. Port 1:1.
//
// Closed ground (CONFIG.OPEN_LAND) = where you can't or shouldn't go: barracks, prisons, airfields, railways, motorways,
// schools…, and a circle around what the map only has as a point (a police station, a ministry).

import { biomeOf, placeOfTile } from './map-classes.js';
import { tilePlaceId } from './places.js';
import { pixelsPerMetre, tilePixelToLatLng, tileXY } from './tile-math.js';

export const BIOME_ZOOM = 14;
const [POINT, LINE, POLYGON] = [1, 2, 3]; // types of features
const CELLS = 16; // 16 × 16 cells per tile: a point only looks at what touches its own
const BANDS = 64;
const PAUSE_EVERY = 100; // features

const clamp = (v, below) => Math.min(below - 1, Math.max(0, Math.floor(v)));

/** Things in a tile, by the cells they touch. */
class Cells {
  constructor(extent) {
    this.size = extent / CELLS;
    this.lists = []; // made when something touches one: most cells of most layers stay empty
  }

  add(thing, [x1, y1, x2, y2]) {
    const cell = (v) => clamp(v / this.size, CELLS);
    for (let y = cell(y1); y <= cell(y2); y++) for (let x = cell(x1); x <= cell(x2); x++) (this.lists[y * CELLS + x] ??= []).push(thing);
  }

  at(px, py) {
    return this.lists[clamp(py / this.size, CELLS) * CELLS + clamp(px / this.size, CELLS)] ?? [];
  }
}

/** Polygons. One can have thousands of edges (a city's residential area), so they're kept per horizontal band of the tile. */
class Polygons {
  constructor(extent) {
    this.extent = extent;
    this.cells = new Cells(extent);
  }

  add(feature) {
    const box = feature.bbox();
    this.cells.add({ feature, box, bands: null }, box);
  }

  /** The properties of the first one (in the order of the tile) that holds a point. */
  at(px, py) {
    for (const p of this.cells.at(px, py)) {
      const [x1, y1, x2, y2] = p.box;
      if (px < x1 || px > x2 || py < y1 || py > y2) continue;
      p.bands ??= this.#bandsOf(p.feature.loadGeometry()); // taken apart the first time somebody asks
      if (isInside(p.bands[this.#band(py)], px, py)) return p.feature.properties;
    }
    return undefined;
  }

  #band(y) {
    return clamp((y / this.extent) * BANDS, BANDS);
  }

  /** The edges in every band, those of all rings together: holes and multipolygons work out by themselves. */
  #bandsOf(rings) {
    const bands = Array.from({ length: BANDS }, () => []);
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = [ring[i], ring[j]];
        if (a.y === b.y) continue; // a line to the right never crosses it
        for (let k = this.#band(Math.min(a.y, b.y)); k <= this.#band(Math.max(a.y, b.y)); k++) bands[k].push(a.x, a.y, b.x, b.y);
      }
    }
    return bands;
  }
}

/** How many edges does a line from the point to the right cross? Odd = inside. */
function isInside(edges, px, py) {
  let inside = false;
  for (let i = 0; i < edges.length; i += 4) {
    const ay = edges[i + 1];
    const by = edges[i + 3];
    if (ay > py !== by > py && px < ((edges[i + 2] - edges[i]) * (py - ay)) / (by - ay) + edges[i]) inside = !inside;
  }
  return inside;
}

/** Lines that take up some room on both sides. */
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
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const along = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
      return (px - a.x - along * dx) ** 2 + (py - a.y - along * dy) ** 2 <= width * width;
    });
  }
}

/** Every feature of one type in a layer. It pauses (yields) now and then: a tile has thousands. */
function* each(layer, type, then) {
  for (let i = 0; layer && i < layer.length; i++) {
    if (i % PAUSE_EVERY === 0) yield;
    const feature = layer.feature(i);
    if (feature.type === type) then(feature, feature.properties);
  }
}

export class TileBiomes {
  /** @param {{openLand: object, classes: object}} rules  CONFIG.OPEN_LAND and CONFIG.MAP_CLASSES */
  constructor(x, y, { openLand, classes }) {
    Object.assign(this, { x, y, openLand, classes });
    this.places = []; // our kinds of places in this tile: {id, kind, name, source, lat, lng}
  }

  /** Read a decoded tile, in steps: whoever reads it decides how long to rest in between (services/pace.js). */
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
    this.use = yield* polygons(layers.landuse, (is) => !classes.AREA_NAMES.includes(is.class));
    this.reserves = yield* polygons(layers.park, any);
    this.buildings = yield* polygons(layers.building, any);

    this.strips = new Strips(extent);
    yield* each(layers.transportation, LINE, (f, is) => {
      const width = openLand.CLOSED_BESIDE_M[is.subclass] || openLand.CLOSED_BESIDE_M[is.class];
      if (width && is.brunnel !== 'tunnel') for (const line of f.loadGeometry()) this.strips.add(line, width * metre);
    });

    this.sites = []; // closed sites the map only has as a point (the tiles repeat those up to a quarter tile over their edge)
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

  /** Can something stand at a point of this tile? 'land' | 'water' | 'closed' */
  groundAt(lat, lng) {
    return this.#ground(...this.#pixel(lat, lng));
  }

  /** The biome at a point of this tile, or null: no wildlife (a building, a zoo, closed ground). */
  biomeAt(lat, lng) {
    const at = this.#pixel(lat, lng);
    const ground = this.#ground(...at);
    if (ground !== 'land') return ground === 'water' ? 'water' : null;
    const cover = this.cover.at(...at);
    return biomeOf({ use: this.use.at(...at)?.class, cover: cover?.class, grass: cover?.subclass, building: !!this.buildings.at(...at), reserve: !!this.reserves.at(...at) }, this.classes);
  }
}
