/** What film rolls look like, small in a menu and large in the dark room. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { picture } from '../pictures.js';
import { MIX, MOMENTS } from '../../config/photos.js';

export const RATIO = 1.25; // height of a photo by its width
const GAP = 12, LARGEST = 300; // pixels
const TAP = 9, SHORT = 450; // pixels that a finger may move during a tap, and milliseconds it may take

/** A closed roll. Its size follows from the size of its text. @param {Element} [edge] what you tear off */
export const pouch = (edge = h('i.edge')) =>
  h('span.pouch', {}, h('i.mouth'), h('span.foil', {}, h('span.seal', {}, icon('film'))), edge);

export const themeOf = ({ moment }) => MOMENTS[moment]?.roll ?? MIX;

/** A photo as it will be. @param {{region:string, id:string, moment:string}} photo */
export const photo = ({ region, id, moment }, alt = '') => picture('photo', { region, id, moment }, alt);

/** A place on the film: the shadow of who you look for, or what you took of it. It is not developed yet. */
export const frame = ({ region, id, moment }, taken) => h(
  `span.frame${taken ? '.taken' : ''}`,
  {},
  taken ? photo({ region, id, moment }) : picture('animal', id),
  h('i', {}, icon(taken ? 'check' : MOMENTS[moment].icon)),
);

/** What an animal does. */
export const doing = (moment) => h('span.doing', {}, icon(MOMENTS[moment].icon), MOMENTS[moment].name);
/** Who is on a photo, and what it does. */
export const caption = (name, moment) => h('figcaption', {}, name && h('b', {}, name), moment && doing(moment));

/**
 * Places for a few photos in a box, as large as they fit. x and y are in pixels from the middle.
 * @param {number} label pixels under each
 */
export function spread(n, width, height, label = 0) {
  let best = { w: 0 };
  for (let columns = 1; columns <= n; columns++) {
    const rows = Math.ceil(n / columns), high = (height - GAP * (rows - 1)) / rows - label;
    const w = Math.min((width - GAP * (columns - 1)) / columns, high / RATIO, LARGEST);
    if (w > best.w) best = { w, columns, rows };
  }
  const { w, columns, rows } = best, high = w * RATIO + label;
  const places = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / columns), inRow = Math.min(columns, n - row * columns);
    return {
      x: ((i % columns) - (inRow - 1) / 2) * (w + GAP),
      y: (row - (rows - 1) / 2) * (high + GAP),
      turn: ((i * 37) % 7) * 0.7 - 2.1, // degrees, as if by hand
    };
  });
  return { w, high, places };
}

/**
 * A tap, or how far a finger goes.
 * @param {{start?:() => void, move?:(x:number, y:number) => void, end:(tap:boolean) => void}} o
 */
export function touch(el, { start, move, end }) {
  let from = null;
  el.addEventListener('pointerdown', (e) => {
    if (from || e.target.closest('button')) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId, time: e.timeStamp, far: 0 };
    el.setPointerCapture(e.pointerId);
    start?.();
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== from?.id) return;
    const x = e.clientX - from.x, y = e.clientY - from.y;
    from.far = Math.max(from.far, Math.hypot(x, y));
    if (from.far > TAP) move?.(x, y);
  });
  const stop = (e) => {
    if (e.pointerId !== from?.id) return;
    const tap = e.type === 'pointerup' && from.far <= TAP && e.timeStamp - from.time < SHORT;
    from = null;
    end(tap);
  };
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, stop);
}
