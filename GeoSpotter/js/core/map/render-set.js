// What to draw around the player, in how much detail (CONFIG.RENDER explains the levels), which animals you recognise,
// and what gets a light beam. Pure; port 1:1.
//
//   • Chosen: every landmark (rescue place) within `landmarkM`, plus at most `max` other things within
//     `radiusM`, nearest first: places get at least half of that (you navigate by them), wildlife the rest.
//   • Full models: whatever is in reach or roams, and the nearest within FULL_M up to FULL_MAX in all. The
//     one-piece model up to MODEL_M, its simplest version beyond. Going back a level happens a little later than going
//     up (hysteresis).

import { clamp } from '../base/maths.js';
import { haversineM } from '../base/geo.js';

export const FULL = 'full';
const MODEL = 'model';
export const LOW = 'low';

/**
 * @param {{id:string, d:number, place:boolean, landmark?:boolean, live?:boolean}[]} items
 *   d = metres from the player; place = a place (not wildlife); live = in reach, or roaming
 * @param {{radiusM:number, landmarkM:number, max:number}} limits
 * @param {object} rules  CONFIG.RENDER
 * @param {Map<string, string>} [before]  the previous result
 * @returns {Map<string, string>} id → 'full' | 'model' | 'low', nearest first
 */
export function renderSet(items, { radiusM, landmarkM, max }, rules, before = new Map()) {
  const sorted = [...items].sort((a, b) => a.d - b.d); // nearest first; equal distances keep their order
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
 * Which animals you recognise; the others are dark shapes until you walk up to them (owner, build 21). You don't forget: whoever
 * you recognised once stays recognised as long as it's around, so nothing flickers at the edge.
 * @param {{id:string, d:number, sure?:boolean}[]} animals  d = metres from the player; sure = in reach, or your buddy senses it
 * @param {object} rules  CONFIG.RENDER
 * @param {Set<string>} [before]  the previous result
 * @returns {Set<string>} their ids
 */
export const recognised = (animals, rules, before = new Set()) =>
  new Set(animals.filter(({ id, d, sure }) => sure || d <= rules.KNOW_M || before.has(id)).map(({ id }) => id));

/**
 * How much bigger than life something is drawn, so you can still tell what it is: for its distance (`d` metres) or
 * because the map is zoomed out (`zoomScale` ≥ 1), whichever is more. Never both, or far things would look bigger than near ones.
 * `quiet`: 1 for what doesn't have to stand out from above, 0 for what does. It grows less when you zoom out.
 */
export function sizeAt(d, zoomScale, rules, quiet = 0) {
  const far = clamp((d / rules.FULL_M) ** rules.MODEL_GROWTH, 1, rules.MODEL_MAX_GROWTH);
  return Math.max(far, 1 + (zoomScale - 1) * (1 - quiet * (1 - rules.QUIET_GROWTH)));
}

/**
 * Which of these get a light beam: one per `spacingM`, or a zoo with thirty enclosures would be a wall of light. What matters most comes
 * first, and the order never depends on where you stand, so beams don't jump while you walk.
 * @param {{id:string, lat:number, lng:number, rank:number}[]} places
 *   rank: of a rescue place whether an animal waits there (1 or 0), of an animal how rare it is
 * @returns {Set<string>} their ids
 */
export function beamsFor(places, spacingM) {
  const chosen = [];
  const order = [...places].sort((a, b) => b.rank - a.rank || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const l of order) if (!chosen.some((c) => haversineM(c.lat, c.lng, l.lat, l.lng) < spacingM)) chosen.push(l);
  return new Set(chosen.map((l) => l.id));
}
