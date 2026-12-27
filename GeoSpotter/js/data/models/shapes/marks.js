// The shapes of you, a signpost, and what's over a thing on the map (how a model is written down: data/models/models.js).

import { round, UP } from './kit.js';

const signArm = (y, turn, m) => {
  const along = (d) => [round(d * Math.cos(turn)), y, round(-d * Math.sin(turn))];
  return [
    { g: ['box', 2.6, 0.7, 0.18], m, r: [0, turn, 0], p: along(1.1) },
    { g: ['cone', 0.5, 0.6, 4], m, s: [1, 1, 0.26], r: [round(-turn), 0, -1.5708], p: along(2.65) }, // turns go x, y, z: first round its own axis, then onto its side
  ];
};
export const MARKS = {
  /** You. The visor of the cap and the arrow point where you face. */
  explorer: {
    h: 4.6, motion: 'bob', parts: [
      { g: ['cylinder', 0.85, 0.85, 1.5, 12], m: 'main', p: [0, 1.7, 0] },
      { g: ['dome', 0.85, 12, 4], m: 'main', r: [3.1416, 0, 0], p: [0, 0.95, 0] },
      { g: ['dome', 0.85, 12, 4], m: 'main', p: [0, 2.45, 0] },
      { g: ['sphere', 0.85, 18, 14], m: 'face', p: [0, 3.55, 0] },
      { g: ['dome', 0.9, 18, 5], m: 'main', p: [0, 3.65, 0] },
      { g: ['box', 1.1, 0.12, 0.9], m: 'gear', p: [0, 3.68, -0.95] },
      { g: ['box', 1.1, 1.2, 0.5], m: 'gear', p: [0, 2, 0.85] },
      { g: ['shape', [[0, 3.6], [-1.1, 2.2], [1.1, 2.2]]], m: 'arrow', r: [UP, 0, 0], p: [0, 0.1, 0], ground: true },
    ],
  },
  /** A species you haven't met. */
  gem: { h: 0.5, parts: [{ g: ['octa', 0.22], m: 'gold', float: true, spin: true }] },
  /** You look out for this one. */
  pin: { h: 1.4, parts: [{ g: ['cone', 0.42, 0.9, 10], m: 'main', r: [3.1416, 0, 0], p: [0, 0.45, 0] }, { g: ['sphere', 0.46, 12, 9], m: 'main', p: [0, 0.98, 0] }] },
  /** In reach. */
  chevron: { h: 1, parts: [{ g: ['cone', 0.55, 1, 4], m: 'gold', r: [3.1416, 0.7854, 0] }] },
  /** Your buddy senses it. */
  spark: { h: 0.5, parts: [{ g: ['octa', 0.28], m: 'spark' }] },
  /** Another km walked. */
  signpost: {
    h: 4.6, parts: [
      { g: ['cylinder', 0.2, 0.26, 4.6, 7], m: 'wood', p: [0, 2.3, 0] },
      ...signArm(4, 0.25, 'gold'),
      ...signArm(3.1, -2.6, 'sign'),
    ],
  },
};
