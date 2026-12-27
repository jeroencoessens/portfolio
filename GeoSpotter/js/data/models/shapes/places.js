// The shapes of the places on the map and of the symbolic scenes (how a model is written down: data/models/models.js).

import { UP } from './kit.js';

/** The heart over a place once its animals are free. */
const freed = (y, size = 1) => ({ g: ['heart', size], m: 'heart', p: [0, y, 0], float: true, spin: true, when: 'freed' });
const pedestal = { g: ['cylinder', 2.2, 2.6, 0.8, 16], m: 'stone', p: [0, 0.4, 0] };
/** An animal of no kind in particular. */
const animal = (y, when) => [
  { g: ['sphere', 1], m: 'fur', s: [1.25, 0.85, 0.85], p: [0, 1.7 + y, 0], when },
  { g: ['sphere', 0.62], m: 'fur', p: [1.05, 2.45 + y, 0], when },
  { g: ['cone', 0.22, 0.5, 6], m: 'fur', p: [0.85, 3.1 + y, 0.3], when },
  { g: ['cone', 0.22, 0.5, 6], m: 'fur', p: [0.85, 3.1 + y, -0.3], when },
  { g: ['cylinder', 0.18, 0.18, 0.9, 6], m: 'fur', p: [0.6, 0.9 + y, 0.4], when },
  { g: ['cylinder', 0.18, 0.18, 0.9, 6], m: 'fur', p: [-0.6, 0.9 + y, -0.4], when },
];
/** A long shed, its door to the front (−z). */
const shed = (x, w, h, len, doorWhen) => [
  { g: ['box', w, h, len], m: 'wall', p: [x, h / 2 + 0.1, 0] },
  { g: ['prism', [[-w / 2 - 0.25, 0], [w / 2 + 0.25, 0], [0, h * 0.5]], len + 0.4], m: 'main', p: [x, h + 0.1, -len / 2 - 0.2] },
  { g: ['box', w * 0.45, h * 0.7, 0.1], m: 'door', p: [x, h * 0.35 + 0.1, -len / 2 - 0.04], ...(doorWhen && { when: doorWhen }) },
  { g: ['cylinder', 0.16, 0.2, 0.5, 8], m: 'metal', p: [x, h * 1.5 + 0.15, -len / 4] },
  { g: ['cylinder', 0.16, 0.2, 0.5, 8], m: 'metal', p: [x, h * 1.5 + 0.15, len / 4] },
];
/** A market stall. What it sells goes on top. */
const stall = [
  { g: ['box', 3.8, 1.2, 1.1], m: 'wood', p: [0, 0.6, -0.7] },
  { g: ['box', 3.8, 2.6, 0.14], m: 'wall', p: [0, 1.3, 1.1] },
  { g: ['cylinder', 0.09, 0.09, 3.2, 6], m: 'wood', p: [1.8, 1.6, -1.15], pair: true },
  ...[-1.75, -1.05, -0.35, 0.35, 1.05, 1.75].map((x, i) => ({ g: ['box', 0.7, 0.14, 2.8], m: i % 2 ? 'white' : 'main', r: [-0.22, 0, 0], p: [x, 3.3, -0.1] })),
];
/** A round cage with a bird in it, until it's freed. */
const smallCage = (x, y, z) => [
  { g: ['cylinder', 0.42, 0.42, 0.08, 10], m: 'metal', p: [x, y, z] },
  { g: ['dome', 0.42, 10, 4], m: 'metal', s: [1, 0.6, 1], p: [x, y + 0.75, z] },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ g: ['cylinder', 0.025, 0.025, 0.75, 4], m: 'metal', p: [x + 0.38 * Math.cos((i * Math.PI) / 4), y + 0.4, z + 0.38 * Math.sin((i * Math.PI) / 4)], when: 'held' })),
  { g: ['sphere', 0.2, 8, 6], m: 'yellow', p: [x, y + 0.3, z], when: 'held' },
  { g: ['sphere', 0.13, 8, 6], m: 'yellow', p: [x, y + 0.52, z - 0.12], when: 'held' },
  { g: ['cone', 0.05, 0.14, 5], m: 'beak', r: [-1.5708, 0, 0], p: [x, y + 0.52, z - 0.3], when: 'held' },
];
const fishOnIce = (x) => [
  { g: ['sphere', 0.3], m: 'glass', s: [0.65, 0.45, 1.35], r: [0, 0.35, 0], p: [x, 1.52, -0.7] },
  { g: ['cone', 0.2, 0.3, 4], m: 'glass', s: [1, 1, 0.35], r: [-1.5708, 0.35, 0], p: [x + 0.17, 1.52, -0.24] },
];
const coat = (x, m) => [
  { g: ['cylinder', 0.32, 0.62, 1.7, 10], m, s: [1, 1, 0.55], p: [x, 2.05, 0] },
  { g: ['cylinder', 0.14, 0.17, 1.15, 7], m, r: [0, 0, 0.28], p: [x + 0.52, 2.2, 0] },
  { g: ['cylinder', 0.14, 0.17, 1.15, 7], m, r: [0, 0, -0.28], p: [x - 0.52, 2.2, 0] },
  { g: ['torus', 0.27, 0.12, 6, 12], m: 'cream', r: [UP, 0, 0], s: [1, 0.7, 1], p: [x, 2.92, 0] },
  { g: ['cylinder', 0.03, 0.03, 0.4, 5], m: 'metal', p: [x, 3.2, 0] },
];

