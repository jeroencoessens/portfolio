// What you carry: how many of each of CONFIG.ITEMS, up to its `max`. Event: 'changed'.

import { Emitter } from '../base/events.js';

export class Inventory extends Emitter {
  /** items: CONFIG.ITEMS */
  constructor({ items, store }) {
    super();
    this.defs = items;
    this.store = store;
    const saved = store?.load();
    this.counts = {};
    for (const [id, def] of Object.entries(items)) this.counts[id] = saved?.counts?.[id] ?? def.start;
    this.films = Object.keys(items).filter((id) => items[id].film); // in the order of ITEMS: plain first
  }

  count(id) {
    return this.counts[id] || 0;
  }

  get filmTotal() {
    return this.films.reduce((n, id) => n + this.count(id), 0);
  }

  /** How many more fit. A gift can go over the max, hence the 0. */
  room(id) {
    return Math.max(0, this.defs[id].max - this.count(id));
  }

  /** Add as many as fit; a gift always does. Returns what was added: {film: 3}. */
  add(items, gift = false) {
    const added = {};
    for (const [id, n] of Object.entries(items)) {
      const k = gift ? n : Math.min(n, this.room(id));
      if (k > 0) {
        this.counts[id] += k;
        added[id] = k;
      }
    }
    if (Object.keys(added).length) this.#changed();
    return added;
  }

  /** false: there aren't that many. */
  use(id, n = 1) {
    if (this.count(id) < n) return false;
    this.counts[id] -= n;
    this.#changed();
    return true;
  }

  reset() {
    for (const [id, def] of Object.entries(this.defs)) this.counts[id] = def.start;
    this.#changed();
  }

  #changed() {
    this.store?.save({ counts: this.counts });
    this.emit('changed');
  }
}

/** What waits in your bag for you to do, by its page: rolls to open and pairs to put together, and animals that can go home. */
export const waitingIn = ({ inventory, pairs, collection, care }, PAIRS) => ({ collection: inventory.count('roll') + pairs.ready(PAIRS, collection).length, care: care.readyCount });

/** What a player at `level` gets of these: an item they can't use yet (`minLevel`) becomes the one `below` it. items: CONFIG.ITEMS */
export function usableAt(level, counts, items) {
  const out = {};
  for (const [id, n] of Object.entries(counts)) {
    const { minLevel = 0, below } = items[id];
    const key = minLevel > level ? below : id;
    out[key] = (out[key] || 0) + n;
  }
  return out;
}

/** {film: [2, 4]}: 2 to 4 of it, both included. rand is asked once for each item, in the order of the table. */
export function rollDrops(table = {}, rand = Math.random) {
  const out = {};
  for (const [id, [min, max]] of Object.entries(table)) {
    const n = min + Math.floor(rand() * (max - min + 1));
    if (n > 0) out[id] = n;
  }
  return out;
}
