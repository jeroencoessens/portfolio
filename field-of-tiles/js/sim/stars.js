/**
 * Stars that you earn in a region, in any order. They are a reward: no region waits for them.
 * All of them together open new kinds of buildings. Goals are in config/stars.js, numbers in economy.js.
 */
import { WILD } from '../config/content.js';
import { COMPLETE, FIRST, OPENS, STARS } from '../config/stars.js';
import { list } from './save.js';

/** How far a goal is in a region, and what it takes. */
const GOALS = {
  farms: ({ econ: { stars }, regions }, id) =>
    [regions.freed[id], Math.min(stars.farmsMost, Math.ceil(regions.farms(id) * stars.farmShare))],
  photos: ({ econ: { stars }, wildlife }, id) => [wildlife.regions.get(id).photographed.size, stars.species],
  law: ({ laws }, id) => [laws.in(id).length, 1],
  wild: (game, id) => [sideBySide(game, id), game.econ.stars.wildPlaces],
  all: ({ regions }, id) => [regions.freed[id], regions.farms(id)],
};
/** What can bring a star, and which ones. */
const CHANGES = { freed: ['farms', 'all'], photo: ['photos'], law: ['law'], grown: ['wild'] };

/** The most grown wild places of a region that touch each other. */
function sideBySide({ buildings, regions, sphere, wild }, id) {
  const grown = ([tile, type]) => type in WILD && wild.progress(tile) === 1 && regions.of(tile) === id;
  const left = new Set([...buildings].filter(grown).map(([tile]) => tile));
  let most = 0;
  for (const first of left) {
    const group = [first];
    left.delete(first);
    for (const tile of group) for (const next of sphere.neighboursOf(tile)) if (left.delete(next)) group.push(next);
    most = Math.max(most, group.length);
  }
  return most;
}

export class Stars {
  constructor(game) {
    this.game = game;
    /** region -> ids, in the order in which you earned them */
    this.earned = new Map();
    for (const [event, ids] of Object.entries(CHANGES)) game.on(event, (e) => this.on && this.#check(e, ids));
  }

  get on() {
    return this.game.econ.stars.on;
  }

  // ── What a region has ─────────────────────────────────────────────────

  in(region) {
    return this.earned.get(region) ?? [];
  }
  /** Every star of a region. @returns {{id:string, progress:number, target:number, earned:boolean}[]} */
  of(region) {
    return (COMPLETE.includes(region) ? STARS : STARS.slice(0, FIRST)).map((star) => {
      const [progress, target] = GOALS[star.id](this.game, region), earned = this.in(region).includes(star.id);
      return { ...star, target, earned, progress: earned ? target : Math.min(progress, target) };
    });
  }
  /** The first one that is still to earn, or undefined. */
  next(region) {
    return this.of(region).find((s) => !s.earned);
  }
  get count() {
    return [...this.earned.values()].reduce((sum, ids) => sum + ids.length, 0);
  }
  get total() {
    return this.game.regions.ids.reduce((sum, id) => sum + (COMPLETE.includes(id) ? STARS.length : FIRST), 0);
  }

  // ── What they open ────────────────────────────────────────────────────

  /** The number of stars that opens this kind of building, 0 for what is there from the start. */
  needed(type) {
    return this.on ? OPENS.indexOf(type) + 1 : 0;
  }
  /** What the next star opens, wherever you earn it, or null. */
  get opening() {
    const type = this.on ? OPENS[this.count] : undefined;
    return type && !this.opened(type) ? type : null;
  }
  /** What you built before always stays open. */
  opened(type) {
    return this.count >= this.needed(type) || Object.keys(this.game.bought).some((key) => key.split(':')[0] === type);
  }

  // ── Earning one ───────────────────────────────────────────────────────

  #check({ tile, region = this.game.regions.of(tile) }, ids) {
    for (const star of this.of(region)) {
      if (ids.includes(star.id) && !star.earned && star.progress >= star.target) this.#earn(region, star);
    }
  }
  #earn(region, star) {
    const opens = this.opening;
    this.earned.set(region, [...this.in(region), star.id]);
    this.game.give('CREDITS', this.game.econ.stars.credits, -1, 'star');
    this.game.emit('star', { region, star: { ...star, earned: true }, opens });
  }

  toSave() {
    return Object.fromEntries(this.earned);
  }
  /** A planet from before there were stars has what it earned already. Needs everything else to be loaded. */
  load(data) {
    this.earned.clear();
    if (!this.on && !data) return;
    for (const region of this.game.regions.ids) {
      const has = (star) => (data ? list(data[region]).includes(star.id) : star.progress >= star.target);
      const ids = this.of(region).filter(has).map((star) => star.id);
      if (ids.length) this.earned.set(region, ids);
    }
  }
}
