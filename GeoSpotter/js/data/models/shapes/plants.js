// The shapes of plants, trees and fungi (how a model is described: data/models/models.js).

import { bloom, LEAN, rod, round, toward, turned, UP } from './kit.js';

/** A flat leaf from its foot at `at`: leaning over this far (0 = upright, half π = level), towards this side (0 = south). */
const blade = (outline, lean, side, at, m) => ({ g: ['shape', outline.map((p) => p.map(round))], m, r: [round(lean), round(side), 0], p: at.map(round), two: true });
/** The outline of a leaf with this many teeth on each side, `from` wide at its foot and `to` at its top (half its width). */
const teeth = (n, long, from, to) => {
  const right = Array.from({ length: n }, (_, i) => {
    const wide = from + (to - from) * ((i + 0.6) / n);
    return [[wide * 0.45, (long * (i + 0.1)) / n], [wide, (long * (i + 0.75)) / n]];
  }).flat();
  return [[0, 0], ...right, [0, long], ...right.map(([x, y]) => [-x, y]).reverse()];
};
/** An ivy leaf, hanging: five points and a notch for its stalk. */
const IVY_LEAF = [[0, -0.95], [0.28, -0.42], [0.86, -0.36], [0.5, 0.12], [0.7, 0.66], [0.2, 0.44], [0, 0.6], [-0.2, 0.44], [-0.7, 0.66], [-0.5, 0.12], [-0.86, -0.36], [-0.28, -0.42]];
/** Half the size of the stone that lichens grow on. */
const STONE = [1.05, 0.62, 0.86];

/** A ball of stiff, pointed leaves: a yucca's head. */
const spiky = ([x, y, z], long, n) => Array.from({ length: n }, (_, i) => { // spread evenly over a ball
  const up = 1 - ((i + 0.5) / n) * 1.6;
  const a = i * 2.39996;
  const flat = Math.sqrt(1 - up * up);
  const way = [Math.cos(a) * flat, up, Math.sin(a) * flat];
  return { g: ['cone', round(long * 0.16), long, 4], m: i % 3 ? 'main' : 'dark', r: toward(...way), p: [x + way[0] * long * 0.45, y + way[1] * long * 0.45, z + way[2] * long * 0.45].map(round) };
});
/** Fruit or blossom all over a tree's crown, for a species that has it (`crest`). */
const FRUIT = [[-0.52, 1.74, -0.5], [0.12, 1.62, -0.7], [0.62, 1.86, -0.38], [-0.1, 2.2, -0.68], [0.52, 2.36, -0.42], [-0.62, 2.2, -0.22], [0.86, 2.36, 0.06], [-0.32, 2.72, -0.42], [0.3, 2.84, -0.14], [-0.68, 1.8, 0.22], [0.5, 1.8, 0.52], [0, 2.5, 0.5], [0.62, 2.7, 0.4]];

