// Which neighbourhood, village or town is this, and in which city? For the photos and the stamps. The answer comes from the
// `place` labels of the map's tiles (services/world/area-names.js reads them), so it's the same for everyone. Pure; port 1:1.

import { haversineM } from '../base/geo.js';

/** @typedef {{name:string, kind:string, lat:number, lng:number}} Label  kind: 'city', 'suburb'… */

/** The label that's nearest to a point, and nearer than maxM. */
function nearest(labels, lat, lng, maxM) {
  let best = null;
  for (const label of labels) {
    const d = haversineM(lat, lng, label.lat, label.lng);
    if (d < maxM) [best, maxM] = [label, d];
  }
  return best;
}

/**
 * The area at a point, or null: no label near (open country).
 * @param {Label[]} labels  the ones around it
 * @param {object} rules  CONFIG.AREAS
 * @returns {{id:string, name:string, kind:string}|null}  id: where its label is. Many places share a name, and which name you
 *   see depends on the language of your phone
 */
export function areaOf(labels, lat, lng, rules) {
  const label = nearest(labels.filter((l) => rules.KINDS.includes(l.kind)), lat, lng, rules.MAX_M);
  return label && { id: `${label.kind}:${label.lat.toFixed(3)},${label.lng.toFixed(3)}`, name: label.name, kind: label.kind };
}

/** The name of the city an area is in, or null: there's none near, or the area is that city itself. */
export function cityOf(area, labels, lat, lng, rules) {
  if (area.kind === 'city') return null;
  const city = nearest(labels.filter((l) => l.kind === 'city'), lat, lng, rules.CITY_MAX_M);
  return city && city.name !== area.name ? city.name : null;
}
