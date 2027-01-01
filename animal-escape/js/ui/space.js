/**
 * All planets, as you see them from far away: the one in front of you with its name, and below it a row with the others.
 * The first one, when the game starts, has the name of the game.
 */
import { LABELS, PLANETS, TITLE } from '../config/words.js';
import { again, button, el, icon } from './dom.js';
import { starsOf } from './stars.js';

const HEART = ['#ffb3bd', '#ee6f7d']; // the colours of the sanctuary in the row

export class Space {
  /** @param {HTMLElement} root */
  constructor(root) {
    this.name = el('h1');
    this.state = el('div.state');
    this.row = el('div.orbit', { role: 'group', 'aria-label': LABELS.planets });
    this.go = button('button.gold.large', { on: { click: () => this.on.go() } });
    this.node = el('div.space', {}, el('header', {}, this.name, this.state), el('footer', {}, this.row, this.go));
    this.node.inert = true;
    root.append(this.node);
  }
  get there() {
    return this.node.classList.contains('there');
  }

  /**
   * @param {{name:string, state:'home' | 'free' | 'now' | 'later', look?:object, calls?:boolean, part?:number, stars?:number, best?:number, have?:number, all?:number}[]} planets
   * @param {number} chosen @param {{title?:boolean, on:{choose:(i:number) => void, go:() => void}}} o
   */
  show(planets, chosen, { title = false, on }) {
    Object.assign(this, { planets, on });
    this.orbs = planets.map((one, i) => {
      const [light, dark] = one.look?.orb ?? HEART, style = { '--light': light, '--dark': dark, '--part': one.part };
      const inside = one.state === 'home' ? icon('heart') : one.state === 'later' ? icon('lock') : one.state === 'free' && one.stars ? el('span.dots', {}, Array.from({ length: one.stars }, () => el('i'))) : null;
      return button(`orb.${one.state}`, { label: one.name, disabled: one.state === 'later', style, on: { click: () => this.on.choose(i) } }, el('span'), inside, one.calls ? el('i.badge.dot.there') : null);
    });
    this.row.replaceChildren(...this.orbs);
    this.row.hidden = planets.filter(({ state }) => state !== 'later').length < 2;
    this.node.classList.toggle('titled', title);
    this.choose(chosen, title);
    this.node.classList.add('there');
    this.node.inert = false;
    this.go.focus({ preventScroll: true });
  }
  /** Another planet is in front of you. */
  choose(i, title = false) {
    const one = this.planets[i];
    this.orbs.forEach((orb, k) => {
      orb.classList.toggle('chosen', k === i);
      orb.setAttribute('aria-pressed', String(k === i));
    });
    const { offsetLeft: left, offsetWidth: wide } = this.orbs[i];
    this.row.scrollTo({ left: left + wide / 2 - this.row.clientWidth / 2, behavior: 'smooth' });
    this.name.textContent = title ? TITLE : one.name;
    this.node.classList.toggle('titled', title);
    if (!title) again(this.name, 'comes');
    this.state.replaceChildren(...this.#state(one, title));
    this.state.hidden = title && this.row.hidden;
    this.go.replaceChildren(one.state === 'now' ? PLANETS.play : PLANETS.visit, icon('next'));
  }
  #state({ name, state, part, stars, best, have, all }, title) {
    const own = title ? [el('b', {}, name)] : [];
    if (state === 'now') return [...own, icon('build'), el('span.bar', { style: { '--part': part } }, el('b', {}, `${Math.round(part * 100)}%`))];
    if (state === 'home') return [...own, icon('flower'), el('b', {}, `${have} / ${all}`)];
    return [...own, starsOf(stars), best ? el('b', {}, String(best)) : null].filter(Boolean);
  }

  hide() {
    this.node.classList.remove('there');
    this.node.inert = true;
  }
}
