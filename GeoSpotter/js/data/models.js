// Every 3D model of the game as data: animals and plants by shape (the catalogue's `art`), places by
// POI_KINDS[k].asset. One recipe, drawn by both apps (render/model-kit.js here, Rendering/Models in
// Unity), so a model is made once. Tools/sync-web.sh exports it to Unity as JSON, so this file only
// holds constants (small helpers are fine: they run at export).
//
// A model: { motion?, h, parts }. motion = how a creature moves (hop bob idle float jump sway crawl);
// h = how tall an authored model of it is made (the Unity app has some). Sizes are in units (about a metre
// before the map's scale); models stand on y = 0 and face −z (north).
//
// A part:
//   g      the shape and its sizes:
//            sphere radius [across 12, down 9]        dome radius [14, 7] (the upper half)
//            cylinder top bottom height [sides 8]     cone radius height [sides 8]
//            box x y z                                ico radius (20 flat faces)    octa radius (8 flat faces)
//            circle radius [24, from, length] and ring inner outer sides (upright, facing +z)
//            torus radius tube tubeSides sides        shape [[x, y], …] (flat, facing +z)
//            prism [[x, y], …] depth (towards +z)     heart size
//   m      its paint, a key of PAINT
//   s r p  scale, then turn about x, y and z (radians), then move
//   pair   also a mirrored copy on the other side (−x)
//   around this many copies, turned evenly about the vertical axis
//   two    seen from both sides
//   o      see-through (opacity)
//   ground stays put while the body moves
//   a, at  a moving part and its pivot: flapL flapR flutterL flutterR buzzL buzzR tail head graze
//   float  bobs up and down     spin   turns slowly about the vertical axis
//   when   only then: snow | thaw (no snow) | held (an animal is waiting) | freed (after the rescue)
//   only   only for a species whose coat has a colour for its paint: a leopard's spots (a puma has none), a cobra's hood

import { BIRDS } from './shapes/birds.js';
import { round, UP } from './shapes/kit.js';
import { MAMMALS } from './shapes/mammals.js';
import { PLANTS } from './shapes/plants.js';
import { SMALL } from './shapes/small.js';

/**
 * Paints. tint = how much of the model's own colour goes in (the species' coat in its skin, or the place's
 * state colour); color = the rest; glow = light it gives off, so snow stays white in the shade.
 * A species can have its own colour for any of them (`coat` in the catalogue: a robin's `light` is orange).
 */
export const PAINT = {
  main: { tint: 1, color: '#ffffff' },
  dark: { tint: 0.55, color: '#1d2b24' },
  light: { tint: 0.5, color: '#ffffff' },
  sunlit: { tint: 0.86, color: '#ffe79a' }, // the top of a tree or plant: warm, because pale reads as snow
  // animals and plants. A head is as the body, its cheeks and crest as the head, a wing bar and a tail as the wing, unless the
  // species says otherwise (PAINT_LIKE)
  head: { tint: 1, color: '#ffffff' }, cheek: { tint: 1, color: '#ffffff' }, crest: { tint: 1, color: '#ffffff' },
  bar: { tint: 0.55, color: '#1d2b24' }, plume: { tint: 0.55, color: '#1d2b24' }, leg: { color: '#e39a3c' },
  eye: { color: '#1d1d1f' }, beak: { color: '#f2a93b' }, comb: { color: '#d8412f' }, white: { color: '#f7f7f2' },
  pink: { color: '#ff9bb3' }, yellow: { color: '#ffd23f' }, stem: { color: '#4e9a3a' }, leaf: { color: '#5fae4f' },
  wood: { color: '#8a5a3c' }, rock: { color: '#a39e93' }, sand: { color: '#ecd9a0' }, cream: { color: '#f3e6c9' },
  skin: { color: '#c9b38f' }, nut: { color: '#9b6a3c' }, water: { color: '#5cc8ff' },
  gold: { color: '#ffcf33', glow: '#6b4a00' },
  lantern: { tint: 0.25, color: '#dcff5e', glow: '#7fb800' }, // a glow-worm's light
  snow: { color: '#ffffff', glow: '#7d8c99' },
  ice: { color: '#b4e2f7', glow: '#2e5f78' },
  // places
  stone: { color: '#dfe7ee' }, wall: { color: '#e8ddd3' }, door: { color: '#5d4037' }, clay: { color: '#d9825b' },
  fur: { color: '#c9a27e' }, metal: { color: '#9aa7b0' }, ink: { color: '#2b3036' }, glass: { color: '#9fd3e8' },
  bun: { color: '#dd9f4e' },
  heart: { color: '#ff6f91', glow: '#5a0a22' },
  // marks
  spark: { color: '#ffffff', glow: '#8f7dff' }, sign: { color: '#5ccf6e' },
  face: { color: '#ffd8b8' }, gear: { color: '#ffffff' }, arrow: { color: '#ffffff', glow: '#8a8a8a' },
};
/** What a coat doesn't mention is as something it does. */
export const PAINT_LIKE = { cheek: 'head', crest: 'head', bar: 'dark', plume: 'dark' };

