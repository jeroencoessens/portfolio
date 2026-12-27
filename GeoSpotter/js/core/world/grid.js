// The world in fixed cells, for what's seeded. Each row of latitude has its own step of longitude, so cells stay square on the ground.

import { RAD } from '../base/maths.js';
import { metersPerDegree } from '../base/geo.js';

export const M_PER_DEG_LAT = 111320; // another number moves every cell

/** A degree of longitude at this latitude is so many times a degree of latitude. Never 0, not even at the poles. */
export const cosLat = (lat) => Math.max(0.05, Math.cos(lat * RAD));

/** The height and width of the cells in row iy, in degrees. */
export function rowSteps(iy, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  return { dLat, dLng: dLat / cosLat((iy + 0.5) * dLat) };
}

/** The cell a point is in: [iy, ix]. */
export function cellAt(lat, lng, cellM) {
  const iy = Math.floor(lat / (cellM / M_PER_DEG_LAT));
  return [iy, Math.floor(lng / rowSteps(iy, cellM).dLng)];
}

/** @returns {[number, number][]} [iy, ix] of every cell that could have a spot within radiusM */
export function cellsAround(lat, lng, radiusM, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  const rLat = radiusM / M_PER_DEG_LAT;
  const rLng = rLat / cosLat(lat);
  const out = [];
  for (let iy = Math.floor((lat - rLat) / dLat); iy <= Math.floor((lat + rLat) / dLat); iy++) {
    const { dLng } = rowSteps(iy, cellM);
    for (let ix = Math.floor((lng - rLng) / dLng); ix <= Math.floor((lng + rLng) / dLng); ix++) out.push([iy, ix]);
  }
  return out;
}

/** A spot in a cell. u, v: luck, 0…1. It keeps away from the edges, so neighbours never sit on top of each other. */
export function spotIn(iy, ix, cellM, u, v) {
  const { dLat, dLng } = rowSteps(iy, cellM);
  return { lat: (iy + 0.15 + 0.7 * u) * dLat, lng: (ix + 0.15 + 0.7 * v) * dLng };
}

/** The biome so many metres to the north, east, south and west, in that order. biomeAt: null = nowhere to be, undefined = not loaded yet. */
export function onFourSides({ lat, lng }, metres, biomeAt) {
  const m = metersPerDegree(lat);
  return [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map(([north, east]) => biomeAt(lat + north / m.lat, lng + east / m.lng));
}
