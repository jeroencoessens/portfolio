// A wild corner: the flowers that open where you stand, and which species you look out for come to it. Seeded by its id, so the same after a reload;
// only who comes is luck, decided as it opens.

import { TAU } from '../base/maths.js';
import { groupHas } from './groups.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { onFourSides } from '../world/grid.js';
import { livesHere } from '../world/regions.js';
import { skinOf } from './skins.js';
import { byId, chanceNow } from './habitat.js';

const onDryLand = (entry) => entry.biomes.some((b) => b !== 'water' && b !== 'wetland');

/** Which flowers can open: plants that feed bees and grow on dry land, from around here if there are any, in season if there's a choice. */
export function flowerPool({ catalog, regions, season }) {
  const all = byId(catalog).filter((e) => e.role === 'blossom' && e.group === 'plant' && onDryLand(e));
  const here = all.filter((e) => livesHere(e, regions));
  const inSeason = here.filter((e) => e.seasons.includes(season));
  return inSeason.length > 1 ? inSeason : here.length ? here : all;
}

/**
 * @param {{id:string, as:{regions:object[], season:string}, catalog:object[], rules:object, worldSeed:number, skins:object}} o
 *   as: the place and the moment it opened; rules: CONFIG.CORNER; skins: CONFIG.SKINS
 * @returns {{entry:object, skin:string, east:number, north:number, size:number, turn:number}[]}
 *   the nearest first; east, north: metres from the middle; size: ×; turn: radians
 */
export function flowersOf({ id, as, catalog, rules, worldSeed, skins }) {
  const pool = flowerPool({ catalog, regions: as.regions, season: as.season });
  const h = hashString(id);
  const [from, to] = rules.RADIUS_M;
  return Array.from({ length: rules.FLOWERS }, (_, k) => {
    const luck = (n) => unit(hash32(h, k, n));
    const r = Math.sqrt(from * from + (to * to - from * from) * ((k + luck(1)) / rules.FLOWERS)); // evenly spread over the ring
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

/** The kinds of ground a corner has: where you stand, and so many metres to each side. In a town or a building it's a park too. */
export function groundsAt(at, metres, biomeAt) {
  const grounds = new Set([biomeAt(at.lat, at.lng), ...onFourSides(at, metres, biomeAt)].filter(Boolean));
  return !grounds.size || grounds.has('urban') ? [...grounds.add('urban').add('park')] : [...grounds];
}

/**
 * How likely a species you look out for comes to a corner that opens here and now, or why it won't.
 * @param {{grounds:string[], regions:object[], season:string, daylight:string}} here  grounds: groundsAt()
 * @param {{groups:object, rules:object}} o  CONFIG.GROUPS and CONFIG.CORNER
 * @param {number} tries  corners it stayed away from: each makes it likelier
 * @returns {{chance:number} | {not:'stays'|'ground'|'time'|'season'|'visits'|'region'|'rescue'}}
 *   stays: a tree, or life under water; ground: it lives on another kind; the others: chanceNow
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
 * Did a species you looked out for come? They come before the others, one after another, so once the last of them had its turn we know. One that stayed
 * away can still be an ordinary guest.
 * @param {string} id  one of corner.comes (whoComes)
 * @param {{at:number, comes:object}} corner
 * @param {{entry:object, roam:{start:number}}[]} guests  roamersFor() of clearing.js
 * @returns {'came'|'may'|'missed'}
 */
export function didCome(id, { at, comes }, guests, now, { GUESTS }) {
  const own = guests.filter(({ entry }) => entry.id === id);
  if (own.some(({ roam }) => roam.start <= now)) return 'came';
  return own.length || now < at + (Object.keys(comes).length - 1) * GUESTS.EVERY_MIN * 60000 ? 'may' : 'missed';
}

/**
 * @param {{entry:object, tries:number}[]} sought
 * @returns {Record<string, boolean>} does it come? By species id, without those that can't come here and now
 */
export function whoComes(sought, here, config, rand = Math.random) {
  const all = sought.map(({ entry, tries }) => [entry.id, comesHere(entry, here, config, tries).chance]);
  return Object.fromEntries(all.filter(([, chance]) => chance).map(([id, chance]) => [id, rand() < chance]));
}