/** Animals and plants, by shape: one per kind of animal, not per species. */
export const CREATURES = { ...BIRDS, ...MAMMALS, ...SMALL, ...PLANTS };

// --- places -----------------------------------------------------------------------------------------

/** The heart over a place once its animals are free. */
const freed = (y, size = 1) => ({ g: ['heart', size], m: 'heart', p: [0, y, 0], float: true, spin: true, when: 'freed' });
const pedestal = { g: ['cylinder', 2.2, 2.6, 0.8, 16], m: 'stone', p: [0, 0.4, 0] };
/** A generic animal: oval body, head, two ears, two visible legs. */
const animal = (y, when) => [
  { g: ['sphere', 1], m: 'fur', s: [1.25, 0.85, 0.85], p: [0, 1.7 + y, 0], when },
  { g: ['sphere', 0.62], m: 'fur', p: [1.05, 2.45 + y, 0], when },
  { g: ['cone', 0.22, 0.5, 6], m: 'fur', p: [0.85, 3.1 + y, 0.3], when },
  { g: ['cone', 0.22, 0.5, 6], m: 'fur', p: [0.85, 3.1 + y, -0.3], when },
  { g: ['cylinder', 0.18, 0.18, 0.9, 6], m: 'fur', p: [0.6, 0.9 + y, 0.4], when },
  { g: ['cylinder', 0.18, 0.18, 0.9, 6], m: 'fur', p: [-0.6, 0.9 + y, -0.4], when },
];
/** A long shed without windows, its door to the front (−z). */
const shed = (x, w, h, len, doorWhen) => [
  { g: ['box', w, h, len], m: 'wall', p: [x, h / 2 + 0.1, 0] },
  { g: ['prism', [[-w / 2 - 0.25, 0], [w / 2 + 0.25, 0], [0, h * 0.5]], len + 0.4], m: 'main', p: [x, h + 0.1, -len / 2 - 0.2] },
  { g: ['box', w * 0.45, h * 0.7, 0.1], m: 'door', p: [x, h * 0.35 + 0.1, -len / 2 - 0.04], ...(doorWhen && { when: doorWhen }) },
  { g: ['cylinder', 0.16, 0.2, 0.5, 8], m: 'metal', p: [x, h * 1.5 + 0.15, -len / 4] },
  { g: ['cylinder', 0.16, 0.2, 0.5, 8], m: 'metal', p: [x, h * 1.5 + 0.15, len / 4] },
];
/** A market stall: counter, back wall, a striped awning. What it sells goes on top. */
const stall = [
  { g: ['box', 3.8, 1.2, 1.1], m: 'wood', p: [0, 0.6, -0.7] },
  { g: ['box', 3.8, 2.6, 0.14], m: 'wall', p: [0, 1.3, 1.1] },
  { g: ['cylinder', 0.09, 0.09, 3.2, 6], m: 'wood', p: [1.8, 1.6, -1.15], pair: true },
  ...[-1.75, -1.05, -0.35, 0.35, 1.05, 1.75].map((x, i) => ({ g: ['box', 0.7, 0.14, 2.8], m: i % 2 ? 'white' : 'main', r: [-0.22, 0, 0], p: [x, 3.3, -0.1] })),
];
/** A little round cage with a bird in it. */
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
  // Forest: a stacked conifer.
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
  // Natural water: a pond with reeds, and a floating drop so it reads from afar.
  pond: {
    h: 6.3, parts: [
      { g: ['circle', 2.9], m: 'main', o: 0.9, r: [UP, 0, 0], p: [0, 0.12, 0] },
      { g: ['circle', 2.95], m: 'ice', o: 0.95, r: [UP, 0, 0], p: [0, 0.2, 0], when: 'snow' },
      ...[[-2.2, 0.8, 2.8], [-1.6, 1.4, 3.4], [2, -1.2, 2.6], [2.5, -0.4, 3.1], [-0.4, -2.4, 2.4]].map(([x, z, h]) => ({ g: ['cylinder', 0.07, 0.1, h, 5], m: 'stem', p: [x, h / 2, z] })),
      { g: ['circle', 0.7, 12, 0.3, 5.65487], m: 'stem', r: [UP, 0, 0], p: [0.6, 0.18, 0.5] },
      { g: ['sphere', 1, 16, 12], m: 'main', o: 0.9, s: [1, 1.3, 1], p: [0, 5, 0], float: true },
    ],
  },
  // Wild places (peaks, caves, beaches, old trees, viewpoints): a little mountain.
  peak: {
    h: 4.9, parts: [
      { g: ['cone', 2.7, 4.8, 5], m: 'main', p: [0, 2.4, 0] },
      { g: ['cone', 1.05, 1.9, 5], m: 'stone', p: [0, 3.95, 0] },
    ],
  },
  // Plant-based food: a sprout in a pot.
  sprout: {
    h: 5.4, parts: [
      pedestal,
      { g: ['cylinder', 1.3, 0.95, 1.5, 14], m: 'clay', p: [0, 1.55, 0] },
      { g: ['cylinder', 0.13, 0.16, 2.4, 6], m: 'stem', p: [0, 3.3, 0] },
      { g: ['sphere', 1, 12, 8], m: 'main', s: [1.25, 0.22, 0.65], r: [0, 0, -0.45], p: [1.05, 4.7, 0], pair: true, spin: true },
    ],
  },
  // Sanctuary: a big floating heart.
  heart: { h: 7.6, parts: [pedestal, { g: ['heart', 1.4], m: 'main', p: [0, 5.5, 0], float: true, spin: true }] },
  // Captivity: an animal behind bars. Liberated: the bars are gone and a heart floats above it.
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
  // Exploitation: a barn. After bearing witness a small heart hovers over it.
  barn: {
    h: 5.4, parts: [
      { g: ['box', 4.2, 3, 3.2], m: 'wall', p: [0, 1.9, 0] },
      { g: ['prism', [[-2.5, 0], [2.5, 0], [0, 1.9]], 3.6], m: 'main', p: [0, 3.4, -1.8] },
      { g: ['box', 1.2, 1.9, 0.1], m: 'door', p: [0, 1.35, 1.62] },
      freed(7.4),
    ],
  },
  // A factory farm: two long sheds and a feed silo.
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

  // --- symbolic rescue scenes ---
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

