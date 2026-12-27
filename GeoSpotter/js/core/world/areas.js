// Which area (a neighbourhood, a village, a town) a point is in, and which city, by the `place` labels of the map's tiles.

import { haversineM } from '../base/geo.js';

/** @typedef {{name:string, kind:string, lat:number, lng:number}} Label  kind: 'city', 'suburb'… */

function nearest(labels, lat, lng, maxM) {
  let best = null;
  for (const label of labels) {
    const d = haversineM(lat, lng, label.lat, label.lng);
    if (d < maxM) [best, maxM] = [label, d];
  }
  return best;
}

/**
 * @param {Label[]} labels  the ones around the point
 * @param {object} rules  CONFIG.AREAS
 * @returns {{id:string, name:string, kind:string}|null}  null: no label near. id: where its label is, because many places share a name, and which name
 *   you see depends on the language of your phone
 */
export function areaOf(labels, lat, lng, rules) {
  const label = nearest(labels.filter((l) => rules.KINDS.includes(l.kind)), lat, lng, rules.MAX_M);
  return label && { id: `${label.kind}:${label.lat.toFixed(3)},${label.lng.toFixed(3)}`, name: label.name, kind: label.kind };
}

/** Its name, or null: there's no city near, or the area is that city. */
export function cityOf(area, labels, lat, lng, rules) {
  if (area.kind === 'city') return null;
  const city = nearest(labels.filter((l) => l.kind === 'city'), lat, lng, rules.CITY_MAX_M);
  return city && city.name !== area.name ? city.name : null;
}
