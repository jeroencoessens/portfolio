// The pieces of css/pieces.css as HTML. hue: the name of a crayon (HUES in data/screens/theme.js); without one a piece has the page's.

import { clamp } from '../../core/base/maths.js';
import { CONFIG } from '../../config.js';
import { svgIcon } from '../../render/base/icon.js';
import { CREDITS, CREDITS_IN_SIGHT } from '../../data/screens/credits.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, itemIcon, sayMany } from './format.js';

const crayon = (hue) => (hue ? ` hue-${hue}` : '');

// --- what you can press ---

export const closeButton = (id, label = WORDS.menus.close) => `<button class="toy round close" id="${id}" type="button" aria-label="${label}">${svgIcon('ui:x', { size: 28 })}</button>`;

/** attributes: how the page knows it was pressed */
export const soundButton = (attributes, on) =>
  `<button type="button" class="toy round low" ${attributes} aria-label="${WORDS.menus.sound[on ? 1 : 0]}">${svgIcon(on ? 'ui:sound' : 'ui:sound-off')}</button>`;

/** '' when you have none. */
export const rollButton = (n) =>
  n ? `<button type="button" class="toy btn go wide" data-act="rolls" aria-label="${sayMany(WORDS.collection.roll, n)}">${svgIcon('ui:canister')}${WORDS.collection.open}<b class="count">${n}</b></button>` : '';

/** It points at what's folded up. */
export const foldArrow = svgIcon('ui:chevron-down', { size: 26, cls: 'fold-arrow' });

/** What it's called, in front of it its pictogram, and what's folded up behind it. attributes: of the <details> */
export const foldOf = (attributes, icon, title, html) => foldLine(attributes, `${svgIcon(icon, { cls: 'fold-icon' })}<span>${title}</span>`, html);

/** The same with a line of your own. */
export const foldLine = (attributes, line, html) =>
  `<details class="fold" ${attributes}><summary class="fold-head">${line}${foldArrow}</summary><div class="fold-inside">${html}</div></details>`;

/** On a page that's drawn again: `id` remembers whether it's open (unfold). '' when it's empty. */
export const fold = (id, icon, title, html) => (html ? foldOf(`data-fold="${id}"`, icon, title, html) : '');

const open = new Set(); // what's unfolded, on any page
/** Have this one open on the page that's drawn next, and no other of its kind ("pair/…"). */
export function openFold(id) {
  const kin = `${id.split('/')[0]}/`;
  for (const other of open) if (other.startsWith(kin)) open.delete(other);
  open.add(id);
}
/** Unfold what you had open, and remember what you do. */
export function unfold(page) {
  for (const part of page.querySelectorAll('[data-fold]')) {
    part.open = open.has(part.dataset.fold);
    part.addEventListener('toggle', () => open[part.open ? 'add' : 'delete'](part.dataset.fold));
  }
}

// --- what you read ---

/** @param {{hue?:string, own?:string, size?:number, title?:string, cls?:string}} [o]  own: a colour instead of a crayon; title: for screen readers */
export const pebble = (icon, { hue, own, size = 26, title, cls = '' } = {}) =>
  `<span class="pebble${crayon(hue)}${own ? ' own' : ''} ${cls}"${own ? ` style="background:${own}"` : ''}>${svgIcon(icon, { size, title })}</span>`;

/** A pebble with its word. attributes: they make it a button ('data-role="hunter"'). */
export const kind = (icon, label, { hue, attributes } = {}) => {
  const [tag, cls] = attributes ? [`button type="button" ${attributes}`, 'toy chip'] : ['span', 'kind'];
  return `<${tag} class="${cls}${crayon(hue)}">${pebble(icon, { size: 20, cls: 'low' })}${label}</${tag.split(' ')[0]}>`;
};

export const tag = (text, hue, icon) => `<span class="tag${crayon(hue)}">${icon ? svgIcon(icon, { size: 16, stroke: 3 }) : ''}${text}</span>`;

/** share: 0…1; label: for screen readers */
export const bar = (share, label, hue) => {
  const part = clamp(share || 0), percent = Math.round(part * 100);
  return `<span class="bar${crayon(hue)}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">${part ? `<i class="bar-fill" style="width:${percent}%"></i>` : ''}</span>`;
};

/** A title, "3/12" and a bar. label: for screen readers */
export const howFarLine = (title, done, total, label) => `<div class="how-far"><b>${title}</b><b>${done}/${total}</b>${bar(done / (total || 1), label)}</div>`;

/** A dot for each of a few, filled when it's done. @param {boolean[]} done */
export const dots = (done = []) => (done.length ? `<span class="dots" aria-hidden="true">${done.map((on) => `<i class="dot${on ? ' on' : ''}"></i>`).join('')}</span>` : '');

/** Something worth knowing, in large words. where: a line with a pin under it; attributes, of, at: a button for the next one, of so many, and which one it is */
export const wonder = (text, { where, attributes, of = 1, at = 0 } = {}) =>
  attributes && of > 1
    ? `<button type="button" class="toy wonder" ${attributes}><span>${esc(text)}</span>${dots(Array.from({ length: of }, (_, i) => i === at))}</button>`
    : `<div class="wonder"><p>${esc(text)}</p>${where ? `<p class="fact">${svgIcon('ui:map-pin')}<span>${esc(where)}</span></p>` : ''}</div>`;

/** Facts, one to a line: [icon, text (HTML)] each; what's empty is left out. */
export const facts = (list) =>
  `<ul>${list
    .filter((f) => f && f[1])
    .map(([icon, text]) => `<li class="fact">${svgIcon(icon)}<span>${text}</span></li>`)
    .join('')}</ul>`;

/** Who made the map, or all others who gave something: with links. */
export const credits = (ofMap) =>
  Object.entries(CREDITS)
    .filter(([id]) => CREDITS_IN_SIGHT.includes(id) === ofMap)
    .map(([, parts]) => parts.map((p) => (Array.isArray(p) ? `<a href="${p[1]}" target="_blank" rel="noopener">${p[0]}</a>` : p)).join(''))
    .join(' · ');

/** A pictogram (or none) and how much of it: a number, a distance, a time. title: what it is, for who can't tell */
export const amount = (icon, much, { size, title } = {}) => `<span class="gift"${title ? ` title="${title}"` : ''}>${icon ? svgIcon(icon, { size }) : ''}${much}</span>`;

/** What it takes, and what it gives: "★ 890 → 10 films". Both are HTML; words: the same, for a screen reader */
export const leadsTo = (takes, gives, words) => `<div class="leads-to" role="img" aria-label="${words}">${takes}${svgIcon('ui:arrow', { size: 22, cls: 'leads-arrow' })}${gives}</div>`;

/** What you'd get, as {film: 10, roll: 1}. */
export const gifts = (rewards) =>
  `<span class="gifts">${Object.entries(rewards)
    .map(([id, n]) => amount(itemIcon(id), n, { title: CONFIG.ITEMS[id].label }))
    .join('')}</span>`;

/** What you got: {icon, count} each; a number gets a +, words stay as they are. */
export const gains = (rewards = []) =>
  rewards.length ? `<div class="gifts title">${rewards.map(({ icon, count }) => amount(icon, typeof count === 'number' ? `+${count}` : esc(count), { size: 28 })).join('')}</div>` : '';

/** A page with nothing on it yet: how that changes. */
export const nothingYet = (icon, text) => `<div class="nothing-yet">${pebble(icon, { size: 60 })}<p>${text}</p></div>`;
