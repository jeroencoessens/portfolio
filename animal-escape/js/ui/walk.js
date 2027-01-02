/** What is around the world on a planet that is free: the way back, and a parade with how far everybody came. */
import { PARADE as RULES } from '../config/economy.js';
import { LABELS, PARADE, PLANETS } from '../config/words.js';
import { again, button, el, icon } from './dom.js';
import { starsOf } from './parts.js';

const MOST = RULES.stars.at(-1);

export class Walk {
  /** @param {HTMLElement} root @param {{picture:(who:object) => HTMLElement, pixels:(place:object, up:number) => {x:number, y:number}}} o */
  constructor(root, { picture, pixels }) {
    this.picture = picture;
    this.pixels = pixels;
    this.back = button('chip.back', { on: { click: () => this.on.back() } });
    this.head = el('div.head');
    this.throws = el('output.purse', { title: LABELS.throws, 'aria-label': LABELS.throws }, icon('die'), (this.left = el('b')));
    this.help = button('round.small', { label: LABELS.guide, on: { click: () => this.on.help() } }, icon('help'));
    this.start = button('button.gold.large', { on: { click: () => this.on.start() } }, icon('paw'), PARADE.name);
    this.options = el('div.options');
    this.steps = el('b.many');
    this.goals = RULES.stars.map((least) => el('span', { style: { left: `${(least / MOST) * 100}%` } }, icon('star'), el('i', {}, String(least))));
    this.score = el('div.score', { role: 'status', 'aria-label': LABELS.steps }, this.steps, (this.bar = el('span.road', {}, this.goals)));
    this.node = el('div.walk', {},
      el('div.top', {}, el('div.left', {}, this.back), this.head, el('div.right', {}, this.help, this.throws)),
      el('div.bottom', {}, this.start, this.options));
    this.marks = el('div.marks', { 'aria-hidden': 'true' });
    this.node.inert = true;
    root.append(this.marks, this.node);
    window.addEventListener('keydown', (event) => this.pick?.(Number(event.key) - 1));
  }

  /** @param {{name:string, stars:number, best:number}} planet @param {{back:() => void, start:() => void, help:() => void}} on */
  show({ name, stars, best }, on) {
    this.on = on;
    this.back.disabled = false;
    this.node.classList.remove('runs');
    this.back.replaceChildren(icon('planet'), el('b', {}, PLANETS.back));
    this.head.replaceChildren(el('h2', {}, name), el('div.state', {}, starsOf(stars), best ? el('b', {}, String(best)) : null));
    this.node.classList.add('there');
    this.node.inert = false;
  }
  hide() {
    this.node.classList.remove('there');
    this.node.inert = true;
    this.#mark([]);
  }

  /** A parade begins. @param {number} throws @param {{back:() => void}} on */
  run(throws, { back }) {
    this.on = {
      back: () => {
        this.back.disabled = true; // what moves now comes to its end first
        back();
      },
    };
    this.back.disabled = false;
    this.back.replaceChildren(icon('check'), el('b', {}, PLANETS.stop));
    this.head.replaceChildren(this.score);
    this.count(0);
    this.left.textContent = throws;
    this.options.replaceChildren();
    this.node.classList.add('runs');
  }
  /** It is over, also when you could still choose. */
  stop() {
    this.pick = null;
    this.back.disabled = true;
    this.options.replaceChildren();
    this.#mark([]);
  }
  /** So many steps together. @returns {boolean} whether that is a new star */
  count(steps) {
    const before = this.stars, stars = RULES.stars.filter((least) => steps >= least).length;
    this.stars = stars;
    this.steps.textContent = steps;
    this.bar.style.setProperty('--part', Math.min(1, steps / MOST));
    this.goals.forEach((goal, i) => goal.classList.toggle('on', i < stars));
    return stars > before;
  }
  /** So many throws are left. */
  set(throws) {
    const more = throws > Number(this.left.textContent);
    this.left.textContent = throws;
    if (more) again(this.throws, 'pops');
  }

  /**
   * Where do you go? @param {{steps:number, tile:number, who?:object, again:boolean, dice:number[], place:object}[]} options
   * @param {number} size how many walk: every tile counts for all of them
   * @returns {Promise<number>} which one
   */
  choose(options, size) {
    this.#mark(options);
    return new Promise((done) => {
      const pick = (i) => {
        if (this.pick !== pick || !options[i]) return;
        this.pick = null;
        this.options.replaceChildren();
        this.#mark([]);
        done(i);
      };
      this.pick = pick;
      this.options.replaceChildren(...options.map((one, i) => this.#option(one, size, () => pick(i))));
      this.options.firstChild.focus({ preventScroll: true });
    });
  }
  /** One of them: who stands there, with which dice, how far, and what that counts for everybody. */
  #option({ steps, who, again: more, dice }, size, click) {
    const there = who ? this.picture(who) : more && icon('butterfly');
    return button('option', { label: `${steps}${who ? `: ${who.name}` : ''}`, on: { click } },
      there && el('span.who', {}, there), el('span.dice', {}, dice.map((n) => icon(n))), el('b', {}, String(steps)), el('span.adds', {}, icon('star'), `+${steps * size}`));
  }
  /** Numbers over the tiles. */
  #mark(options) {
    this.places = options.map(({ place }) => place);
    this.tags = options.map(({ steps }) => el('span.mark', {}, String(steps)));
    this.marks.replaceChildren(...this.tags);
    this.place();
  }
  /** Where they are now, as the camera moves. In the distance they stand on top of each other. */
  place() {
    let last = null;
    this.places?.forEach((place, i) => {
      const at = this.pixels(place, 1.5);
      if (last && Math.abs(at.x - last.x) < 44) at.y = Math.min(at.y, last.y - 29);
      this.tags[i].style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
      last = at;
    });
  }
}
