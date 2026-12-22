// Keeps what lives around the player up to date, a little at a time. The world is made in chunks (core/spawns.js
// chunkSpawns, 280 m), nearest first, as many per frame as fit in its share of it (services/pace.js):
//   • a chunk you come near is made once its map data is in, and kept until you're well past it, so walking
//     only adds what comes into view and never touches the rest;
//   • one whose animals change (a time slot ended, dusk, rain) is made again in its turn, a few per second.
// What changed is told in one go, now and then, so the game and the map aren't rebuilt for every single animal.
//
// Spawn points near stops are busier; the stops come from the same fixed-zoom tiles as the biomes (BiomeMap), so
// every phone gets the same spawns. What lives at a spot and where a place stands never change: looked up once.
//
// Events: 'spawns' {spawns}   what lives around you changed
//         'places'            the map's own places around you may have changed (placesAround)

import { Emitter } from '../core/events.js';
import { haversineM } from '../core/geo.js';
import { hashString } from '../core/hash.js';
import { openSpot } from '../core/open-land.js';
import { chunkAt, chunksAround, chunkSpawns, spawnPools } from '../core/spawns.js';
import { BiomeMap } from './biome-map.js';
import { paceMs } from './pace.js';

const LOOK_EVERY_M = 20; // which chunks are near is looked at again after walking this far
const PLACES_EVERY_M = 100; // …and the places at the edge after this far
const KEEP_CHUNK_M = 300; // a chunk stays until you're this far past the edge: no coming and going
const RENEW_EVERY_MS = 150; // chunks whose animals change, one at a time: all of them take about half a minute
const TELL_NEW_MS = 500; // new chunks are told at most this often…
const TELL_CHANGES_MS = 5000; // …and animals that came or went this often
const MAX_REMEMBERED = 60000; // spots; after a long walk it starts over

export class SpawnService extends Emitter {
  /**
   * @param {{rules: object, tileJsonUrl: string, catalog: object[], stopKinds: Set<string>, openLand: object, skins?: object}} o
   *   rules = CONFIG.SPAWNS; openLand = CONFIG.OPEN_LAND; stopKinds = the place kinds that count as stops; skins = CONFIG.SKINS (each spawn gets its seeded skin)
   */
  constructor({ rules, tileJsonUrl, openLand, catalog = [], stopKinds = new Set(), skins = null }) {
    super();
    this.rules = rules;
    this.skins = skins;
    this.stopKinds = stopKinds;
    this.seed = hashString(rules.WORLD_SEED);
    this.catalog = catalog;
    this.openLand = openLand;
    this.biomes = new BiomeMap({ tileJsonUrl, openLand });
    this.biomes.on('tile', () => (this.newMap = true));
    /** @type {Map<string, {key, cy, cx, d, spawns: object[], pending: number, until: number, ctxKey: string, stops: string, made: boolean, waits: boolean, old: boolean}>} */
    this.chunks = new Map(); // waits = made without all its map data; old = the stops around it turned out to be others
    this.stops = new Map(); // chunk key → the stops in or beside it
    this.lookedAt = null; // {lat, lng}
    this.placesAt = null; // {lat, lng}
    this.newMap = false; // a tile came in
    this.renewedAt = 0;
    this.toldAt = -Infinity;
    this.tellAfterMs = Infinity; // since toldAt; Infinity = nothing to tell
    this.ctxKey = '';
    this.poolFor = null;
    this.habitats = new Map(); // cell → what lives at its spawn point (core/spawns.js habitatAt)
    this.spots = new Map(); // place id → {lat, lng, spot}: where it goes (core/open-land.js openSpot)
  }

  /** Everything that lives around the player. */
  get spawns() {
    return [...this.chunks.values()].flatMap((c) => c.spawns);
  }

  /** Spawn points still waiting for map data. */
  get pending() {
    let n = 0;
    for (const c of this.chunks.values()) n += c.pending;
    return n;
  }

  /** Everything around you is there (animals that come and go later don't count). */
  get settled() {
    return !!this.lookedAt && !this.newMap && this.tellAfterMs > TELL_NEW_MS && ![...this.chunks.values()].some((c) => !c.made);
  }

  /** Tell again at the next update (e.g. after a photo, so the observed one disappears). */
  invalidate() {
    this.tellAfterMs = 0;
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.ctxKey = '';
    for (const c of this.chunks.values()) c.made = false;
  }

  /** Biome at a point (services/biome-map.js). */
  biomeAt = (lat, lng) => this.biomes.biomeAt(lat, lng);
  groundAt = (lat, lng) => this.biomes.groundAt(lat, lng);

  /** These places where they can stand: on open land (core/open-land.js). Left out: what can't, and what the map data can't tell yet. */
  onOpenLand(places) {
    if (this.spots.size > MAX_REMEMBERED) this.spots.clear();
    const out = [];
    for (const p of places) {
      let known = this.spots.get(p.id);
      if (!known || known.lat !== p.lat || known.lng !== p.lng) {
        const spot = openSpot(p, this.groundAt, this.openLand, this.openLand.ALWAYS_OPEN.includes(p.kind));
        if (spot === undefined) continue;
        this.spots.set(p.id, (known = { lat: p.lat, lng: p.lng, spot }));
      }
      if (known.spot) out.push({ ...p, ...known.spot });
    }
    return out;
  }

