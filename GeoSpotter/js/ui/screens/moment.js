// "Moments": one card in the middle of the screen for what's worth a short pause: a new level, a weekly goal, an animal to look after,
// one that goes home, a closer bond with your buddy. A picture, a few words, what you got, and one button (a tap anywhere does the
// same). They queue up, one at a time.

import { WORDS } from '../../data/screens/words.js';
import { esc } from '../base/format.js';
import { dots, gains, pebble } from '../base/pieces.js';

let queue = Promise.resolve();

/**
 * @param {{icon?:string, art?:string, tint?:string, hue?:string, title:string, sub?:string, dots?:boolean[], rewards?:{icon:string, count:number|string}[],
 *          button?:string, autoCloseMs?:number, eager?:boolean}} o
 *   art: an animal ('art:…') on its own colour; icon: a pictogram, on a crayon (hue, data/screens/theme.js); dots: weekly goals reached; eager: the animal hops, ready to go
 * @returns {Promise<void>} resolves when dismissed
 */
export function showMoment(o) {
  const shown = queue.then(() => open(o));
  queue = shown.catch(() => {});
  return shown;
}

function open(o) {
  const el = document.getElementById('moment');
  const picture = pebble(o.art || o.icon, { own: o.art && o.tint, hue: o.hue, size: 82, cls: `moment-art${o.eager ? ' eager' : ''}` });
  el.innerHTML = `
    <div class="card moment-card">
      ${picture}
      <h2 class="big">${esc(o.title)}</h2>
      ${o.sub ? `<p>${esc(o.sub)}</p>` : ''}
      ${dots(o.dots)}
      ${gains(o.rewards)}
      <button class="toy btn go wide" type="button">${esc(o.button || WORDS.moment.next)}</button>
    </div>`;
  el.setAttribute('aria-label', o.title);
  el.hidden = false;
  el.querySelector('button').focus({ preventScroll: true });
  return new Promise((resolve) => {
    const timers = [];
    const done = () => {
      timers.forEach(clearTimeout);
      el.removeEventListener('click', done);
      el.removeEventListener('keydown', key);
      el.hidden = true;
      resolve();
    };
    const key = (e) => {
      e.stopPropagation(); // don't walk the demo player
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') done();
    };
    // Ignore the tap that opened it (a click can land on the overlay as it appears).
    timers.push(setTimeout(() => el.addEventListener('click', done), 250));
    el.addEventListener('keydown', key);
    if (o.autoCloseMs) timers.push(setTimeout(done, o.autoCloseMs));
  });
}
