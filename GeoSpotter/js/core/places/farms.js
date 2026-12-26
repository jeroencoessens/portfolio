// Factory farms near the player, from the packed list of verified sites (CONFIG.FARMS). Pure; port 1:1.
//
// The list groups farms by whole degree, "lat_lng" (rounded down), as flat triplets
// [lat, lng, type, lat, lng, type, …]: the rest of the degree in 1/10 000 (about 10 m) and the farm's
// type (a key of FARMS.TYPES). A farm's id is its position, so it stays the same when the list is rebuilt.

import { haversineM } from '../base/geo.js';

const SCALE = 10000;

/**
 * @param {Record<string, (number|string)[]>} cells
 * @returns {{id:string, lat:number, lng:number, type:string}[]} the farms within `radiusM`, in list order
 */
export function farmsAround(cells, lat, lng, radiusM) {
  const dLat = radiusM / 111320;
  const dLng = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  const out = [];
  for (let cy = Math.floor(lat - dLat); cy <= Math.floor(lat + dLat); cy++) {
    for (let cx = Math.floor(lng - dLng); cx <= Math.floor(lng + dLng); cx++) {
      const list = cells[`${cy}_${cx}`] || [];
      for (let i = 0; i < list.length; i += 3) {
        const y = cy * SCALE + list[i];
        const x = cx * SCALE + list[i + 1];
        const farm = { id: `farm:${y}_${x}`, lat: y / SCALE, lng: x / SCALE, type: list[i + 2] };
        if (haversineM(lat, lng, farm.lat, farm.lng) <= radiusM) out.push(farm);
      }
    }
  }
  return out;
}
