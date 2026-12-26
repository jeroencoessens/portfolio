// Golden rows: geometry and hashes (js/core/base/). How they work: tools/golden.js.

import { angleDelta, bboxAround, destinationPoint, smoothDamp, smoothingFactor, wrap360 } from '../../js/core/base/geo.js';
import { hash32, hashString, pickWeighted } from '../../js/core/base/hash.js';
import { along } from '../../js/core/base/maths.js';

export const tables = {
  'geo.angleDelta': { ask: angleDelta, rows: [[0, 180], [180, 0], [0, 180.5], [0, 179.5], [190, 10], [10, 190], [350, 170], [90, -90], [-450, 0], [0, 720]] },
  'geo.bboxAround': { ask: bboxAround, rows: [[51.5, -0.1, 1000], [0, 0, 500], [-60, 170, 2000], [90, 0, 1000]] },
  'geo.smoothingFactor': { ask: smoothingFactor, rows: [[6, 0.033], [6, 0], [0, 1], [3, 2]] },
  'geo.smoothDamp': { ask: smoothDamp, rows: [[0, 10, 0, 0, 0.016], [0, 10, 5, 2.5, 0.5], [10, 0, -3, 1, 0.1]] },
  'geo.destinationPoint': { ask: destinationPoint, rows: [[51.5313, -0.16, 45, 1000], [0, 0, 270, 5000]] },
  'geo.wrap360': { ask: wrap360, rows: [[-30], [370], [720]] },
  'maths.along': { ask: (x) => along([[0.2, 'red'], [0.6, 'gold'], [0.7, 'green']], x), rows: [[0], [0.2], [0.3], [0.6], [0.65], [0.7], [1]] },
  'hash.hashString': { ask: hashString, rows: [[''], ['a'], ['Ünïcödé'], ['osm:node/123']] },
  'hash.hash32': { ask: hash32, rows: [[0], [-1], [1, 2, 3], [-163898, 998139, 7], [2147483647, -2147483648], [3141592653, 1]] },
  // The first item whose share holds u; with u at the very end, the last one; nothing at all without weight.
  'hash.pickWeighted': {
    ask: (weights, u) => pickWeighted(weights.map((_, i) => i), weights, u),
    rows: [[[1, 1, 2], 0], [[1, 1, 2], 0.25], [[1, 1, 2], 0.2499], [[1, 1, 2], 0.5], [[1, 1, 2], 0.999], [[1, 1, 2], 1], [[2, 0, 2], 0.5], [[0, 3], 0], [[0, 0], 0.5], [[], 0.5]],
  },
};
