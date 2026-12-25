// How the collection is laid out: which species each of its three views lists, in what order, what you can narrow them down to,
// how far you are, the strip with your last photos, and whether a species could be around you right now. Pure; port 1:1. The
// screens: ui/tabs/collection.js, ui/tabs/species.js.
//
//   • mine   – everything you know, as one long film: the newest first, numbered in the order you first saw them. That's what
//              you've met, and what you've only seen on a lost roll (core/rolls.js); only what you met counts in "how far"
//   • region – everything that lives in a part of the world, in groups. Farm animals belong to every region: they live
//              nowhere in the wild, and you can meet them wherever you can rescue one
//   • now    – what could be out at this moment: this region, season and time of day

import { groupHas } from './groups.js';
import { livesIn, outNow } from './spawns.js';
import { SEASONS } from './world.js';

export const SCOPES = ['mine', 'region', 'now'];

const code = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // plain code units: the same order in every language

/** Group by group (the order of CONFIG.GROUPS), common ones first, then by name. */
function inGroups(groups) {
  const order = Object.keys(groups);
  return (a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.rarity - b.rarity || code(a.name, b.name) || code(a.id, b.id);
}

/** Can you meet it somewhere in this region: in the wild, or (a farm animal) by rescuing one? */
export const inRegion = (entry, realm, groups) => groupHas(groups, entry, 'farmed') || livesIn(entry, realm);

/**
 * The species a view lists, in the order it shows them.
 * @param {{scope:string, catalog:object[], groups:object, collection:import('./collection.js').Collection, ctx:object, realm:string}} o
 *   realm: the region to show (the one you're in, or another you're curious about); ctx: the world now
 */
export function guideEntries({ scope, catalog, groups, collection, ctx, realm }) {
  if (scope === 'mine') {
    const since = ({ id }) => collection.record(id)?.firstAt ?? collection.firstAt(id); // meeting one you had only seen is new again
    return catalog.filter((e) => collection.knows(e.id)).sort((a, b) => since(b) - since(a) || code(b.id, a.id));
  }
  const listed = scope === 'now' ? (e) => outNow(e, ctx) : (e) => inRegion(e, realm, groups);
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

/** Every region with how far you are: [{realm, met, seen, total}]. */
export const regionProgress = (realms, { catalog, groups, collection }) =>
  realms.map((realm) => ({ realm, ...howFar(catalog.filter((e) => inRegion(e, realm, groups)), collection) }));

/**
 * Could it be around you right now, and if not, what's in the way?
 *   'now' · 'time' (another time of day) · 'season' (another season) · 'region' (another part of the world) ·
 *   'rescue' (a farm animal: rescue one)
 */
export function chanceNow(entry, ctx, groups) {
  if (groupHas(groups, entry, 'farmed')) return 'rescue';
  if (!livesIn(entry, ctx.realm)) return 'region';
  if (!entry.seasons.includes(ctx.season)) return 'season';
  return entry.time.includes(ctx.daylight) ? 'now' : 'time';
}

/** The first season after this one in which it's about ("Back in spring"). */
export function nextSeason(entry, season) {
  const from = SEASONS.indexOf(season);
  return SEASONS.map((_, i) => SEASONS[(from + 1 + i) % SEASONS.length]).find((s) => entry.seasons.includes(s));
}

/** Where a farm animal can be rescued: ids of CONFIG.POI_KINDS. What a factory farm keeps depends on its type (CONFIG.FARMS.TYPES). */
export const rescuedFrom = (entry, kinds, farmTypes) =>
  Object.keys(kinds).filter((id) => (id === 'farm' ? Object.values(farmTypes) : [kinds[id]]).some((k) => k.animals?.includes(entry.id)));
