// The field guide: which species you've observed, where and when, which colour skins and
// shinies you've met (core/skins.js), and which ones you photographed with your buddy or
// released after rescuing them. Engine-agnostic like progress.js; persistence goes through a
// {load, save} adapter.
//
// Events: 'observed' {entry, record, first}, 'changed'

import { Emitter } from './events.js';

const KEEP_INSTANCES_MS = 2 * 24 * 3600 * 1000; // forget collected spawn instances after 2 days
const TIER_SCORE = { clear: 1, sharp: 2, perfect: 3 };

/** How good a photo is: the tier (1–3) plus one per bonus (moment, close-up, good light): 1–6. */
export const shotScore = (shot) => (TIER_SCORE[shot.tier] || 0) + (shot.bonuses?.length || 0);

export class Collection extends Emitter {
  constructor({ store }) {
    super();
    this.store = store;
    const saved = store?.load() || {};
    this.data = {
      // id → {count, firstAt, firstBiome, firstSeason, firstRealm, lastAt, best?: {tier, bonuses, score}, withBuddy?, released?}
      species: saved.species || {},
      instances: saved.instances || {}, // spawn instance id → time collected (that encounter is gone for you)
    };
    // Looks (build 13), only present once something was recorded (older saves stay as they are):
    //   skins: species id → skin ids in first-seen order;  shiny: species id → time of the first shiny
    if (saved.skins) this.data.skins = saved.skins;
    if (saved.shiny) this.data.shiny = saved.shiny;
    // Distance per biome used to be saved here; core/movement.js owns it now (read once to migrate).
    this.legacyWalked = saved.walked || null;
  }

  has(speciesId) {
    return !!this.data.species[speciesId];
  }

  /** A species' record ({count, firstAt, best, …}), or null. */
  record(speciesId) {
    return this.data.species[speciesId] || null;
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

  /** The skin ids you've met for a species, in first-seen order. */
  skinsOf(speciesId) {
    return this.data.skins?.[speciesId] || [];
  }

  /** When you first met a shiny of this species, or null. */
  shinyOf(speciesId) {
    return this.data.shiny?.[speciesId] ?? null;
  }

  /**
   * Record an observation of a spawn.
   * @param {object} entry  catalogue entry
   * @param {{instance:string, biome:string, skin?:string, shiny?:boolean}} spawn
   *   skin: the encounter's seeded skin id; shiny: this player's shiny roll. Both recorded when given.
   * @param {{season:string, realm:string}} ctx
   * @param {{tier:string, bonuses:string[]}|null} shot  the photo; the best one per species is kept
   */
  observe(entry, spawn, ctx, shot = null, now = Date.now()) {
    if (this.isCollected(spawn.instance)) return null;
    this.data.instances[spawn.instance] = now;
    const prev = this.data.species[entry.id];
    const record = prev
      ? { ...prev, count: prev.count + 1, lastAt: now }
      : { count: 1, firstAt: now, firstBiome: spawn.biome, firstSeason: ctx.season, firstRealm: ctx.realm, lastAt: now };
    const score = shot ? shotScore(shot) : 0;
    if (shot && score > (record.best?.score || 0)) record.best = { tier: shot.tier, bonuses: shot.bonuses, score };
    this.data.species[entry.id] = record;
    if (spawn.skin && !this.skinsOf(entry.id).includes(spawn.skin)) {
      this.data.skins ??= {};
      this.data.skins[entry.id] = [...this.skinsOf(entry.id), spawn.skin];
    }
    if (spawn.shiny && this.shinyOf(entry.id) === null) {
      this.data.shiny ??= {};
      this.data.shiny[entry.id] = now;
    }
    this.#save(now);
    this.emit('observed', { entry, record, first: !prev });
    this.emit('changed', {});
    return record;
  }

  /**
   * Was anything at this spawn point (cell "iy_ix") photographed since `since`? Spawn points re-roll
   * every 30 minutes; clearing an area counts the spot once, whatever stands there now.
   */
  collectedAtCellSince(cell, since) {
    const prefix = `${cell}:`;
    for (const [instance, at] of Object.entries(this.data.instances)) if (at >= since && instance.startsWith(prefix)) return true;
    return false;
  }

  /** Best friends: this species was photographed with your buddy (a heart frame in the sticker book). */
  tagWithBuddy(speciesId) {
    const rec = this.data.species[speciesId];
    if (!rec || rec.withBuddy) return;
    rec.withBuddy = true;
    this.#save();
    this.emit('changed', {});
  }

  /** A rescued animal of this species went back to the wild (it joins the sticker book if it wasn't in yet). */
  markReleased(entry, biome = null, ctx = {}, now = Date.now()) {
    const rec = this.data.species[entry.id] || { count: 0, firstAt: now, firstBiome: biome, firstSeason: ctx.season, firstRealm: ctx.realm, lastAt: now };
    rec.released = (rec.released || 0) + 1;
    this.data.species[entry.id] = rec;
    this.#save(now);
    this.emit('changed', {});
  }

  reset() {
    this.data = { species: {}, instances: {} };
    this.#save();
    this.emit('changed', {});
  }

  #save(now = Date.now()) {
    for (const [id, t] of Object.entries(this.data.instances)) if (now - t > KEEP_INSTANCES_MS) delete this.data.instances[id];
    this.store?.save(this.data);
  }
}
