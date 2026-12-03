// Keeps the seeded wildlife spawns around the player up to date: loads map data for the
// biome lookups (BiomeMap), then runs the pure generator in core/spawns.js whenever the
// player has moved, a time slot may have rolled over, or new map data arrived.
//
// Events: 'spawns' {spawns, pending}

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { generateSpawns, hashString } from '../core/spawns.js';
import { BiomeMap } from './biome-map.js';

export class SpawnService extends Emitter {
  /**
   * @param {{rules: object, tileJsonUrl: string, catalog: object[]}} o
   *   rules = CONFIG.SPAWNS
   */
  constructor({ rules, tileJsonUrl, catalog = [] }) {
    super();
    this.rules = rules;
    this.seed = hashString(rules.WORLD_SEED);
    this.catalog = catalog;
    this.biomes = new BiomeMap({ tileJsonUrl });
    this.biomes.on('tile', () => (this.dirty = true));
    this.last = null; // {lat, lng, t, ctxKey}
    this.dirty = true;
    this.spawns = [];
    this.pending = 0;
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.dirty = true;
  }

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
    const stale = !L || now - L.t > 15000 || ctxKey !== L.ctxKey;
    if (!this.dirty && moved < 20 && !stale) return false;
    this.dirty = false;
    this.last = { lat, lng, t: now, ctxKey };
    this.biomes.ensureAround(lat, lng, this.rules.RADIUS_M + 50);
    const { spawns, pending } = generateSpawns({
      seed: this.seed,
      lat,
      lng,
      radiusM: this.rules.RADIUS_M,
      timeMs: now,
      ctx,
      catalog: this.catalog,
      biomeAt: (a, b) => this.biomes.biomeAt(a, b),
      rules: this.rules,
    });
    this.spawns = spawns;
    this.pending = pending;
    this.emit('spawns', { spawns, pending });
    return true;
  }
}
