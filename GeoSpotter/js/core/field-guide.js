// How the collection is laid out: which species each of its three views lists, in what order, what you can narrow them down to,
// how far you are, the strip with your last photos, and whether a species could be around you right now. Pure; port 1:1. The
// screens: ui/tabs/collection.js, ui/tabs/species.js.
//
//   • mine   – everything you know, as one long film: the newest first, numbered in the order you first saw them. That's what
//              you've met, and what you've only seen on a lost roll (core/rolls.js); only what you met counts in "how far"
//   • region – everything you can meet at a place, by how close to home it is: Lapland's own first, then what it shares with the
//              Nordic countries, with Europe, and so on (core/regions.js). So two players can lay their collections side by side.
//              Farm animals belong everywhere: they live nowhere in the wild, and you can meet them wherever you can rescue one
//   • now    – what could be out at this moment: these regions, this season and time of day

import { groupHas } from './groups.js';
import { homeHere } from './regions.js';
import { outNow } from './spawns.js';
import { SEASONS } from './world.js';

export const SCOPES = ['mine', 'region', 'now'];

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
 * @param {{scope:string, catalog:object[], groups:object, collection:import('./collection.js').Collection, ctx:object, regions:object[]}} o
 *   regions: of the place to show (where you are, or somewhere you're curious about: core/regions.js regionsAt); ctx: the world now
 */
export function guideEntries({ scope, catalog, groups, collection, ctx, regions }) {
  if (scope === 'mine') {
    const since = ({ id }) => collection.record(id)?.firstAt ?? collection.firstAt(id); // meeting one you had only seen is new again
    return catalog.filter((e) => collection.knows(e.id)).sort((a, b) => since(b) - since(a) || code(b.id, a.id));
  }
  const listed = scope === 'now' ? (e) => outNow(e, ctx) : (e) => canMeet(e, regions, groups);
  return catalog.filter(listed).sort(inGroups(groups));
}

/** The number on each frame: 1 for the first species you ever met or saw. It never changes. species id → number. */
export function frameNumbers(collection) {
  const order = collection.knownIds.sort((a, b) => collection.firstAt(a) - collection.firstAt(b) || code(a, b));
  return Object.fromEntries(order.map((id, i) => [id, i + 1]));
}

/** How far you are with a list: {met, seen, total}. seen: you know them from a lost roll, but haven't met them. */
export function howFar(entries, collection) {
  const met = entries.filter((e) => collection.has(e.id)).length;
  return { met, seen: entries.filter((e) => collection.knows(e.id)).length - met, total: entries.length };
}

/** A list cut into its groups, always in the order of CONFIG.GROUPS: [{group, entries, met, seen, total}]. */
export function guideSections(entries, collection, groups) {
  return Object.keys(groups)
    .map((group) => ({ group, entries: entries.filter((e) => e.group === group) }))
    .filter((s) => s.entries.length)
    .map((s) => ({ ...s, ...howFar(s.entries, collection) }));
}

/**
 * A list cut by how close to home each species is at a place, the nearest region first; then what people brought there, the rare
 * visitors and the farm animals: [{id, entries, met, seen, total}]. id: a region's, or 'brought' | 'visits' | 'farm'.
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

/** Is this species in a group, or does it have a role (data/types.js)? No id is both. */
export const isOne = (entry, id) => entry.group === id || entry.role === id;

/** What a list can be narrowed down to: its groups, then its roles, in the order of their own tables: [{id, met, seen, total}]. */
export const guideFilters = (entries, collection, groups, roles) =>
  [...Object.keys(groups), ...Object.keys(roles)].map((id) => ({ id, ...howFar(entries.filter((e) => isOne(e, id)), collection) })).filter((f) => f.total);

/** Your photos as they come off the roll, the last one first: [{id, look, photo}]. most: as many as fit on one. */
export const lastPhotos = (collection, most) =>
  collection.knownIds
    .flatMap((id) => Object.entries(collection.looks(id)).map(([look, { photo }]) => ({ id, look, photo })))
    .filter(({ photo }) => photo)
    .sort((a, b) => b.photo.at - a.photo.at || code(a.id, b.id) || code(a.look, b.look))
    .slice(0, most);

/** How far you are with what can be met at a place: {met, seen, total}. */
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
