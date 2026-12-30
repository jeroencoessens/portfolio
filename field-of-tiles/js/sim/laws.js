/**
 * Laws, passed with votes. A law works in one region, and with each one the next costs more.
 * It starts with people who live there, so it takes a Partner in that region.
 * Texts are in config/laws.js, numbers in economy.js.
 */
import { LAWS } from '../config/laws.js';
import { KIND } from './worldgen.js';
import { list } from './save.js';

/** Laws that count for a kind of farm, and the buildings that earn more with another. */
const FARM_LAWS = { chicken: 'cages', pig: 'stalls', cow: 'ships' };
const NATURE = new Set(['FOREST', 'SANCTUARY', 'RESERVE']);

const tidy = (n) => Number(n.toPrecision(2));

export class Laws {
  constructor(game) {
    this.game = game;
    /** region -> ids, in the order in which they were passed */
    this.passed = new Map();
    /** region -> farms at the start */
    this.farms = {};
    const { kind } = game.world;
    for (let t = 0; t < kind.length; t++) {
      if (kind[t] !== KIND.FARM && kind[t] !== KIND.HUB) continue;
      const region = this.#region(t);
      this.farms[region] = (this.farms[region] ?? 0) + 1;
    }
  }

  #region(tile) {
    return this.game.wildlife.regionOf(tile).region.id;
  }

  // ── What they do ──────────────────────────────────────────────────────

  /** Does this law count on this tile? */
  has(id, tile) {
    return this.passed.size > 0 && this.in(this.#region(tile)).includes(id);
  }
  /** Its number, or 0 where it does not count. */
  value(id, tile) {
    return this.has(id, tile) ? this.game.econ.laws[id] : 0;
  }
  /** Signup factor for a farm. */
  support(tile) {
    return 1 + this.value(FARM_LAWS[this.game.farmAnimal(tile)], tile);
  }
  /** Extra steps that the first step on a farm counts for. */
  headStart(tile) {
    const { hits, sphere } = this.game;
    const byCrops = () => sphere.neighboursOf(tile).some((t) => this.game.typeAt(t) === 'CROPS');
    return this.has('schools', tile) && !hits.has(tile) && byCrops() ? this.game.econ.laws.schools : 0;
  }
  /** Income factor for a building. */
  income(type, tile) {
    return NATURE.has(type) ? 1 + this.value('nature', tile) : 1;
  }

  // ── Passing one ───────────────────────────────────────────────────────

  in(region) {
    return this.passed.get(region) ?? [];
  }
  get count() {
    return [...this.passed.values()].reduce((sum, ids) => sum + ids.length, 0);
  }
  /** Where you have a Partner, the strongest first. */
  get regions() {
    const levels = {};
    for (const p of this.game.partners.values()) {
      const region = this.#region(p.tile);
      levels[region] = (levels[region] ?? 0) + p.reach;
    }
    return Object.keys(levels).sort((a, b) => levels[b] - levels[a]);
  }
  /** Votes for a law in this region. */
  price(region) {
    const { perFarm, growth } = this.game.econ.laws;
    return tidy(Math.max(1, (this.farms[region] ?? 0) * perFarm * (1 + growth) ** this.count));
  }
  /** Is there one that you can pay for here? */
  ready(region) {
    return this.in(region).length < LAWS.length && this.game.resources.VOTES >= this.price(region) &&
      this.regions.includes(region);
  }

  /** Is there one for the region of this tile? */
  waiting(tile) {
    return this.ready(this.#region(tile));
  }

  pass(region, id) {
    const { game } = this;
    if (!LAWS.some((law) => law.id === id) || this.in(region).includes(id) || !this.ready(region)) return false;
    game.give('VOTES', -this.price(region), -1, 'law');
    this.passed.set(region, [...this.in(region), id]);
    if (id === 'change') this.#cheaper(region);
    game.emit('law', { region, id });
    return true;
  }
  /** Also for the level a Partner is saving for right now. */
  #cheaper(region) {
    for (const p of this.game.partners.values()) {
      if (this.#region(p.tile) === region) p.left = Math.ceil(p.left * (1 - this.game.econ.laws.change));
    }
  }

  toSave() {
    return Object.fromEntries(this.passed);
  }
  load(data) {
    this.passed.clear();
    for (const region of Object.keys(this.farms)) {
      const ids = [...new Set(list(data?.[region]))].filter((id) => LAWS.some((law) => law.id === id));
      if (ids.length) this.passed.set(region, ids);
    }
  }
}
