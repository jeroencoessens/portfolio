// How the collection is laid out: which species a list has and in what order, how far you are with it, and your finest finds.

import { inCodeOrder } from '../base/maths.js';
import { bestFinish } from '../film/finish.js';
import { groupHas } from '../wildlife/groups.js';
import { homeHere } from '../world/regions.js';
import { SEASONS } from '../world/world.js';

/** mine: all you know, what you photographed or found last first. region: all you can meet at a place, known or not. */
export const SCOPES = ['mine', 'region'];

/** In the order of CONFIG.GROUPS, common ones first, then by name. */
function inGroups(groups) {
  const order = Object.keys(groups);
  return (a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.rarity - b.rarity || inCodeOrder(a.name, b.name) || inCodeOrder(a.id, b.id);
}

/** In the wild, also as a rare visitor; a farm animal anywhere, by rescuing one. regions: regionsAt() of core/world/regions.js */
export const canMeet = (entry, regions, groups) => groupHas(groups, entry, 'farmed') || !!homeHere(entry, regions);

/** The species of a list, in order. scope: of SCOPES; regions: of the place you look at, for 'region' */
export function guideEntries({ scope, catalog, groups, collection, regions }) {
  if (scope === 'mine') {
    const known = catalog.filter((e) => collection.knows(e.id)).map((entry) => ({ entry, at: collection.lastAt(entry.id) }));
    return known.sort((a, b) => b.at - a.at || inCodeOrder(b.entry.id, a.entry.id)).map(({ entry }) => entry);
  }
  return catalog.filter((e) => canMeet(e, regions, groups)).sort(inGroups(groups));
}

/** species id → the number on its frames: 1 for the first one you ever met or saw. It never changes. */
export function frameNumbers(collection) {
  const order = collection.knownIds.sort((a, b) => collection.firstAt(a) - collection.firstAt(b) || inCodeOrder(a, b));
  return Object.fromEntries(order.map((id, i) => [id, i + 1]));
}

export const howFar = (entries, collection) => ({ met: entries.filter((e) => collection.has(e.id)).length, total: entries.length });

/**
 * A 'region' list in parts, the nearest region first: [{id, entries, met, total}].
 * id: a region's, or 'brought' (by people), 'visits' (a rare visitor) or 'farm'.
 */
export function homeSections(entries, collection, regions, groups) {
  const where = (e) => {
    if (groupHas(groups, e, 'farmed')) return 'farm';
    const { how, region } = homeHere(e, regions);
    return how === 'brought' || how === 'visits' ? how : region;
  };
  const homes = new Map(entries.map((e) => [e, where(e)]));
  return [...regions.map(({ id }) => id), 'brought', 'visits', 'farm']
    .map((id) => ({ id, entries: entries.filter((e) => homes.get(e) === id) }))
    .filter((s) => s.entries.length)
    .map((s) => ({ ...s, ...howFar(s.entries, collection) }));
}

/** The best photo of each species, the finest film first, then the rarest, then the newest: [{entry, look, at, finish}]. rules: CONFIG.ROLLS */
export const finestFinds = (collection, catalog, rules, most) =>
  catalog
    .map((entry) => ({ entry, ...collection.cover(entry.id) }))
    .filter(({ photo }) => photo)
    .map(({ entry, look, photo, ...have }) => ({ entry, look, at: photo.at, finish: bestFinish(entry, look, { photo, ...have }, rules) }))
    .sort((a, b) => b.finish - a.finish || b.entry.rarity - a.entry.rarity || b.at - a.at || inCodeOrder(a.entry.id, b.entry.id))
    .slice(0, most);

export const placeProgress = (regions, { catalog, groups, collection }) => howFar(catalog.filter((e) => canMeet(e, regions, groups)), collection);

/** What there is to tell about a species. info: of data/wildlife/species-info.js, undefined while that isn't loaded; nth: another one each time */
export const factsOf = ({ fact }, info) => [fact, ...(info?.facts || [])];
export const nthFact = (entry, info, nth) => factsOf(entry, info)[nth % factsOf(entry, info).length];

/** The first of `seasons` after this one; this one when there's no other. */
export function nextSeason(seasons, season) {
  const from = SEASONS.indexOf(season);
  return SEASONS.map((_, i) => SEASONS[(from + 1 + i) % SEASONS.length]).find((s) => seasons.includes(s));
}

/** Where you can rescue a farm animal: ids of CONFIG.POI_KINDS. What a farm keeps depends on its type (CONFIG.FARMS.TYPES). */
export const rescuedFrom = (entry, kinds, farmTypes) =>
  Object.keys(kinds).filter((id) => (id === 'farm' ? Object.values(farmTypes) : [kinds[id]]).some((k) => k.animals?.includes(entry.id)));
