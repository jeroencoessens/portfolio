// Points and per-place progress. Engine-agnostic like game-state.js.
//
// Rules (driven by CONFIG.POI_KINDS[kind].alignment):
//   'good'    – walking into range earns `points`, again after VISIT_COOLDOWN_MS.
//   'bad'     – in range, the player performs the kind's `action` ("Liberate",
//               "Bear witness") once for `points`; the place then stays liberated.
//   'neutral' – no points.
//
// Persistence goes through a tiny adapter ({load(), save(data)}), so the same class
// works with localStorage here and PlayerPrefs / a save file in Unity or Godot.
//
// Events:
//   'reward'  {poi, points, total, kind: 'visit' | 'action', label}
//   'changed' {poi}            the place's state changed (e.g. visit cooled down)
//   'total'   {total}

import { Emitter } from './events.js';

export class Progress extends Emitter {
  constructor({ kinds, cooldownMs, store }) {
    super();
    this.kinds = kinds;
    this.cooldownMs = cooldownMs;
    this.store = store;
    const saved = store?.load() || {};
    this.data = {
      points: saved.points || 0,
      visits: saved.visits || {}, // poi id -> last visit time (ms)
      done: saved.done || {}, // poi id -> time the action was performed
      stats: { visited: 0, acted: 0, ...(saved.stats || {}) },
    };
  }

  get total() {
    return this.data.points;
  }

  kindOf(poi) {
    return this.kinds[poi.kind] || {};
  }

  /**
   * 'neutral' | 'ready' (good, can be visited) | 'cooldown' (good, recently visited)
   * | 'open' (bad, action available) | 'done' (bad, action performed)
   */
  stateOf(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (k.alignment === 'good') {
      const last = this.data.visits[poi.id];
      return last !== undefined && now - last < this.cooldownMs ? 'cooldown' : 'ready';
    }
    if (k.alignment === 'bad') return this.data.done[poi.id] ? 'done' : 'open';
    return 'neutral';
  }

  /** True when the place should look "used up" (visited recently / liberated). */
  isSpent(poi, now = Date.now()) {
    const s = this.stateOf(poi, now);
    return s === 'cooldown' || s === 'done';
  }

  /** Milliseconds until a 'good' place pays out again (0 if ready). */
  cooldownLeft(poi, now = Date.now()) {
    const last = this.data.visits[poi.id];
    return last !== undefined ? Math.max(0, this.cooldownMs - (now - last)) : 0;
  }

  canAct(poi) {
    return this.stateOf(poi) === 'open';
  }

  /** Call when the player comes within range of a POI. */
  onEnter(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (k.alignment !== 'good' || this.stateOf(poi, now) !== 'ready') return;
    this.data.visits[poi.id] = now;
    this.data.stats.visited++;
    this.#award(poi, k.points || 0, 'visit', `${k.label || 'Place'} visited`, now);
  }

  /** Perform a 'bad' place's action. The caller checks the player is in range. */
  act(poi, now = Date.now()) {
    const k = this.kindOf(poi);
    if (this.stateOf(poi, now) !== 'open') return false;
    this.data.done[poi.id] = now;
    this.data.stats.acted++;
    this.#award(poi, k.points || 0, 'action', k.action === 'Liberate' ? 'Liberated' : `${k.action || 'Done'}`, now);
    return true;
  }

  /** Points from somewhere else (e.g. observing wildlife). kind 'discovery' skips the reward popup. */
  grant(poi, points, label, now = Date.now()) {
    this.#award(poi, points, 'discovery', label, now);
  }

  reset() {
    this.data = { points: 0, visits: {}, done: {}, stats: { visited: 0, acted: 0 } };
    this.#save();
    this.emit('total', { total: 0 });
  }

  #award(poi, points, kind, label, now) {
    this.data.points += points;
    this.#save(now);
    this.emit('reward', { poi, points, total: this.data.points, kind, label });
    this.emit('changed', { poi });
    this.emit('total', { total: this.data.points });
  }

  #save(now = Date.now()) {
    // Keep the save small: forget visits whose cooldown ended long ago.
    const cutoff = now - this.cooldownMs * 4;
    for (const [id, t] of Object.entries(this.data.visits)) if (t < cutoff) delete this.data.visits[id];
    this.store?.save(this.data);
  }
}
