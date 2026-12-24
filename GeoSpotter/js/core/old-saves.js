// Bringing older saves up to date, once each. Pure; port 1:1.
//   • before build 15 a place was known by the source it was read from ("tile:123" for the map's own tiles) and an area
//     by its name in the phone's language. Both have one id now (core/places.js, core/passport.js): renameOldIds
//   • before build 17 the collection kept one best shot per species and only the names of the skins you had met. Every
//     look has a photo of its own now (core/collection.js): looksFromSkins

import { osmIdOf } from './places.js';
import { SHINY } from './skins.js';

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

/**
 * Give every look you had met its own record. What was known about a species goes to the look you met first (its best shot,
 * where and when); of the others only the time is left. The next photo of a look fills in the rest.
 * @param {object|null} collection  Collection.data as saved before build 17
 * @returns {object|null} a new object as core/collection.js wants it (a newer save comes back as it is)
 */
export function looksFromSkins(collection) {
  if (!collection || collection.looks) return collection;
  const { species, skins, shiny, ...rest } = collection;
  const out = { ...rest, species: {}, looks: {} };
  for (const [id, { best, ...record }] of Object.entries(species || {})) {
    out.species[id] = record;
    if (!record.count) continue; // only met in care
    const met = skins?.[id]?.length ? [...skins[id]] : ['classic'];
    if (shiny?.[id] !== undefined) met.push(SHINY);
    out.looks[id] = {};
    met.forEach((look, i) => {
      const at = i === 0 ? record.firstAt : look === SHINY ? shiny[id] : record.lastAt;
      const photo = i === 0 ? { at, ...(best && { tier: best.tier, bonuses: best.bonuses }), biome: record.firstBiome, realm: record.firstRealm, season: record.firstSeason } : { at };
      const perfect = i === 0 && best?.tier === 'perfect' && { perfect: true };
      out.looks[id][look] = { count: i === 0 ? Math.max(1, record.count - (met.length - 1)) : 1, firstAt: at, photo, ...perfect };
    });
  }
  return out;
}
