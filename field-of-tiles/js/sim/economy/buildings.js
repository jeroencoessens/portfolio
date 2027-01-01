/** What you built, where that is possible, and what it costs. */
import { STATE } from '../planet/states.js';
import { BUILD_ORDER, PEOPLE, STYLES, WILD } from '../../config/buildings.js';

/** tile -> type */
export class Buildings extends Map {
  constructor(game) {
    super();
    this.game = game;
    /** tile -> style, where it is not the first one of STYLES. */
    this.styles = new Map();
    this.bought = {}; // "FOREST:SIGNUPS" -> times bought
  }

  typeAt(tile) {
    return this.game.state[tile] === STATE.BUILT ? (this.get(tile) ?? 'CROPS') : null;
  }
  /** The same in the style you chose. */
  styleAt(tile) {
    return this.styles.get(tile) ?? this.typeAt(tile);
  }
  /** Another one of yours every time, so a planet gets variety by itself. */
  nextStyle(type) {
    const styles = (STYLES[type] ?? [type]).filter((style) => !this.game.workshop.offer(style));
    return styles[this.count(type) % styles.length];
  }
  /** How many of these you have. */
  count(type) {
    return [...this.values()].filter((other) => other === type).length;
  }

  // ── Where, and for how much ───────────────────────────────────────────

  /** Can something be built here? */
  isSite(tile) {
    const { game } = this, { econ, guardians, reach, state } = game;
    return game.isOpen(tile) && !guardians.at(tile) &&
      (!reach[tile] || state[tile] === STATE.FREED || !econ.build.onlyFreed);
  }

  /** How much less everything costs on land you freed, 0 to 1. */
  get freedDiscount() {
    const { econ, lessons } = this.game;
    return 1 - (1 - econ.build.freedDiscount) * (1 - lessons.value('northamerica'));
  }

  /** What can be built here, with prices. */
  options(tile) {
    const { lessons, resources, state, tutorial, wild } = this.game;
    const learning = Boolean(tutorial.current); // then the price is fixed
    const freed = state[tile] === STATE.FREED && !learning ? this.freedDiscount : 0;
    return this.#choices(tile).map(({ type, resource, cost, growth }) => {
      const discount = 1 - (1 - freed) * (type === 'FOREST' ? 1 - lessons.value('southamerica') : 1);
      const level = learning ? 0 : (this.bought[`${type}:${resource}`] ?? 0);
      const price = Math.max(1, Math.floor(cost * (1 + growth) ** level * (1 - discount) + 1e-9));
      const room = !(type in WILD) || wild.room > 0;
      return { type, resource, price, discount, room, affordable: room && resources[resource] >= price };
    });
  }

  /** The same with the numbers from the economy file. */
  #choices(tile) {
    const { clock, econ: { build, tutorial: first }, levels, reach, tutorial } = this.game;
    if (tutorial.current === 'partner') {
      return [{ type: 'PARTNER', resource: 'PITY', cost: first.partnerCost, growth: 0 }];
    }
    if (tutorial.current) return [{ type: 'FOREST', resource: 'SIGNUPS', cost: first.forestCost, growth: 0 }];
    if (!reach[tile]) {
      return Object.entries(build.outside).filter(([resource]) => levels.has(resource))
        .map(([resource, o]) => ({ type: 'PARTNER', resource, ...o }));
    }
    const possible = ({ type }) => levels.has(type) && (clock || !(type in WILD));
    return Object.entries(build.inside).map(([type, o]) => ({ type, ...o })).filter(possible);
  }

  /** What a first Partner on this tile would open: farms to free, and tiles to build on. */
  prospects(tile) {
    const { game } = this, { econ: { build, partner }, sphere, state } = game;
    const around = sphere.within(tile, partner.startReach);
    const free = (t) => this.isSite(t) && (state[t] === STATE.FREED || !build.onlyFreed);
    return {
      farms: around.filter((t) => state[t] === STATE.FARMED && !game.isHub(t)).length,
      sites: around.filter(free).length,
    };
  }

  // ── Building ──────────────────────────────────────────────────────────

  /** @param {string} [style] one of STYLES */
  build(tile, type, resource, style = type) {
    const { game } = this, { partners, requests, tutorial, wild, wildlife, workshop } = game;
    if (!this.isSite(tile) || !workshop.open(style, tile)) return false;
    const option = this.options(tile).find((o) => o.type === type && o.resource === resource);
    if (!option?.affordable) return false;
    game.give(resource, -option.price, tile, 'build');
    if (!tutorial.current) {
      const key = `${type}:${resource}`;
      this.bought[key] = (this.bought[key] ?? 0) + 1;
    }
    if (PEOPLE.has(type)) partners.found(tile, type === 'ADVISOR');
    else this.place(tile, type, style);
    if (type in WILD) wild.plant(tile, type);
    game.emit('built', { tile, type });
    game.missions.progress('BUILD');
    if (tutorial.done) wildlife.onBuilt(tile, type, requests.onBuilt(tile));
    return true;
  }

  place(tile, type, style = type) {
    this.game.state[tile] = STATE.BUILT;
    this.set(tile, type);
    if (style !== type && STYLES[type]?.includes(style)) this.styles.set(tile, style);
  }

  // ── Saving ────────────────────────────────────────────────────────────

  /** @param {[number, string][]} saved on tiles that exist @param {Map<number, string>} styles */
  load(saved, styles) {
    for (const [tile, type] of saved) if (BUILD_ORDER.includes(type)) this.place(tile, type, styles.get(tile));
  }
}
