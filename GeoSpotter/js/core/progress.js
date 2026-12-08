// XP, levels and per-place progress. Engine-agnostic like game-state.js.
//
// Rules (driven by CONFIG.POI_KINDS[kind]):
//   stop: true   – a Pokéstop-style place: in range, the player taps Visit for XP + items,
//                  then it shows as "visited" and fades back to ready over VISIT_COOLDOWN_MS.
//   alignment 'bad' – the player performs the kind's `action` ("Liberate", "Bear witness")
//                  once for XP; the place then stays liberated.
//   anything else – no XP.
//   cleared      – a nature stop whose nearby wildlife was all observed while it was visited
//                  (app/clearing.js decides; this class just remembers when).
//
// XP used to be called "points": the save keeps the old `points` field, so progress carries over.
// Persistence goes through a {load(), save(data)} adapter (localStorage here, PlayerPrefs in Unity).
//
// Events:
//   'reward'  {poi, xp, total, kind: 'visit' | 'action' | 'discovery' | 'clear' | 'release', label}  (poi is null for
//             rewards that don't come from a place, like releasing a recovered animal)
//   'level'   {level}        reached a new level
//   'changed' {poi}
//   'total'   {total, level, progress}

import { Emitter } from './events.js';

/** Total XP needed to reach a level: L2 = 200, L3 = 600, L4 = 1200, L5 = 2000… */
export const xpForLevel = (level) => 100 * level * (level - 1);

export function levelFor(xp) {
  let L = 1;
  while (xp >= xpForLevel(L + 1)) L++;
  return L;
}

/** 0..1 progress from the current level to the next. */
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
    const saved = store?.load() || {};
    this.data = {
      points: saved.points || 0, // = XP
      visits: saved.visits || {}, // poi id -> last visit time (ms)
      done: saved.done || {}, // poi id -> time the action was performed
      cleared: saved.cleared || {}, // stop id -> time its area was cleared
      clearedAs: saved.clearedAs || {}, // stop id -> {biome, realm, season, daylight} then (its roamers stay the same)
      stats: { visited: 0, acted: 0, observed: 0, cleared: 0, released: 0, ...(saved.stats || {}) },
    };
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

  /**
   * 'neutral' | 'ready' (stop, can be visited) | 'cooldown' (stop, visited recently)
   * | 'open' (bad, action available) | 'done' (bad, action performed)
   */
  stateOf(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (k.alignment === 'bad') return this.data.done[poi.id] ? 'done' : 'open';
    if (k.stop) {
      const last = this.data.visits[poi.id];
      return last !== undefined && now - last < this.cooldownMs ? 'cooldown' : 'ready';
    }
    return 'neutral';
  }

  /** True when the place should look used up (liberated). Stops use visitedFraction instead. */
  isSpent(poi, now = Date.now()) {
    return this.stateOf(poi, now) === 'done';
  }

  /** 1 right after a visit, falling to 0 when the stop is ready again (drives the colour fade). */
  visitedFraction(poi, now = Date.now()) {
    if (!this.isStop(poi)) return 0;
    const last = this.data.visits[poi.id];
    if (last === undefined) return 0;
    return Math.max(0, 1 - (now - last) / this.cooldownMs);
  }

  /** Milliseconds until a stop can be visited again (0 if ready). */
  cooldownLeft(poi, now = Date.now()) {
    const last = this.data.visits[poi.id];
    return last !== undefined ? Math.max(0, this.cooldownMs - (now - last)) : 0;
  }

  canAct(poi) {
    const s = this.stateOf(poi);
    return s === 'open' || s === 'ready';
  }

  /** Visit a ready stop. Returns the XP earned, or 0 if it isn't ready. The caller checks range. */
  visit(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (!k.stop || this.stateOf(poi, now) !== 'ready') return 0;
    this.data.visits[poi.id] = now;
    this.data.stats.visited++;
    this.#award(poi, k.xp || 0, 'visit', `${k.label || 'Place'} visited`, now);
    return k.xp || 0;
  }

  /** Perform a 'bad' place's action. The caller checks the player is in range. */
  act(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (this.stateOf(poi, now) !== 'open') return 0;
    this.data.done[poi.id] = now;
    this.data.stats.acted++;
    this.#award(poi, k.xp || 0, 'action', k.act?.past || k.action || 'Done', now);
    return k.xp || 0;
  }

  /** When this place was last visited (ms), or undefined. */
  visitedAt(id) {
    return this.data.visits[id];
  }

  /** A stop's last clear: {at, as} (as = biome and context then, null in old saves), or null. */
  clearOf(id) {
    const at = this.data.cleared[id];
    return at === undefined ? null : { at, as: this.data.clearedAs[id] || null };
  }

  /** Every remembered clear: [stopId, {at, as}][]. */
  clears() {
    return Object.keys(this.data.cleared).map((id) => [id, this.clearOf(id)]);
  }

  /** Counters for the profile: visited, acted, observed, cleared, released. */
  get stats() {
    return this.data.stats;
  }

  /** How many stops are cooling down after a visit right now. */
  coolingDownCount(now = Date.now()) {
    return Object.values(this.data.visits).filter((t) => now - t < this.cooldownMs).length;
  }

  /** How many places you liberated or bore witness at. */
  get actedCount() {
    return Object.keys(this.data.done).length;
  }

  /** How many areas were cleared recently (clears are kept for a day). */
  get recentClearCount() {
    return Object.keys(this.data.cleared).length;
  }

  /** XP from somewhere else: observing wildlife ('discovery'), clearing an area ('clear'), releasing ('release'; poi null). */
  grant(poi, xp, label, kind = 'discovery', now = Date.now()) {
    if (kind === 'discovery') this.data.stats.observed++;
    if (kind === 'release') this.data.stats.released++;
    this.#award(poi, xp, kind, label, now);
  }

  /**
   * Remember that a stop's area was cleared (roaming animals appear there for a while), and the
   * biome and context then, so its roamers don't change species when dusk falls or a tile reloads.
   * @param {{biome:string, realm:string, season:string, daylight:string}|null} as
   */
  markCleared(stopId, as = null, now = Date.now()) {
    this.data.cleared[stopId] = now;
    if (as) this.data.clearedAs[stopId] = as;
    this.data.stats.cleared++;
    this.#save(now);
  }

  reset() {
    this.data = { points: 0, visits: {}, done: {}, cleared: {}, clearedAs: {}, stats: { visited: 0, acted: 0, observed: 0, cleared: 0, released: 0 } };
    this.#save();
    this.emit('total', this.#totals());
  }

  #totals() {
    const xp = this.data.points;
    return { total: xp, level: levelFor(xp), progress: levelProgress(xp) };
  }

  #award(poi, xp, kind, label, now) {
    const before = this.level;
    this.data.points += xp;
    this.#save(now);
    this.emit('reward', { poi, xp, total: this.data.points, kind, label });
    this.emit('changed', { poi });
    this.emit('total', this.#totals());
    const after = this.level;
    for (let level = before + 1; level <= after; level++) this.emit('level', { level }); // one per level crossed
  }

  #save(now = Date.now()) {
    // Keep the save small: forget visits and clears whose effect ended long ago.
    const cutoff = now - this.cooldownMs * 4;
    for (const [id, t] of Object.entries(this.data.visits)) if (t < cutoff) delete this.data.visits[id];
    for (const [id, t] of Object.entries(this.data.cleared)) if (t < now - 24 * 3600 * 1000) delete this.data.cleared[id];
    for (const id of Object.keys(this.data.clearedAs)) if (!(id in this.data.cleared)) delete this.data.clearedAs[id];
    this.store?.save(this.data);
  }
}
