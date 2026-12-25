// Small pieces shared by the menu tabs.

import { metresToRoll } from '../../core/rolls.js';
import { svgIcon } from '../../data/icons.js';
import { esc, itemLook, km } from '../format.js';

const clamp01 = (f) => Math.min(1, Math.max(0, f || 0));

/**
 * What a page is about, large: a ring filled as far as you are, with a picture or a number in it, and a few words under it.
 * @param {{color:string, share:number, mark:string, picture?:string, title:string, sub:string}} o  mark: in the ring (HTML), until the
 *   picture (of a species, see data-picture in ui/film.js) is there
 */
export const hero = ({ color, share, mark, picture, title, sub }) => `
  <div class="hero">
    <div class="ring-wrap">${ring(share, color, 150)}<span class="hero-mark"${picture ? ` data-picture="${esc(picture)}"` : ''}>${mark}</span></div>
    <h2>${title}</h2>
    <p>${sub}</p>
  </div>`;

/**
 * A row of things to reach: a disc each, in the colour once you're there.
 * @param {{mark:string, under:string, on:boolean, share?:number, color?:string, data?:string}[]} list  mark: in the disc, under: below it
 *   (HTML); share: a ring around it instead; data: an attribute that makes it a button
 */
export const goals = (list, color) =>
  `<ul class="goals">${list
    .map(({ mark, under, on, share, color: own = color, data = '' }) => {
      const disc = `<span class="ring-wrap">${share === undefined ? '' : ring(share, own, 60)}<span class="goal-mark${share === undefined ? '' : ' in-ring'}">${mark}</span></span><b>${under}</b>`;
      return `<li class="${on ? 'on' : ''}" style="--c:${own}">${data ? `<button type="button" ${data}>${disc}</button>` : disc}</li>`;
    })
    .join('')}</ul>`;

/**
 * A page opens with this card where a list follows: a ring (how far you are) or a disc, a title, a line under it, and small facts.
 * @param {object} o
 * @param {string} o.color
 * @param {number} [o.share]  0–1: a ring; without it a disc in the colour
 * @param {string} o.mark  what's in the ring: a number or an icon (HTML)
 * @param {string} o.title
 * @param {string} o.sub
 * @param {[string, string][]} [o.facts]  icon and text (HTML)
 * @param {string} [o.more]  a button on the right (HTML)
 */
export const headCard = ({ color, share, mark, title, sub, facts = [], more = '' }) => `
  <div class="head-card" style="--c:${color}">
    <div class="ring-wrap">${share === undefined ? '' : ring(share, color, 66)}<span class="head-mark${share === undefined ? ' disc' : ''}">${mark}</span></div>
    <div class="head-text"><b>${title}</b><p>${sub}</p>
      ${facts.length ? `<div class="head-facts">${facts.map(([icon, text]) => `<span>${svgIcon(icon, { size: 18 })}${text}</span>`).join('')}</div>` : ''}
    </div>
    ${more}
  </div>`;

/** Lost rolls of film: open one, or when you'll find the next. A button, with data-act="rolls". Style: css/rolls.css. */
export function rollCard({ cfg, inventory, movement }) {
  const n = inventory.count('roll');
  return `<button type="button" class="roll-card${n ? '' : ' none'}" data-act="rolls">
    <span class="roll-card-art">${svgIcon('ui:canister', { size: 32 })}${n > 1 ? `<b>${n}</b>` : ''}</span>
    <span class="roll-card-text"><b>${n ? 'A lost roll of film' : 'Lost rolls of film'}</b><span>${n ? esc(cfg.ITEMS.roll.about) : `The next one: ${km(metresToRoll(movement.data, cfg.MOVEMENT))} of walking`}</span></span>
    <span class="roll-card-go">${n ? 'Open' : 'Look'}</span>
  </button>`;
}

/** A progress ring (SVG) with content laid on top by CSS (.ring-wrap > span). */
export function ring(fraction, color, size) {
  const r = 26;
  const len = 2 * Math.PI * r;
  const share = clamp01(fraction);
  return `<svg class="ring" viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="30" cy="30" r="${r}" class="ring-track"/>
    ${share ? `<circle cx="30" cy="30" r="${r}" class="ring-fill" style="stroke:${color};stroke-dasharray:${len.toFixed(1)};stroke-dashoffset:${(len * (1 - share)).toFixed(1)}"/>` : ''}
  </svg>`;
}

/** A stat tile: icon, value, label. */
export const stat = (icon, value, label) => `<div class="stat">${svgIcon(icon, { size: 22 })}<b>${value}</b><span>${label}</span></div>`;

/** Reward icons for a drop table like {film: 10, meal: 3, foster: 1}. */
export function rewardIcons(cfg, rewards) {
  return Object.entries(rewards)
    .map(([id, n]) => {
      const it = itemLook(cfg.ITEMS, id);
      return `<i>${svgIcon(it.icon, { size: 18, color: it.color })}${n}</i>`;
    })
    .join('');
}
