// Where things may stand: on open land, so never in water or on closed ground (a prison, a barracks, a
// railway…; CONFIG.OPEN_LAND says which). Pure; port 1:1. Wildlife and scenes ask the biome for this
// (core/wildlife/spawns.js, core/places/scenes.js); places and roaming animals ask here.
//
// The ground at a point comes from the map's tiles at a fixed zoom (core/world/tile-biomes.js), the same for everyone:
// 'land' | 'water' | 'closed', or undefined while the map data isn't loaded yet.

import { TAU } from '../base/maths.js';
import { metersPerDegree } from '../base/geo.js';

const DIRECTIONS = 16;

/**
 * Where a place goes: {lat, lng}, null when it can't be shown, or undefined while the map data can't tell yet.
 *   • on land: where it is
 *   • in water (the middle of a lake, a fountain's basin): the nearest bank, within BANK_SEARCH_M: with the most room
 *     behind it first (BANK_ROOM_M), so not on an islet you can't get to
 *   • on closed ground: nowhere, unless it's `open` to everyone anyway (a shop next to an embassy)
 * @param {{lat:number, lng:number}} at
 * @param {(lat:number, lng:number) => 'land'|'water'|'closed'|undefined} groundAt
 * @param {object} rules  CONFIG.OPEN_LAND
 */
export function openSpot({ lat, lng }, groundAt, rules, open = false) {
  const ground = groundAt(lat, lng);
  if (ground === undefined) return undefined;
  if (ground === 'land' || (open && ground === 'closed')) return { lat, lng };
  if (ground === 'closed') return null;
  const m = metersPerDegree(lat);
  const out = (r, k) => {
    const a = (k / DIRECTIONS) * TAU; // clockwise from north
    return [lat + (r * Math.cos(a)) / m.lat, lng + (r * Math.sin(a)) / m.lng];
  };
  for (const room of rules.BANK_ROOM_M) {
    for (let r = rules.BANK_STEP_M; r <= rules.BANK_SEARCH_M; r += rules.BANK_STEP_M) {
      for (let k = 0; k < DIRECTIONS; k++) {
        const [y, x] = out(r, k);
        const here = groundAt(y, x);
        const behind = here === 'land' ? groundAt(...out(r + room, k)) : here;
        if (here === undefined || behind === undefined) return undefined;
        if (here === 'land' && behind === 'land') return { lat: y, lng: x };
      }
    }
  }
  return null;
}
