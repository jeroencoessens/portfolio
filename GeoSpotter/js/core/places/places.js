// The places around you, from several sources: one place has one id, whichever source it comes from.

import { haversineM } from '../base/geo.js';
import { cellAt, cellsAround } from '../world/grid.js';

const SAME_NAME_M = 60;
const SAME_KIND_M = 15;
const LOOK_M = 100; // neighbours are looked up in cells of this size, and this far around: more than both
const plainName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, '');

/**
 * One list out of several, the most trusted source first. Left out: an id that's there already, and what has the same name (within SAME_NAME_M) or kind
 * (within SAME_KIND_M) as a place of an earlier source.
 * @param {...{id:string, lat:number, lng:number, name:string, kind:string}[]} lists
 */
export function mergePlaces(...lists) {
  const out = [];
  const ids = new Set();
  const cells = new Map(); // "iy_ix" → {p, name, source} of each place in it
  lists.forEach((list, source) => {
    for (const p of list) {
      if (ids.has(p.id)) continue;
      const name = plainName(p.name);
      const isSame = (q) => {
        if (q.source === source) return false;
        const d = haversineM(p.lat, p.lng, q.p.lat, q.p.lng);
        return (name && name === q.name && d < SAME_NAME_M) || (p.kind === q.p.kind && d < SAME_KIND_M);
      };
      if (cellsAround(p.lat, p.lng, LOOK_M, LOOK_M).some((cell) => cells.get(cell.join('_'))?.some(isSame))) continue;
      ids.add(p.id);
      out.push(p);
      const key = cellAt(p.lat, p.lng, LOOK_M).join('_');
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push({ p, name, source });
    }
  });
  return out;
}

/** Without the sheds (`shed`) that belong to a known farm: they're the same site. */
export const withoutFarmSheds = (places, farms, sameSiteM) =>
  places.filter((p) => !p.shed || !farms.some((f) => haversineM(p.lat, p.lng, f.lat, f.lng) <= sameSiteM));

/**
 * Take what a place gives: its `drops`, and with the first of its kind each day also its `daily`.
 * @param {string} kindId  its key in POI_KINDS
 * @param {{hasToday:Function, takeToday:Function}} care
 * @returns {object}  a table for rollDrops() of core/progress/inventory.js
 */
export function takeDrops(kindId, kinds, care, now = new Date()) {
  const { drops, daily } = kinds[kindId];
  if (!daily || !care.hasToday(kindId, now)) return drops;
  care.takeToday(kindId, now);
  return { ...drops, ...daily };
}
