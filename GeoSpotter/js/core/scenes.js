// Symbolic rescue scenes: seeded spots where an animal needs help, everywhere and the same for
// everyone. They stand for kinds of places (a snare in the woods, a livestock truck in town), never
// for anything at that spot. Done like the wildlife (core/spawns.js), without a server. Pure; port 1:1.
//
//   1. The world is cut into cells of SCENES.CELL_M; each cell has one scene at a time and gets a
//      new one every SLOT_MIN minutes (offset per cell, so they don't all change at once).
//   2. A slot's spot is the first of TRIES seeded candidates on open land: not in a building or
//      a zoo or on closed ground (biome null), not on water.
//   3. The land there decides which scenes fit: the biome's kind of land (SCENES.LAND), or a shore when
//      there is water SHORE_PROBE_M to the north, east, south or west. Then a weighted seeded pick.
//
// Salts (core/hash.js, on the world seed): 9 = the cell's phase; per slot 10 + c and 20 + c = latitude
// and longitude of candidate c, 30 = the kind. Biomes come from the fixed z14 tiles, so phones agree.

import { hash32, pickWeighted, unit } from './hash.js';
import { cellsAround, rowSteps } from './spawns.js';
import { metersPerDegree } from './geo.js';

const PREFIX = 'scene:';

/** Is this the id of a symbolic scene (gone after a few hours) rather than of a real place? */
export const isScene = (id) => id.startsWith(PREFIX);

/**
 * A cell's spot in this slot: {lat, lng, biome, land}, null when nothing in the cell fits, or
 * undefined while the map data to decide it isn't loaded yet.
 */
export function sceneSpot({ seed, iy, ix, slot, biomeAt, rules }) {
  const { dLat, dLng } = rowSteps(iy, rules.CELL_M);
  for (let c = 0; c < rules.TRIES; c++) {
    // 15 % away from the cell's edges, so neighbours never sit on top of each other.
    const lat = (iy + 0.15 + 0.7 * unit(hash32(seed, iy, ix, slot, 10 + c))) * dLat;
    const lng = (ix + 0.15 + 0.7 * unit(hash32(seed, iy, ix, slot, 20 + c))) * dLng;
    const biome = biomeAt(lat, lng);
    if (biome === undefined) return undefined;
    const land = biome && rules.LAND[biome];
    if (!land) continue;
    const m = metersPerDegree(lat);
    const p = rules.SHORE_PROBE_M;
    const around = [[p, 0], [0, p], [-p, 0], [0, -p]].map(([north, east]) => biomeAt(lat + north / m.lat, lng + east / m.lng));
    if (around.includes('water')) return { lat, lng, biome, land: 'shore' };
    if (around.includes(undefined)) return undefined;
    return { lat, lng, biome, land };
  }
  return null;
}

/** The cells around a position, each with the slot it's in now: {iy, ix, slot, key, expiresAt}[]. */
export function sceneCells({ seed, lat, lng, timeMs, rules }) {
  const slotMs = rules.SLOT_MIN * 60000;
  return cellsAround(lat, lng, rules.RADIUS_M, rules.CELL_M).map(([iy, ix]) => {
    const phase = unit(hash32(seed, iy, ix, 9));
    const slot = Math.floor(timeMs / slotMs + phase);
    return { iy, ix, slot, key: `${iy}_${ix}:${slot}`, expiresAt: (slot + 1 - phase) * slotMs };
  });
}

/**
 * sceneSpot, looked up once: it's the same until the cell gets its next scene.
 * @param {{seed:number, biomeAt:Function, rules:object, spots?:Map<string, object|null>}} o  spots: where it's remembered, by the cell's key
 */
export function knownSpot(cell, { seed, biomeAt, rules, spots }) {
  if (spots?.has(cell.key)) return spots.get(cell.key);
  const spot = sceneSpot({ seed, ...cell, biomeAt, rules });
  if (spot !== undefined) spots?.set(cell.key, spot);
  return spot;
}

/**
 * The scenes around a position.
 * @param {object} o
 * @param {number} o.seed     hashString(WORLD_SEED)
 * @param {number} o.lat
 * @param {number} o.lng
 * @param {number} o.timeMs   Date.now()
 * @param {(lat:number, lng:number) => string|null|undefined} o.biomeAt  as in chunkSpawns
 * @param {object} o.rules    CONFIG.SCENES
 * @param {Map<string, object|null>} [o.spots]  the cells looked up before (knownSpot)
 * @returns {{scenes: {id:string, kind:string, lat:number, lng:number, biome:string, land:string, expiresAt:number}[], pending:number}}
 *   pending = cells whose map data isn't loaded yet
 */
export function generateScenes(o) {
  const { seed, lat, lng, rules } = o;
  const here = metersPerDegree(lat);
  const scenes = [];
  let pending = 0;
  for (const cell of sceneCells(o)) {
    const spot = knownSpot(cell, o);
    if (spot === undefined) pending++;
    if (!spot) continue;
    const dy = (spot.lat - lat) * here.lat;
    const dx = (spot.lng - lng) * here.lng;
    if (dx * dx + dy * dy > rules.RADIUS_M * rules.RADIUS_M) continue;
    const kinds = rules.KINDS[spot.land];
    const kind = pickWeighted(Object.keys(kinds), Object.values(kinds), unit(hash32(seed, cell.iy, cell.ix, cell.slot, 30)));
    scenes.push({ id: PREFIX + cell.key, kind, ...spot, expiresAt: cell.expiresAt });
  }
  return { scenes, pending };
}
