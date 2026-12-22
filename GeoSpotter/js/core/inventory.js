// The bag: counts of resource items (film, berries, seed packets…), each with a cap.
// Engine-agnostic; persistence goes through a {load, save} adapter.
//
// Items are defined in CONFIG.ITEMS: {id: {label, start, max, …}}.
// Events: 'changed' {items}

import { Emitter } from './events.js';

export class Inventory extends Emitter {
  /** @param {{items: object, store?: {load:Function, save:Function}}} o  items = CONFIG.ITEMS */
  constructor({ items, store }) {
    super();
    this.defs = items;
    this.store = store;
    const saved = store?.load();
    this.counts = {};
    for (const [id, def] of Object.entries(items)) this.counts[id] = saved?.counts?.[id] ?? def.start ?? 0;
    /** The kinds of film, plain first. */
    this.films = Object.keys(items).filter((id) => items[id].film);
  }

  count(id) {
    return this.counts[id] || 0;
  }

  /** Film of every kind together. */
  get filmTotal() {
    return this.films.reduce((n, id) => n + this.count(id), 0);
  }

  /** Space left for an item (0 when the bag is full of it). */
  room(id) {
    return Math.max(0, (this.defs[id]?.max ?? Infinity) - this.count(id));
  }

  /**
   * Add items, respecting the caps. Returns what was actually added, e.g. {film: 3}.
   * @param {Record<string, number>} items
   */
  add(items) {
    const added = {};
    for (const [id, n] of Object.entries(items)) {
      if (!this.defs[id] || !(n > 0)) continue;
      const k = Math.min(n, this.room(id));
      if (k > 0) {
        this.counts[id] += k;
        added[id] = k;
      }
    }
    if (Object.keys(added).length) this.#changed();
    return added;
  }

  /** Use one (or n) of an item. Returns false if there aren't enough. */
  use(id, n = 1) {
    if (this.count(id) < n) return false;
    this.counts[id] -= n;
    this.#changed();
    return true;
  }

  reset() {
    for (const [id, def] of Object.entries(this.defs)) this.counts[id] = def.start ?? 0;
    this.#changed();
  }

  #changed() {
    this.store?.save({ counts: this.counts });
    this.emit('changed', { items: { ...this.counts } });
  }
}

/**
 * Roll a drop table for a player at `level`: an item above their level (better film, `minLevel`)
 * becomes its `below` item (plain film) instead.
 * @param {object} items  CONFIG.ITEMS
 */
export function dropsAtLevel(table, level, items, rand = Math.random) {
  const out = {};
  for (const [id, n] of Object.entries(rollDrops(table, rand))) {
    const key = (items[id]?.minLevel || 0) > level ? items[id].below || id : id;
    out[key] = (out[key] || 0) + n;
  }
  return out;
}

/** Roll a drop table like {film: [2, 4], berry: [0, 2]} into counts. `rand` = () => [0, 1). */
export function rollDrops(table = {}, rand = Math.random) {
  const out = {};
  for (const [id, [min, max]] of Object.entries(table)) {
    const n = min + Math.floor(rand() * (max - min + 1));
    if (n > 0) out[id] = n;
  }
  return out;
}
