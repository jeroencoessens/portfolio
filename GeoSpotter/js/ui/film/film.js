// Film: how your collection is shown (the collection, a species' looks, the buddy picker). Every column is a strip of film with
// its frames on top of each other: the animal on its backdrop, on the finish that goes with how rare it is (core/film/finish.js),
// with its name written over it. What you don't know yet is a frame that isn't developed: only a shape shows. Your own photos are on film on its side, with the camera's settings on its edge.
// Style: css/film.css. The pictures: app/collection/album.js; the same frames, to tilt and turn over: ui/film/roll-view.js.

import { CONFIG } from '../../config.js';
import { cameraOf, exposureText } from '../../core/photo/exposure.js';
import { frameOf } from '../../core/film/finish.js';
import { usualLook } from '../../core/wildlife/skins.js';
import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF, STICKER } from '../../data/screens/theme.js';
import { esc } from '../base/format.js';

const { ITEMS, SNAP } = CONFIG;

/**
 * One frame, as a list item with a button.
 * @param {object} o
 * @param {string} o.data  what a tap is about, as an attribute: 'data-species="red-fox"'
 * @param {string} o.icon  its shape: for an undeveloped frame, and until the picture is there
 * @param {string} o.name  written at the bottom of the picture
 * @param {string} [o.sub]  more under the name (HTML)
 * @param {string|null} [o.picture]  'species/look' ('species/' = you know it, but have no picture of it); null = undeveloped
 * @param {number} [o.finish]  index of CONFIG.ROLLS.FINISHES: from the second on, light slides over it while you scroll
 * @param {number} [o.rarity]  1–4: as many of its four diamonds are filled
 * @param {string} [o.tint]  its colour until the picture is there
 * @param {string[]} [o.marks]  small icons on the picture (HTML)
 * @param {string} [o.cls]  'current' = the one you're looking at
 */
export function filmFrame({ data, icon, name, sub = '', picture = null, finish = 0, rarity = 0, tint = '#8a9a90', marks = [], cls = '' }) {
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length));
  return `<li class="frame ${picture === null ? 'blank' : ''} ${cls}" style="--own:${tint}">
    <button type="button" ${data}${cls.includes('current') ? ' aria-current="true"' : ''}>
      <span class="frame-film">
        ${framePicture({ icon, picture, finish })}
        ${rarity ? rarityMark(rarity, 'frame-rarity') : ''}
        ${marks.length ? `<span class="frame-marks">${marks.map((mark) => `<i>${mark}</i>`).join('')}</span>` : ''}
      </span>
      <span class="frame-words"><b class="two-lines" style="--n:${longest}">${esc(name)}</b>${sub}</span>
    </button>
  </li>`;
}

/** The picture in a frame. size: 'frame', or 'slide' when it's alone on a page. */
export const framePicture = ({ icon, picture, finish, size = 'frame' }) =>
  `<span class="frame-picture"${picture === null ? '' : ` data-picture="${esc(picture)}" data-size="${size}" data-finish="${finish}"`}>${svgIcon(icon, { size: size === 'frame' ? 42 : 96, stroke: 1.6 })}</span>`;

/** How rare a species is, as on the frames themselves (render/film/words.js): four diamonds. */
export const rarityMark = (rarity, cls = '') =>
  `<svg class="rarity ${cls}" viewBox="0 0 38 12" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<path d="M${5 + i * 9.4} 1.5l3.6 4.5-3.6 4.5-3.6-4.5z"${i < rarity ? ' fill="currentColor"' : ' opacity=".6"'}/>`).join('')}</svg>`;

/** The frame that stands for a species you know: {picture, finish} for filmFrame. look: of this look; without it, of its best photo. */
export function coverFrame(collection, entry, look = collection.cover(entry.id)?.look) {
  const { ROLLS, GROUPS, SKINS } = CONFIG;
  const { finish } = frameOf(entry, look || usualLook(SKINS), look ? collection.picturesOf(entry.id, look) : {}, { rules: ROLLS, groups: GROUPS });
  return { picture: `${entry.id}/${look || ''}`, finish };
}

/** The picture that stands for a species: your best photo of it, or its portrait when you only know it from care. */
export const coverPicture = (collection, id) => `${id}/${collection.cover(id)?.look || ''}`;

/** The colour of a kind of film, as a class: of its canister, and of what's printed on its edge. */
export const filmHue = (id) => (HUE_OF.film[id] ? `hue-${HUE_OF.film[id]}` : '');

/** The canister a strip comes out of, at its left: for in a .side-film. */
export const canister = (id) => (ITEMS[id] ? `<span class="side-can ${filmHue(id)}" aria-hidden="true"><b>${esc(ITEMS[id].label)}</b></span>` : '');

/** On what's new to you. (On the light table: render/film/sticker.js.) */
export const sticker = (word) => `<b class="sticker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STICKER}"/></svg><span>${word}</span></b>`;

/**
 * A photo of yours on film on its side, for in a .side-film. On its edges what a camera prints there: the film and the number of the frame,
 * and the lens, how far it was open and for how long, one by one (what doesn't fit is left off).
 * @param {object} photo  as the collection keeps it
 * @param {number} number  core/collection/field-guide.js frameNumbers
 * @param {{look?:string, img?:string, size?:number, short?:boolean}} [o]
 *   look: of this photo, to look up the picture; img: …or the picture itself (HTML); size: of its shape, until the picture is there; short: without the lens
 */
export function sideFilm(entry, photo, number, { look = '', img = '', size = 110, short = false } = {}) {
  const camera = !short && cameraOf(entry, photo, CONFIG);
  const lens = camera ? exposureText(camera).split(' · ').slice(0, 3) : []; // the speed of the film is on the other edge
  const edge = `film-edge ${filmHue(photo.film)}`;
  return `
    <span class="${edge}"><b>${esc(ITEMS[photo.film]?.label || '')}</b><b>▸ ${number}</b></span>
    <span class="side-photo"${img ? '' : ` data-picture="${esc(entry.id)}/${look}" data-size="print"`}>${img || svgIcon(`art:${entry.art}`, { size, stroke: 1.6 })}</span>
    <span class="${edge}">${lens.map((s, i) => `<span>${i ? '· ' : ''}${s}</span>`).join('')}</span>`;
}

/** How well you did it, in words: "Great, Eye contact". */
export const shotWords = ({ tier, bonuses = [] }) => [SNAP.TIERS[tier]?.label, ...bonuses.map((b) => SNAP.BONUSES[b].label)].filter(Boolean).join(', ');
