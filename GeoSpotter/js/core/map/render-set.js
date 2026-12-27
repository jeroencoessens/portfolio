// What's drawn around you and in how much detail, which animals you recognise, how much bigger things are, and which get a light beam.

import { clamp, inCodeOrder } from '../base/maths.js';
import { haversineM } from '../base/geo.js';

export const FULL = 'full';
const MODEL = 'model';
export const LOW = 'low';

/**
 * What's drawn: every landmark within landmarkM or radiusM, whichever is more, and at most `max` other things within radiusM, the nearest. Half of those
 * can be places, and more when there's less wildlife. A level lasts a little further than where it starts, so nothing flickers.
 * @param {{id:string, d:number, place:boolean, landmark?:boolean, live?:boolean}[]} items
 *   d: metres from you; place: not wildlife; live: in reach or roaming, so always 'full'
 * @param {{radiusM:number, landmarkM:number, max:number}} limits
 * @param {object} rules  CONFIG.RENDER
 * @param {Map<string, string>} [before]  the previous result
 * @returns {Map<string, string>} id → 'full' | 'model' | 'low', nearest first
 */
export function renderSet(items, { radiusM, landmarkM, max }, rules, before = new Map()) {
  const sorted = [...items].sort((a, b) => a.d - b.d); // stable: equal distances keep their order
  const others = sorted.filter((it) => !it.landmark && it.d <= radiusM);
  const wildlife = others.filter((it) => !it.place).length;
  let places = Math.min(others.length - wildlife, Math.max(max - wildlife, Math.ceil(max / 2)));
  let animals = max - places;

  const levels = new Map();
  let full = 0;
  for (const it of sorted) {
    if (it.landmark) {
      if (it.d > Math.max(radiusM, landmarkM)) continue;
    } else if (it.d > radiusM || (it.place ? places-- : animals--) <= 0) continue;
    const was = before.get(it.id);
    const within = (m, slack, keeps) => it.d <= m + (keeps ? slack : -slack);
    if (it.live || (full < rules.FULL_MAX && within(rules.FULL_M, rules.FULL_HYSTERESIS_M, was === FULL))) {
      full++;
      levels.set(it.id, FULL);
    } else levels.set(it.id, within(rules.MODEL_M, rules.MODEL_HYSTERESIS_M, was === FULL || was === MODEL) ? MODEL : LOW);
  }
  return levels;
}

/**
 * Which animals you recognise. Once you do, it stays so for as long as they're around, so nothing flickers at the edge.
 * @param {{id:string, d:number, sure?:boolean}[]} animals  d: metres from you; sure: however far it is
 * @param {object} rules  CONFIG.RENDER
 * @param {Set<string>} [before]  the previous result
 * @returns {Set<string>} their ids
 */
export const recognised = (animals, rules, before = new Set()) =>
  new Set(animals.filter(({ id, d, sure }) => sure || d <= rules.KNOW_M || before.has(id)).map(({ id }) => id));

/**
 * How many times bigger it's drawn: for its distance (d, metres) or because the map is zoomed out (zoomScale ≥ 1), whichever is more. Never both, or far
 * things would look bigger than near ones. quiet: 1 for what should grow less with the zoom, else 0.
 */
export function sizeAt(d, zoomScale, rules, quiet = 0) {
  const far = clamp((d / rules.FULL_M) ** rules.MODEL_GROWTH, 1, rules.MODEL_MAX_GROWTH);
  return Math.max(far, 1 + (zoomScale - 1) * (1 - quiet * (1 - rules.QUIET_GROWTH)));
}

/**
 * Which of these get a light beam: one per spacingM, the highest rank first, then by id (plain code-unit order). Never by where you stand, or the beams
 * would jump while you walk.
 * @param {{id:string, lat:number, lng:number, rank:number}[]} places
 * @returns {Set<string>} their ids
 */
export function beamsFor(places, spacingM) {
  const chosen = [];
  const order = [...places].sort((a, b) => b.rank - a.rank || inCodeOrder(a.id, b.id));
  for (const l of order) if (!chosen.some((c) => haversineM(c.lat, c.lng, l.lat, l.lng) < spacingM)) chosen.push(l);
  return new Set(chosen.map((l) => l.id));
}
