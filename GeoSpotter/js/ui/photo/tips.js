// The photo game's hints: one line at a time, and fewer of them as you take more photos. A new player only reads "tap when the
// rings meet". An animal that wants to be photographed in a way that's new to you (data/types.js) always says how.

import { APPROACHES } from '../../data/types.js';
import { svgIcon } from '../../data/icons.js';
import { WORDS } from '../../data/words.js';
import { esc } from '../format.js';
import { replay } from '../motion.js';

const HINT_MS = 4800; // a hint fades after this long
const FROM = { moment: 1, ease: 2, closeup: 2, light: 3 }; // photos you've taken before a bonus explains itself…
const KNOWS_IT = 12; // …and after this many the game leaves you alone

export class Tips {
  /** @param {HTMLElement} el  @param {object} rules  CONFIG.SNAP */
  constructor(el, rules) {
    this.el = el;
    this.rules = rules;
  }

  /**
   * An encounter starts.
   * @param {{plant:boolean, sunny:boolean, photos:number, approach:string, newApproach:boolean}} o
   *   photos: how many the player has taken; newApproach: none of them of a species with this approach
   */
  open({ plant, sunny, photos, approach, newApproach }) {
    const bonuses = [...(plant ? [] : ['ease', 'moment', 'closeup']), ...(sunny ? ['light'] : [])];
    Object.assign(this, { bonuses, photos, shown: new Set() });
    this.hide();
    if (photos < 2 && !plant) return this.say(WORDS.photo.rings);
    if (plant && photos < 4) return this.say(this.rules.PLANT.TIP);
    if (newApproach || photos < 6) return this.say(APPROACHES[approach].tip, { mode: APPROACHES[approach] });
    if (photos <= KNOWS_IT && bonuses.length) this.say(this.rules.BONUSES[bonuses[photos % bonuses.length]].tip);
  }

  /** Explain a bonus as it comes up, once per encounter. */
  once(bonus) {
    if (this.photos > KNOWS_IT || this.shown.has(bonus) || !this.bonuses.includes(bonus)) return;
    if (this.bonuses.length > 1 && this.photos < FROM[bonus]) return; // a plant has only one to explain
    this.shown.add(bonus);
    this.say(this.rules.BONUSES[bonus].tip);
  }

  /** One line near the bottom; it fades, unless it has to stay. mode: the camera's mode it's about, in front of it (data/types.js). */
  say(text, { stay = false, mode = null } = {}) {
    clearTimeout(this.timer);
    this.el.innerHTML = `${mode ? `<b>${svgIcon(mode.icon, { size: 22 })}${esc(mode.mode)}</b>` : ''}${esc(text)}`;
    replay(this.el, 'show');
    if (!stay) this.timer = setTimeout(() => this.hide(), HINT_MS);
  }

  /** Take the line away: a good shot, or the screen closes. */
  hide() {
    clearTimeout(this.timer);
    this.el.classList.remove('show');
  }
}
