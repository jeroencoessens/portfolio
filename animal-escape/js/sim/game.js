/**
 * The rules. Nothing here draws or waits: every move returns a list of what happened, and the director shows it.
 * The state is plain data, so it can be saved at any moment, also halfway a shed.
 */
import {
  BOARD, COST, DAY, DEMO, DICE, FOUND, FREE, FRIENDS, GIFTS, GROWS, GROWTH, HEARTS, MUD, PEN, PLACES, PLANT, SHED, STEPS,
  SURPRISES, TASKS, TIMES, TRUCK, VISIT, VISITORS, WATCH,
} from '../config/economy.js';
import { FAMILIES, HERO, LEAP, MORE } from '../config/friends.js';
import { hash, pick, seeded, shuffle, weighted } from './random.js';

const HOUR = 3600e3;
const LAP = BOARD.length;
export const PLANETS = FAMILIES.length;
/** The first rolls of a new player: a shed, a meadow and another roll, neighbours, a meadow. */
const FIRST_ROLLS = [[2, 3], [4, 4], [3, 2], [5, 4]];
const FIRST_SHED = ['animal', 'animal', 'animal', 'lamp', 'animal', 'lamp', 'animal', 'animal', 'lamp'];

const last = (list, i) => list[Math.min(i, list.length - 1)];
const sum = (list) => list.reduce((all, n) => all + n, 0);

