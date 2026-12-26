// How the collection is laid out: which species each of its two views lists, in what order, how far you are, your finest
// finds, and whether a species could be around you right now. What you can narrow a list down to: core/collection/search.js. Pure; port
// 1:1. The screens: ui/collection/collection.js, ui/collection/species.js.
//
//   • mine   – everything you know, as one long film: what you photographed last lies on top, also when you knew it already. The numbers are
//              the order you first saw them in. That's what you've met, and what you've only seen on a lost roll (core/film/rolls.js); only
//              what you met counts in "how far"
//   • region – everything you can meet at a place, by how close to home it is: Lapland's own first, then what it shares with the
//              Nordic countries, with Europe, and so on (core/world/regions.js). So two players can lay their collections side by side.
//              Farm animals belong everywhere: they live nowhere in the wild, and you can meet them wherever you can rescue one

import { bestFinish } from '../film/finish.js';
import { groupHas } from '../wildlife/groups.js';
import { homeHere } from '../world/regions.js';
import { SEASONS } from '../world/world.js';

export const SCOPES = ['mine', 'region'];

const code = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // plain code units: the same order in every language

/** Group by group (the order of CONFIG.GROUPS), common ones first, then by name. */
function inGroups(groups) {
  const order = Object.keys(groups);
  return (a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.rarity - b.rarity || code(a.name, b.name) || code(a.id, b.id);
}

/** Can you meet it at a place in these regions: in the wild, a rare visitor included, or (a farm animal) by rescuing one? */
export const canMeet = (entry, regions, groups) => groupHas(groups, entry, 'farmed') || !!homeHere(entry, regions);

/**
 * The species a view lists, in the order it shows them.
 * @param {{scope:string, catalog:object[], groups:object, collection:import('./collection.js').Collection, regions:object[]}} o
 *   regions: of the place to show (where you are, or somewhere you're curious about: core/world/regions.js regionsAt)
 */
export function guideEntries({ scope, catalog, groups, collection, regions }) {
  if (scope === 'mine') {
    const known = catalog.filter((e) => collection.knows(e.id)).map((entry) => ({ entry, at: collection.lastAt(entry.id) }));
    return known.sort((a, b) => b.at - a.at || code(b.entry.id, a.entry.id)).map(({ entry }) => entry);
  }
  return catalog.filter((e) => canMeet(e, regions, groups)).sort(inGroups(groups));
}

/** The number on each frame: 1 for the first species you ever met or saw. It never changes. species id → number. */
export function frameNumbers(collection) {
  const order = collection.knownIds.sort((a, b) => collection.firstAt(a) - collection.firstAt(b) || code(a, b));
  return Object.fromEntries(order.map((id, i) => [id, i + 1]));
}

/** How far you are with a list: {met, total}. */
export const howFar = (entries, collection) => ({ met: entries.filter((e) => collection.has(e.id)).length, total: entries.length });

/**
 * A list cut by how close to home each species is at a place, the nearest region first; then what people brought there, the rare
 * visitors and the farm animals: [{id, entries, met, total}]. id: a region's, or 'brought' | 'visits' | 'farm'.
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

/** Your finest finds, to be proud of: of each species your best photo, the finest film first, then the rarest, then the newest: [{entry, look, finish}]. */
export const finestFinds = (collection, catalog, rules, most) =>
  catalog
    .map((entry) => ({ entry, ...collection.cover(entry.id) }))
    .filter(({ photo }) => photo)
    .map(({ entry, look, photo, ...have }) => ({ entry, look, at: photo.at, finish: bestFinish(entry, look, { photo, ...have }, rules) }))
    .sort((a, b) => b.finish - a.finish || b.entry.rarity - a.entry.rarity || b.at - a.at || code(a.entry.id, b.entry.id))
    .slice(0, most);

/** How far you are with what can be met at a place: {met, total}. */
export const placeProgress = (regions, { catalog, groups, collection }) => howFar(catalog.filter((e) => canMeet(e, regions, groups)), collection);

/**
 * Could it be around you right now, and if not, what's in the way?
 *   'now' · 'time' (another time of day) · 'season' (another season) · 'visits' (it doesn't live here, but turns up very rarely) ·
 *   'region' (somewhere else) · 'rescue' (a farm animal: rescue one)
 */
export function chanceNow(entry, ctx, groups) {
  if (groupHas(groups, entry, 'farmed')) return 'rescue';
  const home = homeHere(entry, ctx.regions);
  if (!home) return 'region';
  if (home.how === 'visits') return 'visits';
  if (!home.seasons.includes(ctx.season)) return 'season';
  return entry.time.includes(ctx.daylight) ? 'now' : 'time';
}

/** The first of these seasons after this one ("Back in spring"). */
export function nextSeason(seasons, season) {
  const from = SEASONS.indexOf(season);
  return SEASONS.map((_, i) => SEASONS[(from + 1 + i) % SEASONS.length]).find((s) => seasons.includes(s));
}

/** Where a farm animal can be rescued: ids of CONFIG.POI_KINDS. What a factory farm keeps depends on its type (CONFIG.FARMS.TYPES). */
export const rescuedFrom = (entry, kinds, farmTypes) =>
  Object.keys(kinds).filter((id) => (id === 'farm' ? Object.values(farmTypes) : [kinds[id]]).some((k) => k.animals?.includes(entry.id)));
