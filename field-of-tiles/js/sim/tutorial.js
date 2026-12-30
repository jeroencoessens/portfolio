/** Five goals that teach the core loop. The texts are in content.js. */
import { TUTORIAL } from '../config/content.js';
import { fill } from '../config/economy.js';
import { STATE } from './states.js';

const STEPS = ['partner', 'gather', 'liberate', 'grow', 'invest'];

export class Tutorial {
  constructor(game, home) {
    this.game = game;
    this.home = home; // where the first Partner goes
    this.step = 0;
    this.farm = -1; // the tile that is being freed
    this.done = false;
    game.on('built', ({ type }) => {
      if (type === 'PARTNER') this.#finish('partner');
      else this.#finish('grow');
    });
    game.on('ready', ({ tile }) => {
      if (this.current === 'gather') this.farm = tile;
      this.#finish('gather');
    });
    game.on('freed', ({ tile }) => {
      if (this.current === 'liberate') this.farm = tile;
      this.#finish('liberate');
    });
    game.on('levelup', () => this.#finish('invest'));
  }

  get current() {
    return this.done ? null : STEPS[this.step];
  }

  #finish(step) {
    if (this.current !== step) return;
    const { tutorial } = this.game.econ;
    if (step === 'liberate') this.game.give('SIGNUPS', tutorial.liberateReward, this.farm, 'tutorial');
    if (step === 'grow') this.game.give('SIGNUPS', tutorial.forestReward, this.farm, 'tutorial');
    if (step === 'invest') this.game.give('PITY', tutorial.insightReward, -1, 'tutorial');
    this.step++;
    this.done = this.step >= STEPS.length;
    this.game.emit('tutorial', { finished: step, text: fill(TUTORIAL[step].done, this.game.econ), done: this.done });
  }

  /** Jump to the end: the first Partner stands and has grown once. */
  skip() {
    if (this.done) return;
    const g = this.game;
    this.done = true;
    this.step = STEPS.length;
    if (!g.partners.size) {
      const spot = g.isOpen(this.home) ? this.home : g.sphere.within(this.home, 4).find((t) => g.isOpen(t));
      g.foundPartner(spot, 'SIGNUPS', false);
      g.partners.get(spot).delay = 0;
      g.emit('built', { tile: spot, type: 'PARTNER' });
    }
    const first = [...g.partners.values()][0];
    if (first.reach < 2) g.grow(first, true);
    const { skipSignups, insightReward } = g.econ.tutorial;
    g.resources.SIGNUPS = Math.max(g.resources.SIGNUPS, skipSignups);
    g.give('PITY', insightReward, -1, 'tutorial');
    g.emit('tutorial', { finished: null, text: '', done: true, skipped: true });
  }

  /**
   * What to show right now.
   * @returns {{step:number, total:number, text:string, target:number, button:null|'build'|'liberate'}|null}
   */
  goal() {
    if (this.done) return null;
    const g = this.game;
    const here = g.here;
    const text = TUTORIAL[this.current];
    const make = (line, target, button = null, n = 0) => ({
      step: this.step + 1, total: STEPS.length, id: this.current, text: line.replace('{n}', n), target, button,
    });
    const partner = [...g.partners.values()][0];
    const nearestFarm = () => g.nearest(here, (t) => g.canChange(t)) ?? this.home;

    switch (this.current) {
      case 'partner': {
        const at = here === this.home || (g.isOpen(here) && g.sphere.neighboursOf(this.home).includes(here));
        return make(at ? text.act : text.go, this.home, at ? 'build' : null);
      }
      case 'gather': {
        const [farm] = g.workingOn();
        return farm === undefined ? make(text.go, nearestFarm()) : make(text.act, farm);
      }
      case 'liberate': {
        const at = g.readyNear().length > 0;
        const target = g.state[this.farm] === STATE.READY
          ? this.farm
          : g.nearest(here, (t) => g.state[t] === STATE.READY) ?? nearestFarm();
        return make(at ? text.act : text.go, target, at ? 'liberate' : null);
      }
      case 'grow': {
        const missing = g.econ.tutorial.forestCost - g.resources.SIGNUPS;
        if (missing > 0) return make(text.need, nearestFarm(), null, missing);
        const freed = (t) => g.isSite(t) && g.state[t] === STATE.FREED;
        if (freed(here)) return make(text.act, here, 'build');
        return make(text.go, freed(this.farm) ? this.farm : g.nearest(here, freed) ?? this.home);
      }
      default: {
        const missing = partner.left - g.resources.SIGNUPS;
        if (missing > 0) return make(text.need, nearestFarm(), null, missing);
        return make(g.partnerNear() === partner ? text.act : text.go, partner.tile);
      }
    }
  }

  toSave() {
    return { step: this.step, farm: this.farm, home: this.home, done: this.done };
  }

  load(data) {
    Object.assign(this, { step: data.step, farm: data.farm, home: data.home, done: data.done });
  }
}
