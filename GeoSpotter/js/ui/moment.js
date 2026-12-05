// "Moments": one card in the middle of the screen for things worth a short pause: a level up,
// a weekly goal, a rescued animal, a release, a new bond level with your buddy. Big icon, few
// words, the rewards as icons. Tap anywhere to continue. Moments queue up, one at a time.

import { svgIcon } from '../data/icons.js';
import { esc } from './format.js';

let queue = Promise.resolve();

/**
 * @param {{icon?:string, art?:string, tint?:string, kicker:string, title:string, big?:boolean, sub?:string,
 *          rewards?:{icon:string, color?:string, count:number|string}[], pips?:boolean[], button?:string,
 *          autoCloseMs?:number, release?:boolean}} o
 *   art: an 'art:*' icon on a tinted disc (an animal); icon: a plain 'ui:*' icon in `tint`.
 *   big: the title is a number (level up). pips: weekly goals reached. release: the animal hops, eager to go.
 * @returns {Promise<void>} resolves when dismissed
 */
export function showMoment(o) {
  const shown = queue.then(() => open(o));
  queue = shown.catch(() => {});
  return shown;
}

function open(o) {
  const el = document.getElementById('moment');
  const tint = o.tint || '#e7a800';
  const badge = o.art
    ? `<span class="moment-art${o.release ? ' eager' : ''}" style="--tint:${tint}">${svgIcon(o.art, { size: 52, color: '#fff', stroke: 1.8 })}</span>`
    : `<span class="moment-icon">${svgIcon(o.icon || 'ui:award', { size: 46, color: tint })}</span>`;
  const rewards = (o.rewards || [])
    .map((r) => `<span>${svgIcon(r.icon, { size: 22, color: r.color })}${typeof r.count === 'number' ? `+${r.count}` : esc(r.count)}</span>`)
    .join('');
  el.innerHTML = `
    <div class="moment-card">
      ${badge}
      <p class="moment-kicker">${esc(o.kicker)}</p>
      <b class="moment-title${o.big ? ' big' : ''}">${esc(o.title)}</b>
      ${o.sub ? `<p class="moment-sub">${esc(o.sub)}</p>` : ''}
      ${o.pips ? `<div class="moment-pips">${o.pips.map((on) => `<i class="${on ? 'on' : ''}"></i>`).join('')}</div>` : ''}
      ${rewards ? `<div class="gift">${rewards}</div>` : ''}
      ${o.button ? `<button class="btn-game" type="button">${esc(o.button)}</button>` : ''}
    </div>`;
  el.setAttribute('aria-label', `${o.kicker}: ${o.title}`);
  el.hidden = false;
  (el.querySelector('button') || el).focus({ preventScroll: true });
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
