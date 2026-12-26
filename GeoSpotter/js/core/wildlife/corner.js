// A wild corner: what pollen is for (CONFIG.CORNER). You carry it away from every photo, as a bee does, and with enough of it you let flowers
// open where you stand. For a while animals come to them, one after another (core/wildlife/clearing.js roamersFor): first the ones you look
// out for (core/collection/lookout.js), if they live on this kind of ground and are about now, then whoever likes flowers. No food, no bait, no
// calls: it's a good place to be. Pure, and seeded by the corner's id, so it's the same after a reload; whether one you look out for comes
// is luck (`rand`), decided as it opens. Port 1:1.

import { TAU } from '../base/maths.js';
import { groupHas } from './groups.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { onFourSides } from '../world/grid.js';
import { livesHere } from '../world/regions.js';
import { skinOf } from './skins.js';
import { byId, chanceNow } from './habitat.js';

const onDryLand = (entry) => entry.biomes.some((b) => b !== 'water' && b !== 'wetland');

/** The flowers that can open: the plants that live here and feed bees and butterflies, the ones in season if there's a choice. */
export function flowerPool({ catalog, groups, regions, season }) {
  const all = byId(catalog).filter((e) => e.role === 'blossom' && e.group === 'plant' && groupHas(groups, e, 'still') && onDryLand(e));
  const here = all.filter((e) => livesHere(e, regions));
  const inSeason = here.filter((e) => e.seasons.includes(season));
  return inSeason.length > 1 ? inSeason : here.length ? here : all;
}

/**
 * Every flower of a corner: which one, its colours, and where it opens.
 * @param {{id:string, as:{regions:object[], season:string}, catalog:object[], groups:object, rules:object, worldSeed:number, skins:object}} o
 *   as: where it is (core/world/regions.js regionsAt) and the moment it opened; rules = CONFIG.CORNER; skins = CONFIG.SKINS
 * @returns {{entry:object, skin:string, east:number, north:number, size:number, turn:number}[]}
 *   east, north: metres from the middle, the nearest first (they open from the middle out); size ×; turn: radians
 */
export function flowersOf({ id, as, catalog, groups, rules, worldSeed, skins }) {
  const pool = flowerPool({ catalog, groups, regions: as.regions, season: as.season });
  const h = hashString(id);
  const [from, to] = rules.RADIUS_M;
  return Array.from({ length: rules.FLOWERS }, (_, k) => {
    const luck = (n) => unit(hash32(h, k, n));
    const r = Math.sqrt(from * from + (to * to - from * from) * ((k + luck(1)) / rules.FLOWERS)); // spread evenly over the ring
    const angle = luck(2) * TAU;
    return {
      entry: pickWeighted(pool, pool.map(() => 1), luck(3)),
      skin: skinOf(worldSeed, `${id}:${k}`, skins),
      east: r * Math.sin(angle),
      north: r * Math.cos(angle),
      size: 0.75 + 0.5 * luck(4),
      turn: luck(5) * TAU,
    };
  });
}

/**
 * The kinds of ground a corner counts as: what you stand on, and what's within so many metres of it. So by the water ducks come too, and at the edge of
 * a wood its birds. In a town, or a building, it's a little park.
 */
export function groundsAt(at, metres, biomeAt) {
  const grounds = new Set([biomeAt(at.lat, at.lng), ...onFourSides(at, metres, biomeAt)].filter(Boolean));
  return !grounds.size || grounds.has('urban') ? [...grounds.add('urban').add('park')] : [...grounds];
}

/**
 * How likely a species you look out for comes to a corner that opens here and now, or why it doesn't.
 * @param {{grounds:string[], regions:object[], season:string, daylight:string}} here  grounds: groundsAt; the rest as in chanceNow
 * @param {{groups:object, rules:object}} o  CONFIG.GROUPS and CONFIG.CORNER
 * @param {number} tries  how many corners it could have come to, and didn't: each makes it likelier
 * @returns {{chance:number} | {not:'stays'|'ground'|'time'|'season'|'visits'|'region'|'rescue'}}
 *   stays: a tree, or life under water; ground: it lives on another kind of ground; the others: chanceNow
 */
export function comesHere(entry, here, { groups, rules }, tries = 0) {
  const when = chanceNow(entry, here, groups);
  if (when === 'region' || when === 'rescue') return { not: when };
  if (!groupHas(groups, entry, 'roams') && !groupHas(groups, entry, 'nestles')) return { not: 'stays' };
  if (!entry.biomes.some((b) => here.grounds.includes(b))) return { not: 'ground' };
  if (when !== 'now') return { not: when };
  return { chance: Math.min(1, rules.CHANCE[entry.rarity] * (1 + tries)) };
}

/**
 * Who of them comes. @param {{entry:object, tries:number}[]} sought @param {() => number} rand
 * @returns {Record<string, boolean>} by species id; without the ones that can't come here and now
 */
export function whoComes(sought, here, config, rand = Math.random) {
  const all = sought.map(({ entry, tries }) => [entry.id, comesHere(entry, here, config, tries).chance]);
  return Object.fromEntries(all.filter(([, chance]) => chance).map(([id, chance]) => [id, rand() < chance]));
}