export const PLANTS = {
  flower: { // a daisy: many narrow petals round a yellow heart
    motion: 'sway', h: 1.9, parts: [
      rod([0, 0, 0.05], [0, 1.5, 0], 0.055, 'stem'),
      rod([0.12, 0, 0.2], [0.62, 0.92, 0.25], 0.045, 'stem'),
      { g: ['sphere', 0.32, 8, 5], m: 'leaf', s: [1, 0.12, 0.42], r: [0, 0.5, 0.5], p: [-0.26, 0.46, 0.05] },
      { g: ['sphere', 0.32, 8, 5], m: 'leaf', s: [1, 0.12, 0.42], r: [0, -0.4, -0.45], p: [0.3, 0.3, 0] },
      ...bloom([0, 1.5, -0.05], 10, [0.27, 0.045, 0.1], { out: 1.35 }),
      { g: ['sphere', 0.2, 10, 6], m: 'yellow', s: [1, 0.55, 1], r: [LEAN, 0, 0], p: [0, 1.54, -0.09] },
      ...bloom([0.62, 0.95, 0.2], 8, [0.2, 0.04, 0.09], { out: 1.35, from: 0.3 }),
      { g: ['sphere', 0.14, 8, 5], m: 'yellow', s: [1, 0.55, 1], r: [LEAN, 0, 0], p: [0.62, 0.98, 0.17] },
    ],
  },
  poppy: { // a bowl of big petals
    motion: 'sway', h: 1.9, parts: [
      rod([0, 0, 0.05], [0.04, 0.8, 0.12], 0.045, 'stem'),
      rod([0.04, 0.78, 0.12], [0, 1.42, 0], 0.045, 'stem'),
      rod([-0.1, 0, 0.15], [-0.58, 0.9, 0.2], 0.04, 'stem'),
      { g: ['sphere', 0.36, 8, 5], m: 'leaf', s: [1, 0.1, 0.3], r: [0, 0.4, -0.5], p: [0.32, 0.28, 0] },
      { g: ['sphere', 0.36, 8, 5], m: 'leaf', s: [1, 0.1, 0.3], r: [0, -0.5, 0.55], p: [-0.34, 0.24, -0.05] },
      ...bloom([0, 1.42, -0.02], 5, [0.36, 0.05, 0.36], { cup: 0.55, out: 0.85 }),
      { g: ['sphere', 0.15, 8, 6], m: 'yellow', p: [0, 1.52, -0.13] },
      ...bloom([-0.58, 0.9, 0.18], 5, [0.23, 0.04, 0.23], { cup: 0.8, out: 0.8, from: 0.5 }),
      { g: ['sphere', 0.1, 8, 6], m: 'yellow', p: [-0.58, 0.98, 0.09] },
    ],
  },
  dandelion: { // a pompom of narrow petals, and one gone to seed
    motion: 'sway', h: 1.7, parts: [
      rod([0, 0, 0.05], [0, 1.24, 0], 0.055, 'stem'),
      rod([0.14, 0, 0.2], [0.6, 1.02, 0.28], 0.045, 'stem'),
      ...[0.5, 1.9, 3.4, 4.7, 5.7].map((a) => ({ g: ['sphere', 0.4, 6, 4], m: 'leaf', s: [1, 0.1, 0.28], r: turned(0.28, a, 0), p: [round(Math.cos(a) * 0.38), 0.13, round(-Math.sin(a) * 0.38)] })),
      ...bloom([0, 1.26, -0.04], 11, [0.26, 0.04, 0.085], { out: 1.1, cup: 0.12 }),
      ...bloom([0, 1.26, -0.04], 7, [0.2, 0.04, 0.09], { out: 0.95, cup: 0.6, from: 0.2, lift: 0.03 }),
      { g: ['sphere', 0.17, 8, 5], m: 'yellow', s: [1, 0.7, 1], r: [LEAN, 0, 0], p: [0, 1.35, -0.15] },
      { g: ['ico', 0.29], m: 'white', p: [0.6, 1.2, 0.28] },
      { g: ['sphere', 0.07, 6, 4], m: 'wood', p: [0.6, 1.03, 0.28] },
    ],
  },
  heather: { // stalks full of little bells
    motion: 'sway', h: 1.6, parts: [
      ...[[-0.36, 0.1, -0.2, 1.05], [0.05, -0.1, 0.05, 1.35], [0.42, 0.15, 0.25, 0.95]].flatMap(([x, z, lean, h]) => [
        rod([round(x * 0.5), 0, round(z * 0.5)], [round(x + lean * 0.5), h, z], 0.035, 'stem'),
        ...Array.from({ length: 8 }, (_, i) => {
          const u = 0.4 + (i / 7) * 0.62;
          const a = i * 2.4;
          const r = 0.12 * (1.25 - u * 0.75);
          return { g: ['sphere', round(0.115 * (1.3 - u * 0.6)), 6, 4], m: i % 3 === 2 ? 'light' : 'main', s: [1, 1.25, 1], p: [x * 0.5 + (x * 0.5 + lean * 0.5) * u + Math.cos(a) * r, h * u, z * 0.5 + z * 0.5 * u + Math.sin(a) * r].map(round) };
        }),
      ]),
      ...[0.3, 1.6, 2.9, 4.2, 5.4].map((a) => ({ g: ['cone', 0.06, 0.6, 4], m: 'leaf', r: [0.7, a, 0], p: [round(Math.sin(a) * 0.24), 0.22, round(Math.cos(a) * 0.24)] })),
    ],
  },
  waterlily: {
    motion: 'bob', h: 1.1, parts: [
      { g: ['circle', 1.5], m: 'water', o: 0.8, r: [UP, 0, 0], ground: true, when: 'thaw' },
      { g: ['circle', 1.5], m: 'ice', o: 0.95, r: [UP, 0, 0], ground: true, when: 'snow' },
      ...[[0.1, 0.12, 0.86, 0.5], [-0.72, -0.62, 0.5, 2.4], [0.78, -0.72, 0.42, 4.2]].map(([x, z, r, from]) => ({ g: ['circle', r, 16, from, 5.75], m: 'leaf', r: [UP, 0, 0], p: [x, round(0.05 + r * 0.02), z] })),
      ...[[8, 0.4, 0.95, 0.34, 0], [7, 0.36, 0.55, 0.24, 0.4]].flatMap(([n, long, open, out, turn]) => Array.from({ length: n }, (_, i) => {
        const a = turn + (i / n) * Math.PI * 2;
        return { g: ['sphere', long, 6, 5], m: 'main', s: [0.4, 1, 0.22], r: [round(open), round(a), 0], p: [round(0.1 + Math.sin(a) * out), round(0.14 + long * Math.cos(open) * 0.9), round(0.1 + Math.cos(a) * out)] };
      })),
      { g: ['sphere', 0.16, 8, 6], m: 'yellow', p: [0.1, 0.36, 0.1] },
    ],
  },
  bellflower: {
    motion: 'sway', h: 1.8, parts: [
      rod([0, 0, 0.1], [0.02, 0.9, 0.1], 0.05, 'stem'),
      rod([0.02, 0.88, 0.1], [0.06, 1.5, -0.12], 0.045, 'stem'),
      rod([0.06, 1.48, -0.1], [0.06, 1.72, -0.52], 0.04, 'stem'),
      ...[[0.06, 1.62, -0.66, 1], [-0.16, 1.42, -0.34, 0.94], [0.28, 1.28, -0.22, 0.9], [-0.18, 1.06, -0.02, 0.8]].flatMap(([x, y, z, k]) => [
        { g: ['sphere', 0.17 * k, 10, 6], m: 'main', s: [1, 1.15, 1], p: [x, y, z].map(round) },
        { g: ['cylinder', round(0.15 * k), round(0.26 * k), round(0.24 * k), 6], m: 'main', p: [x, round(y - 0.17 * k), z] },
        { g: ['cylinder', 0.028, 0.028, 0.12, 4], m: 'yellow', p: [x, round(y - 0.32 * k), z] },
      ]),
      ...[[0.35, 0.5], [2.2, 0.62], [4.1, 0.55], [5.4, 0.4]].map(([a, lean]) => ({ g: ['cone', 0.1, 1.05, 4], m: 'leaf', s: [1, 1, 0.3], r: [lean, a, 0], p: [round(Math.sin(a) * 0.26), 0.44, round(0.1 + Math.cos(a) * 0.26)] })),
    ],
  },
  tree: {
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.15, 0.22, 1.4, 7], m: 'wood', p: [0, 0.7, 0] },
      { g: ['ico', 0.75], m: 'main', p: [0, 1.9, 0] },
      { g: ['ico', 0.55], m: 'main', p: [0.4, 2.4, 0.15] },
      { g: ['ico', 0.45], m: 'sunlit', p: [-0.3, 2.65, -0.1] },
      ...FRUIT.map((at) => ({ g: ['sphere', 0.105, 6, 5], m: 'crest', p: at, only: true })),
      { g: ['dome', 0.62, 10, 5], m: 'snow', s: [1, 0.4, 1], p: [0, 2.3, 0], when: 'snow' },
      { g: ['dome', 0.46, 10, 5], m: 'snow', s: [1, 0.4, 1], p: [0.4, 2.72, 0.15], when: 'snow' },
      { g: ['dome', 0.38, 10, 5], m: 'snow', s: [1, 0.4, 1], p: [-0.3, 2.95, -0.1], when: 'snow' },
    ],
  },
  baobab: { // more trunk than crown
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.44, 0.72, 1.7, 9], m: 'wood', p: [0, 0.85, 0], ground: true },
      ...[[0.62, 2.4, 0.1], [-0.66, 2.3, -0.1], [0.1, 2.6, -0.42], [-0.12, 2.5, 0.5]].flatMap(([x, y, z]) => [
        { ...rod([round(x * 0.3), 1.6, round(z * 0.3)], [x, y - 0.1, z], 0.12, 'wood'), ground: true },
        { g: ['ico', 0.36], m: 'main', s: [1.25, 0.72, 1.15], p: [x, y, z] },
      ]),
      { g: ['ico', 0.3], m: 'sunlit', s: [1.3, 0.7, 1.2], p: [0, 2.78, 0] },
    ],
  },
  conifer: {
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.12, 0.18, 0.8, 7], m: 'wood', p: [0, 0.4, 0] },
      { g: ['cone', 0.8, 1.15], m: 'main', p: [0, 1.25, 0] },
      { g: ['cone', 0.62, 0.95], m: 'main', p: [0, 1.85, 0] },
      { g: ['cone', 0.42, 0.8], m: 'sunlit', p: [0, 2.4, 0] },
      { g: ['cone', 0.3, 0.42], m: 'snow', p: [0, 2.62, 0], when: 'snow' },
      { g: ['cone', 0.48, 0.38], m: 'snow', p: [0, 2.08, 0], when: 'snow' },
      { g: ['cone', 0.62, 0.4], m: 'snow', p: [0, 1.5, 0], when: 'snow' },
    ],
  },
  palm: {
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.12, 0.16, 0.62, 7], m: 'wood', p: [0, 0.31, 0] },
      { g: ['cylinder', 0.12, 0.16, 0.62, 7], m: 'wood', p: [0.07, 0.91, 0] },
      { g: ['cylinder', 0.12, 0.16, 0.62, 7], m: 'wood', p: [0.14, 1.51, 0] },
      { g: ['cylinder', 0.12, 0.16, 0.62, 7], m: 'wood', p: [0.21, 2.11, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 0, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 0.8976, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 1.7952, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 2.69279, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 3.59039, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 4.48799, 0], p: [0.25, 2.45, 0] },
      { g: ['sphere', 0.5, 10, 6], m: 'main', s: [0.28, 0.07, 1.25], r: [0.45, 5.38559, 0], p: [0.25, 2.45, 0] },
    ],
  },
  shrub: { // a bush in blossom
    motion: 'sway', h: 1.5, parts: [
      { g: ['ico', 0.66], m: 'main', p: [0, 0.6, 0] },
      { g: ['ico', 0.5], m: 'main', r: [0, 0.6, 0], p: [0.52, 0.46, 0.18] },
      { g: ['ico', 0.52], m: 'dark', r: [0, 0.3, 0], p: [-0.48, 0.48, -0.12] },
      { g: ['ico', 0.44], m: 'main', r: [0.3, 0, 0.4], p: [0.08, 1.02, 0.06] },
      ...[[0.04, 1.42, -0.12], [0.34, 1.22, -0.18], [-0.24, 1.24, -0.22], [0.1, 1.04, -0.42], [-0.12, 0.72, -0.62], [0.36, 0.78, -0.42], [0.72, 0.8, -0.16], [0.84, 0.46, -0.22],
        [0.5, 0.42, -0.36], [-0.5, 0.92, -0.32], [-0.82, 0.66, -0.34], [-0.52, 0.5, -0.58], [0.18, 0.34, -0.6], [0.3, 1.3, 0.3], [-0.2, 1.2, 0.36], [0.66, 0.72, 0.52], [0.02, 0.8, 0.62], [-0.72, 0.8, 0.22], [-0.4, 0.5, 0.36]]
        .map((p, i) => ({ g: ['sphere', [0.13, 0.1, 0.115][i % 3], 6, 4], m: 'yellow', p })),
      { g: ['dome', 0.48, 10, 5], m: 'snow', s: [1, 0.4, 1], p: [0.1, 1.24, 0.1], when: 'snow' },
      { g: ['dome', 0.42, 10, 5], m: 'snow', s: [1, 0.4, 1], p: [-0.45, 0.82, -0.15], when: 'snow' },
    ],
  },
  berry: { // a bush full of clusters
    motion: 'sway', h: 1.5, parts: [
      { g: ['ico', 0.66], m: 'leaf', p: [0, 0.64, 0] },
      { g: ['ico', 0.5], m: 'leaf', r: [0, 0.6, 0], p: [0.52, 0.48, 0.18] },
      { g: ['ico', 0.5], m: 'leaf', r: [0, 0.3, 0], p: [-0.48, 0.5, -0.12] },
      { g: ['ico', 0.42], m: 'leaf', r: [0.3, 0, 0.4], p: [0.06, 1.05, 0.04] },
      ...[[0.02, 1.3, -0.3], [0.34, 0.98, -0.48], [-0.34, 0.94, -0.5], [0.04, 0.62, -0.68], [0.72, 0.66, -0.26], [-0.74, 0.56, -0.44], [0.4, 0.34, -0.42], [-0.3, 0.34, -0.6], [0.3, 1.26, 0.28], [0.62, 0.6, 0.62], [-0.42, 0.84, 0.36], [0, 0.6, 0.66]]
        .flatMap(([x, y, z], i) => [[0, 0, 0], [0.13, -0.09, 0.02], [-0.1, -0.12, 0.03]].slice(0, i < 8 ? 3 : 2).map(([dx, dy, dz], k) => ({ g: ['sphere', k ? 0.1 : 0.125, 6, 4], m: 'main', p: [x + dx, y + dy, z + dz].map(round) }))),
    ],
  },
  fern: { // a ring of fronds that arch over, toothed on both sides
    motion: 'sway', h: 1.3, parts: Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const k = [1, 0.8, 0.92, 0.86][i % 4];
      const m = ['main', 'dark', 'sunlit', 'main'][i % 4];
      let [out, up] = [0.05, 0];
      return [[0.3, 0.62, 0.1, 0.27, 3], [0.75, 0.44, 0.27, 0.2, 3], [1.5, 0.36, 0.2, 0.02, 2]].map(([lean, long, from, to, n]) => {
        const part = blade(teeth(n, long * k, from * k, to * k), lean, a, [Math.sin(a) * out, up, Math.cos(a) * out], m);
        [out, up] = [out + Math.sin(lean) * long * k, up + Math.cos(lean) * long * k];
        return part;
      });
    }).flat(),
  },
  nettle: { // pairs of toothed leaves up a straight stem, each crosswise on the last
    motion: 'sway', h: 1.8, parts: [[0, 0, 1.6], [0.46, 0.2, 1.2], [-0.42, 0.26, 1.35]].flatMap(([x, z, h], n) => [
      rod([x * 0.7, 0, z * 0.7], [x, h, z], 0.032, 'dark'),
      ...[0.38, 0.68, 1].flatMap((u, i) => [0, 1].map((side) => {
        const long = 0.86 * (1.3 - u * 0.75);
        return blade(teeth(2, long, long * 0.56, 0.02), i > 1 ? 0.75 : 2.3, 0.6 + n + i * 1.5708 + side * Math.PI, [x * (0.7 + u * 0.3), h * u, z * (0.7 + u * 0.3)], i % 2 ? 'main' : i ? 'sunlit' : 'dark');
      })),
      ...[0.6, 0.82].flatMap((u, i) => [0, 1].map((side) => {
        const a = 2.17 + n + i * 1.5708 + side * Math.PI;
        return { g: ['cone', 0.045, 0.28, 4], m: 'light', r: [2.6, round(a), 0], p: [round(x + Math.sin(a) * 0.11), round(h * u - 0.08), round(z + Math.cos(a) * 0.11)] };
      })),
    ]),
  },
  ivy: { // five-pointed leaves climbing up a trunk
    h: 2.1, parts: [
      { g: ['cylinder', 0.38, 0.5, 2, 9], m: 'wood', p: [0, 1, 0.1] },
      ...[[3.1, 0.24, 0.3], [2.5, 0.36, 0.26], [3.7, 0.42, 0.28], [2.95, 0.6, 0.28], [2.1, 0.62, 0.22], [4.2, 0.7, 0.24], [3.45, 0.84, 0.26], [2.6, 0.9, 0.26], [3.95, 1.06, 0.22], [3.05, 1.14, 0.26], [2.2, 1.16, 0.2], [3.5, 1.36, 0.22], [2.7, 1.42, 0.22], [3.15, 1.64, 0.2], [3.8, 1.66, 0.16], [2.5, 1.74, 0.16], [1.2, 0.4, 0.26], [0.4, 0.7, 0.24], [5.2, 0.5, 0.26], [5.8, 1, 0.2], [0.9, 1.1, 0.2]]
        .map(([a, y, size], i) => {
          const out = 0.52 - y * 0.055;
          return { ...blade(IVY_LEAF.map(([lx, ly]) => [lx * size, ly * size]), -0.35, a, [Math.sin(a) * out, y, 0.1 + Math.cos(a) * out], ['main', 'light', 'main', 'dark'][i % 4]), two: false };
        }),
      ...[[3.1, 0, 2.9, 0.75], [2.9, 0.75, 3.3, 1.3], [3.3, 1.3, 3.05, 1.8]].map(([a, y, b, top]) => (
        rod([Math.sin(a) * (0.5 - y * 0.06), y, 0.1 + Math.cos(a) * (0.5 - y * 0.06)], [Math.sin(b) * (0.5 - top * 0.06), top, 0.1 + Math.cos(b) * (0.5 - top * 0.06)], 0.03, 'dark'))),
    ],
  },
  bracket: { // shelves on a trunk: an edge, a band and a heart
    h: 2.3, parts: [
      { g: ['cylinder', 0.38, 0.52, 1.8, 9], m: 'wood', p: [0, 0.9, 0.25] },
      { g: ['cone', 0.2, 0.4, 4], m: 'wood', p: [-0.16, 1.94, 0.3] },
      { g: ['cone', 0.16, 0.24, 4], m: 'wood', p: [0.17, 1.88, 0.18] },
      ...[[0.02, 1.38, 0.6, 0], [0.32, 0.94, 0.46, -0.5], [-0.26, 0.56, 0.52, 0.4]].flatMap(([x, y, r, turn]) => [[1, 'white', 0, 0.17], [0.84, 'main', 0.06, 0.16], [0.56, 'dark', 0.12, 0.15]].map(([k, m, up, thick]) => (
        { g: ['sphere', round(r * k), 10, 5], m, s: [1.12, round(thick / k), 0.95], r: [0.12, turn, 0], p: [x, round(y + up), round(-0.12 - (1 - k) * r * 0.25)] }))),
    ],
  },
  inkcap: { // tall shaggy bells whose edge turns to ink
    motion: 'sway', h: 1.5, parts: [[0, 0, 1], [0.46, 0.2, 0.68], [-0.4, 0.26, 0.56]].flatMap(([x, z, k]) => [
      { g: ['cylinder', 0.075, 0.1, 0.8], m: 'cream', s: [k, k, k], p: [x, round(0.4 * k), z] },
      { g: ['cylinder', 0.2, 0.27, 0.1, 10], m: 'ink', s: [k, k, k], p: [x, round(0.6 * k), z] },
      { g: ['dome', 0.27, 10, 7], m: 'main', s: [k, 2.9 * k, k].map(round), p: [x, round(0.63 * k), z] },
      ...Array.from({ length: k === 1 ? 14 : 7 }, (_, i) => {
        const a = i * 2.4;
        const u = k === 1 ? i / 14 : i / 7;
        const r = 0.265 * Math.sqrt(1 - (u * 0.82) ** 2) * k;
        return { g: ['cone', 0.055, 0.14, 4], m: 'white', s: [k, k, 0.6 * k], r: toward(Math.cos(a) * 0.8, 0.5, -Math.sin(a) * 0.8), p: [round(x + Math.cos(a) * r), round((0.68 + u * 0.62) * k), round(z - Math.sin(a) * r)] };
      }),
      { g: ['sphere', 0.1, 7, 5], m: 'white', s: [k, 0.7 * k, k], p: [x, round(1.4 * k), z] },
    ]),
  },
  puffball: { // balls with little warts and a hole for the spores
    motion: 'sway', h: 1.1, parts: [[0, 0, 1], [0.66, 0.16, 0.66], [-0.58, 0.24, 0.52]].flatMap(([x, z, k]) => [
      { g: ['cylinder', 0.3, 0.2, 0.36], m: 'light', s: [k, k, k], p: [x, round(0.18 * k), z] },
      { g: ['sphere', 0.44], m: 'main', s: [k, 0.92 * k, k], p: [x, round(0.6 * k), z] },
      { g: ['cylinder', 0.05, 0.07, 0.06, 6], m: 'dark', s: [k, k, k], p: [x, round(1.01 * k), z] },
      ...Array.from({ length: k === 1 ? 16 : 9 }, (_, i) => {
        const a = i * 2.4;
        const up = 0.92 - (i / (k === 1 ? 16 : 9)) * 1.05;
        const n = [Math.cos(a) * Math.sqrt(1 - up * up), up, -Math.sin(a) * Math.sqrt(1 - up * up)];
        return { g: ['cone', 0.045, 0.09, 4], m: 'white', s: [k, k, k], r: toward(...n), p: [round(x + n[0] * 0.45 * k), round((0.6 + n[1] * 0.415) * k), round(z + n[2] * 0.45 * k)] };
      }),
    ]),
  },
  mushroom: {
    motion: 'sway', h: 1.3, parts: [
      { g: ['cylinder', 0.12, 0.16, 0.75], m: 'cream', p: [0, 0.37, 0] },
      { g: ['dome', 0.48], m: 'main', s: [1, 0.7, 1], p: [0, 0.72, 0] },
      { g: ['cylinder', 0.0744, 0.0992, 0.465], m: 'cream', p: [0.55, 0.2294, 0.32] },
      { g: ['dome', 0.2976], m: 'main', s: [1, 0.7, 1], p: [0.55, 0.4464, 0.32] },
      { g: ['cylinder', 0.0552, 0.0736, 0.345], m: 'cream', p: [-0.42, 0.1702, 0.38] },
      { g: ['dome', 0.2208], m: 'main', s: [1, 0.7, 1], p: [-0.42, 0.3312, 0.38] },
      { g: ['sphere', 0.065, 6, 5], m: 'white', p: [0.18, 1, -0.1] },
      { g: ['sphere', 0.065, 6, 5], m: 'white', p: [-0.2, 0.96, 0.12] },
      { g: ['sphere', 0.065, 6, 5], m: 'white', p: [0.05, 1.04, 0.22] },
      { g: ['sphere', 0.065, 6, 5], m: 'white', p: [-0.05, 0.98, -0.28] },
    ],
  },
  grass: { // a tuft of blades with plumes
    motion: 'sway', h: 2.1, parts: [
      ...Array.from({ length: 13 }, (_, i) => {
        const a = i * 2.4;
        const out = 0.1 + (i % 4) * 0.075;
        const h = [1.6, 1.25, 1.45, 1][i % 4];
        const way = [Math.cos(a) * out * 1.6, 1, -Math.sin(a) * out * 1.6];
        return { g: ['cone', 0.05, h, 4], m: i % 2 ? 'main' : 'leaf', r: toward(...way), p: [round(Math.cos(a) * 0.12 + (way[0] * h) / 2), round(h * 0.49), round(-Math.sin(a) * 0.12 + (way[2] * h) / 2)] };
      }),
      ...[[0.12, 1.72, -0.1, 0.3], [-0.3, 1.5, -0.16, -0.5], [0.42, 1.36, 0.14, 0.75], [-0.1, 1.34, 0.32, -0.2]].flatMap(([x, y, z, bend]) => [
        rod([x * 0.25, 0, z * 0.25], [x, y, z], 0.022, 'leaf'),
        { g: ['cone', 0.085, 0.56, 5], m: 'light', s: [1, 1, 0.7], r: [0, 0, -bend * 0.6], p: [round(x + bend * 0.12), round(y + 0.22), z] },
      ]),
    ],
  },
  lichen: { // lichens and mosses: rosettes on a stone
    h: 1, parts: [
      { g: ['sphere', 1, 9, 6], m: 'rock', s: STONE, r: [0, 0.35, 0], p: [0, 0.3, 0.1] },
      { g: ['sphere', 0.42, 7, 5], m: 'rock', s: [1.1, 0.7, 1], p: [-1.02, 0.14, -0.3] },
      ...[[0.1, 0.74, -0.66, 0.42], [-0.52, 0.66, -0.5, 0.33], [0.64, 0.62, -0.42, 0.31], [-0.14, 0.34, -0.92, 0.25], [0.5, 0.3, -0.8, 0.22], [0.08, 1, 0.08, 0.32], [0.62, 0.72, 0.4, 0.26], [-0.5, 0.8, 0.36, 0.32]]
        .flatMap(([x, y, z, r], i) => {
          const far = Math.hypot(x, y, z);
          const p = [x, y, z].map((v, k) => (v / far) * STONE[k]);
          const out = p.map((v, k) => v / STONE[k] ** 2);
          const [nx, ny, nz] = out.map((v) => v / Math.hypot(...out)); // straight out of the stone
          const on = (up) => [p[0] + nx * up, p[1] + ny * up + 0.3, p[2] + nz * up + 0.1].map(round);
          const flat = (size, m, up) => ({ g: ['circle', round(r * size), 7], m, r: [round(-Math.asin(ny)), round(Math.atan2(nx, nz)), 0], p: on(up) });
          return [{ g: ['cylinder', round(r * 0.8), r, 0.1, 8], m: 'main', r: toward(nx, ny, nz), p: on(0.02) }, flat(0.56, 'dark', 0.078), ...(i < 5 ? [flat(0.26, 'light', 0.084)] : [])];
        }),
    ],
  },
  sprout: { // what isn't in the list is drawn as this
    motion: 'sway', h: 1, parts: [
      { g: ['sphere', 0.65, 12, 6], m: 'main', s: [1.2, 0.35, 1.2], p: [0, 0.05, 0], ground: true },
      { g: ['cylinder', 0.04, 0.05, 0.5, 5], m: 'stem', p: [0, 0.42, 0] },
      { g: ['sphere', 0.35, 10, 6], m: 'leaf', s: [1, 0.15, 0.5], r: [0, 0, 0.6], p: [0.25, 0.68, 0], pair: true },
    ],
  },
  cactus: {
    motion: 'idle', h: 2.1, parts: [
      { g: ['cylinder', 0.35, 0.4, 1.8, 10], m: 'main', p: [0, 0.9, 0] },
      { g: ['sphere', 0.35, 10, 6], m: 'main', p: [0, 1.8, 0] },
      { g: ['cylinder', 0.17, 0.19, 0.55], m: 'main', r: [0, 0, 1.5708], p: [0.5, 0.95, 0] },
      { g: ['cylinder', 0.17, 0.17, 0.5], m: 'main', p: [0.72, 1.2, 0] },
      { g: ['cylinder', 0.17, 0.19, 0.45], m: 'dark', r: [0, 0, 1.5708], p: [-0.48, 0.7, 0] },
      { g: ['cylinder', 0.17, 0.17, 0.4], m: 'dark', p: [-0.65, 0.92, 0] },
      { g: ['sphere', 0.13, 8, 6], m: 'pink', p: [0, 2.1, 0] },
    ],
  },
  clover: { // leaves of three, and round flower heads
    motion: 'sway', h: 1.2, parts: [
      ...[[0.12, 0.62, -0.42, 0], [-0.52, 0.5, -0.16, 0.7], [0.56, 0.46, 0.06, 1.4], [-0.1, 0.42, 0.4, 0.3]].flatMap(([x, y, z, turn]) => [
        rod([round(x * 0.3), 0, round(z * 0.3)], [x, y, z], 0.03, 'stem'),
        ...[0, 1, 2].map((i) => {
          const a = turn + 0.5 + (i / 3) * Math.PI * 2;
          return { g: ['sphere', 0.21, 8, 5], m: 'leaf', s: [1, 0.14, 0.86], r: turned(0.22, a, -0.3), p: [round(x + Math.cos(a) * 0.19), round(y + 0.05 - Math.sin(a) * 0.05), round(z - Math.sin(a) * 0.18)] };
        }),
      ]),
      ...[[0.24, 1.04, 0.06, 0.21], [-0.36, 0.84, 0.14, 0.17]].flatMap(([x, y, z, r]) => [
        rod([round(x * 0.4), 0, z], [x, y, z], 0.035, 'stem'),
        { g: ['sphere', r, 9, 6], m: 'main', s: [1, 0.92, 1], p: [x, round(y + r * 0.6), z] },
        { g: ['sphere', round(r * 0.8), 8, 5], m: 'light', s: [1, 0.8, 1], p: [x, round(y + r * 0.95), z] },
      ]),
    ],
  },
  acacia: { // a flat crown; stone pines and rain trees too. `crest`: a flamboyant's flowers
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.12, 0.2, 1.3, 7], m: 'wood', p: [0, 0.65, 0] },
      rod([0, 1.2, 0], [0.62, 2.16, 0.1], 0.085, 'wood'), rod([0, 1.2, 0], [-0.58, 2.12, -0.12], 0.085, 'wood'), rod([0, 1.25, 0], [0.04, 2.2, -0.42], 0.075, 'wood'),
      { g: ['ico', 1.2], m: 'main', s: [1.05, 0.24, 0.92], p: [0, 2.3, 0] },
      { g: ['ico', 0.72], m: 'main', s: [1.1, 0.3, 1], p: [0.62, 2.46, 0.08] },
      { g: ['ico', 0.78], m: 'sunlit', s: [1.1, 0.28, 1], p: [-0.28, 2.56, -0.05] },
      ...[[-0.9, 2.42, -0.3], [-0.5, 2.68, -0.45], [-0.1, 2.74, -0.1], [0.3, 2.6, -0.5], [0.72, 2.62, -0.2], [1.02, 2.46, 0.1], [0.1, 2.44, -0.86], [-0.7, 2.66, 0.2], [0.5, 2.66, 0.4], [-0.2, 2.6, 0.56]].map((at) => ({ g: ['sphere', 0.15, 6, 5], m: 'crest', s: [1, 0.7, 1], p: at, only: true })),
      { g: ['dome', 1.02, 12, 4], m: 'snow', s: [1.05, 0.24, 0.9], p: [0, 2.6, 0], when: 'snow' },
    ],
  },
  yucca: { // Joshua trees and dragon trees: heads of stiff leaves on bare branches
    motion: 'sway', h: 3, parts: [
      { g: ['cylinder', 0.16, 0.22, 1.2, 7], m: 'wood', p: [0, 0.6, 0] },
      ...[[[0, 1.1, 0], [0.62, 1.7, 0.1]], [[0, 1.1, 0], [-0.5, 1.95, -0.05]], [[-0.24, 1.5, -0.02], [0.06, 2.3, -0.2]]].map(([from, to]) => ({ ...rod(from, to, 0.13, 'wood'), g: ['cylinder', 0.11, 0.14, round(Math.hypot(...to.map((v, i) => v - from[i])) + 0.08), 6] })),
      ...spiky([0.68, 1.86, 0.1], 0.62, 16), ...spiky([-0.56, 2.1, -0.05], 0.62, 16), ...spiky([0.08, 2.46, -0.22], 0.62, 16),
    ],
  },
  bamboo: {
    motion: 'sway', h: 3.3, parts: [
      ...[[0, 0, 3.2, 0.02], [0.32, 0.16, 2.8, 0.05], [-0.3, 0.12, 2.95, -0.05], [0.1, -0.26, 2.4, 0.06]].flatMap(([x, z, high, lean], c) => [
        { g: ['cylinder', 0.055, 0.08, high, 7], m: c % 2 ? 'main' : 'stem', r: [0, 0, round(-lean)], p: [round(x + (lean * high) / 2), round(high / 2), z] },
        ...[0.2, 0.4, 0.6, 0.8].map((k) => ({ g: ['cylinder', round(0.092 - k * 0.025), round(0.092 - k * 0.025), 0.035, 7], m: 'dark', r: [0, 0, round(-lean)], p: [round(x + lean * high * k), round(high * k), z] })),
        ...[0.52, 0.68, 0.83, 0.97].flatMap((k, i) => [0.4, 3.3].map((turn) => {
          const a = turn + i * 1.1 + c;
          return { g: ['cone', 0.085, 0.7, 4], m: i % 2 ? 'main' : 'leaf', s: [1, 1, 0.3], r: toward(Math.cos(a), -0.35, Math.sin(a)), p: [round(x + lean * high * k + Math.cos(a) * 0.3), round(high * k - 0.08), round(z + Math.sin(a) * 0.3)] };
        })),
      ]),
    ],
  },
  agave: { // a rosette of thick, pointed leaves: aloes and flax too. `crest`: the flowers on its stalk
    motion: 'idle', h: 1.6, parts: [
      ...[[9, 1.02, 1.12, 0], [8, 0.66, 1.2, 0.35], [6, 0.32, 1.22, 0.1]].flatMap(([n, lean, long, from], ring) => Array.from({ length: n }, (_, i) => {
        const a = from + (i / n) * Math.PI * 2;
        const way = [Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)];
        return [
          { g: ['cone', 0.19, long, 5], m: ring === 1 ? 'dark' : 'main', s: [1, 1, 0.42], r: toward(...way), p: [way[0] * long * 0.5, 0.08 + way[1] * long * 0.5, way[2] * long * 0.5].map(round) },
          { g: ['cone', 0.022, 0.14, 4], m: 'wood', r: toward(...way), p: [way[0] * long * 1.02, 0.08 + way[1] * long * 1.02, way[2] * long * 1.02].map(round) },
        ];
      }).flat()),
      rod([0, 0.4, 0], [0, 2.3, 0], 0.05, 'crest', { only: true }),
      ...[1.6, 1.78, 1.96, 2.14, 2.3].map((y, i) => ({ g: ['cone', round(0.2 - i * 0.03), 0.3, 7], m: 'crest', r: [3.1416, 0, 0], p: [0, y, 0], only: true })),
    ],
  },
  orchid: { // `crest`: the lip of its flowers
    motion: 'sway', h: 1.9, parts: [
      ...[[-1.35, 0.95], [1.35, 0.95], [0.2, 0.75], [2.9, 0.8]].map(([a, lean]) => ({ g: ['sphere', 0.4, 8, 5], m: 'leaf', s: [0.42, 0.09, 1.3], r: [round(-(1.5708 - lean) * 0.6), round(a), 0], p: [round(Math.sin(a) * 0.36), 0.2, round(Math.cos(a) * 0.36)] })),
      rod([0, 0, 0.05], [-0.06, 0.9, 0.12], 0.04, 'stem'), rod([-0.06, 0.88, 0.12], [0.08, 1.48, 0], 0.036, 'stem'), rod([0.08, 1.46, 0], [0.42, 1.74, -0.12], 0.03, 'stem'),
      ...[[0.44, 1.62, -0.24, 1], [0.08, 1.42, -0.2, 0.96], [-0.2, 1.08, -0.06, 0.9]].flatMap(([x, y, z, k]) => [
        ...bloom([x, y, z], 3, [0.17 * k, 0.03, 0.085 * k], { from: 1.5708, out: 1.05, m: 'light' }),
        ...bloom([x, y, z], 2, [0.2 * k, 0.03, 0.17 * k], { from: 0.2, out: 0.95, lift: 0.02 }),
        { g: ['sphere', round(0.1 * k), 8, 6], m: 'crest', s: [0.9, 1.2, 1.1], p: [x, round(y - 0.05), round(z - 0.1)] },
      ]),
    ],
  },
  thistle: { // a scaly bud (`crest`) with a tuft: proteas and waratahs too
    motion: 'sway', h: 1.9, parts: [
      rod([0, 0, 0.05], [0, 1.15, 0], 0.06, 'stem'), rod([0.04, 0.5, 0.03], [0.5, 0.95, 0.1], 0.045, 'stem'),
      ...[[0.4, 0.5, 0.62], [2.2, 0.42, 0.7], [3.6, 0.62, 0.55], [5.3, 0.3, 0.75]].map(([a, y, long]) => ({ g: ['shape', teeth(3, long, 0.12, 0.2)], m: 'leaf', r: [-1.0, round(a), 0], p: [0, y, 0.04], two: true })),
      ...[[0, 1.36, -0.02, 1], [0.52, 1.1, 0.1, 0.62]].flatMap(([x, y, z, k]) => [
        { g: ['sphere', round(0.27 * k), 10, 7], m: 'dark', s: [1, 1.05, 1], p: [x, y, z] },
        ...[[7, -0.05, 0.27], [7, 0.12, 0.25]].flatMap(([n, up, out], ring) => Array.from({ length: n }, (_, i) => {
          const a = ring * 0.45 + (i / n) * Math.PI * 2;
          return { g: ['cone', round(0.075 * k), round(0.24 * k), 4], m: 'crest', r: toward(Math.cos(a) * 0.55, 1, Math.sin(a) * 0.55), p: [round(x + Math.cos(a) * out * k), round(y + up * k), round(z + Math.sin(a) * out * k)] };
        })),
        ...[[9, 0.62, 0.17], [7, 0.3, 0.09]].flatMap(([n, lean, out]) => Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2;
          return { g: ['cone', round(0.055 * k), round(0.46 * k), 4], m: lean > 0.5 ? 'main' : 'light', r: toward(Math.cos(a) * lean, 1, Math.sin(a) * lean), p: [round(x + Math.cos(a) * out * k), round(y + 0.36 * k), round(z + Math.sin(a) * out * k)] };
        })),
      ]),
    ],
  },
  foxglove: { // a spike of bells: fireweed, lupins and kangaroo paws too
    motion: 'sway', h: 2.2, parts: [
      rod([0, 0, 0.05], [0, 2.1, 0], 0.05, 'stem'),
      ...[0.3, 1.6, 2.8, 4.1, 5.3].map((a, i) => ({ g: ['sphere', 0.36, 8, 5], m: 'leaf', s: [1, 0.1, 0.38], r: turned(0.32, a, 0), p: [round(Math.cos(a) * 0.32), round(0.16 + (i % 2) * 0.12), round(-Math.sin(a) * 0.32)] })),
      ...Array.from({ length: 13 }, (_, i) => {
        const k = 1 - i * 0.052;
        const a = -1.5708 + [0, 1.05, -1.05][i % 3] + (i % 2) * 0.25;
        const [x, z] = [Math.cos(a), Math.sin(a)];
        const y = 0.82 + i * 0.1;
        const way = [x * 0.75, -0.8, z * 0.75];
        return [
          { g: ['cylinder', round(0.13 * k), round(0.06 * k), round(0.3 * k), 7], m: 'main', r: toward(...way), p: [round(x * 0.17 * k), round(y - 0.08 * k), round(z * 0.17 * k)] },
          { g: ['sphere', round(0.075 * k), 7, 5], m: 'light', s: [1, 0.6, 1], p: [round(x * 0.28 * k), round(y - 0.19 * k), round(z * 0.28 * k)] },
        ];
      }).flat(),
      { g: ['cone', 0.055, 0.22, 5], m: 'leaf', p: [0, 2.16, 0] },
    ],
  },
  cattail: { // brown heads between long leaves
    motion: 'sway', h: 2.5, parts: [
      ...[[0, 0.02, 2.35, 0.02], [0.3, 0.14, 2.05, 0.1], [-0.26, 0.1, 1.85, -0.1]].flatMap(([x, z, high, lean]) => [
        rod([x * 0.5, 0, z], [round(x + lean), high, z], 0.03, 'stem'),
        { g: ['cylinder', 0.085, 0.085, 0.52, 8], m: 'main', r: [0, 0, round(-lean * 0.4)], p: [round(x + lean * 0.8), round(high - 0.42), z] },
        { g: ['cone', 0.03, 0.26, 5], m: 'light', p: [round(x + lean), round(high - 0.02), z] },
      ]),
      ...Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4;
        const high = [1.9, 1.5, 1.7][i % 3];
        const way = [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2];
        return { g: ['cone', 0.055, high, 4], m: i % 2 ? 'leaf' : 'stem', s: [1, 1, 0.45], r: toward(...way), p: [round(Math.cos(a) * 0.12 + way[0] * high * 0.5), round(high * 0.49), round(Math.sin(a) * 0.12 + way[2] * high * 0.5)] };
      }),
    ],
  },
};