export const PLACES = {
  tree: {
    h: 7.8, parts: [
      { g: ['cylinder', 0.35, 0.55, 3, 7], m: 'wood', p: [0, 1.5, 0] },
      ...[[0, 4.2, 0, 1], [0.9, 5.6, 0.3, 0.75], [-0.7, 6.4, -0.2, 0.6]].map(([x, y, z, k]) => ({ g: ['ico', 2.3], m: 'main', s: [k, k, k], p: [x, y, z], spin: true })),
      ...[[0, 5.7, 0, 1], [0.9, 6.75, 0.3, 0.75], [-0.7, 7.35, -0.2, 0.6]].map(([x, y, z, k]) => ({ g: ['dome', 1.75, 12, 6], m: 'snow', s: [k, 0.45 * k, k], p: [x, y, z], spin: true, when: 'snow' })),
    ],
  },
  fountain: {
    h: 6.3, parts: [
      { g: ['cylinder', 2.6, 2.8, 1, 20], m: 'stone', p: [0, 0.5, 0] },
      { g: ['circle', 2.2, 20], m: 'main', o: 0.85, r: [UP, 0, 0], p: [0, 0.95, 0] },
      { g: ['cylinder', 0.35, 0.45, 2.4, 10], m: 'stone', p: [0, 2, 0] },
      { g: ['sphere', 1, 16, 12], m: 'main', s: [1, 1.3, 1], p: [0, 5, 0], float: true },
    ],
  },
  pine: {
    h: 7.7, parts: [
      { g: ['cylinder', 0.3, 0.45, 2.2, 7], m: 'wood', p: [0, 1.1, 0] },
      { g: ['cone', 2.4, 3.2], m: 'main', p: [0, 3.4, 0] },
      { g: ['cone', 1.9, 2.8], m: 'main', p: [0, 5, 0] },
      { g: ['cone', 1.3, 2.4], m: 'main', p: [0, 6.5, 0] },
      { g: ['cone', 1.32, 1.5], m: 'snow', p: [0, 4.25, 0], when: 'snow' },
      { g: ['cone', 1.05, 1.3], m: 'snow', p: [0, 5.75, 0], when: 'snow' },
      { g: ['cone', 0.72, 1.15], m: 'snow', p: [0, 7.15, 0], when: 'snow' },
    ],
  },
  pond: {
    h: 6.3, parts: [
      { g: ['circle', 2.9], m: 'main', o: 0.9, r: [UP, 0, 0], p: [0, 0.12, 0] },
      { g: ['circle', 2.95], m: 'ice', o: 0.95, r: [UP, 0, 0], p: [0, 0.2, 0], when: 'snow' },
      ...[[-2.2, 0.8, 2.8], [-1.6, 1.4, 3.4], [2, -1.2, 2.6], [2.5, -0.4, 3.1], [-0.4, -2.4, 2.4]].map(([x, z, h]) => ({ g: ['cylinder', 0.07, 0.1, h, 5], m: 'stem', p: [x, h / 2, z] })),
      { g: ['circle', 0.7, 12, 0.3, 5.65487], m: 'stem', r: [UP, 0, 0], p: [0.6, 0.18, 0.5] },
      { g: ['sphere', 1, 16, 12], m: 'main', o: 0.9, s: [1, 1.3, 1], p: [0, 5, 0], float: true },
    ],
  },
  peak: {
    h: 4.9, parts: [
      { g: ['cone', 2.7, 4.8, 5], m: 'main', p: [0, 2.4, 0] },
      { g: ['cone', 1.05, 1.9, 5], m: 'stone', p: [0, 3.95, 0] },
    ],
  },
  sprout: {
    h: 5.4, parts: [
      pedestal,
      { g: ['cylinder', 1.3, 0.95, 1.5, 14], m: 'clay', p: [0, 1.55, 0] },
      { g: ['cylinder', 0.13, 0.16, 2.4, 6], m: 'stem', p: [0, 3.3, 0] },
      { g: ['sphere', 1, 12, 8], m: 'main', s: [1.25, 0.22, 0.65], r: [0, 0, -0.45], p: [1.05, 4.7, 0], pair: true, spin: true },
    ],
  },
  // a little cupboard on a post, with canisters of film behind its glass
  filmbox: {
    h: 5.6, parts: [
      { g: ['cylinder', 0.26, 0.32, 2.4, 7], m: 'wood', p: [0, 1.2, 0] },
      { g: ['box', 2.5, 2, 1.7], m: 'main', p: [0, 3.3, 0] },
      { g: ['box', 2, 1.5, 0.1], m: 'cream', p: [0, 3.3, -0.86] },
      { g: ['prism', [[-1.65, 0], [1.65, 0], [0, 1.15]], 2.3], m: 'door', p: [0, 4.3, -1.15] },
      { g: ['prism', [[-1.7, 0.08], [1.7, 0.08], [0, 1.4]], 2.4], m: 'snow', p: [0, 4.35, -1.2], when: 'snow' },
      ...[[-0.6, 'yellow'], [0, 'comb'], [0.6, 'main']].flatMap(([x, m]) => [
        { g: ['cylinder', 0.23, 0.23, 0.8, 10], m, p: [x, 3.15, -0.95] },
        { g: ['cylinder', 0.09, 0.09, 1.04, 6], m: 'ink', p: [x, 3.17, -0.95] },
      ]),
    ],
  },
  heart: { h: 7.6, parts: [pedestal, { g: ['heart', 1.4], m: 'main', p: [0, 5.5, 0], float: true, spin: true }] },
  cage: {
    h: 6.5, parts: [
      pedestal,
      ...animal(0, 'held'),
      ...animal(0.6, 'freed'),
      { g: ['cylinder', 0.1, 0.1, 4.4, 5], m: 'main', p: [2.1, 2.9, 0], around: 12, when: 'held' },
      { g: ['torus', 2.1, 0.14, 6, 28], m: 'main', r: [UP, 0, 0], p: [0, 5.1, 0], when: 'held' },
      { g: ['cone', 2.6, 1.3, 16], m: 'main', p: [0, 5.8, 0], when: 'held' },
      freed(6, 1.4),
    ],
  },
  barn: {
    h: 5.4, parts: [
      { g: ['box', 4.2, 3, 3.2], m: 'wall', p: [0, 1.9, 0] },
      { g: ['prism', [[-2.5, 0], [2.5, 0], [0, 1.9]], 3.6], m: 'main', p: [0, 3.4, -1.8] },
      { g: ['box', 1.2, 1.9, 0.1], m: 'door', p: [0, 1.35, 1.62] },
      freed(7.4),
    ],
  },
  // a factory farm
  farm: {
    h: 4, parts: [
      ...shed(-1.35, 2, 1.7, 5, 'held'),
      ...shed(1.35, 2, 1.7, 5),
      { g: ['box', 0.9, 1.2, 0.06], m: 'ink', p: [-1.35, 0.7, -2.52], when: 'freed' },
      { g: ['cylinder', 0.62, 0.62, 2, 12], m: 'metal', p: [0, 1.7, 3.05] },
      { g: ['cone', 0.72, 0.6, 12], m: 'metal', p: [0, 3, 3.05] },
      { g: ['cone', 0.62, 0.7, 12], m: 'metal', r: [3.1416, 0, 0], p: [0, 0.4, 3.05] },
      freed(4.9),
    ],
  },

  // --- symbolic scenes ---
  snare: {
    h: 3.6, parts: [
      { g: ['sphere', 1, 12, 6], m: 'leaf', s: [2.5, 0.08, 1.7], p: [0, 0.04, 0] },
      { g: ['cylinder', 0.12, 0.16, 3.2, 6], m: 'wood', r: [0, 0, 0.06], p: [1.75, 1.6, 0], pair: true },
      { g: ['cylinder', 0.1, 0.1, 3.9, 6], m: 'wood', r: [0, 0, 1.5708], p: [0, 3.05, 0] },
      { g: ['torus', 1, 0.09, 6, 24], m: 'main', p: [0, 1.45, 0], when: 'held' },
      { g: ['cylinder', 0.05, 0.05, 0.65, 5], m: 'main', p: [0, 2.75, 0], when: 'held' },
      { g: ['torus', 1, 0.09, 6, 24], m: 'main', r: [UP, 0, 0], s: [1, 0.8, 1], p: [0.2, 0.2, -0.3], when: 'freed' },
      ...[[-1.9, 0.9], [2, -0.8], [-0.9, -1.2], [1, 1.1]].map(([x, z]) => ({ g: ['cone', 0.24, 0.9, 5], m: 'leaf', p: [x, 0.42, z] })),
      freed(5),
    ],
  },
  birdtrap: {
    h: 4.4, parts: [
      { g: ['cylinder', 0.18, 0.24, 1.6, 7], m: 'wood', p: [0, 0.8, 0] },
      { g: ['box', 3.2, 0.16, 2.3], m: 'wood', p: [0, 1.68, 0] },
      { g: ['box', 3.2, 0.14, 2.3], m: 'wood', p: [0, 4.05, 0] },
      ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].flatMap((x) => [1.05, -1.05].filter((z) => z > 0 || Math.abs(x) > 0.6).map((z) => ({ g: ['cylinder', 0.045, 0.045, 2.3, 5], m: 'metal', p: [x, 2.87, z] }))),
      ...[-0.5, 0, 0.5].map((z) => ({ g: ['cylinder', 0.045, 0.045, 2.3, 5], m: 'metal', p: [1.5, 2.87, z], pair: true })),
      { g: ['box', 1.3, 1.7, 0.1], m: 'main', p: [0, 2.65, -1.1], when: 'held' },
      { g: ['box', 1.3, 1.7, 0.1], m: 'main', r: [-1.2, 0, 0], p: [0, 4, -1.85], when: 'freed' },
      { g: ['sphere', 0.42], m: 'yellow', s: [0.9, 0.85, 1.15], p: [0.7, 2.25, 0.1], when: 'held' },
      { g: ['sphere', 0.28], m: 'yellow', p: [0.7, 2.66, -0.22], when: 'held' },
      { g: ['cone', 0.08, 0.22, 6], m: 'beak', r: [-1.5708, 0, 0], p: [0.7, 2.64, -0.56], when: 'held' },
      { g: ['box', 0.3, 0.06, 0.5], m: 'dark', r: [0.5, 0, 0], p: [0.7, 2.32, 0.7], when: 'held' },
      freed(5.8),
    ],
  },
  ghostnet: {
    h: 3.6, parts: [
      { g: ['circle', 2.9], m: 'water', o: 0.8, r: [UP, 0, 0], p: [0, 0.12, 0], when: 'thaw' },
      { g: ['circle', 2.9], m: 'ice', o: 0.95, r: [UP, 0, 0], p: [0, 0.12, 0], when: 'snow' },
      { g: ['cylinder', 0.13, 0.17, 3.4, 6], m: 'wood', r: [0, 0, 0.08], p: [2.15, 1.6, 0], pair: true },
      ...[0.55, 1.2, 1.85, 2.5].map((y) => ({ g: ['cylinder', 0.05, 0.05, 4.2, 4], m: 'main', r: [0, 0, 1.5708], p: [0, y, 0], when: 'held' })),
      ...[0.25, 0.8, 1.35, 1.9].map((x) => ({ g: ['cylinder', 0.05, 0.05, 2.4, 4], m: 'main', p: [x, 1.5, 0], pair: true, when: 'held' })),
      ...[0.35, 1.1, 1.8].map((x) => ({ g: ['sphere', 0.2, 8, 6], m: 'white', p: [x, 2.75, 0], pair: true, when: 'held' })),
      { g: ['sphere', 0.9, 10, 6], m: 'main', s: [1.2, 0.3, 0.8], p: [1.5, 0.3, 1.2], when: 'freed' },
      freed(4.6),
    ],
  },
  shed: {
    h: 3.6, parts: [
      ...shed(0, 3, 2.2, 5.2, 'held'),
      { g: ['box', 0.42, 0.36, 0.16], m: 'gold', p: [0, 0.95, -2.72], when: 'held' },
      { g: ['torus', 0.15, 0.045, 6, 12], m: 'metal', p: [0, 1.16, -2.72], when: 'held' },
      { g: ['box', 1.35, 1.54, 0.06], m: 'ink', p: [0, 0.87, -2.62], when: 'freed' },
      { g: ['box', 1.35, 1.54, 0.1], m: 'door', r: [0, 1.2, 0], p: [0.95, 0.87, -3.2], when: 'freed' },
      freed(5),
    ],
  },
  truck: {
    h: 3.9, parts: [
      { g: ['box', 2.3, 2.5, 4], m: 'main', p: [0, 2.1, 0.95] },
      { g: ['box', 2.36, 0.34, 3.5], m: 'ink', p: [0, 2.65, 0.95] },
      { g: ['box', 2.36, 0.34, 3.5], m: 'ink', p: [0, 1.75, 0.95] },
      { g: ['box', 2.1, 1.9, 1.4], m: 'white', p: [0, 1.75, -1.85] },
      { g: ['box', 1.8, 0.75, 0.1], m: 'glass', p: [0, 2.15, -2.55] },
      { g: ['box', 2.2, 0.3, 0.2], m: 'metal', p: [0, 0.85, -2.6] },
      { g: ['cylinder', 0.5, 0.5, 0.35, 12], m: 'ink', r: [0, 0, 1.5708], p: [1, 0.5, -1.8], pair: true },
      { g: ['cylinder', 0.5, 0.5, 0.35, 12], m: 'ink', r: [0, 0, 1.5708], p: [1, 0.5, 0.9], pair: true },
      { g: ['cylinder', 0.5, 0.5, 0.35, 12], m: 'ink', r: [0, 0, 1.5708], p: [1, 0.5, 2.1], pair: true },
      ...[[0.1, 2.65], [1.7, 2.65], [0.9, 1.75], [2.2, 1.75]].map(([z, y]) => ({ g: ['sphere', 0.21, 8, 6], m: 'pink', p: [1.2, y, z], pair: true, when: 'held' })),
      { g: ['box', 1.9, 0.12, 2], m: 'wood', r: [0.5, 0, 0], p: [0, 0.5, 3.75], when: 'freed' },
      freed(5.2),
    ],
  },
  pettrade: { h: 4.2, parts: [...stall, ...smallCage(-1.1, 1.25, -0.7), ...smallCage(0, 1.25, -0.7), ...smallCage(1.1, 1.25, -0.7), freed(5.2)] },
  fastfood: {
    h: 5.4, parts: [
      ...stall,
      { g: ['cylinder', 1.05, 0.95, 0.3, 14], m: 'bun', p: [0, 3.95, -0.1] },
      { g: ['cylinder', 1.12, 1.12, 0.26, 14], m: 'door', p: [0, 4.22, -0.1] },
      { g: ['cylinder', 1.2, 1.2, 0.12, 9], m: 'leaf', p: [0, 4.4, -0.1] },
      { g: ['dome', 1.1, 14, 5], m: 'bun', s: [1, 0.75, 1], p: [0, 4.46, -0.1] },
      freed(6.7),
    ],
  },
  fishcounter: {
    h: 4.2, parts: [
      ...stall,
      { g: ['box', 3.5, 0.2, 1], m: 'ice', p: [0, 1.3, -0.7] },
      ...[-1.2, -0.4, 0.4, 1.2].flatMap(fishOnIce),
      freed(5.2),
    ],
  },
  fur: {
    h: 3.9, parts: [
      { g: ['box', 4.4, 0.16, 1.6], m: 'main', p: [0, 0.08, 0] },
      { g: ['cylinder', 0.09, 0.11, 3.4, 7], m: 'metal', p: [2, 1.7, 0], pair: true },
      { g: ['cylinder', 0.08, 0.08, 4.2, 7], m: 'metal', r: [0, 0, 1.5708], p: [0, 3.38, 0] },
      ...coat(-1.25, 'nut'),
      ...coat(0, 'ink'),
      ...coat(1.25, 'fur'),
      freed(4.9),
    ],
  },
  lab: {
    h: 5.8, parts: [
      { g: ['box', 4, 2.5, 3.2], m: 'white', p: [0, 1.25, 0] },
      { g: ['box', 4.3, 0.25, 3.5], m: 'metal', p: [0, 2.6, 0] },
      { g: ['box', 0.95, 1.6, 0.1], m: 'ink', p: [0, 0.8, -1.62] },
      { g: ['box', 0.8, 0.6, 0.1], m: 'glass', p: [1.3, 1.6, -1.62], pair: true },
      { g: ['cylinder', 0.3, 1.15, 1.6, 14], m: 'main', p: [0, 3.55, 0] },
      { g: ['cylinder', 0.3, 0.3, 0.75, 12], m: 'glass', p: [0, 4.7, 0] },
      { g: ['torus', 0.33, 0.08, 6, 14], m: 'glass', r: [UP, 0, 0], p: [0, 5.08, 0] },
      freed(6.6),
    ],
  },
};
