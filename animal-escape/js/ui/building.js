/**
 * The panel for building: how far the planet is, the five places, and what the next step of one brings. You never wait for
 * it: every tap is a step, and while you hold the button it builds on. The world stays in sight above it.
 */
import { PLACES as RULES, STEPS } from '../config/economy.js';
import { look } from '../config/planets.js';
import { LABELS, PLACES, SHEETS } from '../config/words.js';
import { again, button, el, icon, press, short } from './dom.js';
import { inColor, percent, placeName } from './parts.js';

const PACE = 320; // milliseconds between two steps while you hold the button
const REST = 800; // and before it goes on with another place, so you see what you built
const TRIP = 600; // and until the camera is there
const DONE = 1400; // and when all of them are ready
const ALL = RULES.length * STEPS.length;

export class Building {
  /**
   * @param {import('./sheets.js').Sheets} sheets @param {import('../sim/game.js').Game} game
   * @param {{look:(i:number) => void, build:(i:number) => void, lacks:() => void, held:() => void, note?:string | null}} on
   *   build: one step, at once; lacks: you need more hearts; note: something to know, the first time
   */
  constructor(sheets, game, { note = null, ...on }) {
    Object.assign(this, { sheets, game, on });
    const { planet } = game.state, name = ({ id }) => placeName(id, planet);
    this.part = el('b');
    this.bar = el('span.bar', {}, this.part);
    this.places = RULES.map((rule, i) => button('place', { label: name(rule), on: { click: () => this.#choose(i) } },
      el('span.sign', {}, icon(rule.id)), el('span.steps', {}, STEPS.map(() => el('i')))));
    this.about = el('div');
    this.cost = el('b');
    this.go = button('button.gold.go', { 'data-first': true }, icon('build'), icon('heart', 'red'), this.cost);
    this.ready = el('span.ready', { role: 'img', 'aria-label': SHEETS.build.ready }, icon('check'));
    press(this.go, {
      tap: () => this.#step(),
      hold: () => {
        on.held();
        this.until = 0; // before this moment it does not build on
        this.#step();
        this.timer = setInterval(() => performance.now() > this.until && this.#step(), PACE);
      },
      release: () => clearInterval(this.timer),
    });
    this.node = el('section.panel', {},
      el('div.goal', { title: SHEETS.build.part }, el('b', {}, look(planet).name), this.bar, icon('paw')),
      note && el('p.why', {}, note),
      el('div.places', {}, this.places),
      el('div.about.site', {}, this.about, this.go, this.ready),
      sheets.closer());
  }

  /** @returns {Promise<void>} when you have seen enough */
  async open() {
    this.chosen = this.#best();
    this.#draw();
    this.on.look(this.chosen);
    await this.sheets.show(this.node, { label: LABELS.build, scrim: false, closes: false });
    clearInterval(this.timer);
    clearTimeout(this.moving);
  }

  /** The place you probably want now: one you can build, first of all what is broken, and then what costs the least. */
  #best() {
    const { game } = this, { broken } = game.state, open = RULES.map((_, i) => i).filter((i) => game.cost(i) !== null);
    return open.sort((a, b) => game.canBuild(b) - game.canBuild(a) || broken[b] - broken[a] || game.cost(a) - game.cost(b))[0] ?? 0;
  }
  #choose(i) {
    clearTimeout(this.moving);
    if (this.chosen === i) return;
    this.sheets.tap();
    this.chosen = i;
    this.on.look(i);
    this.#draw();
  }

  /** One step of the place you chose. */
  #step() {
    const { game, chosen } = this;
    if (game.done || game.cost(chosen) === null) return;
    if (!game.canBuild(chosen)) {
      clearInterval(this.timer);
      again(this.go, 'shakes');
      this.on.lacks();
      return;
    }
    this.on.build(chosen);
    this.#draw();
    for (const node of [this.go, this.places[chosen]]) again(node, 'pops');
    if (game.done) this.moving = setTimeout(() => this.sheets.close(null), DONE);
    if (game.done || game.canBuild(chosen)) return;
    // This one is ready, or too much now. Maybe there is another one.
    const next = this.#best();
    if (next === chosen || !(game.canBuild(next) || game.cost(chosen) === null)) return;
    this.until = performance.now() + REST + TRIP;
    clearTimeout(this.moving);
    this.moving = setTimeout(() => this.#choose(next), REST);
  }

  #draw() {
    const { game, chosen } = this, { planet, hearts, places, broken } = game.state, cost = game.cost(chosen), { id } = RULES[chosen];
    this.bar.style.setProperty('--part', game.progress);
    this.part.textContent = `${game.built} / ${ALL}`;
    this.places.forEach((node, i) => {
      const have = places[i] - (broken[i] ? 1 : 0);
      const is = { chosen: i === chosen, can: game.canBuild(i), broken: broken[i], full: have === STEPS.length };
      for (const [name, on] of Object.entries(is)) node.classList.toggle(name, on);
      node.setAttribute('aria-pressed', String(i === chosen));
      node.lastChild.childNodes.forEach((dot, k) => dot.classList.toggle('on', k < have));
    });
    this.about.replaceChildren(el('h3', {}, placeName(id, planet)), el('p', {}, PLACES[id].text), this.#gives());
    this.go.hidden = cost === null;
    this.ready.hidden = cost !== null;
    if (cost === null) return;
    this.cost.textContent = short(cost);
    this.go.classList.toggle('short', !game.canBuild(chosen));
    this.go.style.setProperty('--part', Math.min(1, hearts / cost));
    this.go.setAttribute('aria-label', `${broken[chosen] ? SHEETS.build.repair : LABELS.build}: ${short(cost)}`);
  }
  /** What this place brings now, and after the next step. While it is broken that is nothing, until you repair it. */
  #gives() {
    const { game, chosen } = this, { id, bonus, watch = [] } = RULES[chosen], steps = game.state.places[chosen], broken = game.state.broken[chosen];
    const then = broken ? steps : steps + 1, ready = then > STEPS.length;
    return el('p.gives', {}, inColor(PLACES[id].sign),
      steps > 0 && el('span', {}, percent(broken ? 0 : bonus * steps)),
      steps > 0 && !ready && icon('next', 'quiet'),
      !ready && el('b', {}, percent(bonus * then)),
      watch.includes(then) && el('span.gain', {}, icon('lantern'), '+1'));
  }
}
