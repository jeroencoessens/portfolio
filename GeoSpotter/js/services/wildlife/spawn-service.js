// What lives around you, made in chunks (core/wildlife/spawns.js chunkSpawns), a little per frame, nearest first. Events: 'spawns' {spawns},
// in one go now and then, and 'places': the map's own places around you may have changed (biomes.placesAround).

import { Emitter } from '../../core/base/events.js';
import { haversineM } from '../../core/base/geo.js';
import { hashString } from '../../core/base/hash.js';
import { openSpot } from '../../core/world/open-land.js';
import { generateScenes, knownSpot, sceneCells } from '../../core/places/scenes.js';
import { chunksAround, chunksOfStop, chunkSpawns, spawnPools } from '../../core/wildlife/spawns.js';
import { BiomeMap } from '../world/biome-map.js';
import { paceMs } from '../base/pace.js';

const LOOK_EVERY_M = 20; // which chunks are near is looked at again after walking this far
const PLACES_EVERY_M = 100; // …and the places at the edge after this far
const KEEP_CHUNK_M = 300; // a chunk stays until you're this far past the edge: no coming and going
const RENEW_EVERY_MS = 150; // chunks whose animals change are made again one at a time, this often
const TELL_NEW_MS = 500; // new chunks are told at most this often…
const TELL_CHANGES_MS = 5000; // …and animals that came or went this often
const MAX_REMEMBERED = 60000; // spots; after a long walk it starts over

export class SpawnService extends Emitter {
  /** @param {object} o  rules: CONFIG.SPAWNS; stopKinds: a Set with the kinds of places that draw animals. The species: setCatalog() */
  constructor({ tileJsonUrl, rules, regions, groups, scenes, boxes, openLand, classes, skins, stopKinds }) {
    super();
    this.rules = rules;
    this.regions = regions;
    this.groups = groups;
    this.scenes = scenes;
    this.skins = skins;
    this.stopKinds = stopKinds;
    this.seed = hashString(rules.WORLD_SEED);
    this.catalog = [];
    this.openLand = openLand;
    this.biomes = new BiomeMap({ tileJsonUrl, openLand, classes, boxes: { ...boxes, seed: this.seed } });
    this.biomes.on('tile', () => (this.newMap = true));
    /** @type {Map<string, {key, cy, cx, d, spawns: object[], pending: number, until: number, ctxKey: string, stops: string, made: boolean, old: boolean}>} */
    this.chunks = new Map(); // pending = how many of its points wait for map data; old = the stops around it turned out to be others
    this.stops = new Map(); // chunk key → the stops in or beside it
    this.lookedAt = null; // {lat, lng}
    this.placesAt = null; // {lat, lng}
    this.newMap = false; // a tile came in
    this.looking = null; // the look-ups still to do before 'places' is told (#lookUp)
    this.renewedAt = 0;
    this.toldAt = -Infinity;
    this.tellAfterMs = Infinity; // since toldAt; Infinity = nothing to tell
    this.ctxKey = '';
    this.poolsAt = null;
    this.habitats = new Map(); // looked up once: cell → where in it something lives, and its biome (core/wildlife/spawns.js homeIn)…
    this.spots = new Map(); // …place id → {lat, lng, spot}: where it goes (core/world/open-land.js openSpot)…
    this.sceneSpots = new Map(); // …a cell's key → where its scene is (core/places/scenes.js knownSpot)
  }

  get spawns() {
    return [...this.chunks.values()].flatMap((c) => c.spawns);
  }

  /** How many spawn points wait for map data. */
  get pending() {
    let n = 0;
    for (const c of this.chunks.values()) n += c.pending;
    return n;
  }

  /** Everything around you is there (animals that come and go later don't count). */
  get settled() {
    return !!this.lookedAt && !this.newMap && !this.looking && this.tellAfterMs > TELL_NEW_MS && ![...this.chunks.values()].some((c) => !c.made);
  }

  /** Tell 'spawns' once more at the next update. */
  tellAgain() {
    this.tellAfterMs = 0;
  }

  setCatalog(catalog) {
    this.catalog = catalog;
    this.ctxKey = '';
    for (const c of this.chunks.values()) c.made = false;
  }

  biomeAt = (lat, lng) => this.biomes.biomeAt(lat, lng);
  groundAt = (lat, lng) => this.biomes.groundAt(lat, lng);

