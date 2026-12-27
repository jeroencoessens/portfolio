// XP and levels, when you were at each place, and what's counted for your profile.
// Events: 'reward' {poi, xp} (poi: null when it isn't from a place), 'changed' (the XP did), 'level' {level} (one for each level crossed)

import { Emitter } from '../base/events.js';
import { isScene } from '../places/scenes.js';

const DAY_MS = 24 * 3600 * 1000;
const KEEP_VISITS = 4; // × the cooldown: a visit is forgotten after that

const blank = () => ({
  points: 0, // XP: never rename it, or a phone that still has an older file reads 0
  visits: {}, // stop id → when you were there last (ms)
  done: {}, // place id → when you freed it
  cleared: {}, // stop id → {at, as}, see markCleared
  corner: null, // see `corner`
  stats: { visited: 0, acted: 0, observed: 0, released: 0, corners: 0, drawn: 0, bestCircle: 0, scented: 0 }, // how often; bestCircle: in percents
});

/** The XP you need in all to reach a level. */
export const xpForLevel = (level) => 100 * level * (level - 1);

export function levelFor(xp) {
  let L = 1;
  while (xp >= xpForLevel(L + 1)) L++;
  return L;
}

/** What reaching a level gives. gifts: CONFIG.LEVEL_GIFTS */
export function levelGift(level, gifts) {
  const out = {};
  for (const [every, items] of Object.entries(gifts)) {
    if (level % every) continue;
    for (const [id, n] of Object.entries(items)) out[id] = (out[id] || 0) + n;
  }
  return out;
}

/** How far you are to the next level, 0…1. */
export function levelProgress(xp) {
  const L = levelFor(xp);
  const a = xpForLevel(L);
  return (xp - a) / (xpForLevel(L + 1) - a);
}

export class Progress extends Emitter {
  constructor({ kinds, cooldownMs, store }) {
    super();
    this.kinds = kinds;
    this.cooldownMs = cooldownMs;
    this.store = store;
    const saved = store?.load();
    this.data = { ...blank(), ...saved, stats: { ...blank().stats, ...saved?.stats } };
  }

  get total() {
    return this.data.points;
  }

  get level() {
    return levelFor(this.data.points);
  }

  kindOf(poi) {
    return this.kinds[poi.kind] || {};
  }

  isStop(poi) {
    return !!this.kindOf(poi).stop;
  }

  /** A stop: 'ready' | 'cooldown' (you were there just now). A bad place: 'open' | 'done' (you freed it). Any other: 'neutral'. */
  stateOf(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (k.alignment === 'bad') return this.data.done[poi.id] ? 'done' : 'open';
    if (k.stop) {
      const last = this.data.visits[poi.id];
      return last !== undefined && now - last < this.cooldownMs ? 'cooldown' : 'ready';
    }
    return 'neutral';
  }

  isSpent(poi, now = Date.now()) {
    return this.stateOf(poi, now) === 'done';
  }

  /** From 1 right after a visit to 0 when the stop is ready again. */
  visitedFraction(poi, now = Date.now()) {
    if (!this.isStop(poi)) return 0;
    const last = this.data.visits[poi.id];
    if (last === undefined) return 0;
    return Math.max(0, 1 - (now - last) / this.cooldownMs);
  }

  minutesLeft(poi, now = Date.now()) {
    const last = this.data.visits[poi.id];
    return last !== undefined ? Math.ceil(Math.max(0, this.cooldownMs - (now - last)) / 60000) : 0;
  }

  canAct(poi, now = Date.now()) {
    const s = this.stateOf(poi, now);
    return s === 'open' || s === 'ready';
  }

  /** Visit a stop. Returns the XP; 0: it isn't ready. Whether it's in reach is for the caller, also in act(). */
  visit(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (!k.stop || this.stateOf(poi, now) !== 'ready') return 0;
    this.data.visits[poi.id] = now;
    this.data.stats.visited++;
    this.#award(poi, k.xp, now);
    return k.xp;
  }

  /** Free a bad place. Returns the XP; 0: it isn't open. */
  act(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (this.stateOf(poi, now) !== 'open') return 0;
    this.data.done[poi.id] = now;
    this.data.stats.acted++;
    this.#award(poi, k.xp, now);
    return k.xp;
  }

  visitedAt(id) {
    return this.data.visits[id];
  }

  get cleared() {
    return this.data.cleared;
  }

  /**
   * The last wild corner you let grow, also when it's over: {id, at, lat, lng, as, comes}, or null.
   * as: as in markCleared, and its `grounds`; comes: species id → does it come (whoComes in core/wildlife/corner.js)
   */
  get corner() {
    return this.data.corner;
  }

  get stats() {
    return this.data.stats;
  }

  scented(now = Date.now()) {
    this.data.stats.scented++;
    this.#save(now);
  }

  /** A photo with a circle. round: its grade, in percents */
  drew(round, now = Date.now()) {
    const { stats } = this.data;
    stats.drawn++;
    stats.bestCircle = Math.max(stats.bestCircle, round);
    this.#save(now);
  }

  /** XP for anything but visit() and act(). what: 'observed' | 'cleared' | 'rescued' | 'released' | 'paired' */
  grant(poi, xp, what, now = Date.now()) {
    if (what === 'observed' || what === 'released') this.data.stats[what]++;
    this.#award(poi, xp, now);
  }

  /** as: {biome, season, daylight} of that moment: it decides who roams there, also after dusk. */
  markCleared(stopId, as, now = Date.now()) {
    this.data.cleared[stopId] = { at: now, as };
    this.#save(now);
  }

  /** corner: {lat, lng, as, comes}, see `corner` */
  growCorner(corner, now = Date.now()) {
    this.data.corner = { id: `corner:${now}`, at: now, ...corner };
    this.data.stats.corners++;
    this.#save(now);
  }

  reset(now = Date.now()) {
    this.data = blank();
    this.#save(now);
    this.emit('changed');
  }

  #award(poi, xp, now) {
    const before = this.level;
    this.data.points += xp;
    this.#save(now);
    this.emit('reward', { poi, xp });
    this.emit('changed');
    for (let level = before + 1; level <= this.level; level++) this.emit('level', { level });
  }

  #save(now) {
    // Forget what's long over. A real place you freed stays free.
    const cutoff = now - this.cooldownMs * KEEP_VISITS;
    for (const [id, t] of Object.entries(this.data.visits)) if (t < cutoff) delete this.data.visits[id];
    for (const [id, { at }] of Object.entries(this.data.cleared)) if (at < now - DAY_MS) delete this.data.cleared[id];
    for (const [id, t] of Object.entries(this.data.done)) if (isScene(id) && t < now - DAY_MS) delete this.data.done[id];
    this.store?.save(this.data);
  }
}
