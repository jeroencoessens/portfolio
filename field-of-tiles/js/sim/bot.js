/**
 * A simple automatic player. It is not clever, but it plays every economy the
 * same way, so two sets of numbers can be compared. Used by the Economy Lab
 * forecast and by the tests.
 */
import { Game } from './game.js';
import { STATE } from './states.js';
import { mulberry32 } from './rng.js';

const STEP = 0.1; // seconds per simulation step
const REACTION = 0.4; // seconds a person needs to decide or press a button

/** Places on a tile, as unit vectors. */
const middle = ({ centers: c }, t) => [c[t * 3], c[t * 3 + 1], c[t * 3 + 2]];
const corner = ({ vertices: v }, t, k) => [0, 1, 2].map((i) => v[t * 18 + k * 3 + i]);

export class Bot {
  constructor(game, limit) {
    this.game = game;
    this.limit = limit;
    this.time = 0;
    this.tile = game.tutorial.home;
    this.up = middle(game.sphere, this.tile);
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
        this.samples.push({ time: this.time, freed: game.freed, earned: this.earned, partners: game.partners.size, reach, ...game.resources });
        this.nextSample += 15;
      }
    }
  }

  /** Walk to a tile. What it passes on the way does not count, to keep things simple. */
  go(tile, to = middle(this.game.sphere, tile)) {
    const { sphere, econ } = this.game;
    const distance = Math.hypot(...to.map((v, i) => v - this.up[i])) * sphere.radius;
    if (distance > 0.01) this.wait(distance / Math.max(0.1, econ.movement.sprint), []);
    this.tile = tile;
    this.up = to;
    this.game.here = tile;
  }

  /** Where to stand to win a farm over: in the middle, or on a corner that touches more farms at once. */
  #standAt(farm) {
    const { game } = this;
    const { sphere, econ } = game;
    let best = middle(sphere, farm);
    let most = 1;
    for (let k = 0; k < sphere.sides(farm); k++) {
      const at = corner(sphere, farm, k);
      const near = sphere.around(...at, farm).filter((c) => c.distance <= econ.farm.contact && game.canChange(c.tile));
      if (near.length > most && near.some((c) => c.tile === farm)) {
        most = near.length;
        best = at;
      }
    }
    return best;
  }

  /** Does exactly what the tutorial tells it to do. */
  playTutorial() {
    const { game } = this;
    this.wait(REACTION);
    while (!game.tutorial.done && !this.over) {
      const goal = game.tutorial.goal();
      if (goal.button === 'build') {
        const [o] = game.buildOptions(this.tile);
        game.build(this.tile, o.type, o.resource);
        this.wait(REACTION);
      } else if (goal.button === 'liberate') {
        game.liberate(game.readyNear());
        this.wait(REACTION);
      } else if (goal.target !== this.tile) this.go(goal.target);
      this.wait(0.25);
    }
  }

  /** Stand on a peaceful tile, or on a farm that does not listen yet, until there is enough insight. */
  #earnInsight(amount) {
    const { game } = this;
    if (!(game.econ.pity.perTick > 0)) return false;
    const place = game.nearest(this.tile, (t) => (game.state[t] === STATE.BUILT ? !game.partners.has(t) : game.state[t] === STATE.FARMED && !game.canChange(t)), 40);
    if (place === undefined) return false;
    this.go(place);
    while (game.resources.PITY < amount && !this.over) this.wait(0.25);
    return true;
  }

  /** One decision of normal play. */
  act() {
    const { game } = this;
    const { econ, sphere } = game;
    const here = this.tile;

    const next = game.readyNear()[0] ?? game.nearest(here, (t) => game.state[t] === STATE.READY, 6);
    if (next !== undefined) {
      if (game.canLiberate([next])) {
        if (!game.readyNear().length) this.go(next);
        this.wait(REACTION);
        const ready = game.readyNear();
        while (ready.length > 1 && !game.canLiberate(ready)) ready.pop(); // as many as the insight allows
        game.liberate(ready);
        return;
      }
      // Without debt, insight has to be earned first. Get enough for a few tiles at once.
      const tiles = [here, ...sphere.within(here, 6)].filter((t) => game.state[t] === STATE.READY).length;
      if (this.#earnInsight(econ.liberation.pityCost * Math.min(5, tiles))) return;
    }

    // Grow a partner when it can be paid in one visit.
    const affordable = [...game.partners.values()]
      .filter((p) => game.resources[p.resource] >= p.left && sphere.angleBetween(here, p.tile) / sphere.spacing < 40)
      .sort((a, b) => a.left - b.left || a.reach - b.reach)[0];
    if (affordable) {
      const { reach } = affordable;
      this.go(affordable.tile);
      for (let i = 0; i < 120 && affordable.reach === reach && !this.over; i++) this.wait(0.25);
      return;
    }

    // Build when a mission asks for it, or when it pays back within ten minutes.
    const spot = game.nearest(here, (t) => game.isSite(t) && game.reach[t] > 0, 8);
    if (spot !== undefined) {
      const wanted = game.missions.active?.kind === 'BUILD';
      const best = game.buildOptions(spot)
        .filter((o) => o.affordable && o.type !== 'PARTNER' && o.type !== 'ADVISOR')
        .map((o) => ({ ...o, seconds: o.price / Math.max(1e-6, game.perSecond(o.type)) }))
        .sort((a, b) => (wanted ? a.price - b.price : a.seconds - b.seconds))[0];
      if (best && (wanted || (best.resource === 'SIGNUPS' && best.seconds < 600))) {
        this.go(spot);
        this.wait(REACTION);
        game.build(spot, best.type, best.resource);
        return;
      }
    }

    const farm = game.nearest(here, (t) => game.canChange(t), 14);
    if (farm !== undefined) {
      this.go(farm, this.#standAt(farm));
      this.wait(0.25);
      for (let i = 0; i < 400 && game.workingOn().length && !this.over; i++) this.wait(0.25);
      return;
    }

    // Nothing left in reach: found a partner further out, or earn the insight for it.
    const outside = game.nearest(here, (t) => game.isOpen(t) && !game.reach[t] && sphere.neighboursOf(t).some((m) => game.state[m] === STATE.FARMED), 40);
    if (outside !== undefined) {
      const option = game.buildOptions(outside).filter((o) => o.affordable).sort((a, b) => (a.resource === 'PITY' ? -1 : 1))[0];
      if (option) {
        this.go(outside);
        this.wait(REACTION);
        game.build(outside, 'PARTNER', option.resource);
        this.wait(econ.partner.firstDelay);
        return;
      }
    }
    const deafFarm = game.nearest(here, (t) => game.state[t] === STATE.FARMED && !game.canChange(t), 40);
    if (deafFarm !== undefined) this.go(deafFarm);
    this.wait(5);
  }

  play() {
    this.playTutorial();
    while (!this.over) {
      const before = this.time;
      this.act();
      if (this.time === before) this.wait(0.5); // never spin without time passing
    }
    return this;
  }
}

/**
 * Play a whole session and return how it went.
 * @param {{sphere:object, world:object, econ:object, minutes?:number, seed?:number, start?:object}} o
 */
export function forecast({ sphere, world, econ, minutes = 30, seed = 1, start }) {
  const game = new Game({ sphere, world, econ, random: mulberry32(seed), start });
  const bot = new Bot(game, minutes * 60).play();
  return { samples: bot.samples, milestones: bot.milestones, freed: game.freed, earned: bot.earned, partners: game.partners.size, game };
}
