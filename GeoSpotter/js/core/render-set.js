// What to draw around the player, in how much detail (CONFIG.RENDER explains the levels), and which rescue
// places get a light beam. Pure; port 1:1.
//
//   • Chosen: every landmark (rescue place) within `landmarkM`, plus at most `max` other things within
//     `radiusM`, nearest first: places get at least half of that (you navigate by them), wildlife the rest.
//   • Full models: whatever is in reach or roams, and the nearest within FULL_M up to FULL_MAX in all. The
//     one-piece model up to MODEL_M, its simplest version beyond. Going back a level happens a little later than going
//     up (hysteresis).

import { haversineM } from './geo.js';

export const FULL = 'full';
export const MODEL = 'model';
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
 * How much bigger than life something is drawn, so you can still tell what it is: for its distance (`d` metres) or
 * because the map is zoomed out (`zoomScale` ≥ 1), whichever is more. Never both, or far things would look bigger than near ones.
 */
export const sizeAt = (d, zoomScale, rules) => Math.max(zoomScale, Math.min(rules.MODEL_MAX_GROWTH, Math.max(1, (d / rules.FULL_M) ** rules.MODEL_GROWTH)));

/**
 * Which rescue places get a light beam: one per `spacingM`, or a zoo with thirty enclosures would be a wall of
 * light. The ones where an animal waits come first, and the order never depends on where you stand, so beams
 * don't jump while you walk.
 * @param {{id:string, lat:number, lng:number, waiting:boolean}[]} landmarks
 * @returns {Set<string>} their ids
 */
export function beamsFor(landmarks, spacingM) {
  const chosen = [];
  const order = [...landmarks].sort((a, b) => b.waiting - a.waiting || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const l of order) if (!chosen.some((c) => haversineM(c.lat, c.lng, l.lat, l.lng) < spacingM)) chosen.push(l);
  return new Set(chosen.map((l) => l.id));
}
