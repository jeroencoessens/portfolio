// Which places exist around the player, when several sources know about them, and what one gives. Pure; port 1:1.
//
// One place = one id, whatever it was read from (core/world/map-classes.js). Ids decide a lot: whether you've been there, its stamp,
// and which animal waits there (the same one for everyone, core/care/rescue.js).

import { haversineM } from '../base/geo.js';

const SAME_NAME_M = 60;
const SAME_KIND_M = 15;
const plainName = (s) => (s || '').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, '');

/**
 * One list out of several, the most trusted source first. A place is left out when an id was seen
 * before, or when an earlier source has one of the same name within 60 m or of the same kind within 15 m.
 * @param {...{id:string, lat:number, lng:number, name:string, kind:string}[]} lists
 */
export function mergePlaces(...lists) {
  const out = [];
  const ids = new Set();
  const grid = new Map(); // buckets of 0.001° (about 110 m), to look up neighbours
  const bucket = (y, x) => grid.get(`${y}_${x}`) || [];
  lists.forEach((list, source) => {
    for (const p of list) {
      if (ids.has(p.id)) continue;
      const name = plainName(p.name);
      const y = Math.floor(p.lat * 1000);
      const x = Math.floor(p.lng * 1000);
      const known = [-1, 0, 1].some((dy) =>
        [-1, 0, 1].some((dx) =>
          bucket(y + dy, x + dx).some((q) => {
            if (q.source === source) return false;
            const d = haversineM(p.lat, p.lng, q.lat, q.lng);
            return (name && name === q.name && d < SAME_NAME_M) || (p.kind === q.kind && d < SAME_KIND_M);
          })
        )
      );
      if (known) continue;
      ids.add(p.id);
      out.push(p);
      const key = `${y}_${x}`;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ lat: p.lat, lng: p.lng, name, kind: p.kind, source });
    }
  });
  return out;
}

/** The places without the farm sheds (`shed`) that belong to one of the known farms: those are the same site (FARMS.SAME_SITE_M). */
export const withoutFarmSheds = (places, farms, sameSiteM) =>
  places.filter((p) => !p.shed || !farms.some((f) => haversineM(p.lat, p.lng, f.lat, f.lng) <= sameSiteM));

/**
 * What a place gives: its `drops`, and with the first of its kind each day also its `daily`. A zoo has dozens of cages, and a
 * lost roll from every one of them would show you the whole world in an afternoon.
 * @param {string} kindId  its key in POI_KINDS
 * @param {{hasToday:Function, takeToday:Function}} care  remembers that you had today's (core/care/care.js)
 */
export function dropsHere(kindId, kinds, care, now = new Date()) {
  const { drops, daily } = kinds[kindId];
  if (!daily || !care.hasToday(kindId, now)) return drops;
  care.takeToday(kindId, now);
  return { ...drops, ...daily };
}
