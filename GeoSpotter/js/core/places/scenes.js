// Symbolic scenes: seeded, the same for everyone. Each cell of their own grid has one at a time, and a new one in every slot.
// Salts: 9 the cell's phase; in a slot 10 + c and 20 + c the spot of candidate c, so TRIES can't be over 10; 30 the kind.

import { hash32, pickWeighted, unit } from '../base/hash.js';
import { metersPerDegree } from '../base/geo.js';
import { cellsAround, onFourSides, spotIn } from '../world/grid.js';

const PREFIX = 'scene:';

/** Is this the id of a scene, not of a real place? */
export const isScene = (id) => id.startsWith(PREFIX);

/** Where a cell's scene is in this slot: {lat, lng, biome, land}, the first candidate that fits; null = none does, undefined = not loaded yet. */
export function sceneSpot({ seed, iy, ix, slot, biomeAt, rules }) {
  for (let c = 0; c < rules.TRIES; c++) {
    const spot = spotIn(iy, ix, rules.CELL_M, unit(hash32(seed, iy, ix, slot, 10 + c)), unit(hash32(seed, iy, ix, slot, 20 + c)));
    const biome = biomeAt(spot.lat, spot.lng);
    if (biome === undefined) return undefined;
    const land = biome && rules.LAND[biome];
    if (!land) continue;
    const around = onFourSides(spot, rules.SHORE_PROBE_M, biomeAt);
    if (around.includes('water')) return { ...spot, biome, land: 'shore' };
    if (around.includes(undefined)) return undefined;
    return { ...spot, biome, land };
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
 * sceneSpot, looked up once: it stays the same until the cell's next slot.
 * @param {{seed:number, biomeAt:Function, rules:object, spots?:Map<string, object|null>}} o  spots: what was looked up before, by the cell's key
 */
export function knownSpot(cell, { seed, biomeAt, rules, spots }) {
  if (spots?.has(cell.key)) return spots.get(cell.key);
  const spot = sceneSpot({ seed, ...cell, biomeAt, rules });
  if (spot !== undefined) spots?.set(cell.key, spot);
  return spot;
}

/**
 * @param {{seed:number, lat:number, lng:number, timeMs:number, biomeAt:Function, rules:object, spots?:Map<string, object|null>}} o
 *   seed: hashString(WORLD_SEED); biomeAt: as in chunkSpawns; rules: CONFIG.SCENES; spots: as in knownSpot
 * @returns {{scenes:{id:string, kind:string, lat:number, lng:number, biome:string, land:string, expiresAt:number}[], pending:number}}
 *   pending: cells that aren't loaded yet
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
