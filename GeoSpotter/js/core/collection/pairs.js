// Pairs: two species that belong together (data/wildlife/pairs.js). You find both, put them together in the collection, and then you read what's
// between them. Only a species you've met counts, as everywhere: a lost roll of film can only tell you its name. All that's saved is which ones you put
// together, so what you had met before there were pairs counts at once. Event: 'changed'. Port 1:1.

import { Emitter } from '../base/events.js';
import { canMeet } from './field-guide.js';

/** The pairs a species is in. */
export const pairsOf = (pairs, id) => pairs.filter(({ a, b }) => a === id || b === id);

/** The halves of a pair you have yet to find: ids. */
export const missingOf = ({ a, b }, collection) => [a, b].filter((id) => !collection.has(id));

export class Pairs extends Emitter {
  /** @param {{store?: {load:Function, save:Function}}} o */
  constructor({ store } = {}) {
    super();
    this.store = store;
    this.made = store?.load()?.made || {}; // pair id → when you put it together
  }

  /** How far you are with one: 'none', 'half' (you met one of the two), 'ready' (both: put them together) or 'made'. */
  stateOf(pair, collection) {
    return this.made[pair.id] ? 'made' : ['ready', 'half', 'none'][missingOf(pair, collection).length];
  }

  /** The ones you can put together now. */
  ready(pairs, collection) {
    return pairs.filter((pair) => this.stateOf(pair, collection) === 'ready');
  }

  /** Put the two together. False when you haven't met both, or did it before. */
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

/** What putting a pair together is worth: by the rarest of the two. rules: CONFIG.PAIRS */
export const pairXp = ({ a, b }, byId, rules) => rules.XP[Math.max(byId.get(a).rarity, byId.get(b).rarity)];

/**
 * The pairs as the collection lists them: what you can do something about first.
 * @param {object[]} pairs  data/wildlife/pairs.js
 * @param {{saved:Pairs, collection:import('./collection.js').Collection, byId:Map<string, object>, regions:object[], groups:object}} o
 *   byId: the species, none while they're loading; regions: where you are (core/world/regions.js regionsAt)
 * @returns {{ready:object[], half:object[], made:object[], here:object[], far:object[], elsewhere:number, done:number, total:number}}
 *   half: the other half lives here too, the common ones first; here: neither found yet, and both live here; far: you have one, and the other lives
 *   somewhere else; elsewhere: how many you have nothing of and can't find here; done, total: of the pairs that live here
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
  for (const part of [list.half, list.here]) part.sort((p, q) => rarity(p) - rarity(q)); // (as many: in the order of the data)
  list.made.sort((p, q) => saved.made[q.id] - saved.made[p.id]);
  return list;
}