  /**
   * Call every frame: does a small piece of whatever there is to do.
   * @param {number} lat
   * @param {number} lng
   * @param {object} ctx  contextAt(): realm, season, daylight, weather
   * @param {number} dataM  how far around you map data is needed (places are drawn from further away than wildlife)
   */
  update(lat, lng, ctx, dataM, now = Date.now()) {
    const t = performance.now();
    const far = (from, m) => !from || haversineM(lat, lng, from.lat, from.lng) >= m;
    this.#setContext(ctx);
    if (far(this.lookedAt, LOOK_EVERY_M)) {
      this.lookedAt = { lat, lng };
      this.biomes.ensureAround(lat, lng, Math.max(this.rules.RADIUS_M + this.rules.NEAR_STOP.RADIUS_M + 20, dataM));
      this.#lookAround(lat, lng);
    }
    if (this.newMap || far(this.placesAt, PLACES_EVERY_M)) {
      if (this.newMap) for (const c of this.chunks.values()) if (c.waits) c.made = false; // perhaps it's in now
      this.newMap = false;
      this.placesAt = { lat, lng };
      this.#findStops(lat, lng);
      this.emit('places');
      return; // enough for this frame
    }
    this.#work(ctx, now, t);
    if (t - this.toldAt < this.tellAfterMs) return;
    this.toldAt = t;
    this.tellAfterMs = Infinity;
    this.emit('spawns', { spawns: this.spawns });
  }

  #setContext(ctx) {
    const key = `${ctx.realm}|${ctx.season}|${ctx.daylight}|${ctx.weather}`;
    if (key === this.ctxKey) return;
    this.ctxKey = key;
    this.poolFor = spawnPools({ catalog: this.catalog, ctx, rules: this.rules });
  }

  /** Which chunks are around you now? New ones wait their turn, those you left behind go. */
  #lookAround(lat, lng) {
    if (this.habitats.size > MAX_REMEMBERED) this.habitats.clear();
    const R = this.rules.RADIUS_M;
    const near = new Map(chunksAround(lat, lng, R + KEEP_CHUNK_M, this.rules).map((c) => [c.key, c]));
    for (const [key, c] of this.chunks) {
      if (near.has(key)) c.d = near.get(key).d;
      else {
        this.chunks.delete(key);
        if (c.spawns.length) this.#tell(TELL_CHANGES_MS);
      }
    }
    for (const c of near.values()) if (c.d <= R && !this.chunks.has(c.key)) this.chunks.set(c.key, { ...c, spawns: [], pending: 0, until: Infinity, ctxKey: '', stops: '', made: false, waits: false, old: false });
  }

  /** The stops around you, by the chunks they draw animals to. */
  #findStops(lat, lng) {
    const { RADIUS_M, NEAR_STOP } = this.rules;
    const m = NEAR_STOP.RADIUS_M;
    this.stops.clear();
    for (const stop of this.onOpenLand(this.biomes.placesAround(lat, lng, RADIUS_M + KEEP_CHUNK_M + 3 * m).filter((p) => this.stopKinds.has(p.kind)))) {
      const dLat = m / 111320;
      const dLng = dLat / Math.max(0.05, Math.cos((stop.lat * Math.PI) / 180));
      const keys = new Set([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([y, x]) => chunkAt(stop.lat + y * dLat, stop.lng + x * dLng, this.rules)));
      for (const key of keys) this.stops.has(key) ? this.stops.get(key).push(stop) : this.stops.set(key, [stop]);
    }
    for (const c of this.chunks.values()) c.old = c.made && c.stops !== this.#stopsKey(c);
  }

  #stopsKey = (c) => (this.stops.get(c.key) || []).map((s) => s.id).sort().join();

  /** Make chunks for as long as this frame has time for it. */
  #work(ctx, now, t) {
    const nearest = (needs) => {
      let best = null;
      for (const c of this.chunks.values()) if ((!best || c.d < best.d) && needs(c)) best = c;
      return best;
    };
    do {
      const c = nearest((k) => !k.made);
      if (!c) break;
      const was = c.spawns.length;
      this.#make(c, ctx, now);
      if (c.spawns.length !== was) this.#tell(TELL_NEW_MS);
    } while (performance.now() - t < paceMs());

    if (t - this.renewedAt < RENEW_EVERY_MS) return;
    this.renewedAt = t;
    const old = nearest((k) => k.made && (k.until <= now || k.ctxKey !== this.ctxKey || k.old));
    if (!old) return;
    const was = old.spawns.map((s) => s.instance + s.entry.id).join();
    this.#make(old, ctx, now);
    if (old.spawns.map((s) => s.instance + s.entry.id).join() !== was) this.#tell(TELL_CHANGES_MS);
  }

  #make(c, ctx, now) {
    const { seed, poolFor, biomeAt, rules, skins, habitats } = this;
    Object.assign(c, chunkSpawns(c, { seed, timeMs: now, ctx, poolFor, biomeAt, rules, skins, habitats, stops: this.stops.get(c.key) }));
    c.made = true;
    c.old = false;
    c.waits = c.pending > 0;
    c.ctxKey = this.ctxKey;
    c.stops = this.#stopsKey(c);
  }

  #tell(afterMs) {
    this.tellAfterMs = Math.min(this.tellAfterMs, afterMs);
  }
}
