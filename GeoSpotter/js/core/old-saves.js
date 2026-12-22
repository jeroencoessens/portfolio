// Saves from before build 15 knew a place by the source it was read from ("tile:123" for the map's own tiles)
// and an area by its name in the phone's language. Both have one id now (core/places.js, core/passport.js), so
// old saves are renamed once. Pure; port 1:1.

import { osmIdOf } from './places.js';

const placeId = (id) => (/^tile:\d+$/.test(id) && osmIdOf(Number(id.slice(5)))) || id;
const areaId = (id) => id.replace(/^(\w+):.*:(-?[\d.]+,-?[\d.]+)$/, '$1:$2'); // kind:name:lat,lng → kind:lat,lng

/** The same record under new keys; `merge` joins two entries that turn out to be the same thing. */
function renamed(record, rename, merge) {
  const out = {};
  for (const [key, value] of Object.entries(record || {})) {
    const id = rename(key);
    out[id] = id in out ? merge(out[id], value) : value;
  }
  return out;
}

const latest = (a, b) => Math.max(a, b);
const first = (a) => a;
const union = (a, b) => [...new Set([...a, ...b])];
const span = (a, b) => ({ firstAt: Math.min(a.firstAt, b.firstAt), lastAt: Math.max(a.lastAt, b.lastAt) });

/**
 * @param {{progress?: object|null, passport?: object|null}} saves  Progress.data and Passport.data as saved
 * @returns {{progress: object|null, passport: object|null}} new objects, the same shape
 */
export function renameOldIds({ progress = null, passport = null }) {
  return {
    progress: progress && {
      ...progress,
      visits: renamed(progress.visits, placeId, latest),
      done: renamed(progress.done, placeId, latest),
      cleared: renamed(progress.cleared, placeId, latest),
      clearedAs: renamed(progress.clearedAs, placeId, first),
    },
    passport: passport && {
      ...passport,
      places: renamed(
        Object.fromEntries(Object.entries(passport.places || {}).map(([id, p]) => [id, { ...p, area: p.area && areaId(p.area) }])),
        placeId,
        (a, b) => ({ ...a, ...span(a, b), count: a.count + b.count, area: a.area || b.area })
      ),
      areas: renamed(
        Object.fromEntries(Object.entries(passport.areas || {}).map(([id, a]) => [id, { ...a, places: union(a.places.map(placeId), []) }])),
        areaId,
        (a, b) => ({ ...a, ...span(a, b), places: union(a.places, b.places), species: union(a.species, b.species) })
      ),
    },
  };
}
