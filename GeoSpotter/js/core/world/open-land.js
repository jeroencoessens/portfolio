// Where things may stand: on open land, never in water or on closed ground.
// The ground at a point: 'land' | 'water' | 'closed', or undefined while the map isn't loaded there.

import { TAU } from '../base/maths.js';
import { metersPerDegree } from '../base/geo.js';

const DIRECTIONS = 16;

/**
 * Where a place goes: {lat, lng}, null = nowhere, undefined = can't tell yet. In water: the nearest bank within BANK_SEARCH_M, those with the most room
 * behind them (BANK_ROOM_M) first, so not an islet. On closed ground: nowhere, unless it's `open` to everyone.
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
