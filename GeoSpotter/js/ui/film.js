// Film: how your collection is shown (the collection, a species' looks, the buddy picker). Every column is a strip of film with
// its frames on top of each other: the animal on its backdrop, on the finish that goes with how rare it is (core/rolls.js),
// with its name written over it, and what it does for the rest of nature (data/types.js) in a corner. What you don't know yet is a
// frame that isn't developed: only a shape shows. Your own photos are on film on its side, with the camera's settings on its edge.
// Style: css/film.css. The pictures: app/album.js; the same frames, to tilt and turn over: ui/rolls/roll-view.js.

import { cameraOf, exposureText } from '../core/exposure.js';
import { frameOf } from '../core/rolls.js';
import { usualLook } from '../core/skins.js';
import { svgIcon } from '../data/icons.js';
import { ROLES } from '../data/types.js';
import { esc } from './format.js';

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
 * @param {string} [o.role]  of data/types.js
 * @param {string} [o.tint]  its colour until the picture is there
 * @param {string[]} [o.marks]  small icons on the picture (HTML)
 * @param {string} [o.cls]  'current' = circled in red pencil
 */
export function filmFrame({ data, icon, name, sub = '', picture = null, finish = 0, rarity = 0, role = '', tint = '#8a9a90', marks = [], cls = '' }) {
  return `<li class="frame ${picture === null ? 'blank' : ''} ${cls}" style="--tint:${tint}">
    <button type="button" ${data}${cls.includes('current') ? ' aria-current="true"' : ''}>
      <span class="frame-film">
        ${framePicture({ icon, picture, finish })}
        ${rarity ? rarityMark(rarity, 'frame-rarity') : ''}
        ${role || marks.length ? `<span class="frame-marks">${role && `<i style="--c:${ROLES[role].color}">${svgIcon(ROLES[role].icon, { size: 15 })}</i>`}${marks.map((mark) => `<i>${mark}</i>`).join('')}</span>` : ''}
      </span>
      <span class="frame-words"><b>${esc(name)}</b>${sub}</span>
    </button>
  </li>`;
}

/** The picture in a frame. size: 'frame', or 'slide' when it's alone on a page. */
export const framePicture = ({ icon, picture, finish, size = 'frame' }) =>
  `<span class="frame-picture"${picture === null ? '' : ` data-picture="${esc(picture)}" data-size="${size}" data-finish="${finish}"`}>${svgIcon(icon, { size: size === 'frame' ? 42 : 96, stroke: 1.6 })}</span>`;

/** How rare a species is, as on the frames themselves (render/film/words.js): four diamonds. */
export const rarityMark = (rarity, cls = '') =>
  `<svg class="rarity ${cls}" viewBox="0 0 38 12" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<path d="M${5 + i * 9.4} 1.5l3.6 4.5-3.6 4.5-3.6-4.5z"${i < rarity ? ' fill="currentColor"' : ' opacity=".6"'}/>`).join('')}</svg>`;

/** The frame that stands for a species you know: {picture, finish} for filmFrame. */
export function coverFrame(collection, entry, { ROLLS, GROUPS, SKINS }) {
  const cover = collection.cover(entry.id);
  const { finish } = frameOf(entry, cover?.look || usualLook(SKINS), cover || {}, { rules: ROLLS, groups: GROUPS });
  return { picture: coverPicture(collection, entry.id), finish };
}

/** The picture that stands for a species: your best photo of it, or its portrait when you only know it from care. */
export const coverPicture = (collection, id) => `${id}/${collection.cover(id)?.look || ''}`;

/**
 * What's printed on the edges of a photo's film, as a camera does, as HTML: {top} the film and the number of the frame, {bottom} the lens,
 * how far it was open and for how long, one by one (what doesn't fit is left off). Style: .side-film.
 * @param {object} photo  as the collection keeps it
 * @param {number} number  core/field-guide.js frameNumbers
 */
export function edgePrint(entry, photo, number, cfg) {
  const camera = cameraOf(entry, photo, cfg);
  const settings = camera ? exposureText(camera).split(' · ').slice(0, 3) : []; // the speed of the film is on the other edge
  return {
    top: `<b>${esc(cfg.ITEMS[photo.film]?.label || '')}</b><b>▸ ${number}</b>`,
    bottom: settings.map((s, i) => `<span>${i ? '· ' : ''}${s}</span>`).join(''),
  };
}
