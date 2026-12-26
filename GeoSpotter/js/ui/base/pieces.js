// The pieces of css/pieces.css as HTML: what every screen is made of (the app's are in UI/Pieces.cs). A `hue` is the name of a crayon
// (data/screens/theme.js HUES); without one a piece has the crayon of the page it's on.

import { clamp } from '../../core/base/maths.js';
import { CONFIG } from '../../config.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, itemIcon, sayMany } from './format.js';

const crayon = (hue) => (hue ? ` hue-${hue}` : '');

// --- what you can press ---------------------------------------------------------------------------------------

/**
 * The bottom-centre close button (Pokémon GO style): one round white X for every close or leave. Nothing else may sit under it while its
 * screen is open. Cards with a button of their own (after a photo, moments) don't get one. Escape and a tap beside a card close too.
 */
export const closeButton = (id, label = 'Close') => `<button class="toy round close" id="${id}" type="button" aria-label="${label}">${svgIcon('ui:x', { size: 28 })}</button>`;

/** The sound, on or off: small, for a corner of the page. attributes: how the page knows it was pressed */
export const soundButton = (attributes, on) =>
  `<button type="button" class="toy round low" ${attributes} aria-label="${WORDS.menus.sound[on ? 1 : 0]}">${svgIcon(on ? 'ui:sound' : 'ui:sound-off')}</button>`;

/** You have a lost roll of film: open it. A button, with data-act="rolls". */
export const rollButton = (n) => (n ? `<button type="button" class="toy btn go wide" data-act="rolls">${svgIcon('ui:canister')}${sayMany(WORDS.collection.roll, n)}</button>` : '');

/**
 * One tap away: what isn't needed to play. Its name, and what's behind it.
 * @param {string} id  it stays open where you left it that way (unfold)
 * @param {string} [more]  at the end of its line
 */
export const fold = (id, title, html, more = '') => (html ? foldOf(`data-fold="${id}"`, `<span>${title}</span>${more}`, html) : '');

/** The same with a line of your own. attributes: of the whole */
export const foldOf = (attributes, line, html) =>
  `<details class="fold" ${attributes}><summary class="fold-head">${line}${svgIcon('ui:chevron-down', { size: 26 }).replace('<svg', '<svg class="fold-arrow"')}</summary><div class="fold-inside">${html}</div></details>`;

const open = new Set(); // what's unfolded, on any page: also for the next species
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

// --- what you read --------------------------------------------------------------------------------------------

/**
 * A pictogram on its pebble.
 * @param {{hue?:string, own?:string, size?:number, title?:string, cls?:string}} [o]
 *   own: an animal's own colour instead of a crayon; title: what it says to who can't see it
 */
export const pebble = (icon, { hue, own, size = 26, title, cls = '' } = {}) =>
  `<span class="pebble${crayon(hue)}${own ? ' own' : ''} ${cls}"${own ? ` style="background:${own}"` : ''}>${svgIcon(icon, { size, title })}</span>`;

/** A pebble with its word. attributes: they make it a button ('data-role="hunter"'). */
export const kind = (icon, label, { hue, attributes } = {}) => {
  const [tag, cls] = attributes ? [`button type="button" ${attributes}`, 'toy chip'] : ['span', 'kind'];
  return `<${tag} class="${cls}${crayon(hue)}">${pebble(icon, { size: 20, cls: 'low' })}${label}</${tag.split(' ')[0]}>`;
};

/** A word that says how something is. */
export const tag = (text, hue, icon) => `<span class="tag${crayon(hue)}">${icon ? svgIcon(icon, { size: 16, stroke: 3 }) : ''}${text}</span>`;

/** How far something is, 0–1. label: in words, for who can't see it */
export const bar = (share, label, hue) => {
  const part = clamp(share || 0), percent = Math.round(part * 100);
  return `<span class="bar${crayon(hue)}" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">${part ? `<i class="bar-fill" style="width:${percent}%"></i>` : ''}</span>`;
};

/** What you've found of all there is: what it's about, how many, and a bar. label: in words, for who can't see it */
export const howFarLine = (title, done, total, label) => `<div class="how-far"><b>${title}</b><b>${done}/${total}</b>${bar(done / (total || 1), label)}</div>`;

/** How many of a few: a stop's area, weekly goals. */
export const dots = (done = []) => (done.length ? `<span class="dots" aria-hidden="true">${done.map((on) => `<i class="dot${on ? ' on' : ''}"></i>`).join('')}</span>` : '');

/** Facts, one to a line: [icon, text (HTML)] each; what's empty is left out. */
export const facts = (list) =>
  `<ul>${list
    .filter((f) => f && f[1])
    .map(([icon, text]) => `<li class="fact">${svgIcon(icon)}<span>${text}</span></li>`)
    .join('')}</ul>`;

/** What you'd get, as {film: 10, meal: 3, foster: 1}: pictograms with a number. */
export const gifts = (rewards) =>
  `<span class="gifts">${Object.entries(rewards)
    .map(([id, n]) => `<span class="gift" title="${CONFIG.ITEMS[id]?.label || WORDS.menus.care}">${svgIcon(itemIcon(id))}${n}</span>`)
    .join('')}</span>`;

/** What you got: {icon, count} each; a number gets a +, words stay as they are. */
export const gains = (rewards = []) =>
  rewards.length ? `<div class="gifts title">${rewards.map(({ icon, count }) => `<span class="gift">${svgIcon(icon, { size: 28 })}${typeof count === 'number' ? `+${count}` : esc(count)}</span>`).join('')}</div>` : '';
