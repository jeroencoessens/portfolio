/** What film rolls and photos look like: small in a menu, and on the whole screen. */
import { h } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { picture } from '../kit/pictures.js';
import { REGIONS } from '../../config/regions.js';
import { MIX, MOMENTS } from '../../config/photos.js';

export const RATIO = 1.25; // height of a photo by its width
const GAP = 12, LARGEST = 300; // pixels
const TAP = 9, SHORT = 450; // pixels that a finger may move during a tap, and milliseconds it may take
const PETALS = 8;

// ── A roll ────────────────────────────────────────────────────────────────

/** Its name, sign and colour. */
export const themeOf = ({ moment }) => MOMENTS[moment] ?? MIX;
export const placeOf = ({ region }) => REGIONS.find(({ id }) => id === region).name;

/**
 * A closed roll. Its size follows from the size of its text.
 * @param {{art?:any, edge?:Element}} [o] what is on it, and what you tear off
 */
export const pouch = (roll, { art, edge = h('i.edge') } = {}) => h(
  'span.pouch',
  { style: { '--foil': themeOf(roll).foil } },
  h('i.mouth'),
  h('span.foil', {}, art ?? h('span.seal', {}, icon(themeOf(roll).icon))),
  edge,
);
/** What is in it, with the film. */
export const can = (roll) => h(
  'span.can', { style: { '--foil': themeOf(roll).foil } }, icon(themeOf(roll).icon), h('b', {}, themeOf(roll).roll),
);

// ── A photo ───────────────────────────────────────────────────────────────

/** @param {{region:string, id:string, moment:string}} photo */
export const photo = ({ region, id, moment }, alt = '') => picture('photo', { region, id, moment }, alt);
/** The same one before you know who is on it. */
export const cover = ({ region, id, moment }) => picture('cover', { region, id, moment });
/** The place for a photo that you do not have yet. */
export const gap = (moment) => h('span.gap', { title: MOMENTS[moment].name }, icon(MOMENTS[moment].icon));

/** Who is on a photo and what it does, or only that. */
export const caption = (name, moment) => h(
  'figcaption',
  {},
  name && h('b', {}, name),
  h('span.doing', {}, icon(MOMENTS[moment].icon), MOMENTS[moment].name),
);
/** A golden flower: it is new in your photobook. */
export const flower = () => h('i.flower', {}, Array.from({ length: PETALS }, (_, i) =>
  h('i', { style: { '--turn': `${(360 * i) / PETALS}deg` } })));

// ── On the screen ─────────────────────────────────────────────────────────

/** Places for a few photos in a box, as large as they fit. x and y are in pixels from the middle. */
export function spread(n, width, height) {
  let best = { w: 0 };
  for (let columns = 1; columns <= n; columns++) {
    const rows = Math.ceil(n / columns), high = (height - GAP * (rows - 1)) / rows;
    const w = Math.min((width - GAP * (columns - 1)) / columns, high / RATIO, LARGEST);
    if (w > best.w) best = { w, columns, rows };
  }
  const { w, columns, rows } = best, high = w * RATIO;
  const places = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / columns), inRow = Math.min(columns, n - row * columns);
    return {
      x: ((i % columns) - (inRow - 1) / 2) * (w + GAP),
      y: (row - (rows - 1) / 2) * (high + GAP),
      turn: ((i * 37) % 7) * 0.7 - 2.1, // degrees, as if by hand
    };
  });
  return { w, places };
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
