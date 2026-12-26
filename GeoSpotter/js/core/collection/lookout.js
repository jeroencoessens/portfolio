// The species you keep a look out for: a few at a time (CONFIG.LOOKOUT). You recognise them from any distance and they have a light of their own on the
// map (app/wildlife/lookout.js), and in a wild corner they come first (core/wildlife/corner.js). One you had never met is off the list once you've found
// it; one you had stays until you take it off, or until you look for something else. Event: 'changed'. Port 1:1.

import { Emitter } from '../base/events.js';

export class Lookout extends Emitter {
  /** @param {{most:number, store?: {load:Function, save:Function}}} o  most = CONFIG.LOOKOUT.MOST */
  constructor({ most, store }) {
    super();
    this.most = most;
    this.store = store;
    this.list = store?.load()?.list || []; // [{id, tries}], the oldest first. tries: the wild corners it could have come to, and didn't
  }

  get ids() {
    return this.list.map(({ id }) => id);
  }

  has(id) {
    return this.list.some((l) => l.id === id);
  }

  /** How often you waited for it in vain. */
  tries(id) {
    return this.list.find((l) => l.id === id)?.tries || 0;
  }

  /** Look out for it, or stop doing so. When the list is full the oldest one makes room. @returns {{on:boolean, instead?:string}} */
  toggle(id) {
    if (this.has(id)) {
      this.#set(this.list.filter((l) => l.id !== id));
      return { on: false };
    }
    const instead = this.list.length < this.most ? undefined : this.list[0].id;
    this.#set([...this.list.slice(instead ? 1 : 0), { id, tries: 0 }]);
    return { on: true, ...(instead && { instead }) };
  }

  /** You met it for the first time: is it what you were looking for? Then you're done looking. */
  found(id) {
    const looked = this.has(id);
    if (looked) this.toggle(id);
    return looked;
  }

  /** A wild corner opened that these could come to: who came, and who didn't. @param {Record<string, boolean>} came  by species id */
  tried(came) {
    this.#set(this.list.map(({ id, tries }) => ({ id, tries: came[id] === undefined ? tries : came[id] ? 0 : tries + 1 })));
  }

  reset() {
    this.#set([]);
  }

  #set(list) {
    this.list = list;
    this.store?.save({ list });
    this.emit('changed');
  }
}

/**
 * The nearest one of each species you look out for.
 * @param {string[]} ids  of species
 * @param {{species:string, d:number}[]} animals  what's around, d = metres from you
 * @returns {object[]} one of those for each species that's around, in the order of `ids`
 */
export const nearestOf = (ids, animals) =>
  ids.map((id) => animals.reduce((best, a) => (a.species === id && a.d < (best?.d ?? Infinity) ? a : best), undefined)).filter(Boolean);
