/** Where you begin: near the chosen place and in the same region, where most farms are close by. */
import { KIND } from './worldgen.js';
import { START } from '../../config/cities.js';

const NEAR = 4; // steps from the chosen place

/** How many farms there were at the start, up to this many steps away. */
export const farmsAround = ({ sphere, world }, tile, steps) =>
  sphere.within(tile, steps).filter((t) => world.kind[t] === KIND.FARM).length;

/** @param {import('../game.js').Game} game @returns {number} the tile of the first Partner */
export function findHome(game) {
  const { guardians, sphere, wildlife } = game, { lat, lon } = game.start ?? START;
  const everywhere = 3 * sphere.divisions, farms = (t, steps) => farmsAround(game, t, steps);
  const from = game.nearest(sphere.tileAtLatLon(lat, lon), (t) => game.isLand(t), everywhere);
  const region = wildlife.regionOf(from), fits = (t) => game.isOpen(t) && !guardians.at(t) && farms(t, 1) > 0;
  const near = [from, ...sphere.within(from, NEAR)].filter((t) => fits(t) && wildlife.regionOf(t) === region);
  if (!near.length) return game.nearest(from, fits, everywhere) ?? from;
  const score = (t) => 3 * farms(t, 1) + 2 * farms(t, 2) + farms(t, 3) - 2 * sphere.steps(from, t);
  return near.map((t) => [t, score(t)]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}
