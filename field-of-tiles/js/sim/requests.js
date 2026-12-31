/** Somebody asks for something small. There is no hurry: it stays open until you did it. */
import { REQUESTS } from '../config/requests.js';
import { REGIONS, STYLES } from '../config/content.js';
import { list } from './save.js';

const NEAR = 4; // steps around a farmer
/** The kind of a building or a look. */
const kindOf = (look) => Object.keys(STYLES).find((type) => STYLES[type].includes(look)) ?? look;
const HOMES = Object.fromEntries(REGIONS.flatMap((r) => r.species.map((s) => [s.id, r.id]))); // animal -> region

export class Requests {
  constructor(game) {
    this.game = game;
    this.open = []; // { who, progress }
    this.done = []; // who
    game.on('freed', ({ tile }) => {
      for (const o of [...this.open]) if (this.about(o.who).free && this.fits(o.who, tile)) this.#step(o);
    });
    game.levels.onOpen('requests', () => this.ask());
  }

  /** What they ask for. */
  about(who) {
    return REQUESTS.find((r) => r.who === who);
  }
  /** The farmer who asks, or undefined for an animal. */
  farmer(who) {
    return this.game.talks.farmers.find((f) => f.id === who);
  }
  /** The animal that asks, or undefined for a farmer. */
  species(who) {
    return this.game.wildlife.regions.get(HOMES[who])?.species.find((s) => s.id === who);
  }
  region(who) {
    return this.farmer(who)?.region ?? HOMES[who];
  }
  /** Where to go: to the farmer, or to your largest Partner in the region of the animal. */
  place(who) {
    const { partners, wildlife } = this.game;
    const there = [...partners.values()].filter((p) => wildlife.regionOf(p.tile).region.id === HOMES[who]);
    return this.farmer(who)?.tile ?? there.sort((a, b) => b.reach - a.reach)[0]?.tile;
  }

  /** The open request of this farmer or animal, or undefined. */
  asks(who) {
    return this.open.find((o) => o.who === who);
  }
  /** Is this tile a place they mean? */
  fits(who, tile) {
    const { sphere, wildlife } = this.game;
    const farmer = this.farmer(who);
    return farmer ? sphere.steps(farmer.tile, tile) <= NEAR : wildlife.regionOf(tile).region.id === HOMES[who];
  }
  /** Is this what they asked for? It can be a building or one of its styles. */
  #isWished({ build }, tile) {
    return build !== undefined && [this.game.typeAt(tile), this.game.styleAt(tile)].includes(build);
  }
  /** Who would like something here, for the build menu. */
  at(tile) {
    return this.open.filter((o) => this.about(o.who).build && this.fits(o.who, tile));
  }

  /** Does somebody ask for this here? */
  wants(look, tile) {
    return this.at(tile).some(({ who }) => this.about(who).build === look);
  }

  /** Farmers you know and animals you spotted, unless it is there already. */
  #canAsk(request) {
    const { buildings, levels, wildlife } = this.game;
    const { who, build } = request;
    if (this.done.includes(who) || this.asks(who) || (build && !levels.has(kindOf(build)))) return false;
    const known = this.farmer(who)?.done || wildlife.regions.get(HOMES[who])?.spotted.has(who);
    return known && this.place(who) !== undefined &&
      ![...buildings.keys()].some((t) => this.#isWished(request, t) && this.fits(who, t));
  }
  /** A new day: one more, if there is room. */
  ask() {
    if (!this.game.levels.has('requests') || this.open.length >= this.game.econ.requests.open) return;
    const next = REQUESTS.find((r) => this.#canAsk(r));
    if (next) this.open.push({ who: next.who, progress: 0 });
  }

  /** Something was built. @returns {object|undefined} an animal that comes to see it */
  onBuilt(tile) {
    const o = this.open.find(({ who }) => this.#isWished(this.about(who), tile) && this.fits(who, tile));
    return o && this.#step(o) ? this.species(o.who) : undefined;
  }

  /** @returns {boolean} true when that was all */
  #step(o) {
    const { game } = this;
    const request = this.about(o.who);
    if (++o.progress < (request.free ?? 1)) return false;
    this.open = this.open.filter((other) => other !== o);
    this.done.push(o.who);
    const { pity, steps } = game.econ.requests;
    game.give('SIGNUPS', game.worth(steps), -1, 'request');
    game.give('PITY', pity, -1, 'request');
    game.emit('request', { request });
    return true;
  }

  toSave() {
    return { open: this.open, done: this.done };
  }
  load(data) {
    const known = (who) => REQUESTS.some((r) => r.who === who);
    this.done = [...new Set(list(data?.done))].filter(known);
    this.open = list(data?.open).filter((o) => known(o?.who) && !this.done.includes(o.who) && o.progress >= 0)
      .map(({ who, progress }) => ({ who, progress }));
  }
}
