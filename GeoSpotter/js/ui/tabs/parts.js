// Small pieces shared by the menu tabs.

import { metresToRoll } from '../../core/rolls.js';
import { svgIcon } from '../../data/icons.js';
import { esc, itemLook, km } from '../format.js';

export const clamp01 = (f) => Math.min(1, Math.max(0, f || 0));

/**
 * The card every tab opens with: a ring (how far you are) or a disc, a title, a line under it, and small facts.
 * @param {object} o
 * @param {string} o.color
 * @param {number} [o.share]  0–1: a ring; without it a disc in the colour
 * @param {string} o.mark  what's in the ring: a number, an icon, or a picture (HTML)
 * @param {string} [o.picture]  or a species' picture (ui/film.js data-picture), with `mark` until it's there
 * @param {string} o.title
 * @param {string} o.sub
 * @param {string} [o.extra]  more under it (HTML)
 * @param {[string, string][]} [o.facts]  icon and text (HTML)
 * @param {string} [o.more]  a button on the right (HTML)
 */
export const headCard = ({ color, share, mark, picture, title, sub, extra = '', facts = [], more = '' }) => `
  <div class="head-card" style="--c:${color}">
    <div class="ring-wrap">${share === undefined ? '' : ring(share, color, picture ? 84 : 66)}<span class="head-mark ${share === undefined ? 'disc' : ''} ${picture ? 'photo' : ''}"${picture ? ` data-picture="${esc(picture)}"` : ''}>${mark}</span></div>
    <div class="head-text"><b>${title}</b><p>${sub}</p>${extra}
      ${facts.length ? `<div class="head-facts">${facts.map(([icon, text]) => `<span>${svgIcon(icon, { size: 15 })}${text}</span>`).join('')}</div>` : ''}
    </div>
    ${more}
  </div>`;

/** "1 photo", "3 photos". */
export const counted = (n, one, many = `${one}s`) => `<b>${n.toLocaleString()}</b> ${n === 1 ? one : many}`;

/** Lost rolls of film: open one, or when you'll find the next. A button, with data-act="rolls". Style: css/rolls.css. */
export function rollCard({ cfg, inventory, movement }) {
  const n = inventory.count('roll');
  const next = `The next one is ${km(metresToRoll(movement.data, cfg.MOVEMENT))} of walking away, or ${cfg.ROLLS.PRICE} pollen.`;
  return `<button type="button" class="roll-card${n ? '' : ' none'}" data-act="rolls">
    <span class="roll-card-art">${svgIcon('ui:canister', { size: 30 })}${n > 1 ? `<b>${n}</b>` : ''}</span>
    <span class="roll-card-text"><b>${n > 1 ? `${n} lost rolls of film` : n ? 'A lost roll of film' : 'Lost rolls of film'}</b><span>${n ? esc(cfg.ITEMS.roll.about) : next}</span></span>
    <span class="roll-card-go">${n ? 'Open' : 'Look'}</span>
  </button>`;
}

/** A progress ring (SVG) with content laid on top by CSS (.ring-wrap > span). */
export function ring(fraction, color, size = 64) {
  const r = 26;
  const len = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="30" cy="30" r="${r}" class="ring-track"/>
    <circle cx="30" cy="30" r="${r}" class="ring-fill" style="stroke:${color};stroke-dasharray:${len.toFixed(1)};stroke-dashoffset:${(len * (1 - clamp01(fraction))).toFixed(1)}"/>
  </svg>`;
}

/** A stat tile: icon, value, label. */
export const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;

/** Reward icons for a drop table like {film: 10, berry: 3, foster: 1}. */
export function rewardIcons(cfg, rewards) {
  return Object.entries(rewards)
    .map(([id, n]) => {
      const it = itemLook(cfg.ITEMS, id);
      return `<span>${svgIcon(it.icon, { size: 16, color: it.color })}${n}</span>`;
    })
    .join('');
}
