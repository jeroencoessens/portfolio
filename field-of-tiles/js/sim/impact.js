/**
 * What freed tiles would mean on the real Earth. All red tiles together stand for all livestock farming
 * there, and every red tile for an equal share of it.
 */
import { CAR_CO2E, COUNTRIES, LIVESTOCK } from '../config/facts.js';

/**
 * @param {number} tiles @param {number} all red tiles on this planet, before you freed any
 * @returns {{share:number, km2:number, animals:number, co2e:number, cars:number}} the last three in a year
 */
export function impact(tiles, all) {
  const share = tiles / Math.max(1, all);
  const co2e = share * LIVESTOCK.co2e;
  return { share, km2: share * LIVESTOCK.km2, animals: share * LIVESTOCK.animals, co2e, cars: co2e / CAR_CO2E };
}

/** The largest country that is smaller than this, if there is one. @param {number} km2 */
export const largerThan = (km2) => COUNTRIES.filter(([, size]) => size < km2).at(-1)?.[0];
