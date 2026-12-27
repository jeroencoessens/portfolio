// Factory farms near you, from the packed list (CONFIG.FARMS.DATA_URL): for each whole degree, "lat_lng" (rounded down), flat triplets
// [lat, lng, type, …] of the rest of the degree in 1/10 000 and a key of FARMS.TYPES.

import { haversineM } from '../base/geo.js';
import { cosLat, M_PER_DEG_LAT } from '../world/grid.js';

const SCALE = 10000;

/**
 * @param {Record<string, (number|string)[]>} cells
 * @returns {{id:string, lat:number, lng:number, type:string}[]}  id: where it is, so it stays the same when the list is made again
 */
export function farmsAround(cells, lat, lng, radiusM) {
  const dLat = radiusM / M_PER_DEG_LAT;
  const dLng = dLat / cosLat(lat);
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
