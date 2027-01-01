/**
 * A short lesson about something that just opened: where it is, and what it does. It looks like a step of the
 * tutorial. Is it not possible right now, then it waits. The texts are in config/levels.js.
 */
import { STYLES, WILD } from '../config/content.js';
import { UNLOCKS } from '../config/levels.js';
import { list } from './save.js';

const EVERY = 0.25; // seconds between two looks around
const PATIENCE = 60; // seconds that a step waits for you
const PAUSE = 2; // seconds before the next try
const CLOSE = 12; // steps

/** A place close by where you can build. @param {string|false|undefined} what the building or look to begin with */
function site(game, what) {
  const target = what ? game.nearest(game.here, (t) => game.isSite(t) && game.reach[t] > 0, CLOSE) : undefined;
  return target !== undefined && { what, target, there: target === game.here, button: 'build' };
}
/** The kinds of buildings you have. */
const mine = (game) => Object.keys(STYLES).filter((type) => game.count(type) > 0);
const tool = (name) => () => ({ tool: name });
/** The one that waits for its photo. */
const animal = ({ wildlife: { subject } }) => subject && { target: subject.tile, button: 'photo' };
/** You opened a menu. */
const menu = (name) => ['opened', (e) => e.menu === name];

/**
 * Without `when` it always makes sense. `begin` makes it possible. `show` is where to look: a tile for the arrow, a
 * button at the bottom, or a tool at the edge of the screen, and `what` to begin with in the build menu. It gives
 * nothing when it is not possible. `until` is the event that ends the step.
 */
export const STEPS = {
  photos: {
    begin: ({ wildlife }) => wildlife.invite({ seconds: PATIENCE - 5 }),
    steps: [
      { show: animal, until: ['photo'] },
      { show: tool('animals'), until: menu('animals') },
    ],
  },
  people: {
    begin: ({ talks }) => talks.closest(CLOSE) ?? talks.invite(),
    steps: [{
      show({ here, talks }) {
        const who = talks.closest(CLOSE + 2);
        return who && { target: who.tile, there: talks.near(here) === who, button: 'talk', name: who.name };
      },
      until: ['talked'],
    }],
  },
  today: { steps: [{ show: tool('today'), until: menu('today') }] },
  wild: {
    steps: [{
      show: (game) => site(game, game.wild.room > 0 && 'MEADOW'),
      until: ['built', ({ type }) => type in WILD],
    }],
  },
  travel: { steps: [{ show: tool('travel'), until: ['landed'] }] },
  rolls: {
    when: ({ rolls }) => !rolls.current,
    begin: ({ rolls }) => rolls.bag || rolls.find(),
    steps: [
      { show: ({ rolls }) => rolls.canOpen && { tool: 'animals' }, until: ['rollopened'] },
      { show: animal, until: ['photo'] },
    ],
  },
  walk: {
    steps: [{
      show: (game) => game.resources.PITY > 0 && !game.workingOn().length &&
        game.nearest(game.here, (t) => game.canChange(t), CLOSE) !== undefined && { tool: 'walk' },
      until: ['autowalk'],
    }],
  },
  looks: {
    steps: [{
      show: (game) => site(game, mine(game).flatMap((type) => STYLES[type])
        .find((look) => game.workshop.canUnlock(look))),
      until: ['unlocked'],
    }],
  },
  questions: { steps: [{ show: tool('question'), until: menu('info') }] },
  better: {
    steps: [{
      show: (game) => site(game, mine(game).find((type) => game.workshop.canSpare(type))),
      until: ['improved'],
    }],
  },
  guardians: { steps: [{ show: tool('travel'), until: menu('region') }] },
  laws: {
    steps: [{ show: ({ laws }) => laws.regions.some((id) => laws.ready(id)) && { tool: 'travel' }, until: ['law'] }],
  },
  stars: { steps: [{ show: tool('travel'), until: menu('region') }] },
  shop: { steps: [{ show: tool('menu'), until: menu('shop') }] },
  real: { steps: [{ show: tool('today'), until: menu('today') }] },
};

export class Guide {
  constructor(game) {
    this.game = game;
    this.waiting = []; // what still needs its lesson, also the one you are in
    this.active = null;
    this.step = 0;
    this.time = 0; // seconds in this step
    this.timer = 0;
    /** What to show right now, like a step of the tutorial. @type {ReturnType<Guide['look']>} */
    this.goal = null;
    game.on('level', ({ opens: [id] }) => id in STEPS && this.waiting.push(id));
    const events = Object.values(STEPS).flatMap(({ steps }) => steps.map(({ until }) => until[0]));
    for (const type of new Set(events)) game.on(type, (e) => this.#hear(type, e));
  }

  /**
   * @returns {{step:number, total:number, text:string, target?:number, button?:string, tool?:string,
   *   what?:string}|null}
   */
  look() {
    const { steps } = STEPS[this.active], place = steps[this.step].show(this.game);
    if (!place) return null;
    const line = UNLOCKS.find(({ id }) => id === this.active).lesson[this.step];
    const { there = true, name, button, ...where } = place;
    const text = (line.go ? line[there ? 'act' : 'go'] : line).replace('{name}', name);
    return { ...where, button: there ? button : null, step: this.step + 1, total: steps.length, text };
  }

  update(dt) {
    this.time += dt;
    this.timer -= dt;
    if (this.timer > 0 || !this.waiting.length) return;
    this.timer = EVERY;
    if (!this.active) this.#next();
    else if (this.time > PATIENCE) this.skip();
    else if (!(this.goal = this.look())) this.#pause();
  }
  /** The first one that is possible. */
  #next() {
    this.step = this.time = 0;
    for (this.active of this.waiting.filter((id) => this.can(id))) {
      STEPS[this.active].begin?.(this.game);
      this.goal = this.look();
      if (this.goal) return;
    }
    this.#pause();
  }
  /** Not now. */
  #pause() {
    this.active = this.goal = null;
    this.timer = PAUSE;
  }
  /** Enough of this one. */
  skip() {
    this.waiting = this.waiting.filter((id) => id !== this.active);
    this.#pause();
  }
  /** Is there a lesson about this that can begin right now? */
  can(id) {
    const { when = () => true, begin, steps: [first] } = STEPS[id] ?? { steps: [] };
    return Boolean(when(this.game) && (begin || first?.show(this.game)));
  }
  /** This one now, also when you had it before. */
  again(id) {
    this.waiting = [id, ...this.waiting.filter((other) => other !== id)];
    this.active = this.goal = null;
    this.timer = 0;
  }

  #hear(type, event) {
    if (!this.active) return;
    const { steps } = STEPS[this.active], [wanted, test] = steps[this.step].until;
    if (type !== wanted || (test && !test(event))) return;
    const id = this.active, done = ++this.step >= steps.length;
    this.time = 0;
    if (done) this.skip();
    else this.goal = this.look();
    this.game.emit('lesson', { id, done });
  }

  toSave() {
    return this.waiting;
  }
  /** @param {string[]} [news] what opened since this planet was saved */
  load(data, news = []) {
    this.waiting = [...new Set([...list(data), ...news])].filter((id) => id in STEPS);
    this.active = this.goal = null;
  }
}