/** Two digits that count, and the rest zeros. */
export function tidy(n) {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1);
  return Math.round(Math.round((n / unit) * 2) / 2 * unit);
}
/** The day where you are, as 2027-01-31. */
const today = (time) => {
  const d = new Date(time);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

/** Who a friend is. @param {number} planet @param {number} n 0 to 11 */
export function friend(planet, n) {
  const family = Math.floor(n / FRIENDS.family), { kind, young, friends } = FAMILIES[planet % PLANETS][family];
  const [own, about, small = false] = friends[n % FRIENDS.family];
  const known = planet < PLANETS;
  const name = known ? own : MORE[Math.floor(hash(planet, n, 5) * MORE.length)];
  return {
    planet, n, family, name, young: small, kind: (small && young) || kind, leaps: LEAP[kind],
    about: known ? about : '', number: 1000 + Math.floor(hash(planet, n, 3) * 9000),
  };
}

const planetState = () => ({
  meadows: Array(LAP).fill(0),
  places: PLACES.map(() => 0),
  broken: PLACES.map(() => false),
  home: [],
});
const fresh = (now) => ({
  version: 1, planet: 0, at: 0, laps: 0, rolls: 0,
  dice: DICE.start, diceAt: now, hearts: 0, watch: WATCH.start, times: 0,
  ...planetState(),
  unlucky: 0, freed: 0, gifts: 0, leap: true, runner: null,
  again: 0, rainbow: false, reporter: false, truck: null, waiting: null, found: [],
  day: null, away: now, visits: 0, sheds: 0, won: false,
});

export class Game {
  /** @param {{saved?:object, now?:() => number, random?:() => number}} [o] */
  constructor({ saved = null, now = () => Date.now(), random = Math.random } = {}) {
    this.now = now;
    this.random = random;
    this.state = saved ? { ...fresh(now()), ...saved } : fresh(now());
    if (!saved?.found) this.#scatter();
    this.morning();
  }

  // ── What you can ask ──────────────────────────────────────────────────

  get scale() {
    return GROWTH ** Math.min(this.state.planet, GROWS);
  }
  get cap() {
    return DICE.cap + DICE.capPerPlanet * Math.min(this.state.planet, PLANETS);
  }
  /** Friends with a name, of all planets. */
  get known() {
    return this.state.planet * FRIENDS.planet + this.state.home.length;
  }
  /** The steps of the multiplier that are open. */
  get steps() {
    return TIMES.filter(({ friends }) => this.known >= friends);
  }
  /** How many run along now, limited by the dice you have. */
  get times() {
    const { times, dice } = this.state;
    let i = Math.min(times, this.steps.length - 1);
    while (i > 0 && TIMES[i].times > dice) i--;
    return TIMES[i].times;
  }
  /** The next step of the multiplier, or nothing. */
  get nextTimes() {
    return TIMES[this.steps.length];
  }
  get mostWatch() {
    const lookout = PLACES.findIndex(({ watch }) => watch), steps = this.#works(lookout);
    return WATCH.most + PLACES[lookout].watch.filter((step) => step <= steps).length;
  }
  get built() {
    return sum(this.state.places);
  }
  /** Of this planet, 0 to 1. */
  get progress() {
    return this.built / (PLACES.length * STEPS.length);
  }
  get done() {
    return this.built === PLACES.length * STEPS.length && !this.state.broken.includes(true);
  }
  get runner() {
    const { runner } = this.state;
    return runner ? friend(...runner) : { ...HERO, leaps: LEAP[HERO.kind], young: false };
  }
  get canRoll() {
    const { waiting, again, dice } = this.state;
    return !waiting && !this.done && (again > 0 || dice >= 1);
  }
  get canLeap() {
    return this.state.leap && !this.state.waiting && !this.state.again && !this.done && this.state.rolls > 2;
  }
  /** Animals until the next gift, and the dice in it. */
  get gift() {
    const { first, more, most, dice } = GIFTS, { gifts, freed } = this.state;
    const growing = Math.min(gifts, Math.ceil((most - first) / more)), size = Math.min(most, first + gifts * more);
    const from = growing * first + (more * growing * (growing - 1)) / 2 + (gifts - growing) * most;
    return { from, size, have: freed - from, dice: Math.max(2, Math.round(size * dice)) };
  }
  /** Milliseconds until the next die. */
  get nextDie() {
    return this.state.dice >= this.cap ? 0 : Math.max(0, this.state.diceAt + DICE.seconds * 1000 - this.now());
  }

  /** Steps of a place that do their work: none while it is broken. */
  #works(i) {
    return this.state.broken[i] ? 0 : this.state.places[i];
  }
  bonus(id) {
    const i = PLACES.findIndex((place) => place.id === id);
    return this.#works(i) * PLACES[i].bonus;
  }
  #price(i, step) {
    return tidy(last(COST, this.state.planet) * PLACES[i].cost * STEPS[step] * this.scale);
  }
  /** What the next step costs, or the repair. Nothing when it is ready. */
  cost(i) {
    const { places, broken } = this.state;
    if (broken[i]) return tidy(this.#price(i, places[i] - 1) * VISIT.repair);
    return places[i] < STEPS.length ? this.#price(i, places[i]) : null;
  }
  canBuild(i) {
    const cost = this.cost(i);
    return cost !== null && this.state.hearts >= cost;
  }
  /** Hearts for landing on a meadow now, for one die. */
  worth(tile) {
    return HEARTS.meadow * (1 + HEARTS.planted * this.state.meadows[tile]) * (1 + this.bonus('garden')) * this.scale;
  }

  // ── Dice that come back, and what happened while you were away ────────

  /** @returns {number} how many came */
  refill() {
    const { state } = this, each = DICE.seconds * 1000, now = this.now();
    if (now < state.diceAt) state.diceAt = now; // the clock went back
    if (state.dice >= this.cap) {
      state.diceAt = now;
      return 0;
    }
    const came = Math.min(this.cap - state.dice, Math.floor((now - state.diceAt) / each));
    state.dice += came;
    state.diceAt = state.dice >= this.cap ? now : state.diceAt + came * each;
    return came;
  }

  /** You are back. @returns {{hearts:number, visits:object[]} | null} */
  welcome() {
    const { state } = this, now = this.now(), hours = (now - state.away) / HOUR;
    state.away = now;
    this.refill();
    this.morning();
    if (hours < VISITORS.least || state.waiting) return null;
    const hearts = tidy(Math.min(hours, VISITORS.hours) * VISITORS.hearts * this.built * this.scale);
    state.hearts += hearts;
    state.visits += hours / VISIT.hours;
    const visits = [];
    for (let i = Math.min(VISIT.most, Math.floor(state.visits)); i > 0; i--) visits.push(this.#visit());
    state.visits %= 1;
    return hearts || visits.length ? { hearts, visits } : null;
  }

  /** A new day has a gift and three things to do. */
  morning() {
    const date = today(this.now());
    if (this.state.day?.date === date) return;
    const random = seeded(Math.floor(hash(...date.split('-').map(Number)) * 1e9));
    const tasks = shuffle(TASKS, random).slice(0, 3).map(({ id, n }) => ({ id, n, have: 0, paid: false }));
    this.state.day = { date, gift: false, tasks, all: false };
  }

  // ── Turns ─────────────────────────────────────────────────────────────

  roll() {
    if (!this.canRoll) return null;
    this.refill();
    this.morning();
    const { state } = this, events = [];
    const times = state.again || this.times;
    if (!state.again) {
      if (state.dice >= this.cap) state.diceAt = this.now();
      state.dice -= times;
    }
    state.again = 0;
    const dice = FIRST_ROLLS[state.rolls] ?? [this.#die(), this.#die()], double = dice[0] === dice[1];
    state.rolls++;
    this.#count('roll', 1);
    const more = state.rainbow ? SURPRISES.rainbow.more : 1;
    state.rainbow = false;
    events.push({ type: 'dice', dice, times, double, more });
    this.#run(dice[0] + dice[1], times, more, events);
    if (double) {
      state.again = times;
      events.push({ type: 'again' });
    }
    this.#drive(events);
    return events;
  }

  /** Once in every lap: exactly as far as this animal leaps, with the friends that ran along last. */
  leap() {
    if (!this.canLeap) return null;
    const { state } = this, events = [], { leaps } = this.runner;
    state.leap = false;
    events.push({ type: 'leap', leaps });
    this.#run(leaps, state.ran ?? 1, 1, events);
    return events;
  }

  #die() {
    return 1 + Math.floor(this.random() * 6);
  }

  #run(length, times, more, events) {
    const { state } = this, steps = [], from = state.at;
    state.ran = times;
    for (let i = 1; i <= length; i++) {
      const tile = (from + i) % LAP, step = { tile }, exact = i === length;
      state.at = tile;
      if (state.found.includes(tile)) {
        state.found = state.found.filter((t) => t !== tile);
        step.found = this.#earn(HEARTS.found, times * more);
      }
      if (tile === 0) step.home = this.#home(times * more, exact);
      steps.push(step);
      if (state.truck && state.truck.at === tile) {
        step.truck = this.#stop(times, more, exact);
      }
    }
    events.push({ type: 'run', from, steps });
    for (const { truck } of steps) if (truck) events.push(...this.#free(TRUCK.animals, times));
    events.push(...this.#land(state.at, times, more));
  }

  #earn(hearts, times) {
    const n = tidy(hearts * this.scale * times);
    this.state.hearts += n;
    return n;
  }
  #give(dice) {
    this.state.dice += dice;
    return dice;
  }

  #home(times, exact) {
    const { state } = this;
    state.laps++;
    state.leap = true;
    this.#count('lap', 1);
    this.#scatter();
    return { exact, hearts: this.#earn(HEARTS.lap * (1 + this.bonus('lookout')) * (exact ? 2 : 1), times) };
  }

  /** New hearts along the route. */
  #scatter() {
    const free = BOARD.map((kind, i) => i).filter((i) => i > 0);
    this.state.found = shuffle(free, this.random).slice(0, FOUND);
  }

  #land(tile, times, more) {
    const { state } = this, kind = BOARD[tile];
    switch (kind) {
      case 'meadow': {
        const hearts = this.#earn(this.worth(tile) / this.scale, times * more), before = state.meadows[tile];
        const [, steps] = PLANT.steps.filter(([from]) => times >= from).pop();
        state.meadows[tile] = Math.min(PLANT.most, before + steps);
        if (state.meadows[tile] > before) this.#count('plant', 1);
        return [{ type: 'meadow', tile, hearts, before, grown: state.meadows[tile] }];
      }
      case 'watch': {
        if (state.watch < this.mostWatch) {
          state.watch++;
          return [{ type: 'watch', watch: state.watch }];
        }
        return [{ type: 'watch', watch: state.watch, full: true, hearts: this.#earn(HEARTS.watch, times * more) }];
      }
      case 'mud': return [{ type: 'mud', dice: this.#give(Math.round((MUD.dice + this.bonus('pond')) * times)) }];
      case 'shed': {
        const lamps = state.reporter ? SHED.kind : SHED.lamps;
        const behind = Array.from({ length: SHED.doors }, (_, i) => (i < lamps ? 'lamp' : 'animal'));
        const doors = state.sheds ? shuffle(behind, this.random) : FIRST_SHED;
        state.waiting = { kind: 'shed', times, more, doors, opened: [], kindly: state.reporter };
        state.reporter = false;
        state.sheds++;
        this.#count('shed', 1);
        return [{ type: 'shed', tile }];
      }
      case 'pen':
        state.waiting = { kind: 'pen', times, more, tries: PEN.tries };
        return [{ type: 'pen', tile }];
      case 'surprise': return this.#surprise(times, more);
      default: return [];
    }
  }

  // ── Sheds, pens and choices: they wait for you ────────────────────────

  /**
   * Open a door of the shed. Whoever is behind it is free, whatever comes next.
   * @param {number} door 0 to 8
   * @returns {{found:string, lamps:number, out:number, events:object[] | null}} events when you have to go
   */
  open(door) {
    const { waiting } = this.state;
    if (waiting?.kind !== 'shed' || waiting.opened.some((one) => one.door === door)) return null;
    const found = waiting.doors[waiting.opened.length];
    waiting.opened.push({ door, found });
    const count = (what) => waiting.opened.filter((one) => one.found === what).length;
    const lamps = count('lamp'), out = count('animal');
    const all = waiting.doors.filter((one) => one === 'animal').length;
    return { found, lamps, out, events: lamps >= SHED.run || out === all ? this.#leaveShed(out) : null };
  }
  #leaveShed(out) {
    const { times, more } = this.state.waiting;
    this.state.waiting = null;
    const hearts = out ? this.#earn(HEARTS.animal * out * (1 + this.bonus('shelter')), times * more) : 0;
    return [{ type: 'out', animals: out * times, hearts }, ...(out ? this.#free(out, times) : [])];
  }

  /** Roll for a double. @returns {{dice:number[], out:boolean, tries:number, events:object[] | null}} */
  tryPen() {
    const { waiting } = this.state;
    if (waiting?.kind !== 'pen') return null;
    const dice = [this.#die(), this.#die()], out = dice[0] === dice[1], tries = --waiting.tries;
    if (!out && tries) return { dice, out, tries, events: null };
    const { times, more } = waiting;
    this.state.waiting = null;
    const hearts = this.#earn(out ? HEARTS.pen * (1 + this.bonus('shelter')) : HEARTS.penStays, times * more);
    const animals = out ? PEN.animals : 1;
    return { dice, out, tries, events: [{ type: 'out', animals: animals * times, hearts }, ...this.#free(animals, times)] };
  }

  /** What the well can give you. */
  get wishes() {
    const { times, more } = this.state.waiting, { dice, hearts } = SURPRISES.well;
    return { dice: dice * times, hearts: tidy(hearts * this.scale * times * more) };
  }
  /** @param {'dice' | 'hearts'} what you wish for */
  wish(what) {
    const { state } = this;
    if (state.waiting?.kind !== 'well') return null;
    const amount = this.wishes[what];
    state.waiting = null;
    state[what] += amount;
    return { [what]: amount };
  }

  #surprise(times, more) {
    const { state } = this;
    const id = state.rolls < 4 ? 'neighbour' : weighted(SURPRISES, this.random), rule = SURPRISES[id];
    const event = { type: 'surprise', id }, all = [event];
    this.#count('surprise', 1);
    switch (id) {
      case 'path': {
        let far = 1;
        while (BOARD[(state.at + far) % LAP] !== 'shed') far++;
        this.#run(far, times, more, all);
        break;
      }
      case 'butterflies': {
        event.meadows = [];
        for (let i = 1; event.meadows.length < rule.meadows && i < LAP; i++) {
          const tile = (state.at + i) % LAP;
          if (BOARD[tile] !== 'meadow') continue;
          state.meadows[tile] = Math.min(PLANT.most, state.meadows[tile] + 1);
          event.meadows.push({ tile, grown: state.meadows[tile] });
        }
        this.#count('plant', rule.meadows);
        break;
      }
      case 'squirrel': event.dice = this.#give(rule.dice * times); break;
      case 'neighbour': event.hearts = this.#earn(rule.hearts, times * more); break;
      case 'school':
        if (state.watch < this.mostWatch) event.watch = ++state.watch;
        else event.hearts = this.#earn(HEARTS.watch, times * more);
        break;
      case 'bees': event.hearts = this.#earn(rule.hearts * Math.max(rule.least, sum(state.meadows)), times * more); break;
      case 'party': event.hearts = this.#earn(rule.hearts * Math.max(rule.least, state.home.length), times * more); break;
      case 'well': state.waiting = { kind: 'well', times, more }; break;
      case 'reporter': state.reporter = true; break;
      case 'rainbow': state.rainbow = true; break;
    }
    return all;
  }

  // ── Everybody you free ────────────────────────────────────────────────

  #free(animals, times) {
    const { state } = this, events = [];
    state.freed += animals * times;
    this.#count('free', animals * times);
    events.push(...this.#meet(times), ...this.#unwrap());
    return events;
  }
  /** Gifts for everybody who is free now. */
  #unwrap() {
    const events = [];
    for (let { size, have, dice } = this.gift; have >= size; { size, have, dice } = this.gift) {
      this.state.gifts++;
      events.push({ type: 'gift', dice: this.#give(dice) });
    }
    return events;
  }

  /** Somebody new, maybe. The longer nobody came, the surer it gets. */
  #meet(times) {
    const { state } = this, events = [];
    const chance = last(FRIENDS.chance, state.planet) * (1 + this.bonus('clinic'));
    for (let i = 0; i < times && events.length < FRIENDS.most; i++) {
      const left = this.#missing();
      if (!left.length) break;
      if (this.random() >= chance && ++state.unlucky < FRIENDS.patience / chance) continue;
      state.unlucky = 0;
      // Somebody of a family that waits for them, more often than not.
      const waited = left.filter((n) => state.home.some((m) => this.#family(m) === this.#family(n)));
      events.push(this.#welcome(pick(waited.length && this.random() < 0.6 ? waited : left, this.random)));
    }
    return events;
  }
  #family(n) {
    return Math.floor(n / FRIENDS.family);
  }
  #missing() {
    return Array.from({ length: FRIENDS.planet }, (_, n) => n).filter((n) => !this.state.home.includes(n));
  }
  #welcome(n) {
    const { state } = this;
    state.home.push(n);
    const together = state.home.filter((m) => this.#family(m) === this.#family(n)).length === FRIENDS.family;
    return {
      type: 'friend', who: [state.planet, n], together,
      dice: together ? this.#give(FRIENDS.together + Math.min(state.planet, PLANETS)) : 0,
      opens: TIMES.find(({ friends }) => friends === this.known)?.times,
    };
  }

  // ── The truck ─────────────────────────────────────────────────────────

  /** You are in front of it: everybody in it gets out. */
  #stop(times, more, exact) {
    const hearts = this.#earn(HEARTS.truck * (1 + this.bonus('shelter')) * (exact ? 2 : 1), times * more);
    this.state.truck = null;
    this.#count('truck', 1);
    return { animals: TRUCK.animals * times, hearts, exact };
  }

  /** It drives on, or a new one leaves one of the sheds ahead. */
  #drive(events) {
    const { state } = this, { chance, speed, ahead: [near, far], toHome } = TRUCK;
    if (state.truck) {
      const from = state.truck.at;
      state.truck.at += speed;
      if (state.truck.at >= LAP) {
        state.truck = null;
        const visit = this.#visit();
        events.push({ type: 'drive', from, to: LAP }, { type: 'visit', ...visit });
        if (visit.stopped) events.push(...this.#free(TRUCK.animals, 1)); // the neighbours open it too
      } else events.push({ type: 'drive', from, to: state.truck.at });
      return;
    }
    if (state.rolls < 7 || state.waiting || this.random() >= chance) return;
    const at = BOARD.findIndex((kind, i) =>
      kind === 'shed' && i - state.at >= near && i - state.at <= far && LAP - i >= toHome);
    if (at < 0) return;
    state.truck = { at };
    events.push({ type: 'truck', at });
  }

  /** The truck is at your gate. Nobody has to go back, ever: at worst something gets broken. */
  #visit() {
    const { state } = this;
    if (state.watch > 0) {
      state.watch--;
      return { stopped: true, hearts: this.#earn(HEARTS.watch, 1), watch: state.watch };
    }
    const whole = PLACES.map((_, i) => i).filter((i) => state.places[i] > 0 && !state.broken[i]);
    if (!whole.length || this.done) return { stopped: true, hearts: 0 };
    const place = pick(whole, this.random);
    state.broken[place] = true;
    return { stopped: false, place };
  }

  // ── Building ──────────────────────────────────────────────────────────

  /** @returns {{place:number, step:number, repaired:boolean, done:boolean} | null} */
  build(i) {
    if (!this.canBuild(i)) return null;
    const { state } = this, repaired = state.broken[i];
    state.hearts -= this.cost(i);
    if (repaired) state.broken[i] = false;
    else {
      state.places[i]++;
      this.#count('build', 1);
    }
    return { place: i, step: state.places[i], repaired, done: this.done };
  }

  /** The farm closes. Nobody stays behind. @returns {object[]} */
  finish() {
    if (!this.done) return null;
    const { state } = this, events = this.#missing().map((n) => this.#welcome(n));
    state.freed += FREE.animals;
    events.push(...this.#unwrap());
    const dice = this.#give(FREE.dice + FREE.more * Math.min(state.planet, PLANETS));
    const ended = state.planet === PLANETS - 1;
    state.won ||= ended;
    Object.assign(state, {
      planet: state.planet + 1, ...planetState(), at: 0, truck: null, waiting: null, again: 0, leap: true,
      rainbow: false, reporter: false, unlucky: 0, found: [],
    });
    this.#scatter();
    return [...events, { type: 'free', planet: state.planet - 1, dice, ended }];
  }

  // ── Today ─────────────────────────────────────────────────────────────

  #count(id, n) {
    for (const task of this.state.day?.tasks ?? []) if (task.id === id) task.have = Math.min(task.n, task.have + n);
  }
  /** What waits for you on the page of today. */
  get ready() {
    const { gift, tasks } = this.state.day;
    return (gift ? 0 : 1) + tasks.filter(({ n, have, paid }) => have >= n && !paid).length;
  }
  get breakfast() {
    return { dice: DAY.dice + DAY.more * Math.min(this.state.planet, PLANETS), hearts: tidy(DAY.hearts * this.scale) };
  }
  takeGift() {
    const { day } = this.state;
    if (day.gift) return null;
    day.gift = true;
    const { dice, hearts } = this.breakfast;
    this.state.hearts += hearts;
    return { dice: this.#give(dice), hearts };
  }
  takeTask(i) {
    const { day } = this.state, task = day.tasks[i];
    if (!task || task.paid || task.have < task.n) return null;
    task.paid = true;
    const all = day.tasks.every(({ paid }) => paid);
    return { dice: this.#give(DAY.task + (all ? DAY.all : 0)), all };
  }

  // ── Who runs in front, and a demo ─────────────────────────────────────

  /** @param {[number, number] | null} who a friend that is free, or nothing for Pip */
  lead(who) {
    const { state } = this;
    if (who && who[0] === state.planet && !state.home.includes(who[1])) return;
    state.runner = who;
  }
  setTimes(i) {
    this.state.times = Math.max(0, Math.min(this.steps.length - 1, i));
  }
  demo() {
    this.#give(DEMO.dice);
  }
  /** Everything on this planet gets built. */
  demoFinish() {
    this.state.places = PLACES.map(() => STEPS.length);
    this.state.broken = PLACES.map(() => false);
    Object.assign(this.state, { waiting: null, truck: null, again: 0 });
  }
}
