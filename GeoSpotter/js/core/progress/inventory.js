// What you carry: how many of each of CONFIG.ITEMS, up to its `max`, and what the shop gives you for pollen. Event: 'changed'.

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

  /** Add as many as fit, and pollen for the rest (`spare`); a gift always fits. Returns what was added: {film: 3, pollen: 20}. */
  add(items, gift = false) {
    const added = {};
    const put = (id, n) => {
      if (n <= 0) return;
      this.counts[id] += n;
      added[id] = (added[id] || 0) + n;
    };
    for (const [id, n] of Object.entries(items)) {
      const fits = gift ? n : Math.min(n, this.room(id));
      put(id, fits);
      put('pollen', (n - fits) * (this.defs[id].spare || 0));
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

  /**
   * What the shop asks for it: {count, pollen, not}; null: it's not for sale. level: yours, for what has a `minLevel`
   *   not: what keeps you from it: 'level', 'room' (for all of them) or 'pollen'; null: nothing
   */
  offer(id, level = 1) {
    const { price, minLevel = 0 } = this.defs[id];
    if (!price) return null;
    const not = minLevel > level ? 'level' : this.room(id) < price.count ? 'room' : this.count('pollen') < price.pollen ? 'pollen' : null;
    return { ...price, not };
  }

  /** false: you can't. */
  buy(id, level) {
    const offer = this.offer(id, level);
    if (!offer || offer.not) return false;
    this.counts.pollen -= offer.pollen;
    this.counts[id] += offer.count;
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
