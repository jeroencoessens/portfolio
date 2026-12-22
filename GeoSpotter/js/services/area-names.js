// Which neighbourhood, village or town is this? For the stamps (core/passport.js).
//
// Answered from the `place` labels in the OpenFreeMap tiles at fixed zooms, so every player gets
// the same names and nothing is sent to a geocoder. (Nominatim's usage policy forbids automatic
// reverse lookups as players move: "periodic requests from apps" and "reverse queries in a grid".)
//   • the area: the nearest suburb / quarter / village / town / city label in the z12 tile (plus
//     the neighbouring tile when the point is near its edge), within AREA_MAX_M
//   • the city around it: the nearest `city` label in the z10 tile, within CITY_MAX_M
// Decoded label lists are kept per tile for the session.

import { haversineM } from '../core/geo.js';
import { fetchTile, tilePixelToLatLng, tileXY } from './vector-tiles.js';

const AREA_Z = 12;
const CITY_Z = 10;
const AREA_CLASSES = new Set(['city', 'town', 'village', 'suburb', 'quarter', 'hamlet']);
const AREA_MAX_M = 6000;
const CITY_MAX_M = 25000;
const EDGE = 0.25; // within a quarter tile of an edge, also read the neighbour on that side

export class AreaNames {
  /** @param {{tileJsonUrl:string, lang?:string}} o */
  constructor({ tileJsonUrl, lang = (navigator.language || 'en').slice(0, 2) }) {
    this.tileJsonUrl = tileJsonUrl;
    this.lang = lang;
    this.labels = new Map(); // "z/x/y" → Promise<label[]>
  }

  /**
   * The area at a point, or null (no labels near: open country, or tiles not reachable).
   * @returns {Promise<{id:string, name:string, kind:string, city:string|null}|null>}
   */
  async areaAt(lat, lng) {
    try {
      const t = tileXY(lat, lng, AREA_Z);
      const tx = Math.floor(t.x);
      const ty = Math.floor(t.y);
      const fx = t.x - tx;
      const fy = t.y - ty;
      const keys = [[tx, ty]];
      if (fx < EDGE) keys.push([tx - 1, ty]);
      if (fx > 1 - EDGE) keys.push([tx + 1, ty]);
      if (fy < EDGE) keys.push([tx, ty - 1]);
      if (fy > 1 - EDGE) keys.push([tx, ty + 1]);
      const lists = await Promise.all(keys.map(([x, y]) => this.#labels(AREA_Z, x, y)));
      const area = nearest(lists.flat().filter((l) => AREA_CLASSES.has(l.kind)), lat, lng, AREA_MAX_M);
      if (!area) return null;
      let city = null;
      if (area.kind !== 'city') {
        const c = tileXY(lat, lng, CITY_Z);
        const cities = (await this.#labels(CITY_Z, Math.floor(c.x), Math.floor(c.y))).filter((l) => l.kind === 'city');
        city = nearest(cities, lat, lng, CITY_MAX_M)?.name || null;
      }
      // The label's position is its id: many places share a name, and the name depends on the phone's language.
      return { id: `${area.kind}:${area.lat.toFixed(3)},${area.lng.toFixed(3)}`, name: area.name, kind: area.kind, city: city === area.name ? null : city };
    } catch (err) {
      console.warn('[areas]', err.message);
      return null;
    }
  }

  #labels(z, x, y) {
    const key = `${z}/${x}/${y}`;
    if (!this.labels.has(key)) {
      const p = fetchTile(this.tileJsonUrl, z, x, y).then((vt) => {
        const layer = vt.layers.place;
        const out = [];
        for (let i = 0; layer && i < layer.length; i++) {
          const f = layer.feature(i);
          const props = f.properties;
          const name = props[`name:${this.lang}`] || props['name:en'] || props.name;
          const pt = f.loadGeometry()[0]?.[0];
          if (!name || !pt) continue;
          out.push({ name, kind: props.class, ...tilePixelToLatLng(z, x, y, pt.x, pt.y, layer.extent) });
        }
        return out;
      });
      p.catch(() => this.labels.delete(key)); // try again later
      this.labels.set(key, p);
    }
    return this.labels.get(key);
  }
}

function nearest(labels, lat, lng, maxM) {
  let best = null;
  let bestD = maxM;
  for (const l of labels) {
    const d = haversineM(lat, lng, l.lat, l.lng);
    if (d < bestD) {
      best = l;
      bestD = d;
    }
  }
  return best;
}
