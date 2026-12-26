// What can live at a point of the map, and which species of the catalogue are about where and when. Every list in an entry is an "any of"
// filter. Pure; port 1:1.

import { hash32, unit } from '../base/hash.js';
import { onFourSides } from '../world/grid.js';
import { homeHere } from '../world/regions.js';
import { groupHas } from './groups.js';

/**
 * What lives at a cell's spawn point: a biome id ('water' = on the bank), null = nothing (in water, on an islet, in a
 * building, on closed ground), undefined = map data not loaded yet. It never changes, so callers may remember it.
 */
export function habitatAt(seed, iy, ix, p, biomeAt, { PROBE_M, SHARE }) {
  const biome = biomeAt(p.lat, p.lng);
  if (biome === undefined) return undefined;
  if (biome === null || biome === 'water') return null;
  const around = onFourSides(p, PROBE_M, biomeAt);
  const sides = around.filter((b) => b === 'water').length;
  if (sides === 4) return null; // an islet: nobody can get there
  if (around.includes(undefined)) return undefined;
  return sides && unit(hash32(seed, iy, ix, 31)) < SHARE ? 'water' : biome;
}

/** Where it's at home (core/world/regions.js homeHere), if it's out here and now: these regions, this season and time of day (any biome); else null. */
export function homeNow(entry, { regions, season, daylight }) {
  const home = entry.time.includes(daylight) ? homeHere(entry, regions) : null;
  return home?.seasons.includes(season) ? home : null;
}

/** Is it out here and now, in some biome? Rare visitors don't count: you can't go and look for one. */
export function outNow(entry, ctx) {
  const home = homeNow(entry, ctx);
  return !!home && home.how !== 'visits';
}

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

/** Can this catalogue entry appear in this biome, here and now? */
export const fits = (entry, biome, ctx) => entry.biomes.includes(biome) && outNow(entry, ctx);

/** How often it comes up where it's at home: common ones and close ones more. rules: CONFIG.SPAWNS; ring: how far its home is. */
export const weightOf = (entry, ring, rules) => rules.RARITY_WEIGHT[entry.rarity] * rules.RING_WEIGHT[ring];

/** The catalogue sorted by id: every seeded pick uses this order, so adding entries elsewhere in the file changes nothing. */
export const byId = (entries) => [...entries].sort((a, b) => (a.id < b.id ? -1 : 1));
