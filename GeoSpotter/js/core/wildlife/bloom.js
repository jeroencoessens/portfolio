// Flowers in bloom: what pollen is for (CONFIG.BLOOM). You carry it away from every photo, as a bee does, and with enough of it
// flowers open around you by themselves. Animals come to them, the ones that need flowers first, as many and as long as at a
// cleared area (core/wildlife/clearing.js roamersFor). Pure and seeded by the bloom's id, so it's the same after a reload; port 1:1.

import { TAU } from '../base/maths.js';
import { groupHas } from './groups.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { livesHere } from '../world/regions.js';
import { skinOf } from './skins.js';
import { byId } from './habitat.js';

const onDryLand = (entry) => entry.biomes.some((b) => b !== 'water' && b !== 'wetland');

/** The flowers that can open: the plants that live here and feed bees and butterflies, the ones in season if there's a choice. */
export function flowerPool({ catalog, groups, regions, season }) {
  const all = byId(catalog).filter((e) => e.role === 'blossom' && e.group === 'plant' && groupHas(groups, e, 'still') && onDryLand(e));
  const here = all.filter((e) => livesHere(e, regions));
  const inSeason = here.filter((e) => e.seasons.includes(season));
  return inSeason.length > 1 ? inSeason : here.length ? here : all;
}

/**
 * Every flower of a bloom: which one, its colours, and where it opens.
 * @param {{id:string, as:{regions:object[], season:string}, catalog:object[], groups:object, rules:object, worldSeed:number, skins:object}} o
 *   as: where it is (core/world/regions.js regionsAt) and the moment it opened; rules = CONFIG.BLOOM; skins = CONFIG.SKINS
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
