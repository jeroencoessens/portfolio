// Which neighbourhood, village or town this is, from the `place` labels in the map's tiles at fixed zooms: the same for everyone.
// Not from a geocoder: Nominatim's policy discourages periodic requests from apps (https://operations.osmfoundation.org/policies/nominatim/).

import { areaOf, cityOf } from '../../core/world/areas.js';
import { tilePixelToLatLng, tilesWithin } from '../../core/world/tile-math.js';
import { fetchTile } from './vector-tiles.js';

export class AreaNames {
  /** @param {{tileJsonUrl:string, rules:object}} o  rules: CONFIG.AREAS */
  constructor({ tileJsonUrl, rules }) {
    this.tileJsonUrl = tileJsonUrl;
    this.rules = rules;
    this.lang = (navigator.language || 'en').slice(0, 2);
    this.labels = new Map(); // "z/x/y" → Promise<label[]>
  }

  /**
   * The area at a point. null = no labels near (open country), or the tiles can't be read.
   * @returns {Promise<{id:string, name:string, kind:string, city:string|null}|null>}
   */
  async areaAt(lat, lng) {
    try {
      const { rules } = this;
      const area = areaOf(await this.#around(lat, lng, rules.READ_M, rules.ZOOM), lat, lng, rules);
      return area && { ...area, city: cityOf(area, await this.#around(lat, lng, 0, rules.CITY_ZOOM), lat, lng, rules) };
    } catch (err) {
      console.warn('[areas]', err.message);
      return null;
    }
  }

  /** The labels in the tiles that touch a circle. */
  async #around(lat, lng, radiusM, zoom) {
    return (await Promise.all(tilesWithin(lat, lng, radiusM, zoom).map(({ x, y }) => this.#labels(zoom, x, y)))).flat();
  }

  #labels(z, x, y) {
    const key = `${z}/${x}/${y}`;
    if (!this.labels.has(key)) {
      const labels = this.#read(z, x, y);
      labels.catch(() => this.labels.delete(key)); // try again later
      this.labels.set(key, labels);
    }
    return this.labels.get(key);
  }

  async #read(z, x, y) {
    const layer = (await fetchTile(this.tileJsonUrl, z, x, y)).layers.place;
    const out = [];
    for (let i = 0; layer && i < layer.length; i++) {
      const f = layer.feature(i);
      const { properties } = f;
      const name = properties[`name:${this.lang}`] || properties['name:en'] || properties.name;
      const at = f.loadGeometry()[0]?.[0];
      if (name && at) out.push({ name, kind: properties.class, ...tilePixelToLatLng(z, x, y, at.x, at.y, layer.extent) });
    }
    return out;
  }
}
