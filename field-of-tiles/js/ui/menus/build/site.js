/** A tile to build on: which kinds of buildings fit there, how they look, and what they take right now. */
import { KINDS, STYLES } from '../../../config/buildings.js';

/** The kind you built last, so the same again takes one tap. */
let last = 'FOREST';

/**
 * Buildings that share a picture are the looks of one kind, just like the styles of one building.
 * @typedef {{id:string, types:string[], looks:string[], look:string}} Kind `look` is the chosen one
 */
export class Site {
  /** @param {string} [wanted] the building or look to begin with */
  constructor(game, tile, wanted) {
    const { requests } = game;
    this.game = game;
    this.tile = tile;
    this.learning = Boolean(game.tutorial.current);
    /** building or look -> who asked for it here */
    this.wishes = new Map(requests.at(tile).map(({ who }) => [requests.about(who).build, who]));
    this.refresh();
    /** @type {Kind[]} */
    this.kinds = KINDS.map((types) => types.filter((type) => this.offers.some((o) => o.type === type)))
      .filter((types) => types.length > 0).map((types) => this.#kind(types, wanted));
    const can = (kind) => this.offerOf(kind).affordable;
    /** The chosen one. */
    this.kind = this.kinds.find(({ look }) => look === wanted || this.wishes.has(look)) ??
      this.kinds.find((kind) => kind.id === last && can(kind)) ?? this.kinds.find(can) ?? this.kinds[0];
  }

  #kind(types, wanted) {
    const { buildings, wild, workshop } = this.game, [id] = types, mixed = types.length > 1;
    const looks = mixed ? types : (STYLES[id] ?? types)
      .filter((look) => this.isOpen(look) || (!this.learning && workshop.knows(look)));
    const usual = mixed ? [...wild.places.values()].at(-1)?.type : buildings.nextStyle(id);
    return { id, types, looks, look: [wanted, ...this.wishes.keys(), usual].find((l) => looks.includes(l)) ?? id };
  }

  /** Prices change while you look at them. */
  refresh() {
    this.offers = this.game.buildings.options(this.tile);
  }
  offerOf({ types, look }) {
    return this.offers.find(({ type }) => type === (types.includes(look) ? look : types[0]));
  }
  /** What the chosen one takes. */
  get offer() {
    return this.offerOf(this.kind);
  }
  /** Cheaper here, whatever you build: 0 to 1. One building can have more. */
  get discount() {
    return Math.min(...this.offers.map((o) => o.discount));
  }

  isOpen(look) {
    return this.game.workshop.open(look, this.tile);
  }
  /** How many you have. That is for after the first lessons. */
  count(type) {
    return this.learning ? 0 : this.game.buildings.count(type);
  }
  /** What one brings every time it pays. @param {number} [level] of its kind, otherwise the one it has */
  gain(type, level) {
    const { econ, income } = this.game, { resource, perSecond } = income.of(type, this.tile, level);
    return { resource, n: Math.floor(perSecond * econ.income.interval + 1e-9) };
  }

  /** @returns {boolean} whether the chosen one stands there now */
  build() {
    const { resource, type } = this.offer;
    last = this.kind.id;
    return this.game.buildings.build(this.tile, type, resource, this.kind.look);
  }
}
