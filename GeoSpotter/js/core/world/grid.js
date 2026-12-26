// The seeded grid: the world cut into fixed cells of about so many metres. Rows of latitude, each with its own step of longitude, so cells
// stay square on the ground. Wildlife (core/wildlife/spawns.js) and symbolic scenes (core/places/scenes.js) each stand on one. Pure; port 1:1.

import { RAD } from '../base/maths.js';
import { metersPerDegree } from '../base/geo.js';

export const M_PER_DEG_LAT = 111320;

/** Grid geometry of row `iy`: cell height/width in degrees. */
export function rowSteps(iy, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  const rowLat = (iy + 0.5) * dLat;
  const dLng = dLat / Math.max(0.05, Math.cos(rowLat * RAD));
  return { dLat, dLng };
}

/** All grid cells with a spot that could lie within `radiusM` of a position. */
export function cellsAround(lat, lng, radiusM, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  const rLat = radiusM / M_PER_DEG_LAT;
  const out = [];
  for (let iy = Math.floor((lat - rLat) / dLat); iy <= Math.floor((lat + rLat) / dLat); iy++) {
    const { dLng } = rowSteps(iy, cellM);
    const rLng = rLat / Math.max(0.05, Math.cos(lat * RAD));
    for (let ix = Math.floor((lng - rLng) / dLng); ix <= Math.floor((lng + rLng) / dLng); ix++) out.push([iy, ix]);
  }
  return out;
}

/** A spot in a cell: u and v are luck, 0…1. It keeps 15 % away from the edges, so neighbours never sit on top of each other. */
export function spotIn(iy, ix, cellM, u, v) {
  const { dLat, dLng } = rowSteps(iy, cellM);
  return { lat: (iy + 0.15 + 0.7 * u) * dLat, lng: (ix + 0.15 + 0.7 * v) * dLng };
}

/** The biome so many metres to the north, east, south and west of a point (biomeAt: a biome, null = nowhere to be, undefined = not known yet). */
export function onFourSides({ lat, lng }, metres, biomeAt) {
  const m = metersPerDegree(lat);
  return [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map(([north, east]) => biomeAt(lat + north / m.lat, lng + east / m.lng));
}
