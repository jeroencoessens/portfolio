// Brings older saves up to date before the game reads them: one step for each version of the saves (UPDATES).

import { osmIdOf } from '../world/map-classes.js';
import { SHINY } from '../wildlife/skins.js';

const placeId = (id) => (/^tile:\d+$/.test(id) && osmIdOf(Number(id.slice(5)))) || id;
const areaId = (id) => id.replace(/^(\w+):.*:(-?[\d.]+,-?[\d.]+)$/, '$1:$2'); // kind:name:lat,lng → kind:lat,lng

/** The same record under new keys; `merge` joins two that turn out to be the same thing. */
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

/** 1 → 2. A place's id said where it was read ("tile:123": the map's own tiles), an area's had its name in the phone's language. Now one id everywhere. */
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
 * Part of 3 → 4, for a save without `looks`: one best shot per species and the names of its skins become a record for each look. What was known
 * goes to the look you met first (its best shot, where and when); the others have only a time.
 */
function looksFromSkins(collection) {
  if (collection.looks) return collection;
  const { species, skins, shiny, ...rest } = collection;
  const out = { ...rest, species: {}, looks: {} };
  for (const [id, { best, ...record }] of Object.entries(species || {})) {
    out.species[id] = record;
    if (!record.count) continue; // only cared for
    const met = skins?.[id]?.length ? [...skins[id]] : ['classic'];
    if (shiny?.[id] !== undefined) met.push(SHINY);
    out.looks[id] = {};
    met.forEach((look, i) => {
      const at = i === 0 ? record.firstAt : look === SHINY ? shiny[id] : record.lastAt;
      const photo = i === 0 ? { at, ...(best && { tier: best.tier, bonuses: best.bonuses }), biome: record.firstBiome, season: record.firstSeason } : { at };
      out.looks[id][look] = { count: i === 0 ? Math.max(1, record.count - (met.length - 1)) : 1, firstAt: at, photo };
    });
  }
  return out;
}

const FILM_NOW = { finefilm: 'film800', profilm: 'film3200' };
const WAS = { SEED: 25, ROLL: 500 }; // in pollen: what a seed packet is worth, and what a lost roll cost
const MOST_ROLLS = 10; // from pollen that was saved up

/** 2 → 3. Berries become meals, the better films are called by their speed, seed packets become pollen, and saved-up pollen the rolls it could buy. */
export function oneUseEach({ inventory = null, collection = null }) {
  const { berry, seed = 0, finefilm, profilm, pollen = 0, ...counts } = inventory?.counts || {};
  const saved = pollen + seed * WAS.SEED;
  const rolls = Math.min(MOST_ROLLS, Math.floor(saved / WAS.ROLL));
  const more = { meal: berry, film800: finefilm, film3200: profilm, pollen: saved % WAS.ROLL, ...(rolls && { roll: (counts.roll ?? 1) + rolls }) };
  for (const [id, n] of Object.entries(more)) if (n !== undefined) counts[id] = n;
  const renameFilm = ({ photo, ...look }) => ({ ...look, photo: photo && { ...photo, ...(FILM_NOW[photo.film] && { film: FILM_NOW[photo.film] }) } });
  const everyLook = (looks) => Object.fromEntries(Object.entries(looks).map(([look, l]) => [look, renameFilm(l)]));
  return {
    inventory: inventory && { ...inventory, counts },
    collection: collection?.looks ? { ...collection, looks: Object.fromEntries(Object.entries(collection.looks).map(([id, looks]) => [id, everyLook(looks)])) } : collection,
  };
}

const without = (object, ...names) => Object.fromEntries(Object.entries(object).filter(([name]) => !names.includes(name)));
const each = (record = {}, change) => Object.fromEntries(Object.entries(record).map(([id, value]) => [id, change(value, id)]));

/**
 * 3 → 4. Collection: a record for each look, with its lastAt, and `perfect` if that's what its photo is; `shots` for each species, from the photos you
 * kept. The metres it counted (`walked`) become the walks', unless those have a save. Patients no longer have a place. A cleared area is {at, as}; one
 * without `as` is forgotten. Fields that nothing reads are gone.
 */
export function tidyUp({ progress = null, movement = null, collection = null }) {
  const { cleared, clearedAs = {}, ...did } = progress || {};
  const { walked, ...met } = collection ? looksFromSkins(collection) : {};
  const walks = movement || (walked && { biomes: walked, totalM: Object.values(walked).reduce((sum, m) => sum + m, 0) });
  const { patients = [], daily = {} } = walks?.care || {};
  const shots = (id, { atEase }) => [...new Set([...(atEase ? ['ease'] : []), ...Object.values(met.looks[id] || {}).flatMap(({ photo }) => photo?.bonuses || [])])];
  return {
    progress: progress && { ...did, cleared: each(clearedAs, (as, id) => ({ at: cleared[id], as })) },
    movement: walks && { ...walks, care: { patients: patients.map((p) => without(p, 'slot', 'source', 'at')), daily } },
    collection: collection && {
      ...met,
      species: each(met.species, (record, id) => ({ shots: shots(id, record), ...without(record, 'firstBiome', 'firstSeason', 'firstRealm', 'withBuddy') })),
      looks: each(met.looks, (looks) => each(looks, ({ photo = {}, ...look }) => ({ lastAt: photo.at, ...look, ...(photo.tier === 'perfect' && { perfect: true }), photo: without(photo, 'realm') }))),
    },
  };
}

/** [to which version, the saves it changes, how]. how: from those saves by name (null: there is none) to new ones. */
export const UPDATES = [
  [2, ['progress', 'passport'], renameOldIds],
  [3, ['inventory', 'collection'], oneUseEach],
  [4, ['progress', 'movement', 'collection'], tidyUp],
];
