// The photo game's hints: one line at a time, under its name. Which one, and when: core/photo/hints.js.

import { CONFIG } from '../../config.js';
import { explains, firstHint } from '../../core/photo/hints.js';
import { APPROACHES } from '../../data/wildlife/types.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { esc } from '../base/format.js';
import { replay } from '../base/motion.js';

const { BONUSES, PLANT } = CONFIG.SNAP;
const HINT_MS = 4800; // a hint fades after this long

export class Tips {
  /** @param {HTMLElement} el */
  constructor(el) {
    this.el = el;
  }

  /** An encounter starts. @param {object} at  core/photo/hints.js firstHint. Returns which hint it is */
  open(at) {
    const hint = firstHint(at, CONFIG.SNAP);
    Object.assign(this, { at, told: new Set() });
    this.teaches = hint === 'circle'; // a hand shows it (drawing.js), so its words stay, and nothing comes in between
    this.hide();
    const { rings, red, scentTip: scent } = WORDS.photo;
    if (hint === 'approach') this.say(APPROACHES[at.approach].tip, { mode: APPROACHES[at.approach] });
    else if (hint) this.say({ rings, red, scent, plant: PLANT.TIP, circle: BONUSES.hand.tip }[hint] || BONUSES[hint].tip, { stay: this.teaches, about: hint });
    return hint;
  }

  /** Explain a bonus as it comes up, once per encounter. */
  once(bonus) {
    if (this.teaches || this.told.has(bonus) || !explains(bonus, this.at, CONFIG.SNAP)) return;
    this.told.add(bonus);
    this.say(BONUSES[bonus].tip, { about: bonus });
  }

  /**
   * One line; it fades, unless it has to stay. mode: the camera's mode it's about, in front of it (data/wildlife/types.js);
   * about: which hint it is: the wheel it's about moves (photo-game.css)
   */
  say(text, { stay = false, mode = null, about = '' } = {}) {
    clearTimeout(this.timer);
    this.el.dataset.about = about;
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
