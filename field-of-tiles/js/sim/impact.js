/** What freed tiles stand for on the real Earth: each red tile is an equal share of all livestock farming. */
import { CAR_CO2E, COUNTRIES, LIVESTOCK } from '../config/facts.js';

/**
 * @param {number} tiles
 * @param {number} all red tiles on a new planet
 * @returns {{share:number, km2:number, animals:number, co2e:number, cars:number}} the last three per year
 */
export function impact(tiles, all) {
  const share = tiles / Math.max(1, all);
  const co2e = share * LIVESTOCK.co2e;
  return { share, km2: share * LIVESTOCK.km2, animals: share * LIVESTOCK.animals, co2e, cars: co2e / CAR_CO2E };
}

/** The largest country that is smaller than this, if any. @param {number} km2 */
export const largerThan = (km2) => COUNTRIES.filter(([, size]) => size < km2).at(-1)?.[0];
