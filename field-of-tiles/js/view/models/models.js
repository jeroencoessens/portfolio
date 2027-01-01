/**
 * Everything that can stand on a tile, about 4 units wide. The keys are the ones in config/buildings.js, and each model
 * draws itself into a shape. Farms and hubs also use the "plants" value, see materials.js.
 */
import { FARMS } from './farms.js';
import { GREEN } from './green.js';
import { Shape } from './shapes.js';
import { TOWNS } from './towns.js';
import { WILDLAND } from './wildland.js';

export const MODELS = { ...FARMS, ...TOWNS, ...GREEN, ...WILDLAND };

/** @param {string} id a key of MODELS @param {object} [detail] one of DETAIL in shapes.js */
export function modelGeometry(id, detail) {
  const shape = new Shape(detail);
  MODELS[id](shape);
  return shape.build();
}
