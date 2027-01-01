/** A simple automatic player, to compare economies. */
import { Game } from './game.js';
import { STATE } from './planet/states.js';
import { mulberry32 } from './planet/rng.js';
import { add, length } from './planet/vector.js';
import { STYLES } from '../config/buildings.js';
import { LAWS } from '../config/laws.js';

const STEP = 0.1; // seconds per simulation step
const REACTION = 0.4; // seconds to decide or press a button
const FLIGHT = 12; // seconds to fly to a Partner and walk on from there
const PATIENCE = 4000; // seconds in which something has to earn itself back: two days of a few short sessions
/** Signups that one of the others is worth. */
const WORTH = { SIGNUPS: 1, VOTES: 10, PITY: 15 };

export class Bot {
  constructor(game, limit) {
    this.game = game;
    this.limit = limit;
    this.time = 0;
    this.tile = game.tutorial.home;
    this.up = game.sphere.centerOf(this.tile);
    this.samples = [];
    this.milestones = {};
    this.earned = 0;
    this.nextSample = 0;
    game.on('resource', (e) => {
      if (e.type === 'SIGNUPS' && e.amount > 0) this.earned += e.amount;
    });
    game.on('levelup', ({ partner }) => {
      if (partner.reach >= 3) this.#mark('First Partner at level 3');
      if (partner.reach >= 5) this.#mark('First Partner at level 5');
    });
    game.on('promoted', () => this.#mark('First Advisor'));
    game.on('freed', ({ hub }) => {
      if (hub) this.#mark('First hub freed');
      for (const n of [10, 25, 50, 100, 200]) if (game.freed === n) this.#mark(`${n} tiles freed`);
    });
  }

  #mark(name) {
    this.milestones[name] ??= this.time;
  }

  get over() {
    return this.time >= this.limit;
  }

  wait(seconds, touching = this.game.sphere.around(...this.up, this.tile)) {
    const { game } = this;
    for (let left = seconds; left > 1e-6 && !this.over; left -= STEP) {
      const dt = Math.min(STEP, left);
      this.time += dt;
      game.update(dt, { tile: this.tile, touching });
      if (this.time >= this.nextSample) {
        const reach = Math.max(0, ...[...game.partners.values()].map((p) => p.reach));
        this.samples.push({
          time: this.time, freed: game.freed, earned: this.earned, partners: game.partners.size, reach,
          ...game.resources,
        });
        this.nextSample += 15;
      }
    }
  }

  /** Walk to a tile, or fly when that is quicker, without touching anything on the way. */
  go(tile, to = this.game.sphere.centerOf(tile)) {
    const { sphere, econ } = this.game;
    const distance = length(add(to, this.up, -1)) * sphere.radius;
    if (distance > 0.01) this.wait(Math.min(FLIGHT, distance / Math.max(0.1, econ.movement.sprint)), []);
    this.tile = tile;
    this.up = to;
    this.game.here = tile;
  }

