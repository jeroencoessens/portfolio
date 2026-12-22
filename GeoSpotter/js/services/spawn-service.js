// Keeps the seeded wildlife spawns around the player up to date: loads map data for the
// biome lookups (BiomeMap), then runs the pure generator in core/spawns.js whenever the
// player has moved, a time slot may have rolled over or new map data arrived. Spawn points
// near stops are busier; the stops come from the same fixed-zoom tiles as the biomes, so
// every phone gets the same spawns.
//
// A spawn point's biome never changes, so it is looked up once and remembered: regenerating
// hundreds of metres of spawns is then just hashing.
//
// Events: 'spawns' {spawns, pending}

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { hashString } from '../core/hash.js';
import { generateSpawns } from '../core/spawns.js';
import { BiomeMap } from './biome-map.js';

const EVERY_M = 40; // look again after walking this far…
const EVERY_MS = 15000; // …or this long (time slots roll over)

export class SpawnService extends Emitter {
  /**
   * @param {{rules: object, tileJsonUrl: string, catalog: object[], stopKinds: Set<string>, skins?: object}} o
   *   rules = CONFIG.SPAWNS; stopKinds = the place kinds that count as stops; skins = CONFIG.SKINS (each spawn gets its seeded skin)
   */
  constructor({ rules, tileJsonUrl, catalog = [], stopKinds = new Set(), skins = null }) {
    super();
    this.rules = rules;
    this.skins = skins;
    this.stopKinds = stopKinds;
    this.seed = hashString(rules.WORLD_SEED);
    this.catalog = catalog;
    this.biomes = new BiomeMap({ tileJsonUrl });
    this.biomes.on('tile', () => (this.dirty = true));
    this.last = null; // {lat, lng, t, ctxKey}
    this.dirty = true;
    this.spawns = [];
    this.pending = 0;
    this.stops = []; // the stops used in the last generation (debug)
    this.biomeCache = new Map(); // "lat,lng" of a spawn point → its biome (only known answers)
  }

  /** Regenerate at the next update (e.g. after a photo, so the observed one disappears). */
  invalidate() {
    this.dirty = true;
  }

  /** Biome of a fixed spot (a spawn point, a scene), remembered once the map data has answered. */
  pointBiome = (lat, lng) => {
    const key = `${lat},${lng}`;
    if (this.biomeCache.has(key)) return this.biomeCache.get(key);
    const b = this.biomes.biomeAt(lat, lng);
    if (b !== undefined) {
      if (this.biomeCache.size > 40000) this.biomeCache.clear(); // a long walk: start over
      this.biomeCache.set(key, b);
    }
    return b;
  };

  setCatalog(catalog) {
    this.catalog = catalog;
    this.dirty = true;
  }

  /** Biome where someone stands. */
  biomeAt(lat, lng) {
    return this.biomes.biomeAt(lat, lng);
  }

  /**
   * Call every frame or so; cheap unless something changed.
   * @param {number} lat
   * @param {number} lng
   * @param {object} ctx  contextAt(): realm, season, daylight, weather
   */
  update(lat, lng, ctx, now = Date.now()) {
    const ctxKey = `${ctx.realm}|${ctx.season}|${ctx.daylight}|${ctx.weather}`;
    const L = this.last;
    const moved = L ? haversineM(lat, lng, L.lat, L.lng) : Infinity;
    const stale = !L || now - L.t > EVERY_MS || ctxKey !== L.ctxKey;
    if (!this.dirty && moved < EVERY_M && !stale) return false;
    this.dirty = false;
    this.last = { lat, lng, t: now, ctxKey };
    const reach = this.rules.RADIUS_M + this.rules.NEAR_STOP.RADIUS_M;
    this.biomes.ensureAround(lat, lng, reach + 20);
    this.stops = this.biomes.placesAround(lat, lng, reach).filter((p) => this.stopKinds.has(p.kind));
    const { spawns, pending } = generateSpawns({
      seed: this.seed,
      lat,
      lng,
      radiusM: this.rules.RADIUS_M,
      timeMs: now,
      ctx,
      catalog: this.catalog,
      biomeAt: this.pointBiome,
      rules: this.rules,
      stops: this.stops,
      skins: this.skins,
    });
    this.spawns = spawns;
    this.pending = pending;
    this.emit('spawns', { spawns, pending });
    return true;
  }
}
