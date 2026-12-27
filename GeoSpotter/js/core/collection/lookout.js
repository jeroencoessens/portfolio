// The species you keep a look out for, a few at a time. Event: 'changed'.

import { Emitter } from '../base/events.js';

export class Lookout extends Emitter {
  /** most: CONFIG.LOOKOUT.MOST */
  constructor({ most, store }) {
    super();
    this.most = most;
    this.store = store;
    this.list = store?.load()?.list || []; // [{id, tries}], the oldest first. tries: how many wild corners it stayed away from
  }

  get ids() {
    return this.list.map(({ id }) => id);
  }

  has(id) {
    return this.list.some((l) => l.id === id);
  }

  tries(id) {
    return this.list.find((l) => l.id === id)?.tries || 0;
  }

  /** When the list is full the oldest makes room: `instead` is its id. @returns {{on:boolean, instead?:string}} */
  toggle(id) {
    if (this.has(id)) {
      this.#set(this.list.filter((l) => l.id !== id));
      return { on: false };
    }
    const instead = this.list.length < this.most ? undefined : this.list[0].id;
    this.#set([...this.list.slice(instead ? 1 : 0), { id, tries: 0 }]);
    return { on: true, ...(instead && { instead }) };
  }

  /** You met it for the first time: it's off the list. Returns whether it was on it. */
  found(id) {
    const looked = this.has(id);
    if (looked) this.toggle(id);
    return looked;
  }

  /** A wild corner opened. came: species id → does it come; who isn't in there couldn't, and keeps its tries. */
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

/** The nearest of each of these species, in the order of `ids`, without those that aren't around. animals: {species, d: metres from you}[] */
export const nearestOf = (ids, animals) =>
  ids.map((id) => animals.reduce((best, a) => (a.species === id && a.d < (best?.d ?? Infinity) ? a : best), undefined)).filter(Boolean);
