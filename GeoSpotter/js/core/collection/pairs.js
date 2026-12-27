// Pairs: two species that belong together (data/wildlife/pairs.js). When you've met both (seen on a roll doesn't count) you put them together.
// Event: 'changed'.

import { Emitter } from '../base/events.js';
import { canMeet } from './field-guide.js';

export const pairsOf = (pairs, id) => pairs.filter(({ a, b }) => a === id || b === id);

/** The ids of the halves you haven't met. */
export const missingOf = ({ a, b }, collection) => [a, b].filter((id) => !collection.has(id));

export class Pairs extends Emitter {
  constructor({ store } = {}) {
    super();
    this.store = store;
    this.made = store?.load()?.made || {}; // pair id → when you put it together
  }

  /** 'none' | 'half' (you met one of the two) | 'ready' (both) | 'made' (you put them together). */
  stateOf(pair, collection) {
    return this.made[pair.id] ? 'made' : ['ready', 'half', 'none'][missingOf(pair, collection).length];
  }

  ready(pairs, collection) {
    return pairs.filter((pair) => this.stateOf(pair, collection) === 'ready');
  }

  /** Put the two together. false: you haven't met both, or did it before. */
  make(pair, collection, now = Date.now()) {
    if (this.stateOf(pair, collection) !== 'ready') return false;
    this.made[pair.id] = now;
    this.#changed();
    return true;
  }

  reset() {
    this.made = {};
    this.#changed();
  }

  #changed() {
    this.store?.save({ made: this.made });
    this.emit('changed');
  }
}

/** By the rarest of the two. rules: CONFIG.PAIRS */
export const pairXp = ({ a, b }, byId, rules) => rules.XP[Math.max(byId.get(a).rarity, byId.get(b).rarity)];

/**
 * The pairs, by what you can do about them.
 * @param {object[]} pairs  data/wildlife/pairs.js
 * @param {object} o  saved: Pairs; byId: a Map of the species, empty while they load; regions: where you are (core/world/regions.js regionsAt)
 * @returns {{ready:object[], half:object[], made:object[], here:object[], far:object[], elsewhere:number, done:number, total:number}}
 *   half: you met one, and the other can be met here; far: …and the other can't; here: you met neither, and both can be met here;
 *   elsewhere: how many others there are; done, total: of the pairs that can be met here
 */
export function pairList(pairs, { saved, collection, byId, regions, groups }) {
  const near = (id) => canMeet(byId.get(id), regions, groups);
  const list = { ready: [], half: [], made: [], here: [], far: [], elsewhere: 0, done: 0, total: 0 };
  for (const pair of byId.size ? pairs : []) {
    const state = saved.stateOf(pair, collection);
    const local = near(pair.a) && near(pair.b);
    if (local) list.total++;
    if (local && state === 'made') list.done++;
    if (state === 'ready' || state === 'made') list[state].push(pair);
    else if (state === 'half') list[missingOf(pair, collection).every(near) ? 'half' : 'far'].push(pair);
    else if (local) list.here.push(pair);
    else list.elsewhere++;
  }
  const rarity = (pair) => missingOf(pair, collection).reduce((sum, id) => sum + byId.get(id).rarity, 0);
  for (const part of [list.half, list.here]) part.sort((p, q) => rarity(p) - rarity(q)); // stable: equals stay in the order of the data
  list.made.sort((p, q) => saved.made[q.id] - saved.made[p.id]);
  return list;
}