  /** These places, each where it can stand. Left out: those that can't, and those the map data can't tell yet. */
  onOpenLand(places) {
    const out = [];
    for (const p of places) {
      const spot = this.#spotOf(p);
      if (spot) out.push({ ...p, ...spot });
    }
    return out;
  }

  /** Where a place can stand; null = nowhere, undefined = the map data can't tell yet. */
  #spotOf(p) {
    const known = this.spots.get(p.id);
    if (known?.lat === p.lat && known.lng === p.lng) return known.spot;
    const spot = openSpot(p, this.groundAt, this.openLand, this.openLand.ALWAYS_OPEN.includes(p.kind));
    if (spot !== undefined) this.spots.set(p.id, { lat: p.lat, lng: p.lng, spot });
    return spot;
  }

  scenesAround = (lat, lng, now) => generateScenes(this.#sceneRules(lat, lng, now)).scenes;
  #sceneRules = (lat, lng, timeMs) => ({ seed: this.seed, lat, lng, timeMs, biomeAt: this.biomeAt, rules: this.scenes, spots: this.sceneSpots });

  /** Where everything around you can stand: one look-up per step. */
  *#lookUp(lat, lng, radiusM, now) {
    if (this.spots.size + this.sceneSpots.size > MAX_REMEMBERED) {
      this.spots.clear();
      this.sceneSpots.clear();
    }
    for (const p of this.biomes.placesAround(lat, lng, radiusM)) yield this.#spotOf(p);
    const o = this.#sceneRules(lat, lng, now);
    for (const cell of sceneCells(o)) yield knownSpot(cell, o);
  }

  /**
   * For every frame: a small piece of whatever there is to do.
   * @param {object} ctx  from contextAt()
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
      if (this.newMap) for (const c of this.chunks.values()) if (c.pending) c.made = false; // perhaps it's in now
      this.newMap = false;
      this.placesAt = { lat, lng };
      this.looking = this.#lookUp(lat, lng, dataM, now);
    }
    if (this.looking) {
      while (!this.looking.next().done) if (performance.now() - t >= paceMs()) return;
      this.looking = null;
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
    const key = `${ctx.season}|${ctx.daylight}|${ctx.weather}`;
    if (key === this.ctxKey) return;
    this.ctxKey = key;
    this.poolsAt = spawnPools({ catalog: this.catalog, ctx, rules: this.rules, regions: this.regions, groups: this.groups });
  }

  /** New chunks wait their turn, those you left behind go. */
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
    for (const c of near.values()) if (c.d <= R && !this.chunks.has(c.key)) this.chunks.set(c.key, { ...c, spawns: [], pending: 0, until: Infinity, ctxKey: '', stops: '', made: false, old: false });
  }

  /** The stops around you, by the chunks they draw animals to. From the tiles, never from Overpass: everyone has to get the same spawns. */
  #findStops(lat, lng) {
    const { RADIUS_M, NEAR_STOP } = this.rules;
    this.stops.clear();
    for (const stop of this.onOpenLand(this.biomes.placesAround(lat, lng, RADIUS_M + KEEP_CHUNK_M + 3 * NEAR_STOP.RADIUS_M).filter((p) => this.stopKinds.has(p.kind)))) {
      for (const key of chunksOfStop(stop, this.rules)) this.stops.has(key) ? this.stops.get(key).push(stop) : this.stops.set(key, [stop]);
    }
    for (const c of this.chunks.values()) c.old = c.made && c.stops !== this.#stopsKey(c);
  }

  #stopsKey = (c) => (this.stops.get(c.key) || []).map((s) => s.id).sort().join();

  /** Make new chunks for as long as this frame has time for it, and now and then one again whose animals change. */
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
    const { seed, poolsAt, biomeAt, rules, skins, habitats } = this;
    Object.assign(c, chunkSpawns(c, { seed, timeMs: now, ctx, poolsAt, biomeAt, rules, skins, habitats, stops: this.stops.get(c.key) }));
    c.made = true;
    c.old = false;
    c.ctxKey = this.ctxKey;
    c.stops = this.#stopsKey(c);
  }

  #tell(afterMs) {
    this.tellAfterMs = Math.min(this.tellAfterMs, afterMs);
  }
}