  /** Where to stand to win a farm over: its middle, or a corner that touches more farms at once. */
  #standAt(farm) {
    const { game } = this;
    const { sphere, econ } = game;
    let best = sphere.centerOf(farm);
    let most = 1;
    for (let k = 0; k < sphere.sides(farm); k++) {
      const at = sphere.cornerOf(farm, k);
      const near = sphere.around(...at, farm)
        .filter(({ tile, distance }) => distance <= econ.farm.contact && game.farms.canChange(tile));
      if (near.length > most && near.some((c) => c.tile === farm)) {
        most = near.length;
        best = at;
      }
    }
    return best;
  }

  /** Follows the tutorial step by step. */
  playTutorial() {
    const { game } = this;
    this.wait(REACTION);
    while (!game.tutorial.done && !this.over) {
      const goal = game.tutorial.goal();
      if (goal.button === 'build') {
        const [o] = game.buildings.options(this.tile);
        game.buildings.build(this.tile, o.type, o.resource);
        this.wait(REACTION);
      } else if (goal.button === 'liberate') {
        game.farms.liberate(game.farms.readyNear());
        this.wait(REACTION);
      } else if (goal.target !== this.tile) this.go(goal.target);
      this.wait(0.25);
    }
  }

  /** Stand where insight is earned, until there is enough. */
  #earnInsight(amount) {
    const { game } = this;
    if (!(game.econ.pity.perTick > 0)) return false;
    const place = game.nearest(this.tile, (t) => game.touch.teaches(t), 40);
    if (place === undefined) return false;
    this.go(place);
    while (game.resources.PITY < amount && !this.over) this.wait(0.25);
    return true;
  }

  /** Does this earn itself back soon enough? @param {string} pay the resource @param {number} more per second */
  #pays(price, pay, more, type) {
    return price * WORTH[pay] < more * WORTH[this.game.econ.income[type]?.resource] * PATIENCE;
  }

  /** Something to buy once: a better kind of building, or a look. */
  #shop() {
    const { game: { econ, levels, resources, workshop }, game } = this;
    const cheap = ({ resource, cost }) => resource === 'CREDITS' || cost * 3 < resources[resource];
    const better = Object.keys(STYLES).find((type) => {
      if (!workshop.canSpare(type) || !game.buildings.count(type)) return false;
      const cost = workshop.price(type), earning = Math.min(game.buildings.count(type), game.income.care(type));
      const more = earning * econ.income[type].perSecond * econ.workshop.more;
      return cheap({ resource: 'PITY', cost }) || this.#pays(cost, 'PITY', more, type);
    });
    if (better) return workshop.improve(better);
    const look = Object.keys(STYLES).filter((type) => levels.has(type)).flatMap((type) => STYLES[type])
      .find((id) => workshop.canUnlock(id) && cheap(workshop.offer(id)));
    return look !== undefined && workshop.unlock(look);
  }

  /** What to build close by: the cheapest for a mission, otherwise what earns itself back. */
  #building() {
    const { game } = this;
    const spot = game.nearest(this.tile, (t) => game.buildings.isSite(t) && game.reach[t] > 0, 8);
    if (spot === undefined) return null;
    const spare = ({ price, resource }) => resource !== 'PITY' || game.resources.PITY > 2 * price;
    const earns = ({ price, resource, type }) => type in STYLES && type !== 'CROPS' &&
      game.buildings.count(type) < game.income.care(type) && spare({ price, resource }) &&
      this.#pays(price, resource, game.income.of(type, spot).perSecond, type);
    const wanted = game.missions.counting.some(({ kind }) => kind === 'BUILD');
    const [best] = game.buildings.options(spot)
      .filter((o) => o.affordable && o.type !== 'PARTNER' && o.type !== 'ADVISOR' && (wanted || earns(o)))
      .sort((a, b) => a.price * WORTH[a.resource] - b.price * WORTH[b.resource]);
    return best ? { ...best, spot, wanted } : null;
  }

  /** Free what is ready close by, or earn the insight for it. */
  #liberate() {
    const { game, tile: here } = this, { farms, sphere, state } = game;
    const isReady = (t) => state[t] === STATE.READY;
    const next = farms.readyNear()[0] ?? game.nearest(here, isReady, 6);
    if (next === undefined) return false;
    if (!farms.canLiberate([next])) { // earn enough for a few at once
      const tiles = [here, ...sphere.within(here, 6)].filter(isReady).length;
      return this.#earnInsight(game.econ.liberation.pityCost * Math.min(5, tiles));
    }
    if (!farms.readyNear().length) this.go(next);
    this.wait(REACTION);
    farms.liberate(farms.payable());
    return true;
  }

  /** Pass a law where the Partners are strongest. */
  #passLaw() {
    const { laws } = this.game;
    const region = laws.regions.find((id) => laws.ready(id));
    if (!region) return false;
    this.wait(REACTION);
    laws.pass(region, LAWS.find(({ id }) => !laws.in(region).includes(id)).id);
    return true;
  }

  /** A Partner that can grow in one visit, or a building: what is cheaper comes first. */
  #grow() {
    const { game, tile: here } = this;
    const [partner] = [...game.partners.values()]
      .filter((p) => game.resources[p.resource] >= p.left && game.sphere.steps(here, p.tile) < 40)
      .sort((a, b) => a.left - b.left || a.reach - b.reach);
    const building = this.#building();
    if (building && (building.wanted || !partner || building.price < partner.left)) {
      this.go(building.spot);
      this.wait(REACTION);
      game.buildings.build(building.spot, building.type, building.resource);
      return true;
    }
    if (!partner) return false;
    const { reach } = partner;
    this.go(partner.tile);
    for (let i = 0; i < 120 && partner.reach === reach && !this.over; i++) this.wait(0.25);
    return true;
  }

  /** Win the closest farm over. */
  #winOver() {
    const { game } = this;
    const farm = game.nearest(this.tile, (t) => game.farms.canChange(t), 14);
    if (farm === undefined) return false;
    this.go(farm, this.#standAt(farm));
    this.wait(0.25);
    for (let i = 0; i < 400 && game.farms.workingOn().length && !this.over; i++) this.wait(0.25);
    return true;
  }

  /** Find a Partner further out, and pay with what it has most of. */
  #settle() {
    const { game } = this;
    const byFarm = (t) => game.sphere.neighboursOf(t).some((m) => game.state[m] === STATE.FARMED);
    const spot = game.nearest(this.tile, (t) => game.isOpen(t) && !game.reach[t] && byFarm(t), 40);
    if (spot === undefined) return false;
    const part = ({ price, resource }) => price / game.resources[resource];
    const [option] = game.buildings.options(spot).filter((o) => o.affordable).sort((a, b) => part(a) - part(b));
    if (!option) return false;
    this.go(spot);
    this.wait(REACTION);
    game.buildings.build(spot, 'PARTNER', option.resource);
    this.wait(game.econ.partner.firstDelay);
    return true;
  }

  /** On to farms further away, or wait for insight at one that does not listen yet. */
  #moveOn() {
    const { game, tile: here } = this;
    const listens = (t) => game.farms.canChange(t);
    const farm = game.nearest(here, listens, 3 * game.sphere.divisions);
    if (farm !== undefined) return this.go(farm);
    const deaf = game.nearest(here, (t) => game.state[t] === STATE.FARMED && !listens(t), 40);
    if (deaf !== undefined) this.go(deaf);
    this.wait(5);
  }

  /** One decision of normal play: the first of these that it can do now. */
  act() {
    const { levels, rolls } = this.game;
    if (levels.up() || rolls.open()) return this.wait(REACTION);
    if (this.#liberate() || this.#passLaw()) return;
    if (this.#shop()) return this.wait(REACTION);
    if (!this.#grow() && !this.#winOver() && !this.#settle()) this.#moveOn();
  }

  play() {
    this.playTutorial();
    while (!this.over) {
      const before = this.time;
      this.act();
      if (this.time === before) this.wait(0.5);
    }
    return this;
  }
}

/** Play one session. @param {{sphere:object, world:object, econ:object, minutes:number, seed?:number}} o */
export function forecast({ sphere, world, econ, minutes, seed = 1 }) {
  const game = new Game({ sphere, world, econ, random: mulberry32(seed) });
  const { milestones, samples } = new Bot(game, minutes * 60).play();
  return { samples, milestones, freed: game.freed, game };
}
