// "Moments": a card in the middle of the screen for what's worth a short pause.

import { WORDS } from '../../data/screens/words.js';
import { esc } from '../base/format.js';
import { Overlay } from '../base/overlay.js';
import { amount, dots, gains, leadsTo, pebble } from '../base/pieces.js';
import { svgIcon } from '../../render/base/icon.js';

const STRAY_MS = 250; // the click of the tap that opened it can land on it

export class MomentCard extends Overlay {
  constructor() {
    super('moment');
    this.el.addEventListener('click', () => performance.now() - this.openedAt > STRAY_MS && this.close());
  }

  /**
   * @param {{icon?:string, art?:string, tint?:string, hue?:string, title:string, sub?:string, dots?:boolean[], rewards?:{icon:string, count:number|string}[],
   *          walk?:{far:string, to:string, words:string}, button?:string, autoCloseMs?:number, eager?:boolean}} o
   *   art: an animal ('art:…') on its own colour (tint); icon: a pictogram, on a crayon (hue); walk: how far it still is to what (a pictogram);
   *   eager: the animal hops, ready to go
   * @returns {Promise<void>} when it closes
   */
  open(o) {
    const picture = pebble(o.art || o.icon, { own: o.art && o.tint, hue: o.hue, size: 82, cls: `moment-art${o.eager ? ' eager' : ''}` });
    this.el.innerHTML = `
      <div class="card moment-card">
        ${picture}
        <h2 class="big">${esc(o.title)}</h2>
        ${o.sub ? `<p>${esc(o.sub)}</p>` : ''}
        ${dots(o.dots)}
        ${gains(o.rewards)}
        ${o.walk ? leadsTo(amount('ui:footprints', o.walk.far), svgIcon(o.walk.to), o.walk.words) : ''}
        <button class="toy btn go wide" type="button">${esc(o.button || WORDS.moment.next)}</button>
      </div>`;
    this.el.setAttribute('aria-label', o.title);
    this.el.hidden = false;
    this.el.querySelector('button').focus({ preventScroll: true });
    this.openedAt = performance.now();
    this.timer = o.autoCloseMs && setTimeout(() => this.close(), o.autoCloseMs);
    return new Promise((resolve) => (this.closed = resolve));
  }

  close() {
    clearTimeout(this.timer);
    super.close();
    this.closed();
  }
}
