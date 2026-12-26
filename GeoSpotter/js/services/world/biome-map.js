// The map's tiles around you, for the seeded world: what the ground is, which biome it has and which of our places are there
// (core/world/tile-biomes.js says it for one tile). Tiles of the fixed zoom BIOME_ZOOM, not what's on the screen: two players must
// get the same answers. MapLibre loads the same addresses, so they usually come straight from the browser's cache.
// Event: 'tile' (one more is in).

import { Emitter } from '../../core/base/events.js';
import { haversineM } from '../../core/base/geo.js';
import { BIOME_ZOOM, TileBiomes } from '../../core/world/tile-biomes.js';
import { inTiles, tileXY, tilesAway, tilesWithin } from '../../core/world/tile-math.js';
import { breathe } from '../base/pace.js';
import { fetchTile } from './vector-tiles.js';

const AT_ONCE = 4; // tiles on their way at the same time: the nearest are in first, and a slow connection isn't flooded
const KEEP_TILES = 0.6; // a tile stays until it's this much further away (in tiles) than what's needed: walking to and fro loads nothing again
const RETRY_MS = 30000;

export class BiomeMap extends Emitter {
  /** @param {{tileJsonUrl:string, openLand:object, classes:object}} o  CONFIG.OPEN_LAND and CONFIG.MAP_CLASSES */
  constructor({ tileJsonUrl, ...rules }) {
    super();
    this.tileJsonUrl = tileJsonUrl;
    this.rules = rules;
    this.tiles = new Map(); // "x/y" → {x, y, loading, tile: TileBiomes|null}; neither = it failed, and is tried again later
    this.wanted = []; // the ones around you as asked for last, nearest first: {key, x, y}[]
    this.fetching = 0;
  }

  /** Make sure the tiles that touch a circle are loaded (fire and forget), and forget those far outside it. */
  ensureAround(lat, lng, radiusM) {
    this.wanted = tilesWithin(lat, lng, radiusM, BIOME_ZOOM).map(({ x, y }) => ({ key: `${x}/${y}`, x, y }));
    const from = tileXY(lat, lng, BIOME_ZOOM);
    const keep = inTiles(radiusM, lat, BIOME_ZOOM) + KEEP_TILES;
    for (const [key, t] of this.tiles) if (!t.loading && tilesAway(from, t.x, t.y) > keep) this.tiles.delete(key);
    this.#loadNext();
  }

  /** How much of the map data around you has arrived, 0…1 (a tile that failed counts: it's tried again later). */
  get loaded() {
    const done = this.wanted.filter(({ key }) => this.tiles.get(key)?.loading === false).length;
    return this.wanted.length ? done / this.wanted.length : 0;
  }

  #loadNext() {
    for (const { key, x, y } of this.wanted) {
      if (this.fetching >= AT_ONCE) return;
      if (!this.tiles.has(key)) this.#load(key, x, y);
    }
  }

  async #load(key, x, y) {
    this.fetching++;
    const entry = { x, y, loading: true, tile: null };
    this.tiles.set(key, entry);
    try {
      const tile = new TileBiomes(x, y, this.rules);
      for (const _ of tile.read(await fetchTile(this.tileJsonUrl, BIOME_ZOOM, x, y))) await breathe();
      entry.tile = tile;
      this.emit('tile');
    } catch (err) {
      console.warn('[biome] tile', key, err.message);
      setTimeout(() => {
        if (this.tiles.get(key) === entry) this.tiles.delete(key); // else it was forgotten, and asked for again since
        this.#loadNext();
      }, RETRY_MS);
    }
    entry.loading = false;
    this.fetching--;
    this.#loadNext();
  }

  #tileAt(lat, lng) {
    const { x, y } = tileXY(lat, lng, BIOME_ZOOM);
    return this.tiles.get(`${Math.floor(x)}/${Math.floor(y)}`)?.tile;
  }

  /** Can something stand here? 'land' | 'water' | 'closed', or undefined while that tile isn't loaded. */
  groundAt(lat, lng) {
    return this.#tileAt(lat, lng)?.groundAt(lat, lng);
  }

  /** The biome at a point: its id, null (no wildlife there), or undefined while that tile isn't loaded. */
  biomeAt(lat, lng) {
    return this.#tileAt(lat, lng)?.biomeAt(lat, lng);
  }

  /** Our kinds of places in the loaded tiles within radiusM: {id, kind, name, source, lat, lng}[]. */
  placesAround(lat, lng, radiusM) {
    const out = new Map(); // tiles overlap a little: the same place has one id
    for (const { tile } of this.tiles.values()) for (const p of tile?.places || []) if (haversineM(lat, lng, p.lat, p.lng) <= radiusM) out.set(p.id, p);
    return [...out.values()];
  }
}
