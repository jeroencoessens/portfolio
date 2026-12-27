// What can live at a point of the map, and which species are about where and when.

import { hash32, unit } from '../base/hash.js';
import { inCodeOrder } from '../base/maths.js';
import { onFourSides } from '../world/grid.js';
import { homeHere } from '../world/regions.js';
import { groupHas } from './groups.js';

/**
 * What lives at a cell's spawn point p: a biome ('water' = on the bank), null = nothing (water, an islet, a building, closed ground), undefined = not
 * loaded yet. It never changes, so it may be remembered.
 */
export function habitatAt(seed, iy, ix, p, biomeAt, { PROBE_M, SHARE }) {
  const biome = biomeAt(p.lat, p.lng);
  if (biome === undefined) return undefined;
  if (biome === null || biome === 'water') return null;
  const around = onFourSides(p, PROBE_M, biomeAt);
  const sides = around.filter((b) => b === 'water').length;
  if (sides === 4) return null; // an islet
  if (around.includes(undefined)) return undefined;
  return sides && unit(hash32(seed, iy, ix, 31)) < SHARE ? 'water' : biome;
}

/** Its home here (homeHere) if it's out now, in some biome: at this season and time of day; else null. */
export function homeNow(entry, { regions, season, daylight }) {
  const home = entry.time.includes(daylight) ? homeHere(entry, regions) : null;
  return home?.seasons.includes(season) ? home : null;
}

function inTheWild(entry, { regions, season, daylight }) {
  const home = homeHere(entry, regions);
  if (!home) return 'region';
  if (home.how === 'visits') return 'visits';
  if (!home.seasons.includes(season)) return 'season';
  return entry.time.includes(daylight) ? 'now' : 'time';
}

/** Is it out here and now, in some biome? Rare visitors don't count. */
export const outNow = (entry, ctx) => inTheWild(entry, ctx) === 'now';

/**
 * Can you meet it here now, and if not, why?
 * @returns {'now'|'time'|'season'|'visits'|'region'|'rescue'}  time, season: at another one; visits: only very rarely; region: somewhere else;
 *   rescue: a farm animal
 */
export const chanceNow = (entry, ctx, groups) => (groupHas(groups, entry, 'farmed') ? 'rescue' : inTheWild(entry, ctx));

export const fits = (entry, biome, ctx) => entry.biomes.includes(biome) && outNow(entry, ctx);

/** How often it comes up: common ones and near ones more. ring: how far its home is; rules: CONFIG.SPAWNS */
export const weightOf = (entry, ring, rules) => rules.RARITY_WEIGHT[entry.rarity] * rules.RING_WEIGHT[ring];

/** The order for every seeded pick: by id, in plain code-unit order. */
export const byId = (entries) => [...entries].sort((a, b) => inCodeOrder(a.id, b.id));
