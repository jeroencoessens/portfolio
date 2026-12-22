// The photo game's hints: one line at a time, and more of them as you take more photos, so a new player only
// reads "tap when the rings meet".

import { replay } from '../motion.js';

const HINT_MS = 4800; // a hint fades after this long
const FROM = { moment: 1, closeup: 2, light: 3 }; // photos you've taken before a bonus explains itself…
const KNOWS_IT = 12; // …and after this many the game leaves you alone

export class Tips {
  /** @param {HTMLElement} el  @param {object} rules  CONFIG.SNAP */
  constructor(el, rules) {
    this.el = el;
    this.rules = rules;
  }

  /** An encounter starts. @param {{plant:boolean, photos:number}} o  photos: how many the player has taken */
  open({ plant, photos }) {
    Object.assign(this, { plant, photos, shown: new Set() });
    this.say(this.#first());
  }

  #first() {
    const { BONUSES, PLANT } = this.rules;
    if (this.plant) return this.photos < 4 ? PLANT.TIP : BONUSES.light.tip;
    if (this.photos < 2) return 'Tap anywhere when the rings meet';
    const known = ['moment', 'closeup', 'light'].slice(0, 1 + Math.floor((this.photos - 2) / 2));
    return BONUSES[known[this.photos % known.length]].tip;
  }

  /** Explain a bonus as it comes up, once per encounter. */
  once(bonus) {
    if (this.photos > KNOWS_IT || this.shown.has(bonus)) return;
    if (!this.plant && this.photos < FROM[bonus]) return;
    this.shown.add(bonus);
    this.say(this.rules.BONUSES[bonus].tip);
  }

  /** One line near the bottom; it fades, unless it has to stay. */
  say(text, { stay = false } = {}) {
    clearTimeout(this.timer);
    this.el.textContent = text;
    replay(this.el, 'show');
    if (!stay) this.timer = setTimeout(() => this.hide(), HINT_MS);
  }

  /** Take the line away: a good shot, or the screen closes. */
  hide() {
    clearTimeout(this.timer);
    this.el.classList.remove('show');
  }
}
