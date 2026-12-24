// Film: how your collection is shown (the collection, a species' looks, the buddy picker). Every column is a strip of film with
// its frames on top of each other: the animal on its backdrop, on the finish that goes with how rare it is (core/rolls.js),
// with its name written over it. What you don't know yet is a frame that isn't developed: only a shape shows.
// Style: css/film.css. The pictures: app/album.js; the same frames, to tilt and turn over: ui/rolls/roll-view.js.

import { frameOf } from '../core/rolls.js';
import { allLooks, lookTint, usualLook } from '../core/skins.js';
import { svgIcon } from '../data/icons.js';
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
 * @param {string} [o.tint]  its colour until the picture is there
 * @param {string|number} [o.number]  on the edge of the film
 * @param {string[]} [o.marks]  small icons on the picture (HTML)
 * @param {string} [o.cls]  'current' = circled in red pencil
 */
export function filmFrame({ data, icon, name, sub = '', picture = null, finish = 0, rarity = 0, tint = '#8a9a90', number = '', marks = [], cls = '' }) {
  return `<li class="frame ${picture === null ? 'blank' : ''} ${cls}" style="--tint:${tint}">
    <button type="button" ${data}${cls.includes('current') ? ' aria-current="true"' : ''}>
      <span class="frame-film">
        ${framePicture({ icon, picture, finish })}
        ${number && `<i class="frame-no" aria-hidden="true">${number}</i>`}
        ${rarity ? diamonds(rarity) : ''}
        ${marks.length ? `<span class="frame-marks">${marks.join('')}</span>` : ''}
      </span>
      <span class="frame-words"><b>${esc(name)}</b>${sub}</span>
    </button>
  </li>`;
}

/** The picture in a frame. size: 'frame', or 'slide' when it's alone on a page. */
export const framePicture = ({ icon, picture, finish, size = 'frame' }) =>
  `<span class="frame-picture"${picture === null ? '' : ` data-picture="${esc(picture)}" data-size="${size}" data-finish="${finish}"`}>${svgIcon(icon, { size: size === 'frame' ? 42 : 96, stroke: 1.6 })}</span>`;

/** How rare a species is, as on the frames themselves (render/film/words.js): four diamonds. */
const diamonds = (rarity) =>
  `<svg class="frame-rarity" viewBox="0 0 38 12" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<path d="M${5 + i * 9.4} 1.5l3.6 4.5-3.6 4.5-3.6-4.5z"${i < rarity ? ' fill="currentColor"' : ' opacity=".6"'}/>`).join('')}</svg>`;

/** The frame that stands for a species you know: {picture, finish} for filmFrame. */
export function coverFrame(collection, entry, { ROLLS, GROUPS, SKINS }) {
  const cover = collection.cover(entry.id);
  const { finish } = frameOf(entry, cover?.look || usualLook(SKINS), cover || {}, { rules: ROLLS, groups: GROUPS });
  return { picture: coverPicture(collection, entry.id), finish };
}

/** The picture that stands for a species: your best photo of it, or its portrait when you only know it from care. */
export const coverPicture = (collection, id) => `${id}/${collection.cover(id)?.look || ''}`;

/** The looks of a species: a dot in each skin's colour, filled once you have a picture of it, and a shiny star. have: the looks you have. */
export function lookDots(entry, have, skins) {
  const dots = allLooks(skins).map((look) => {
    const got = have.includes(look) ? 'got' : '';
    return look === 'shiny' ? `<i class="look-star ${got}">★</i>` : `<i class="look-dot ${got}" style="--c:${lookTint(entry.tint, look, skins)}"></i>`;
  });
  return `<span class="look-dots" role="img" aria-label="${have.length} of ${dots.length} looks">${dots.join('')}</span>`;
}

/** Put the picture in one frame (or print). */
async function develop(frame, load) {
  const [id, look] = frame.dataset.picture.split('/');
  const url = await load(id, look || null, frame.dataset.size);
  if (!url || !frame.isConnected) return;
  const img = Object.assign(new Image(), { src: url, alt: '' });
  await img.decode().catch(() => {});
  frame.replaceChildren(img);
}

const pictureKey = ({ dataset }) => `${dataset.picture}|${dataset.size || ''}|${dataset.finish || ''}`;

/**
 * Draw a page with pictures. The ones that are there already stay, so nothing blinks when it's drawn again while you walk;
 * the others come in as they scroll into view.
 * @param {HTMLElement} el  what scrolls; gets the page as its only child
 * @param {string} html  pictures go in the elements with data-picture ('species/look') and data-size (app/album.js pictureOf)
 * @param {(speciesId:string, look:string|null, size?:string) => Promise<string|null>} load  gives a picture's URL
 * @returns {HTMLElement} the page, for its listeners
 */
export function drawPage(el, html, load) {
  const had = new Map([...el.querySelectorAll('[data-picture] > img')].map((img) => [pictureKey(img.parentElement), img]));
  const focused = [...el.querySelectorAll('button')].indexOf(document.activeElement);
  const page = document.createElement('div');
  page.innerHTML = html;
  const inView = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        inView.unobserve(target);
        develop(target, load);
      }
    },
    { root: el, rootMargin: '240px 0px' }
  );
  for (const frame of page.querySelectorAll('[data-picture]')) {
    const img = had.get(pictureKey(frame));
    if (!img) {
      inView.observe(frame);
      continue;
    }
    img.className = 'still'; // it doesn't develop again
    frame.replaceChildren(img);
  }
  el.replaceChildren(page);
  el.querySelectorAll('button')[focused]?.focus({ preventScroll: true });
  return page;
}
