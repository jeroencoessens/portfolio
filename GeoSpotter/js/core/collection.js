// The field guide: which species you've observed, where and when, and how far you've
// walked through each biome. Engine-agnostic like progress.js; persistence goes through
// a {load, save} adapter.
//
// Events: 'observed' {entry, record, first}, 'changed'

import { Emitter } from './events.js';

const KEEP_INSTANCES_MS = 2 * 24 * 3600 * 1000; // forget collected spawn instances after 2 days

export class Collection extends Emitter {
  constructor({ store }) {
    super();
    this.store = store;
    const saved = store?.load() || {};
    this.data = {
      species: saved.species || {}, // id → {count, firstAt, firstBiome, firstSeason, firstRealm, lastAt}
      instances: saved.instances || {}, // spawn instance id → time collected (that encounter is gone for you)
      walked: saved.walked || {}, // biome → metres walked inside it
    };
  }

  has(speciesId) {
    return !!this.data.species[speciesId];
  }

  countOf(speciesId) {
    return this.data.species[speciesId]?.count || 0;
  }

  isCollected(instanceId) {
    return this.data.instances[instanceId] !== undefined;
  }

  get speciesCount() {
    return Object.keys(this.data.species).length;
  }

  /**
   * Record an observation of a spawn.
   * @param {object} entry  catalogue entry
   * @param {{instance:string, biome:string}} spawn
   * @param {{season:string, realm:string}} ctx
   */
  observe(entry, spawn, ctx, now = Date.now()) {
    if (this.isCollected(spawn.instance)) return null;
    this.data.instances[spawn.instance] = now;
    const prev = this.data.species[entry.id];
    const record = prev
      ? { ...prev, count: prev.count + 1, lastAt: now }
      : { count: 1, firstAt: now, firstBiome: spawn.biome, firstSeason: ctx.season, firstRealm: ctx.realm, lastAt: now };
    this.data.species[entry.id] = record;
    this.#save(now);
    this.emit('observed', { entry, record, first: !prev });
    this.emit('changed', {});
    return record;
  }

  /** Add walked distance to a biome (call with small steps; saved now and then). */
  addWalk(biome, metres) {
    if (!biome || !(metres > 0)) return;
    this.data.walked[biome] = (this.data.walked[biome] || 0) + metres;
    this.dirty = true;
  }

  flush() {
    if (this.dirty) this.#save();
  }

  reset() {
    this.data = { species: {}, instances: {}, walked: {} };
    this.#save();
    this.emit('changed', {});
  }

  #save(now = Date.now()) {
    for (const [id, t] of Object.entries(this.data.instances)) if (now - t > KEEP_INSTANCES_MS) delete this.data.instances[id];
    this.dirty = false;
    this.store?.save(this.data);
  }
}