// --- marks: small things that say something about the thing they float over --------------------------

const signArm = (y, turn, m) => {
  const along = (d) => [round(d * Math.cos(turn)), y, round(-d * Math.sin(turn))];
  return [
    { g: ['box', 2.6, 0.7, 0.18], m, r: [0, turn, 0], p: along(1.1) },
    { g: ['cone', 0.5, 0.6, 4], m, s: [1, 1, 0.26], r: [round(-turn), 0, -1.5708], p: along(2.65) }, // turns go x, y, z: first round its own axis, then onto its side
  ];
};
export const MARKS = {
  /** You (in PLAYER.bodyColor): a body, a head, a cap whose visor points where you face, a backpack, and an arrow on the
   *  ground. It bobs while you walk (render/player-marker.js); the arrow doesn't. */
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
  /** In reach: tap me. */
  chevron: { h: 1, parts: [{ g: ['cone', 0.55, 1, 4], m: 'gold', r: [3.1416, 0.7854, 0] }] },
  /** Your buddy senses it. */
  spark: { h: 0.5, parts: [{ g: ['octa', 0.28], m: 'spark' }] },
  /** Another km walked: a wooden post with two arms, pointing along the trail. */
  signpost: {
    h: 4.6, parts: [
      { g: ['cylinder', 0.2, 0.26, 4.6, 7], m: 'wood', p: [0, 2.3, 0] },
      ...signArm(4, 0.25, 'gold'),
      ...signArm(3.1, -2.6, 'sign'),
    ],
  },
};
