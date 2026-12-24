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
  // animals and plants. A head is as the body, its cheeks and crest as the head, and a wing bar as the wing, unless the
  // species says otherwise (PAINT_LIKE)
  head: { tint: 1, color: '#ffffff' }, cheek: { tint: 1, color: '#ffffff' }, crest: { tint: 1, color: '#ffffff' },
  bar: { tint: 0.55, color: '#1d2b24' }, leg: { color: '#e39a3c' },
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
export const PAINT_LIKE = { cheek: 'head', crest: 'head', bar: 'dark' };

const UP = -1.5708; // a flat circle or ring lying on the ground
const round = (v) => Math.round(v * 1e4) / 1e4 || 0;
/** The turn that points the top of a shape this way. */
const toward = (x, y, z) => [round(Math.atan2(Math.hypot(x, z), y)), round(Math.atan2(x, z)), 0];
/** A thin rod from one point to another: a leg, a feeler. */
const rod = ([x1, y1, z1], [x2, y2, z2], radius, m, more) => ({
  g: ['cylinder', radius, radius, round(Math.hypot(x2 - x1, y2 - y1, z2 - z1)), 4], m,
  r: toward(x2 - x1, y2 - y1, z2 - z1), p: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2].map(round), ...more,
});
/** Stripes over a long body (a sphere of this radius, scaled by s, at p), this far before and behind its middle. */
const stripes = (radius, [sx, sy, sz], [x, y, z], at, m, thick = 0.09) => at.map((d) => {
  const wide = round(radius * Math.sqrt(1 - (d / (radius * sz)) ** 2) * 1.03);
  return { g: ['cylinder', wide, wide, thick, 12], m, s: [sx, 1, sy], r: [UP, 0, 0], p: [x, round(y + 0.035), round(z + d)] };
});
/**
 * One wing of a butterfly on both sides, lying flat (outline: [out from the body, forward]): a dark edge, its own colour within it on
 * top and underneath, and light dots on the edge.
 */
const wings = (outline, middle, dots) => [1, -1].flatMap((side) => {
  const moves = { a: side > 0 ? 'flutterR' : 'flutterL', at: [0, 0.03, 0] };
  const inner = outline.map(([x, y]) => [round(middle[0] + (x - middle[0]) * 0.8), round(middle[1] + (y - middle[1]) * 0.78)]);
  return [
    { g: ['shape', outline], m: 'dark', s: [side, 1, 1], r: [UP, 0, 0], two: true, ...moves },
    { g: ['shape', inner], m: 'main', s: [side, 1, 1], r: [UP, 0, 0], p: [0, 0.012, 0], ...moves },
    { g: ['shape', inner.map(([x, y]) => [x, -y])], m: 'main', s: [side, 1, 1], r: [-UP, 0, 0], p: [0, -0.012, 0], ...moves },
    ...dots.map(([x, z]) => ({ g: ['circle', 0.036, 6], m: 'light', r: [UP, 0, 0], p: [x * side, 0.014, -z], ...moves })),
  ];
});
/** The turn of a part that is first raised about z, then turned about y, then leant about x. */
const turned = (raise, turn, lean) => {
  const [cr, sr, ct, st, cl, sl] = [Math.cos(raise), Math.sin(raise), Math.cos(turn), Math.sin(turn), Math.cos(lean), Math.sin(lean)];
  const down = -(sl * sr - cl * st * cr); // −(row z, column x) of the three turns multiplied
  return [Math.atan2(sl * cr + cl * st * sr, cl * ct), Math.asin(Math.max(-1, Math.min(1, down))), Math.atan2(cl * sr + sl * st * cr, ct * cr)].map(round);
};
/**
 * A flower's head: a ring of petals round its heart, looking up and towards you.
 * petal: [long, thick, wide] (half its size); cup: how far they stand up (radians).
 */
const LEAN = -0.85;
const bloom = ([x, y, z], n, petal, { cup = 0.12, from = 0, out = 1, lift = 0, m = 'main' } = {}) => Array.from({ length: n }, (_, i) => {
  const a = from + (i / n) * Math.PI * 2;
  const reach = petal[0] * out * Math.cos(cup);
  const up = petal[0] * out * Math.sin(cup) + lift;
  const [px, pz] = [Math.cos(a) * reach, -Math.sin(a) * reach];
  return {
    g: ['sphere', petal[0], 7, 5], m, s: [1, round(petal[1] / petal[0]), round(petal[2] / petal[0])], r: turned(cup, a, LEAN),
    p: [x + px, y + up * Math.cos(LEAN) - pz * Math.sin(LEAN), z + up * Math.sin(LEAN) + pz * Math.cos(LEAN)].map(round),
  };
});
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
/** What a perching bird sits on. */
const perch = (radius, height) => ({ g: ['cylinder', radius, round(radius * 1.25), height, 7], m: 'wood', p: [0, height / 2, 0], ground: true });
/** A bird's legs, from its body (top) to the ground, with webbed feet or toes this long. */
const birdLegs = (x, top, z, radius, toe) => [
  { g: ['cylinder', radius, radius, top, 5], m: 'leg', p: [x, round(top / 2), z], pair: true },
  { g: ['cone', round(toe * 0.55), toe, 3], m: 'leg', s: [1, 1, 0.22], r: [1.5708, 0, 0], p: [x, 0.03, round(z - toe * 0.3)], pair: true },
];
/** A songbird, with whatever stands on its head. */
const songbird = (...crest) => ({
  motion: 'hop', h: 1.9, parts: [
    { g: ['sphere', 0.6], m: 'main', s: [0.9, 0.84, 1.16], r: [0.2, 0, 0], p: [0, 0.95, 0.02] },
    { g: ['sphere', 0.52], m: 'light', s: [0.84, 0.86, 0.94], r: [0.2, 0, 0], p: [0, 0.89, -0.2] },
    { g: ['sphere', 0.4], m: 'head', p: [0, 1.52, -0.42] },
    { g: ['sphere', 0.3, 10, 6], m: 'crest', s: [0.98, 0.56, 1.12], r: [0.2, 0, 0], p: [0, 1.77, -0.36] },
    ...crest,
    { g: ['sphere', 0.22, 10, 7], m: 'cheek', s: [0.62, 0.86, 1], p: [0.25, 1.44, -0.56], pair: true },
    { g: ['cone', 0.1, 0.3, 6], m: 'beak', r: [-1.5708, 0, 0], p: [0, 1.47, -0.93] },
    { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0.27, 1.6, -0.69], pair: true },
    { g: ['sphere', 0.5], m: 'dark', s: [0.2, 0.52, 0.98], r: [0.25, 0, 0], p: [0.5, 1, 0.1], pair: true },
    { g: ['sphere', 0.2, 8, 6], m: 'bar', s: [0.36, 0.34, 1.25], r: [0.45, 0, 0], p: [0.565, 0.98, 0.16], pair: true },
    { g: ['box', 0.34, 0.07, 0.85], m: 'dark', r: [0.3, 0, 0], p: [0, 0.84, 0.92] },
    ...birdLegs(0.17, 0.5, 0, 0.035, 0.26),
  ],
});
/** A wading bird, with its beak. */
const wader = (...beak) => ({
  motion: 'idle', h: 2, parts: [
    { g: ['sphere', 0.46], m: 'main', s: [0.84, 0.8, 1.3], r: [0.18, 0, 0], p: [0, 1.12, 0.06] },
    { g: ['sphere', 0.42], m: 'light', s: [0.84, 0.76, 1.2], r: [0.18, 0, 0], p: [0, 1.02, 0] },
    { g: ['sphere', 0.44], m: 'dark', s: [0.18, 0.56, 1.25], r: [0.2, 0, 0], p: [0.36, 1.16, 0.16], pair: true },
    { g: ['box', 0.26, 0.07, 0.42], m: 'dark', r: [0.3, 0, 0], p: [0, 0.98, 0.72] },
    { g: ['cylinder', 0.2, 0.3, 0.38], m: 'head', r: [-0.35, 0, 0], p: [0, 1.4, -0.4] },
    { g: ['sphere', 0.28], m: 'head', s: [0.92, 0.94, 1.1], p: [0, 1.64, -0.5] },
    ...beak,
    { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.2, 1.71, -0.68], pair: true },
    ...birdLegs(0.15, 0.82, 0.04, 0.04, 0.32),
  ],
});
/** A parrot, with or without a crest. */
const parrot = (...crest) => ({
  motion: 'idle', h: 2.7, parts: [
    perch(0.2, 0.8),
    { g: ['sphere', 0.5], m: 'main', s: [0.82, 1.28, 0.84], r: [0.28, 0, 0], p: [0, 1.42, 0.02] },
    { g: ['sphere', 0.44], m: 'light', s: [0.8, 1.2, 0.66], r: [0.28, 0, 0], p: [0, 1.38, -0.18] },
    { g: ['sphere', 0.5], m: 'dark', s: [0.2, 1.1, 0.6], r: [0.32, 0, 0], p: [0.4, 1.4, 0.12], pair: true },
    { g: ['box', 0.26, 1.15, 0.08], m: 'dark', r: [-0.3, 0, 0], p: [0, 0.62, 0.5] },
    { g: ['sphere', 0.09, 8, 6], m: 'leg', s: [1, 0.7, 1.4], p: [0.14, 0.82, -0.14], pair: true },
    { g: ['sphere', 0.38], m: 'head', s: [0.94, 0.98, 1.02], p: [0, 0.02, 0], a: 'head', at: [0, 2.12, -0.16] },
    { g: ['sphere', 0.2, 10, 7], m: 'cheek', s: [0.55, 0.9, 1], p: [0.24, -0.06, -0.12], pair: true, a: 'head', at: [0, 2.12, -0.16] },
    { g: ['sphere', 0.17, 10, 7], m: 'beak', s: [0.72, 1.05, 1.1], p: [0, -0.04, -0.4], a: 'head', at: [0, 2.12, -0.16] },
    { g: ['cone', 0.1, 0.26, 6], m: 'beak', r: [-2.95, 0, 0], p: [0, -0.22, -0.49], a: 'head', at: [0, 2.12, -0.16] },
    { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0.25, 0.09, -0.28], pair: true, a: 'head', at: [0, 2.12, -0.16] },
    ...crest.map((c) => ({ g: ['cone', 0.075, c[2], 5], m: 'crest', r: [c[3], 0, 0], p: [0, c[0], c[1]], a: 'head', at: [0, 2.12, -0.16] })),
  ],
});
/** A coat of spines over the back of such a body, leaning backwards. */
const spines = (radius, [sx, sy, sz], [x, y, z]) => [-0.4, -0.16, 0.1, 0.36, 0.58].flatMap((d, row) => {
  const wide = radius * Math.sqrt(1 - (d / (radius * sz)) ** 2);
  return (row % 2 ? [0.3, 0.9, 1.5] : [0, 0.6, 1.2, 1.75]).map((a, i) => {
    const way = [Math.sin(a), Math.cos(a), d + 0.5];
    const out = 0.1 / Math.hypot(...way);
    return {
      g: ['cone', 0.09, 0.42, 4], m: i % 2 ? 'light' : 'main', r: toward(...way),
      p: [x + sx * wide * way[0] + way[0] * out, y + sy * wide * way[1] + way[1] * out, z + d + way[2] * out].map(round), ...(a && { pair: true }),
    };
  });
});

export const CREATURES = {
  songbird: songbird(),
  cardinal: songbird({ g: ['cone', 0.24, 0.5, 6], m: 'crest', s: [0.62, 1, 1], r: [1.05, 0, 0], p: [0, 1.88, -0.1] }),
  crow: {
    motion: 'hop', h: 2.1, parts: [
      { g: ['sphere', 0.6], m: 'main', s: [0.8, 0.8, 1.38], r: [0.32, 0, 0], p: [0, 1.02, 0.04] },
      { g: ['sphere', 0.5], m: 'light', s: [0.78, 0.82, 1.1], r: [0.32, 0, 0], p: [0, 0.96, -0.18] },
      { g: ['cylinder', 0.28, 0.42, 0.42], m: 'head', r: [-0.45, 0, 0], p: [0, 1.42, -0.5] },
      { g: ['sphere', 0.36], m: 'head', s: [0.92, 0.94, 1.14], p: [0, 1.66, -0.66] },
      { g: ['cone', 0.15, 0.62, 6], m: 'beak', s: [0.8, 1, 1.05], r: [-1.66, 0, 0], p: [0, 1.6, -1.26] },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.24, 1.74, -0.9], pair: true },
      { g: ['sphere', 0.5], m: 'dark', s: [0.2, 0.54, 1.3], r: [0.34, 0, 0], p: [0.44, 1.04, 0.18], pair: true },
      { g: ['box', 0.42, 0.07, 1], m: 'dark', r: [0.32, 0, 0], p: [0, 0.68, 1.1] },
      ...birdLegs(0.19, 0.58, 0, 0.045, 0.34),
    ],
  },
  swallow: {
    motion: 'float', h: 0.6, parts: [
      { g: ['sphere', 0.3], m: 'main', s: [0.82, 0.72, 2.1], p: [0, 0, 0] },
      { g: ['sphere', 0.27], m: 'light', s: [0.8, 0.7, 1.9], p: [0, -0.06, 0.02] },
      { g: ['sphere', 0.23], m: 'head', p: [0, 0.03, -0.6] },
      { g: ['sphere', 0.15, 8, 6], m: 'cheek', s: [1, 0.8, 1], p: [0, -0.07, -0.68] },
      { g: ['cone', 0.06, 0.16, 5], m: 'ink', r: [-1.5708, 0, 0], p: [0, 0.01, -0.87] },
      { g: ['sphere', 0.045, 8, 6], m: 'eye', p: [0.17, 0.08, -0.72], pair: true },
      ...[1, -1].map((side) => ({
        g: ['shape', [[0, 0.24], [0.5, 0.42], [1.05, 0.3], [1.85, -0.42], [1.1, -0.04], [0.5, -0.1], [0, -0.2]]], m: 'dark', s: [side, 1, 1], r: [UP, 0, 0], two: true,
        a: side > 0 ? 'flapR' : 'flapL', at: [0.14 * side, 0.06, -0.08],
      })),
      { g: ['shape', [[0, 0.1], [0.12, 0.1], [0.36, -0.85], [0.06, -0.32], [0, -0.3]]], m: 'dark', r: [UP, 0, 0], p: [0, 0.02, 0.58], two: true, pair: true },
    ],
  },
  kingfisher: {
    motion: 'idle', h: 2.2, parts: [
      perch(0.2, 0.62),
      { g: ['sphere', 0.46], m: 'main', s: [0.86, 1.12, 0.94], r: [0.4, 0, 0], p: [0, 1.1, 0.06] },
      { g: ['sphere', 0.42], m: 'light', s: [0.86, 1.08, 0.8], r: [0.4, 0, 0], p: [0, 1.06, -0.12] },
      { g: ['sphere', 0.42], m: 'head', s: [0.92, 0.86, 1.1], p: [0, 1.76, -0.2] },
      { g: ['sphere', 0.2, 10, 7], m: 'cheek', s: [0.55, 0.8, 1.15], p: [0.26, 1.67, -0.3], pair: true },
      { g: ['sphere', 0.19, 10, 7], m: 'white', p: [0, 1.52, -0.4] },
      { g: ['cone', 0.11, 0.95, 6], m: 'beak', r: [-1.5708, 0, 0], p: [0, 1.7, -1.05] },
      { g: ['sphere', 0.07, 8, 6], m: 'eye', p: [0.27, 1.82, -0.46], pair: true },
      { g: ['sphere', 0.44], m: 'dark', s: [0.2, 0.95, 0.64], r: [0.45, 0, 0], p: [0.38, 1.1, 0.16], pair: true },
      { g: ['box', 0.24, 0.5, 0.07], m: 'dark', r: [-0.5, 0, 0], p: [0, 0.66, 0.46] },
      { g: ['sphere', 0.08, 8, 6], m: 'leg', s: [1, 0.7, 1.4], p: [0.13, 0.64, -0.12], pair: true },
    ],
  },
  parrot: parrot(),
  cockatoo: parrot([0.4, 0.02, 0.5, 0.35], [0.38, 0.16, 0.5, 0.75], [0.3, 0.28, 0.44, 1.15]),
  toucan: {
    motion: 'idle', h: 2.6, parts: [
      perch(0.2, 0.8),
      { g: ['sphere', 0.5], m: 'main', s: [0.86, 1.22, 0.9], r: [0.34, 0, 0], p: [0, 1.4, 0.04] },
      { g: ['sphere', 0.38], m: 'light', s: [0.88, 1.12, 0.7], r: [0.3, 0, 0], p: [0, 1.74, -0.24] },
      { g: ['sphere', 0.5], m: 'dark', s: [0.2, 1, 0.62], r: [0.38, 0, 0], p: [0.42, 1.36, 0.14], pair: true },
      { g: ['box', 0.3, 0.85, 0.08], m: 'dark', r: [-0.35, 0, 0], p: [0, 0.72, 0.52] },
      { g: ['sphere', 0.09, 8, 6], m: 'leg', s: [1, 0.7, 1.4], p: [0.14, 0.82, -0.14], pair: true },
      { g: ['sphere', 0.37], m: 'head', p: [0, 0, 0], a: 'head', at: [0, 2.16, -0.16] },
      { g: ['sphere', 0.13, 8, 6], m: 'cheek', s: [0.6, 1, 1], p: [0.29, 0.06, -0.16], pair: true, a: 'head', at: [0, 2.16, -0.16] },
      { g: ['sphere', 0.07, 8, 6], m: 'eye', p: [0.34, 0.06, -0.18], pair: true, a: 'head', at: [0, 2.16, -0.16] },
      { g: ['cylinder', 0.23, 0.25, 0.09, 8], m: 'ink', s: [0.7, 1, 1], r: [-1.5708, 0, 0], p: [0, -0.02, -0.38], a: 'head', at: [0, 2.16, -0.16] },
      { g: ['sphere', 0.3, 10, 8], m: 'beak', s: [0.5, 0.76, 2.3], r: [-0.1, 0, 0], p: [0, -0.04, -0.98], a: 'head', at: [0, 2.16, -0.16] },
      { g: ['sphere', 0.15, 8, 6], m: 'ink', s: [0.66, 0.95, 1.5], r: [-0.35, 0, 0], p: [0, -0.16, -1.53], a: 'head', at: [0, 2.16, -0.16] },
    ],
  },
  waterbird: {
    motion: 'bob', h: 2.1, parts: [
      { g: ['circle', 1.5], m: 'water', o: 0.8, r: [UP, 0, 0], ground: true, when: 'thaw' },
      { g: ['circle', 1.5], m: 'ice', o: 0.95, r: [UP, 0, 0], ground: true, when: 'snow' },
      { g: ['sphere', 0.75], m: 'main', s: [0.86, 0.62, 1.3], p: [0, 0.42, 0.06] },
      { g: ['sphere', 0.5], m: 'light', s: [0.96, 0.84, 0.85], p: [0, 0.46, -0.58] },
      { g: ['sphere', 0.6], m: 'dark', s: [0.24, 0.62, 1.2], r: [0.12, 0, 0], p: [0.52, 0.66, 0.24], pair: true },
      { g: ['cone', 0.3, 0.6, 6], m: 'dark', r: [2, 0, 0], p: [0, 0.66, 1.05] },
      { g: ['cylinder', 0.16, 0.24, 0.62], m: 'head', r: [0.35, 0, 0], p: [0, 0.94, -0.8] },
      { g: ['cylinder', 0.14, 0.16, 0.62], m: 'head', r: [-0.18, 0, 0], p: [0, 1.46, -0.8] },
      { g: ['sphere', 0.25], m: 'head', s: [0.92, 0.92, 1.2], p: [0, 1.82, -0.86] },
      { g: ['sphere', 0.13, 8, 6], m: 'cheek', s: [0.6, 1.2, 1], p: [0.17, 1.74, -0.84], pair: true },
      { g: ['cone', 0.11, 0.42, 6], m: 'beak', s: [1, 1, 0.75], r: [-1.72, 0, 0], p: [0, 1.75, -1.28] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.2, 1.88, -1], pair: true },
    ],
  },
  duck: {
    motion: 'bob', h: 1.5, parts: [
      { g: ['circle', 1.4], m: 'water', o: 0.8, r: [UP, 0, 0], ground: true, when: 'thaw' },
      { g: ['circle', 1.4], m: 'ice', o: 0.95, r: [UP, 0, 0], ground: true, when: 'snow' },
      { g: ['sphere', 0.74], m: 'main', s: [0.88, 0.6, 1.25], p: [0, 0.4, 0.1] },
      { g: ['sphere', 0.52], m: 'light', s: [0.98, 0.88, 0.84], p: [0, 0.46, -0.5] },
      { g: ['sphere', 0.5], m: 'dark', s: [0.24, 0.58, 1.1], r: [0.14, 0, 0], p: [0.55, 0.58, 0.2], pair: true },
      { g: ['sphere', 0.2, 8, 6], m: 'bar', s: [0.4, 0.5, 1.1], r: [0.14, 0, 0], p: [0.63, 0.56, 0.42], pair: true },
      { g: ['cone', 0.32, 0.6, 6], m: 'dark', r: [2.05, 0, 0], p: [0, 0.6, 0.98] },
      { g: ['cylinder', 0.24, 0.32, 0.42], m: 'head', p: [0, 0.9, -0.62] },
      { g: ['cylinder', 0.29, 0.31, 0.07, 10], m: 'cheek', p: [0, 0.78, -0.62] },
      { g: ['sphere', 0.35], m: 'head', s: [0.92, 0.95, 1.12], p: [0, 1.24, -0.7] },
      { g: ['sphere', 0.19, 10, 6], m: 'beak', s: [0.95, 0.36, 1.45], p: [0, 1.15, -1.18] },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.27, 1.32, -0.9], pair: true },
    ],
  },
  heron: {
    motion: 'idle', h: 3.2, parts: [
      { g: ['sphere', 0.46], m: 'main', s: [0.74, 0.72, 1.4], r: [0.35, 0, 0], p: [0, 1.62, 0.12] },
      { g: ['sphere', 0.36], m: 'light', s: [0.72, 0.8, 1.2], r: [0.35, 0, 0], p: [0, 1.6, -0.18] },
      { g: ['sphere', 0.46], m: 'dark', s: [0.18, 0.6, 1.35], r: [0.35, 0, 0], p: [0.31, 1.62, 0.22], pair: true },
      { g: ['box', 0.26, 0.07, 0.5], m: 'dark', r: [0.4, 0, 0], p: [0, 1.32, 0.86] },
      { g: ['cylinder', 0.11, 0.16, 0.6], m: 'head', r: [-0.85, 0, 0], p: [0, 1.98, -0.52] },
      { g: ['cylinder', 0.1, 0.11, 0.56], m: 'head', r: [0.45, 0, 0], p: [0, 2.36, -0.62] },
      { g: ['sphere', 0.12, 8, 6], m: 'head', p: [0, 2.14, -0.74] },
      { g: ['sphere', 0.17, 10, 7], m: 'head', s: [0.9, 0.9, 1.45], p: [0, 2.68, -0.62] },
      rod([0.07, 2.76, -0.72], [0.05, 2.68, -0.02], 0.045, 'crest', { pair: true }),
      { g: ['cone', 0.075, 0.72, 6], m: 'beak', r: [-1.62, 0, 0], p: [0, 2.65, -1.16] },
      { g: ['sphere', 0.04, 8, 6], m: 'eye', p: [0.13, 2.73, -0.78], pair: true },
      ...birdLegs(0.13, 1.4, 0.1, 0.035, 0.38),
      { g: ['sphere', 0.06, 8, 6], m: 'leg', p: [0.13, 0.72, 0.1], pair: true },
    ],
  },
  wader: wader(
    { g: ['cylinder', 0.055, 0.075, 0.42, 6], m: 'beak', r: [-1.62, 0, 0], p: [0, 1.6, -0.94] },
    { g: ['cone', 0.055, 0.42, 6], m: 'beak', r: [-1.86, 0, 0], p: [0, 1.53, -1.33] },
  ),
  rail: wader( // a swamphen, a coot: a stout beak with a shield on its forehead
    { g: ['cone', 0.13, 0.42, 6], m: 'beak', s: [0.75, 1, 1.1], r: [-1.75, 0, 0], p: [0, 1.58, -0.92] },
    { g: ['sphere', 0.13, 8, 6], m: 'beak', s: [0.8, 1.1, 0.6], r: [0.45, 0, 0], p: [0, 1.76, -0.74] },
    { g: ['box', 0.16, 0.24, 0.06], m: 'white', r: [-0.5, 0, 0], p: [0, 0.86, 0.72] },
  ),
  gull: {
    motion: 'idle', h: 1.9, parts: [
      { g: ['sphere', 0.55], m: 'white', s: [0.84, 0.8, 1.3], r: [0.14, 0, 0], p: [0, 0.98, -0.02] },
      { g: ['sphere', 0.5], m: 'main', s: [0.8, 0.55, 1.35], r: [0.14, 0, 0], p: [0, 1.18, 0.16] },
      { g: ['sphere', 0.5], m: 'main', s: [0.2, 0.55, 1.3], r: [0.2, 0, 0], p: [0.44, 1.04, 0.16], pair: true },
      rod([0.34, 1.02, 0.6], [0.1, 0.9, 1.36], 0.08, 'ink', { pair: true }),
      { g: ['box', 0.34, 0.07, 0.5], m: 'white', r: [0.2, 0, 0], p: [0, 0.88, 0.86] },
      { g: ['cylinder', 0.26, 0.38, 0.4], m: 'white', r: [-0.25, 0, 0], p: [0, 1.36, -0.48] },
      { g: ['sphere', 0.34], m: 'head', s: [0.92, 0.94, 1.1], p: [0, 1.62, -0.56] },
      { g: ['cylinder', 0.075, 0.1, 0.34, 6], m: 'beak', s: [0.8, 1, 1.1], r: [-1.6, 0, 0], p: [0, 1.56, -1.04] },
      { g: ['cone', 0.075, 0.18, 6], m: 'beak', s: [0.8, 1, 1], r: [-2.25, 0, 0], p: [0, 1.52, -1.24] },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.24, 1.7, -0.78], pair: true },
      ...birdLegs(0.17, 0.6, 0.02, 0.045, 0.36),
    ],
  },
  penguin: {
    motion: 'hop', h: 1.9, parts: [
      { g: ['sphere', 0.55], m: 'main', s: [0.86, 1.28, 0.84], p: [0, 0.82, 0.04] },
      { g: ['sphere', 0.5], m: 'light', s: [0.78, 1.24, 0.72], p: [0, 0.78, -0.13] },
      { g: ['sphere', 0.37], m: 'head', s: [0.95, 0.94, 1], p: [0, 1.58, -0.04] },
      { g: ['sphere', 0.21, 10, 7], m: 'light', s: [1.25, 0.8, 0.8], p: [0, 1.42, -0.24] },
      { g: ['cone', 0.09, 0.3, 6], m: 'beak', r: [-1.7, 0, 0], p: [0, 1.55, -0.5] },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.23, 1.66, -0.31], pair: true },
      { g: ['sphere', 0.42], m: 'dark', s: [0.16, 1.1, 0.5], r: [0.1, 0, -0.28], p: [0.52, 0.86, 0.06], pair: true },
      { g: ['cone', 0.18, 0.34, 5], m: 'dark', s: [1, 1, 0.6], r: [2.3, 0, 0], p: [0, 0.2, 0.46] },
      { g: ['cylinder', 0.09, 0.09, 0.2, 6], m: 'leg', p: [0.2, 0.17, -0.08], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'leg', s: [0.85, 0.42, 1.5], p: [0.2, 0.06, -0.2], pair: true },
    ],
  },
  owl: {
    motion: 'idle', h: 2.7, parts: [
      perch(0.42, 0.62),
      { g: ['sphere', 0.58], m: 'main', s: [0.95, 1.18, 0.86], p: [0, 1.24, 0.04] },
      { g: ['sphere', 0.5], m: 'light', s: [0.86, 1.1, 0.66], p: [0, 1.18, -0.21] },
      ...[[0.12, 1.42], [0.2, 1.2], [0.1, 1.02]].map(([x, y]) => ({ g: ['sphere', 0.06, 6, 4], m: 'dark', s: [0.7, 1.4, 0.6], p: [x, y, round(-0.53 + Math.abs(y - 1.2) * 0.12 + x * 0.12)], pair: true })),
      { g: ['sphere', 0.52], m: 'dark', s: [0.24, 1.02, 0.84], r: [0.12, 0, 0], p: [0.5, 1.2, 0.1], pair: true },
      { g: ['box', 0.4, 0.6, 0.08], m: 'dark', r: [-0.35, 0, 0], p: [0, 0.6, 0.52] },
      { g: ['sphere', 0.11, 8, 6], m: 'leg', s: [1.1, 0.7, 1.5], p: [0.18, 0.66, -0.24], pair: true },
      { g: ['sphere', 0.52], m: 'head', s: [1.06, 0.9, 0.9], p: [0, 0.04, 0], a: 'head', at: [0, 2.05, -0.04] },
      { g: ['sphere', 0.3, 12, 8], m: 'cheek', s: [0.94, 1.08, 0.5], r: [0, -0.32, 0], p: [0.21, 0.02, -0.34], pair: true, a: 'head', at: [0, 2.05, -0.04] },
      { g: ['sphere', 0.12, 10, 7], m: 'eye', s: [1, 1, 0.6], p: [0.21, 0.08, -0.48], pair: true, a: 'head', at: [0, 2.05, -0.04] },
      { g: ['sphere', 0.032, 6, 4], m: 'white', p: [0.18, 0.14, -0.55], pair: true, a: 'head', at: [0, 2.05, -0.04] },
      { g: ['cone', 0.075, 0.24, 5], m: 'beak', r: [-2.75, 0, 0], p: [0, -0.06, -0.52], a: 'head', at: [0, 2.05, -0.04] },
    ],
  },
  raptor: {
    motion: 'idle', h: 2.9, parts: [
      { g: ['cylinder', 0.45, 0.55, 0.9], m: 'wood', p: [0, 0.45, 0], ground: true },
      { g: ['sphere', 0.6], m: 'main', s: [0.95, 1.2, 0.9], p: [0, 1.55, 0] },
      { g: ['sphere', 0.5], m: 'light', s: [0.84, 1.08, 0.66], p: [0, 1.52, -0.26] },
      { g: ['sphere', 0.5], m: 'dark', s: [0.2, 1.05, 0.8], r: [0.18, 0, 0], p: [0.53, 1.5, 0.12], pair: true },
      { g: ['box', 0.42, 0.9, 0.08], m: 'dark', r: [-0.35, 0, 0], p: [0, 0.82, 0.6] },
      { g: ['sphere', 0.13, 8, 6], m: 'leg', s: [1, 0.7, 1.4], p: [0.2, 0.94, -0.2], pair: true },
      { g: ['sphere', 0.42], m: 'head', s: [0.96, 0.94, 1.02], a: 'head', at: [0, 2.35, -0.15] },
      { g: ['cone', 0.13, 0.34, 6], m: 'beak', s: [0.8, 1, 1.1], r: [-1.75, 0, 0], p: [0, -0.06, -0.5], a: 'head', at: [0, 2.35, -0.15] },
      { g: ['cone', 0.075, 0.2, 5], m: 'beak', s: [0.8, 1, 1], r: [-2.9, 0, 0], p: [0, -0.16, -0.62], a: 'head', at: [0, 2.35, -0.15] },
      { g: ['sphere', 0.08, 8, 6], m: 'eye', p: [0.2, 0.07, -0.34], pair: true, a: 'head', at: [0, 2.35, -0.15] },
      { g: ['box', 0.22, 0.06, 0.2], m: 'head', r: [0.25, 0.5, -0.3], p: [0.2, 0.17, -0.34], pair: true, a: 'head', at: [0, 2.35, -0.15] },
    ],
  },
  rodent: {
    motion: 'idle', h: 1.3, parts: [
      { g: ['sphere', 0.6], m: 'main', s: [0.86, 0.8, 1.32], p: [0, 0.68, 0.16] },
      { g: ['sphere', 0.46], m: 'light', s: [0.84, 0.7, 1.25], p: [0, 0.5, 0.06] },
      { g: ['sphere', 0.3, 10, 7], m: 'main', s: [0.66, 0.95, 1.1], p: [0.36, 0.5, 0.5], pair: true },
      { g: ['cylinder', 0.14, 0.11, 0.42, 7], m: 'main', p: [0.27, 0.26, -0.32], pair: true },
      { g: ['cylinder', 0.15, 0.12, 0.34, 7], m: 'main', p: [0.36, 0.2, 0.52], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [0.95, 0.5, 1.4], p: [0.27, 0.06, -0.38], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [0.95, 0.5, 1.5], p: [0.36, 0.06, 0.44], pair: true },
      { g: ['sphere', 0.38], m: 'head', s: [0.86, 0.88, 1.12], p: [0, 1, -0.66] },
      { g: ['sphere', 0.26, 10, 7], m: 'head', s: [0.98, 0.9, 1.1], p: [0, 0.89, -0.95] },
      { g: ['sphere', 0.07, 8, 6], m: 'eye', s: [1.3, 0.8, 0.8], p: [0, 0.99, -1.22] },
      { g: ['box', 0.1, 0.1, 0.04], m: 'white', p: [0, 0.77, -1.19] },
      { g: ['sphere', 0.1, 8, 6], m: 'dark', s: [0.6, 1, 0.8], p: [0.26, 1.28, -0.52], pair: true },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.25, 1.1, -0.93], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [0.8, 0.8, 1.4], p: [0, 0.03, 0.06], a: 'tail', at: [0, 0.64, 0.9] },
    ],
  },
  squirrel: {
    motion: 'hop', h: 2.2, parts: [
      { g: ['sphere', 0.5], m: 'main', s: [0.78, 1.05, 0.86], p: [0, 0.64, 0.02] },
      { g: ['sphere', 0.3], m: 'main', s: [0.62, 1, 1.15], p: [0.27, 0.36, 0.06], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'main', s: [0.8, 0.5, 1.7], p: [0.25, 0.07, -0.24], pair: true },
      { g: ['sphere', 0.38], m: 'light', s: [0.72, 1, 0.5], p: [0, 0.62, -0.27] },
      { g: ['sphere', 0.37], m: 'main', s: [0.95, 0.92, 1.06], p: [0, 1.34, -0.16] },
      { g: ['sphere', 0.18, 10, 7], m: 'light', s: [1.15, 0.75, 0.9], p: [0, 1.21, -0.42] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0, 1.28, -0.58] },
      { g: ['cone', 0.11, 0.32, 5], m: 'main', r: [0, 0, -0.16], p: [0.19, 1.71, -0.1], pair: true },
      { g: ['cone', 0.05, 0.22, 4], m: 'dark', r: [0, 0, -0.16], p: [0.215, 1.87, -0.1], pair: true },
      { g: ['sphere', 0.075, 8, 6], m: 'eye', p: [0.24, 1.4, -0.43], pair: true },
      rod([0.27, 0.94, -0.16], [0.07, 0.88, -0.53], 0.065, 'main', { pair: true }),
      { g: ['sphere', 0.12, 8, 6], m: 'nut', p: [0, 0.93, -0.55] },
      { g: ['sphere', 0.3, 10, 7], m: 'main', s: [0.72, 0.85, 1.15], p: [0, 0.02, 0.2], a: 'tail', at: [0, 0.3, 0.36] },
      { g: ['sphere', 0.37], m: 'main', s: [0.72, 1.55, 0.78], p: [0, 0.6, 0.38], a: 'tail', at: [0, 0.3, 0.36] },
      { g: ['sphere', 0.32], m: 'main', s: [0.72, 0.85, 1.05], r: [0.35, 0, 0], p: [0, 1.2, 0.5], a: 'tail', at: [0, 0.3, 0.36] },
      { g: ['sphere', 0.16, 8, 6], m: 'dark', s: [0.8, 0.8, 1.2], r: [0.5, 0, 0], p: [0, 1.17, 0.8], a: 'tail', at: [0, 0.3, 0.36] },
    ],
  },
  rabbit: {
    motion: 'hop', h: 2.3, parts: [
      { g: ['sphere', 0.56], m: 'main', s: [0.86, 0.92, 1.12], p: [0, 0.62, 0.2] },
      { g: ['sphere', 0.4], m: 'main', s: [0.86, 1.05, 0.9], p: [0, 0.72, -0.26] },
      { g: ['sphere', 0.36], m: 'light', s: [0.76, 1.05, 0.7], p: [0, 0.62, -0.38] },
      { g: ['sphere', 0.34, 10, 7], m: 'main', s: [0.62, 1, 1.1], p: [0.34, 0.42, 0.3], pair: true },
      { g: ['sphere', 0.15, 8, 6], m: 'light', s: [0.8, 0.5, 2.1], p: [0.34, 0.08, 0.02], pair: true },
      { g: ['cylinder', 0.09, 0.08, 0.42, 6], m: 'main', p: [0.16, 0.24, -0.46], pair: true },
      { g: ['sphere', 0.1, 8, 6], m: 'light', s: [0.9, 0.55, 1.4], p: [0.16, 0.05, -0.52], pair: true },
      { g: ['sphere', 0.36], m: 'main', s: [0.88, 0.92, 1.08], p: [0, 1.22, -0.56] },
      { g: ['sphere', 0.18, 10, 7], m: 'light', s: [1.2, 0.78, 0.9], p: [0, 1.1, -0.82] },
      { g: ['sphere', 0.055, 8, 6], m: 'pink', s: [1.3, 0.8, 0.8], p: [0, 1.17, -0.97] },
      { g: ['sphere', 0.07, 8, 6], m: 'eye', p: [0.25, 1.3, -0.76], pair: true },
      { g: ['sphere', 0.15, 8, 7], m: 'main', s: [0.82, 3.1, 0.5], r: [0.16, 0, -0.16], p: [0.17, 1.84, -0.42], pair: true },
      { g: ['sphere', 0.1, 8, 6], m: 'pink', s: [0.8, 3.4, 0.4], r: [0.16, 0, -0.16], p: [0.17, 1.82, -0.48], pair: true },
      { g: ['sphere', 0.1, 6, 5], m: 'dark', s: [0.9, 1.1, 0.75], r: [0.16, 0, -0.16], p: [0.24, 2.24, -0.35], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'white', p: [0, 0.7, 0.86] },
    ],
  },
  deer: {
    motion: 'idle', h: 3.2, parts: [
      { g: ['sphere', 0.7], m: 'main', s: [0.66, 0.7, 1.35], p: [0, 1.58, 0.15] },
      { g: ['sphere', 0.5], m: 'main', s: [0.8, 1.02, 0.9], p: [0, 1.62, -0.55] },
      { g: ['sphere', 0.5], m: 'light', s: [0.68, 0.62, 1.5], p: [0, 1.36, 0.12] },
      { g: ['sphere', 0.42, 10, 7], m: 'main', s: [0.6, 1.12, 1], p: [0.22, 1.5, 0.74], pair: true },
      { g: ['cylinder', 0.12, 0.07, 0.78, 6], m: 'main', p: [0.24, 1.06, -0.55], pair: true },
      { g: ['cylinder', 0.13, 0.07, 0.72, 6], m: 'main', p: [0.27, 1.03, 0.84], pair: true },
      { g: ['cylinder', 0.058, 0.05, 0.7, 6], m: 'dark', p: [0.24, 0.42, -0.55], pair: true },
      { g: ['cylinder', 0.058, 0.05, 0.7, 6], m: 'dark', p: [0.27, 0.42, 0.84], pair: true },
      { g: ['cylinder', 0.055, 0.08, 0.13, 6], m: 'ink', p: [0.24, 0.065, -0.57], pair: true },
      { g: ['cylinder', 0.055, 0.08, 0.13, 6], m: 'ink', p: [0.27, 0.065, 0.82], pair: true },
      { g: ['sphere', 0.27, 10, 7], m: 'white', s: [1, 1.05, 0.5], p: [0, 1.7, 1.02] },
      { g: ['sphere', 0.1, 8, 6], m: 'main', s: [0.8, 1.6, 0.7], p: [0, -0.1, 0.05], a: 'tail', at: [0, 1.86, 1.08] },
      { g: ['cylinder', 0.17, 0.3, 0.95], m: 'main', r: [-0.4, 0, 0], p: [0, 0.32, -0.12], a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['sphere', 0.29], m: 'main', s: [0.8, 0.86, 1.05], p: [0, 0.83, -0.37], a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['cylinder', 0.11, 0.2, 0.48, 7], m: 'main', r: [-1.8, 0, 0], p: [0, 0.75, -0.7], a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['sphere', 0.11, 8, 6], m: 'white', s: [1, 0.6, 1.3], p: [0, 0.62, -0.82], a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['sphere', 0.085, 8, 6], m: 'ink', s: [1.2, 0.9, 0.8], p: [0, 0.72, -0.94], a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['sphere', 0.14, 8, 6], m: 'main', s: [0.62, 1.8, 0.45], r: [0, 0, -0.95], p: [0.36, 1, -0.3], pair: true, a: 'graze', at: [0, 1.85, -0.75] },
      { g: ['sphere', 0.1, 6, 5], m: 'light', s: [0.5, 1.8, 0.4], r: [0, 0, -0.95], p: [0.36, 0.99, -0.35], pair: true, a: 'graze', at: [0, 1.85, -0.75] },
      ...[[[0.1, 1.02, -0.34], [0.21, 1.6, -0.28]], [[0.17, 1.36, -0.31], [0.2, 1.6, -0.54]], [[0.19, 1.48, -0.29], [0.27, 1.72, -0.1]]].map(([from, to]) => (
        rod(from, to, 0.035, 'wood', { pair: true, a: 'graze', at: [0, 1.85, -0.75] }))),
      { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0.2, 0.9, -0.54], pair: true, a: 'graze', at: [0, 1.85, -0.75] },
    ],
  },
  fox: {
    motion: 'idle', h: 1.6, parts: [
      { g: ['sphere', 0.55], m: 'main', s: [0.8, 0.75, 1.4], p: [0, 0.77, 0.1] },
      { g: ['sphere', 0.36], m: 'white', s: [0.8, 0.98, 0.6], p: [0, 0.83, -0.5] },
      { g: ['cylinder', 0.1, 0.075, 0.34, 6], m: 'main', p: [0.24, 0.44, -0.42], pair: true },
      { g: ['cylinder', 0.1, 0.075, 0.34, 6], m: 'main', p: [0.24, 0.44, 0.6], pair: true },
      { g: ['cylinder', 0.078, 0.07, 0.3, 6], m: 'ink', p: [0.24, 0.15, -0.42], pair: true },
      { g: ['cylinder', 0.078, 0.07, 0.3, 6], m: 'ink', p: [0.24, 0.15, 0.6], pair: true },
      { g: ['sphere', 0.39], m: 'main', s: [1.06, 0.92, 0.98], p: [0, 1.1, -0.74] },
      { g: ['sphere', 0.21, 10, 7], m: 'white', s: [1, 0.72, 0.8], p: [0.2, 0.97, -0.9], pair: true },
      { g: ['cone', 0.17, 0.5], m: 'white', r: [-1.5, 0, 0], p: [0, 0.94, -1.14] },
      { g: ['cone', 0.15, 0.5], m: 'main', r: [-1.42, 0, 0], p: [0, 1.03, -1.12] },
      { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0, 0.98, -1.38] },
      { g: ['cone', 0.16, 0.38, 4], m: 'main', r: [0, 0, -0.12], p: [0.22, 1.5, -0.66], pair: true },
      { g: ['cone', 0.09, 0.2, 4], m: 'ink', r: [0, 0, -0.12], p: [0.231, 1.6, -0.66], pair: true },
      { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0.16, 1.16, -1.05], pair: true },
      { g: ['sphere', 0.28], m: 'main', s: [0.85, 0.85, 2.1], r: [0.12, 0, 0], p: [0, -0.07, 0.58], a: 'tail', at: [0, 0.86, 0.72] },
      { g: ['sphere', 0.2, 10, 6], m: 'white', s: [0.9, 0.9, 1.35], r: [0.12, 0, 0], p: [0, -0.13, 1.06], a: 'tail', at: [0, 0.86, 0.72] },
    ],
  },
  wolf: {
    motion: 'idle', h: 2.4, parts: [
      { g: ['sphere', 0.6], m: 'main', s: [0.72, 0.76, 1.5], p: [0, 1.22, 0.2] },
      { g: ['sphere', 0.54], m: 'main', s: [0.86, 1, 0.9], p: [0, 1.28, -0.42] },
      { g: ['sphere', 0.61], m: 'dark', s: [0.58, 0.77, 1.42], p: [0, 1.26, 0.2] },
      { g: ['sphere', 0.44], m: 'light', s: [0.8, 0.95, 0.75], p: [0, 1.12, -0.6] },
      { g: ['cylinder', 0.09, 0.075, 0.95, 6], m: 'main', p: [0.24, 0.47, -0.45], pair: true },
      { g: ['cylinder', 0.09, 0.075, 0.95, 6], m: 'main', p: [0.24, 0.47, 0.82], pair: true },
      { g: ['sphere', 0.1, 8, 6], m: 'light', s: [1, 0.6, 1.4], p: [0.24, 0.06, -0.5], pair: true },
      { g: ['sphere', 0.1, 8, 6], m: 'light', s: [1, 0.6, 1.4], p: [0.24, 0.06, 0.77], pair: true },
      { g: ['cylinder', 0.29, 0.42, 0.6], m: 'main', r: [-0.75, 0, 0], p: [0, 1.62, -0.72] },
      { g: ['sphere', 0.36], m: 'main', s: [0.98, 0.9, 1], p: [0, 1.95, -1] },
      { g: ['sphere', 0.24], m: 'light', s: [1.35, 0.8, 0.9], p: [0, 1.83, -1.12] },
      { g: ['cylinder', 0.11, 0.17, 0.46, 7], m: 'light', r: [-1.5, 0, 0], p: [0, 1.85, -1.42] },
      { g: ['sphere', 0.075, 8, 6], m: 'eye', p: [0, 1.91, -1.65] },
      { g: ['cone', 0.14, 0.4, 4], m: 'dark', p: [0.2, 2.33, -0.92], pair: true },
      { g: ['sphere', 0.065, 8, 6], m: 'eye', p: [0.16, 2.03, -1.29], pair: true },
      { g: ['sphere', 0.24], m: 'main', s: [0.85, 0.85, 2.1], r: [0.95, 0, 0], p: [0, -0.32, 0.28], a: 'tail', at: [0, 1.4, 1] },
      { g: ['sphere', 0.17, 10, 6], m: 'dark', s: [0.9, 0.9, 1.5], r: [0.95, 0, 0], p: [0, -0.68, 0.53], a: 'tail', at: [0, 1.4, 1] },
    ],
  },
  cat: {
    motion: 'idle', h: 1.7, parts: [
      { g: ['sphere', 0.5], m: 'main', s: [0.74, 0.76, 1.6], p: [0, 0.94, 0.1] },
      { g: ['sphere', 0.4], m: 'light', s: [0.7, 0.62, 1.5], p: [0, 0.76, 0.02] },
      ...stripes(0.5, [0.74, 0.76, 1.6], [0, 0.94, 0.1], [-0.32, -0.08, 0.16, 0.4, 0.6], 'dark'),
      { g: ['sphere', 0.21, 10, 7], m: 'main', s: [0.72, 1.3, 1], p: [0.21, 0.76, -0.46], pair: true },
      { g: ['sphere', 0.24, 10, 7], m: 'main', s: [0.66, 1.25, 1.1], p: [0.21, 0.79, 0.6], pair: true },
      { g: ['cylinder', 0.09, 0.08, 0.72, 6], m: 'main', p: [0.22, 0.37, -0.46], pair: true },
      { g: ['cylinder', 0.1, 0.08, 0.72, 6], m: 'main', p: [0.22, 0.37, 0.66], pair: true },
      { g: ['sphere', 0.11, 8, 6], m: 'light', s: [1, 0.6, 1.35], p: [0.22, 0.06, -0.51], pair: true },
      { g: ['sphere', 0.11, 8, 6], m: 'light', s: [1, 0.6, 1.35], p: [0.22, 0.06, 0.61], pair: true },
      { g: ['sphere', 0.39], m: 'main', s: [1.06, 0.95, 0.95], p: [0, 1.34, -0.8] },
      { g: ['sphere', 0.19], m: 'light', s: [1.4, 0.85, 0.8], p: [0, 1.2, -1.09] },
      { g: ['sphere', 0.055, 8, 6], m: 'pink', s: [1.3, 0.8, 0.8], p: [0, 1.28, -1.24] },
      { g: ['cone', 0.16, 0.3, 4], m: 'main', r: [0, 0, -0.22], p: [0.24, 1.72, -0.72], pair: true },
      { g: ['cone', 0.09, 0.2, 4], m: 'dark', r: [0, 0, -0.22], p: [0.235, 1.7, -0.79], pair: true },
      { g: ['box', 0.06, 0.05, 0.26], m: 'dark', r: [0.5, 0, 0], p: [0, 1.67, -0.98] },
      { g: ['box', 0.05, 0.05, 0.22], m: 'dark', r: [0.5, 0, 0], p: [0.13, 1.65, -0.97], pair: true },
      { g: ['sphere', 0.085, 8, 6], m: 'yellow', p: [0.17, 1.42, -1.1], pair: true },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', s: [0.8, 1.3, 1], p: [0.18, 1.42, -1.15], pair: true },
      { g: ['cylinder', 0.09, 0.1, 1.05, 7], m: 'main', r: [1.05, 0, 0], p: [0, 0.26, 0.45], a: 'tail', at: [0, 1.02, 0.82] },
      { g: ['cylinder', 0.115, 0.12, 0.1, 7], m: 'dark', r: [1.05, 0, 0], p: [0, 0.27, 0.48], a: 'tail', at: [0, 1.02, 0.82] },
      { g: ['cylinder', 0.115, 0.12, 0.1, 7], m: 'dark', r: [1.05, 0, 0], p: [0, 0.39, 0.68], a: 'tail', at: [0, 1.02, 0.82] },
      { g: ['sphere', 0.13, 8, 6], m: 'dark', p: [0, 0.52, 0.9], a: 'tail', at: [0, 1.02, 0.82] },
    ],
  },
  tiger: {
    motion: 'idle', h: 2.1, parts: [
      { g: ['sphere', 0.58], m: 'main', s: [0.74, 0.8, 1.62], p: [0, 1.04, 0.16] },
      { g: ['sphere', 0.46], m: 'white', s: [0.72, 0.66, 1.6], p: [0, 0.84, 0.1] },
      ...stripes(0.58, [0.74, 0.8, 1.62], [0, 1.04, 0.16], [-0.3, -0.04, 0.22, 0.48, 0.7], 'ink', 0.08),
      { g: ['sphere', 0.29, 10, 7], m: 'main', s: [0.7, 1.3, 1], p: [0.25, 0.86, -0.46], pair: true },
      { g: ['sphere', 0.33, 10, 7], m: 'main', s: [0.66, 1.25, 1.05], p: [0.25, 0.9, 0.78], pair: true },
      { g: ['cylinder', 0.135, 0.12, 0.78, 7], m: 'main', p: [0.26, 0.42, -0.5], pair: true },
      { g: ['cylinder', 0.145, 0.12, 0.78, 7], m: 'main', p: [0.26, 0.42, 0.86], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'white', s: [1, 0.6, 1.3], p: [0.26, 0.08, -0.57], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'white', s: [1, 0.6, 1.3], p: [0.26, 0.08, 0.79], pair: true },
      { g: ['sphere', 0.44], m: 'main', s: [1, 0.9, 0.92], p: [0, 1.44, -0.94] },
      { g: ['sphere', 0.25, 10, 7], m: 'white', s: [0.7, 0.95, 0.75], p: [0.29, 1.32, -1.02], pair: true },
      { g: ['sphere', 0.2, 10, 7], m: 'white', s: [1.35, 0.8, 0.95], p: [0, 1.27, -1.28] },
      { g: ['sphere', 0.075, 8, 6], m: 'pink', s: [1.3, 0.75, 0.8], p: [0, 1.38, -1.45] },
      { g: ['sphere', 0.14, 8, 6], m: 'main', s: [1, 1, 0.55], p: [0.32, 1.78, -0.82], pair: true },
      { g: ['sphere', 0.09, 8, 6], m: 'ink', s: [1, 1, 0.5], p: [0.32, 1.79, -0.88], pair: true },
      { g: ['box', 0.3, 0.05, 0.06], m: 'ink', r: [0.6, 0, 0], p: [0, 1.75, -1.2] },
      { g: ['box', 0.2, 0.05, 0.06], m: 'ink', r: [0.5, 0, 0], p: [0, 1.67, -1.28] },
      { g: ['box', 0.05, 0.04, 0.22], m: 'ink', p: [0.42, 1.52, -1.02], r: [0, 0.35, 0], pair: true },
      { g: ['box', 0.05, 0.04, 0.2], m: 'ink', p: [0.45, 1.38, -0.96], r: [0, 0.35, 0], pair: true },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.18, 1.52, -1.3], pair: true },
      { g: ['cylinder', 0.1, 0.12, 1.2, 7], m: 'main', r: [1.25, 0, 0], p: [0, 0.18, 0.56], a: 'tail', at: [0, 1.1, 1] },
      ...[0.35, 0.62, 0.89].map((d) => ({ g: ['cylinder', 0.125, 0.13, 0.1, 7], m: 'ink', r: [1.25, 0, 0], p: [0, round(d * 0.33), round(d)], a: 'tail', at: [0, 1.1, 1] })),
      { g: ['sphere', 0.13, 8, 6], m: 'ink', p: [0, 0.38, 1.16], a: 'tail', at: [0, 1.1, 1] },
    ],
  },
  ape: {
    motion: 'idle', h: 2.3, parts: [
      { g: ['sphere', 0.6], m: 'main', s: [0.94, 1.1, 0.82], p: [0, 0.82, 0.12] },
      { g: ['sphere', 0.46], m: 'dark', s: [0.84, 1, 0.6], p: [0, 0.76, -0.2] },
      { g: ['sphere', 0.27, 10, 7], m: 'main', s: [0.82, 0.82, 1.6], r: [0.35, -0.25, 0], p: [0.36, 0.34, -0.3], pair: true },
      { g: ['sphere', 0.16, 8, 6], m: 'skin', s: [0.8, 0.5, 1.5], p: [0.42, 0.09, -0.74], pair: true },
      { g: ['sphere', 0.25, 10, 7], m: 'main', p: [0.46, 1.22, 0.02], pair: true },
      { g: ['cylinder', 0.13, 0.12, 0.72, 7], m: 'main', r: toward(-0.18, 0.6, 0.12), p: [0.62, 0.92, -0.04], pair: true },
      { g: ['cylinder', 0.12, 0.1, 0.6, 7], m: 'main', r: toward(0.12, 0.44, 0.34), p: [0.64, 0.44, -0.28], pair: true },
      { g: ['sphere', 0.13, 8, 6], m: 'skin', s: [0.9, 0.8, 1.2], p: [0.56, 0.16, -0.5], pair: true },
      { g: ['sphere', 0.43], m: 'main', s: [0.96, 1, 0.94], p: [0, 0.06, 0], a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.32], m: 'cheek', s: [0.96, 0.92, 0.5], p: [0, 0.02, -0.27], a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.22, 10, 7], m: 'cheek', s: [1.12, 0.78, 0.86], p: [0, -0.14, -0.38], a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.3, 10, 6], m: 'main', s: [0.95, 0.22, 0.5], p: [0, 0.19, -0.29], a: 'head', at: [0, 1.68, -0.06] },
      { g: ['box', 0.2, 0.025, 0.03], m: 'ink', p: [0, -0.2, -0.56], a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.03, 6, 4], m: 'ink', p: [0.045, -0.06, -0.56], pair: true, a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.13, 0.08, -0.41], pair: true, a: 'head', at: [0, 1.68, -0.06] },
      { g: ['sphere', 0.17, 8, 6], m: 'cheek', s: [0.4, 1, 0.9], p: [0.42, 0.05, -0.02], pair: true, a: 'head', at: [0, 1.68, -0.06] },
    ],
  },
  kangaroo: {
    motion: 'hop', h: 3, parts: [
      { g: ['sphere', 0.58], m: 'main', s: [0.82, 1.1, 0.98], r: [0.3, 0, 0], p: [0, 1.12, 0.22] },
      { g: ['sphere', 0.4], m: 'main', s: [0.84, 1.3, 0.86], r: [0.22, 0, 0], p: [0, 1.76, -0.12] },
      { g: ['sphere', 0.44], m: 'light', s: [0.76, 1.42, 0.6], r: [0.25, 0, 0], p: [0, 1.34, -0.22] },
      { g: ['sphere', 0.44], m: 'main', s: [0.52, 1.05, 1.08], p: [0.38, 0.86, 0.26], pair: true },
      { g: ['cylinder', 0.12, 0.09, 0.62, 6], m: 'main', r: toward(0, 0.5, 0.34), p: [0.42, 0.36, 0.3], pair: true },
      { g: ['sphere', 0.13, 8, 6], m: 'dark', s: [0.8, 0.5, 3.2], p: [0.42, 0.07, -0.12], pair: true },
      { g: ['cylinder', 0.09, 0.07, 0.5, 6], m: 'main', r: toward(0.06, 0.4, 0.3), p: [0.26, 1.6, -0.5], pair: true },
      { g: ['sphere', 0.08, 8, 6], m: 'dark', p: [0.23, 1.4, -0.66], pair: true },
      { g: ['cylinder', 0.17, 0.28, 0.5], m: 'main', r: [-0.3, 0, 0], p: [0, 2.2, -0.26] },
      { g: ['sphere', 0.27], m: 'head', s: [0.84, 0.9, 1.32], p: [0, 2.5, -0.44] },
      { g: ['sphere', 0.17, 10, 7], m: 'head', s: [0.9, 0.86, 1.3], p: [0, 2.42, -0.76] },
      { g: ['sphere', 0.07, 8, 6], m: 'ink', s: [1.2, 0.9, 0.8], p: [0, 2.45, -0.97] },
      { g: ['sphere', 0.15, 8, 6], m: 'head', s: [0.62, 1.9, 0.5], r: [0, 0, -0.22], p: [0.19, 2.9, -0.26], pair: true },
      { g: ['sphere', 0.1, 8, 6], m: 'pink', s: [0.6, 1.9, 0.4], r: [0, 0, -0.22], p: [0.19, 2.89, -0.33], pair: true },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.2, 2.56, -0.66], pair: true },
      { g: ['cylinder', 0.13, 0.24, 0.8, 7], m: 'main', r: toward(0, -0.44, 0.66), p: [0, -0.18, 0.36], a: 'tail', at: [0, 0.78, 0.62] },
      { g: ['cylinder', 0.07, 0.13, 0.85, 7], m: 'dark', r: toward(0, -0.16, 0.8), p: [0, -0.5, 1.02], a: 'tail', at: [0, 0.78, 0.62] },
    ],
  },
  horse: {
    motion: 'idle', h: 3.1, parts: [
      { g: ['sphere', 0.76], m: 'main', s: [0.72, 0.74, 1.42], p: [0, 1.62, 0.12] },
      { g: ['sphere', 0.5], m: 'main', s: [0.92, 1.05, 0.9], p: [0, 1.7, -0.6] },
      { g: ['cylinder', 0.15, 0.1, 0.8, 7], m: 'main', p: [0.32, 1, -0.62], pair: true },
      { g: ['cylinder', 0.17, 0.1, 0.8, 7], m: 'main', p: [0.32, 1, 0.86], pair: true },
      { g: ['cylinder', 0.095, 0.09, 0.58, 7], m: 'dark', p: [0.32, 0.42, -0.62], pair: true },
      { g: ['cylinder', 0.095, 0.09, 0.58, 7], m: 'dark', p: [0.32, 0.42, 0.86], pair: true },
      { g: ['cylinder', 0.11, 0.15, 0.18, 7], m: 'ink', p: [0.32, 0.09, -0.63], pair: true },
      { g: ['cylinder', 0.11, 0.15, 0.18, 7], m: 'ink', p: [0.32, 0.09, 0.85], pair: true },
      { g: ['cylinder', 0.21, 0.38, 1.05], m: 'main', r: [-0.62, 0, 0], p: [0, 0.38, -0.3], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['box', 0.12, 1.05, 0.3], m: 'dark', r: [-0.62, 0, 0], p: [0, 0.54, -0.1], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['sphere', 0.29], m: 'main', s: [0.76, 0.95, 1.2], p: [0, 0.86, -0.66], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['cylinder', 0.15, 0.22, 0.62], m: 'main', r: [-2, 0, 0], p: [0, 0.68, -0.98], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['sphere', 0.18, 10, 7], m: 'dark', s: [0.95, 0.9, 1], p: [0, 0.56, -1.26], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['cone', 0.09, 0.28, 5], m: 'main', p: [0.13, 1.22, -0.56], pair: true, a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['sphere', 0.13, 8, 6], m: 'dark', s: [0.8, 0.8, 1.5], p: [0, 1.12, -0.72], a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.2, 0.92, -0.82], pair: true, a: 'graze', at: [0, 1.95, -0.7] },
      { g: ['sphere', 0.17, 8, 6], m: 'dark', s: [0.9, 3, 0.9], r: [-0.16, 0, 0], p: [0, -0.46, 0.12], a: 'tail', at: [0, 1.92, 1.16] },
    ],
  },
  badger: {
    motion: 'idle', h: 1.3, parts: [
      { g: ['sphere', 0.68], m: 'main', s: [0.98, 0.72, 1.5], p: [0, 0.76, 0.2] },
      { g: ['sphere', 0.5], m: 'ink', s: [0.95, 0.62, 1.7], p: [0, 0.5, 0.1] },
      { g: ['cylinder', 0.14, 0.13, 0.42, 7], m: 'ink', p: [0.36, 0.21, -0.45], pair: true },
      { g: ['cylinder', 0.14, 0.13, 0.42, 7], m: 'ink', p: [0.36, 0.21, 0.8], pair: true },
      { g: ['sphere', 0.4], m: 'white', s: [0.84, 0.8, 1.2], p: [0, 0.8, -0.98] },
      { g: ['cylinder', 0.12, 0.26, 0.42], m: 'white', r: [-1.45, 0, 0], p: [0, 0.7, -1.45] },
      { g: ['sphere', 0.095, 8, 6], m: 'eye', p: [0, 0.74, -1.68] },
      { g: ['sphere', 0.3, 10, 6], m: 'ink', s: [0.36, 0.5, 1.75], r: [0.12, 0.16, 0], p: [0.2, 0.95, -1.08], pair: true },
      { g: ['sphere', 0.055, 8, 6], m: 'white', p: [0.235, 0.97, -1.36], pair: true },
      { g: ['sphere', 0.12, 8, 6], m: 'ink', s: [1, 1, 0.6], p: [0.29, 1.13, -0.76], pair: true },
      { g: ['sphere', 0.07, 8, 6], m: 'white', s: [1, 1, 0.6], p: [0.31, 1.2, -0.78], pair: true },
      { g: ['cone', 0.17, 0.42, 6], m: 'light', r: [1.8, 0, 0], p: [0, -0.04, 0.16], a: 'tail', at: [0, 0.8, 1.12] },
    ],
  },
  raccoon: {
    motion: 'idle', h: 1.6, parts: [
      { g: ['sphere', 0.6], m: 'main', s: [0.86, 0.82, 1.2], p: [0, 0.84, 0.2] },
      { g: ['sphere', 0.44], m: 'light', s: [0.85, 0.7, 1.2], p: [0, 0.68, -0.08] },
      { g: ['sphere', 0.21, 10, 7], m: 'main', s: [0.7, 1.35, 1], p: [0.29, 0.58, -0.28], pair: true },
      { g: ['sphere', 0.28, 10, 7], m: 'main', s: [0.66, 1.15, 1.1], p: [0.33, 0.58, 0.58], pair: true },
      { g: ['cylinder', 0.11, 0.09, 0.5, 6], m: 'dark', p: [0.29, 0.25, -0.3], pair: true },
      { g: ['cylinder', 0.12, 0.09, 0.5, 6], m: 'dark', p: [0.34, 0.25, 0.64], pair: true },
      { g: ['sphere', 0.43], m: 'main', s: [1.1, 0.88, 0.92], p: [0, 1.18, -0.66] },
      { g: ['sphere', 0.2, 10, 6], m: 'white', s: [1.7, 0.45, 0.6], p: [0, 1.35, -0.94] },
      { g: ['sphere', 0.2, 10, 6], m: 'ink', s: [1, 0.68, 0.6], r: [0, 0, -0.3], p: [0.2, 1.21, -0.97], pair: true },
      { g: ['cylinder', 0.09, 0.2, 0.4, 7], m: 'white', r: [-1.45, 0, 0], p: [0, 1.06, -1.12] },
      { g: ['sphere', 0.08, 8, 6], m: 'eye', p: [0, 1.1, -1.34] },
      { g: ['sphere', 0.045, 8, 6], m: 'white', p: [0.2, 1.25, -1.08], pair: true },
      { g: ['sphere', 0.15, 8, 6], m: 'dark', s: [1, 1.1, 0.5], p: [0.32, 1.52, -0.6], pair: true },
      { g: ['sphere', 0.09, 8, 6], m: 'white', s: [1, 1.1, 0.5], p: [0.32, 1.53, -0.66], pair: true },
      ...[0.2, 0.24, 0.25, 0.24, 0.21, 0.15].map((r, i) => ({
        g: ['sphere', r, 9, 6], m: i % 2 ? 'ink' : 'main', s: [0.9, 0.9, 0.8], p: [0, round(0.05 * i), round(0.12 + 0.2 * i)], a: 'tail', at: [0, 0.8, 0.8],
      })),
    ],
  },
  hedgehog: {
    motion: 'idle', h: 1.1, parts: [
      { g: ['sphere', 0.58], m: 'dark', s: [0.95, 0.84, 1.2], p: [0, 0.54, 0.14] },
      ...spines(0.58, [0.95, 0.84, 1.2], [0, 0.54, 0.14]),
      { g: ['sphere', 0.35], m: 'cream', s: [0.95, 0.85, 1], p: [0, 0.44, -0.5] },
      { g: ['cone', 0.2, 0.46, 8], m: 'cream', r: [-1.45, 0, 0], p: [0, 0.4, -0.92] },
      { g: ['sphere', 0.08, 8, 6], m: 'eye', p: [0, 0.43, -1.14] },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.17, 0.54, -0.79], pair: true },
      { g: ['sphere', 0.12, 8, 6], m: 'skin', s: [1, 1, 0.5], p: [0.27, 0.72, -0.5], pair: true },
      { g: ['sphere', 0.11, 8, 6], m: 'skin', s: [0.9, 1.5, 1.25], p: [0.27, 0.15, -0.28], pair: true },
      { g: ['sphere', 0.11, 8, 6], m: 'skin', s: [0.9, 1.5, 1.25], p: [0.27, 0.15, 0.45], pair: true },
    ],
  },
  otter: {
    motion: 'idle', h: 1.4, parts: [
      { g: ['sphere', 0.46], m: 'main', s: [0.88, 0.76, 2.05], p: [0, 0.52, 0.15] },
      { g: ['sphere', 0.43], m: 'main', s: [0.98, 0.88, 1.15], p: [0, 0.52, 0.68] },
      { g: ['cylinder', 0.25, 0.36, 0.72], m: 'main', r: [-0.78, 0, 0], p: [0, 0.78, -0.72] },
      { g: ['sphere', 0.28], m: 'light', s: [0.85, 1.2, 0.7], r: [-0.6, 0, 0], p: [0, 0.75, -0.9] },
      { g: ['sphere', 0.32], m: 'main', s: [1.18, 0.74, 1.12], p: [0, 1.1, -1.02] },
      { g: ['sphere', 0.2], m: 'light', s: [1.45, 0.72, 0.9], p: [0, 1.02, -1.28] },
      { g: ['sphere', 0.08, 8, 6], m: 'eye', s: [1.3, 0.8, 0.8], p: [0, 1.11, -1.45] },
      { g: ['sphere', 0.07, 8, 6], m: 'dark', p: [0.35, 1.18, -0.86], pair: true },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.18, 1.2, -1.28], pair: true },
      { g: ['cylinder', 0.1, 0.09, 0.3, 6], m: 'main', p: [0.29, 0.15, -0.42], pair: true },
      { g: ['cylinder', 0.11, 0.09, 0.3, 6], m: 'main', p: [0.31, 0.15, 0.75], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [1, 0.35, 1.3], p: [0.29, 0.05, -0.49], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [1, 0.35, 1.3], p: [0.31, 0.05, 0.68], pair: true },
      { g: ['cone', 0.25, 1.2], m: 'main', r: [1.68, 0, 0], p: [0, -0.06, 0.5], a: 'tail', at: [0, 0.5, 1.05] },
    ],
  },
  seal: {
    motion: 'idle', h: 1.6, parts: [
      { g: ['sphere', 0.66], m: 'main', s: [0.94, 0.72, 1.9], p: [0, 0.52, 0.25] },
      { g: ['sphere', 0.52], m: 'light', s: [0.9, 0.55, 2], p: [0, 0.33, 0.05] },
      { g: ['cylinder', 0.36, 0.52, 0.8], m: 'main', r: [-0.6, 0, 0], p: [0, 0.82, -0.68] },
      { g: ['sphere', 0.38], m: 'light', s: [0.8, 1.1, 0.7], r: [-0.45, 0, 0], p: [0, 0.76, -0.95] },
      { g: ['sphere', 0.41], m: 'main', s: [0.98, 0.92, 1.02], p: [0, 1.26, -1.02] },
      { g: ['sphere', 0.2], m: 'light', s: [1.35, 0.82, 0.9], p: [0, 1.15, -1.37] },
      { g: ['sphere', 0.075, 8, 6], m: 'eye', s: [1.3, 0.8, 0.8], p: [0, 1.25, -1.53] },
      { g: ['sphere', 0.095, 8, 6], m: 'eye', p: [0.21, 1.36, -1.33], pair: true },
      { g: ['sphere', 0.34, 10, 6], m: 'dark', s: [0.55, 0.2, 1.1], r: [0.35, -0.5, -0.3], p: [0.62, 0.2, -0.45], pair: true },
      { g: ['sphere', 0.36, 10, 6], m: 'dark', s: [0.5, 0.18, 1.1], r: [-0.55, 0.3, 0], p: [0.16, 0.66, 1.62], pair: true },
      { g: ['sphere', 0.11, 8, 6], m: 'dark', s: [1, 0.5, 1.2], p: [0.26, 0.94, 0.35], pair: true },
      { g: ['sphere', 0.09, 8, 6], m: 'dark', s: [1, 0.5, 1.2], p: [0.12, 0.99, -0.02] },
      { g: ['sphere', 0.1, 8, 6], m: 'dark', s: [1, 0.5, 1.2], p: [-0.1, 0.9, 0.78] },
      { g: ['sphere', 0.09, 8, 6], m: 'dark', s: [0.5, 1, 1.2], p: [0.55, 0.7, 0.1], pair: true },
    ],
  },
  bat: {
    motion: 'float', h: 0.8, parts: [
      { g: ['sphere', 0.34], m: 'main', s: [0.8, 1.05, 0.8] },
      { g: ['sphere', 0.28], m: 'light', s: [0.76, 1, 0.7], p: [0, -0.04, -0.12] },
      { g: ['sphere', 0.25], m: 'main', p: [0, 0.38, -0.1] },
      { g: ['sphere', 0.12, 8, 6], m: 'light', s: [1.1, 0.8, 0.9], p: [0, 0.32, -0.29] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', s: [1.2, 0.8, 0.8], p: [0, 0.36, -0.39] },
      { g: ['cone', 0.11, 0.3, 5], m: 'main', s: [1, 1, 0.55], r: [0, 0, -0.25], p: [0.15, 0.64, -0.08], pair: true },
      { g: ['cone', 0.065, 0.2, 5], m: 'dark', s: [1, 1, 0.5], r: [0, 0, -0.25], p: [0.15, 0.63, -0.12], pair: true },
      { g: ['sphere', 0.045, 8, 6], m: 'eye', p: [0.12, 0.44, -0.3], pair: true },
      ...[1, -1].flatMap((side) => {
        const moves = { a: side > 0 ? 'flapR' : 'flapL', at: [0.2 * side, 0.05, 0] };
        const wrist = [0.42 * side, 0.34, 0];
        return [
          { g: ['shape', [[0, 0.15], [0.42, 0.36], [1.3, 0.35], [1.42, 0.05], [1.1, -0.18], [0.92, -0.04], [0.68, -0.36], [0.5, -0.14], [0.26, -0.34], [0, -0.22]]], m: 'dark', s: [side, 1, 1], two: true, ...moves },
          ...[[1.32 * side, 0.34, 0], [1.08 * side, -0.16, 0], [0.66 * side, -0.34, 0], [0, 0.12, 0]].map((to) => rod(wrist, to, 0.022, 'main', moves)),
        ];
      }),
      { g: ['sphere', 0.07, 6, 5], m: 'dark', s: [0.8, 1.2, 0.8], p: [0.11, -0.36, 0], pair: true },
    ],
  },
  butterfly: {
    motion: 'float', h: 0.6, parts: [
      { g: ['cylinder', 0.065, 0.03, 0.5, 6], m: 'ink', r: [-1.5708, 0, 0], p: [0, 0, 0.24] },
      { g: ['sphere', 0.1, 8, 6], m: 'dark', s: [0.85, 0.85, 1.5], p: [0, 0.01, -0.08] },
      { g: ['sphere', 0.075, 8, 6], m: 'ink', p: [0, 0.02, -0.27] },
      rod([0.03, 0.05, -0.32], [0.2, 0.2, -0.66], 0.012, 'ink', { pair: true }),
      { g: ['sphere', 0.03, 6, 4], m: 'ink', p: [0.2, 0.2, -0.66], pair: true },
      ...wings([[0.03, -0.12], [0.03, 0.08], [0.14, 0.3], [0.5, 0.6], [0.86, 0.72], [1.02, 0.66], [1.04, 0.48], [0.9, 0.2], [0.72, -0.04], [0.36, -0.12]], [0.42, 0.18], [[0.93, 0.56], [0.9, 0.36], [0.78, 0.12]]),
      ...wings([[0.03, -0.08], [0.36, -0.1], [0.68, -0.14], [0.8, -0.32], [0.76, -0.54], [0.58, -0.72], [0.38, -0.7], [0.2, -0.5], [0.06, -0.26]], [0.38, -0.32], [[0.72, -0.42], [0.6, -0.62]]),
    ],
  },
  ladybird: {
    motion: 'crawl', h: 0.9, parts: [
      { g: ['sphere', 1, 12, 6], m: 'leaf', s: [1.25, 0.06, 0.95], p: [0, 0.06, 0], ground: true },
      { g: ['dome', 0.6], m: 'main', s: [1, 0.86, 1.15], p: [0, 0.13, 0.08] },
      { g: ['dome', 0.61], m: 'ink', s: [0.05, 0.87, 1.15], p: [0, 0.13, 0.08] },
      { g: ['sphere', 0.13, 8, 6], m: 'ink', s: [1.2, 0.55, 1], p: [0, 0.55, -0.3] },
      { g: ['sphere', 0.13, 8, 6], m: 'ink', s: [1, 0.75, 1], p: [0.4, 0.46, -0.16], pair: true },
      { g: ['sphere', 0.13, 8, 6], m: 'ink', s: [1, 0.65, 1], p: [0.29, 0.57, 0.2], pair: true },
      { g: ['sphere', 0.12, 8, 6], m: 'ink', s: [1, 0.85, 1], p: [0.33, 0.37, 0.52], pair: true },
      { g: ['sphere', 0.3], m: 'ink', s: [1.15, 0.8, 0.75], p: [0, 0.32, -0.6] },
      { g: ['sphere', 0.1, 8, 6], m: 'white', s: [1, 0.8, 0.8], p: [0.22, 0.44, -0.68], pair: true },
      { g: ['sphere', 0.19, 10, 6], m: 'ink', p: [0, 0.27, -0.78] },
      { g: ['sphere', 0.045, 8, 6], m: 'white', p: [0.12, 0.34, -0.92], pair: true },
      rod([0.07, 0.4, -0.9], [0.2, 0.54, -1.1], 0.02, 'ink', { pair: true }),
      ...[-0.38, 0, 0.38].map((z) => rod([0.4, 0.2, z], [0.86, 0.08, z * 1.3], 0.03, 'ink', { pair: true })),
    ],
  },
  bee: {
    motion: 'float', h: 1.1, parts: [
      { g: ['sphere', 0.46], m: 'ink', s: [0.95, 0.92, 1.2], p: [0, 0.5, 0.3] },
      ...stripes(0.46, [0.95, 0.92, 1.2], [0, 0.47, 0.3], [-0.05, 0.2], 'main', 0.14),
      { g: ['sphere', 0.36], m: 'cream', s: [0.95, 0.92, 0.8], p: [0, 0.5, 0.6] },
      { g: ['sphere', 0.4], m: 'ink', p: [0, 0.6, -0.26] },
      { g: ['sphere', 0.37], m: 'main', s: [1, 0.96, 0.62], p: [0, 0.6, -0.46] },
      { g: ['sphere', 0.24], m: 'ink', p: [0, 0.5, -0.74] },
      { g: ['sphere', 0.07, 8, 6], m: 'white', p: [0.13, 0.57, -0.91], pair: true },
      { g: ['sphere', 0.04, 8, 6], m: 'eye', p: [0.14, 0.57, -0.965], pair: true },
      rod([0.07, 0.68, -0.86], [0.2, 0.92, -1.1], 0.02, 'ink', { pair: true }),
      rod([0.2, 0.3, -0.35], [0.42, 0.02, -0.4], 0.035, 'ink', { pair: true }),
      rod([0.2, 0.28, -0.1], [0.45, 0, -0.02], 0.035, 'ink', { pair: true }),
      { g: ['circle', 0.5, 14], m: 'white', o: 0.6, s: [1, 0.5, 1], r: [UP, -0.35, 0], p: [0.5, 0, 0.16], two: true, a: 'buzzR', at: [0.12, 0.92, -0.2] },
      { g: ['circle', 0.5, 14], m: 'white', o: 0.6, s: [1, 0.5, 1], r: [UP, 0.35, 0], p: [-0.5, 0, 0.16], two: true, a: 'buzzL', at: [-0.12, 0.92, -0.2] },
    ],
  },
  dragonfly: {
    motion: 'float', h: 0.8, parts: [
      { g: ['sphere', 0.17, 10, 6], m: 'main', p: [0, 0.32, -0.78] },
      { g: ['sphere', 0.15, 10, 6], m: 'dark', p: [0.12, 0.38, -0.82], pair: true },
      { g: ['sphere', 0.25], m: 'main', s: [0.85, 1, 1.35], p: [0, 0.34, -0.42] },
      { g: ['cylinder', 0.075, 0.09, 1.55, 6], m: 'main', r: [1.5708, 0, 0], p: [0, 0.3, 0.6] },
      ...[0.2, 0.52, 0.84, 1.12].map((z) => ({ g: ['cylinder', 0.095, 0.1, 0.06, 6], m: 'dark', r: [1.5708, 0, 0], p: [0, 0.3, z] })),
      { g: ['sphere', 0.11, 8, 6], m: 'dark', s: [0.9, 0.9, 1.4], p: [0, 0.3, 1.36] },
      rod([0.1, 0.18, -0.55], [0.22, 0, -0.75], 0.025, 'ink', { pair: true }),
      rod([0.1, 0.18, -0.4], [0.26, 0, -0.42], 0.025, 'ink', { pair: true }),
      ...[['buzzR', 1], ['buzzL', -1]].flatMap(([a, side]) => [
        { g: ['shape', [[0, 0.02], [0.5, 0.2], [1.25, 0.32], [1.42, 0.22], [1.36, 0.08], [0.5, -0.06]]], m: 'white', o: 0.6, s: [side, 1, 1], r: [UP, 0, 0], p: [0, 0, -0.06], two: true, a, at: [0.08 * side, 0.52, -0.42] },
        { g: ['shape', [[0, 0], [0.45, 0], [1.2, -0.12], [1.32, -0.28], [1.2, -0.4], [0.4, -0.26]]], m: 'white', o: 0.6, s: [side, 1, 1], r: [UP, 0, 0], p: [0, 0, 0.06], two: true, a, at: [0.08 * side, 0.52, -0.42] },
        { g: ['shape', [[1.02, 0.29], [1.25, 0.33], [1.27, 0.24], [1.04, 0.2]]], m: 'dark', s: [side, 1, 1], r: [UP, 0, 0], p: [0, 0.012, -0.06], two: true, a, at: [0.08 * side, 0.52, -0.42] },
        { g: ['shape', [[1, -0.09], [1.22, -0.13], [1.24, -0.22], [1.02, -0.18]]], m: 'dark', s: [side, 1, 1], r: [UP, 0, 0], p: [0, 0.012, 0.06], two: true, a, at: [0.08 * side, 0.52, -0.42] },
      ]),
    ],
  },
  ant: {
    motion: 'crawl', h: 1.7, parts: [
      { g: ['sphere', 0.4], m: 'main', s: [0.9, 0.85, 1.15], p: [0, 0.6, 0.66] },
      { g: ['sphere', 0.13, 8, 6], m: 'dark', p: [0, 0.5, 0.16] },
      { g: ['sphere', 0.24], m: 'main', s: [0.85, 0.9, 1.45], p: [0, 0.54, -0.18] },
      { g: ['sphere', 0.32], m: 'main', s: [1.1, 0.85, 0.95], p: [0, 0.68, -0.7] },
      { g: ['sphere', 0.07, 8, 6], m: 'eye', p: [0.24, 0.79, -0.89], pair: true },
      { g: ['cone', 0.07, 0.28, 5], m: 'dark', r: [-1.5708, -0.35, 0], p: [0.13, 0.58, -1.05], pair: true },
      rod([0.12, 0.88, -0.9], [0.3, 1.18, -1.05], 0.025, 'dark', { pair: true }),
      rod([0.3, 1.18, -1.05], [0.42, 1.12, -1.38], 0.025, 'dark', { pair: true }),
      ...[[-0.35, -0.75], [-0.18, -0.12], [0, 0.55]].flatMap(([z, foot]) => [
        rod([0.12, 0.5, z], [0.55, 0.74, (z + foot) / 2], 0.04, 'dark', { pair: true }),
        rod([0.55, 0.74, (z + foot) / 2], [0.92, 0, foot], 0.035, 'dark', { pair: true }),
      ]),
      { g: ['shape', [[-0.62, 0], [0.62, 0], [0.68, 0.36], [0.46, 0.78], [0.05, 0.98], [-0.38, 0.86], [-0.66, 0.45]]], m: 'leaf', r: [0.35, 0.12, 0.1], p: [0, 0.94, -0.86], two: true },
      rod([0, 0.62, -1], [0.1, 1.72, -0.55], 0.03, 'stem'),
    ],
  },
  glowworm: {
    motion: 'crawl', h: 0.7, parts: [
      { g: ['sphere', 1, 12, 6], m: 'leaf', s: [0.8, 0.06, 1.35], p: [0, 0.06, 0], ground: true },
      ...[[-0.62, 0.24], [-0.38, 0.28], [-0.12, 0.3], [0.14, 0.3], [0.4, 0.28]].map(([z, r], i) => ({ g: ['sphere', r], m: i % 2 ? 'dark' : 'wood', s: [1, 0.55, 0.66], p: [0, 0.27, z] })),
      { g: ['sphere', 0.28], m: 'lantern', s: [1, 0.6, 0.66], p: [0, 0.32, 0.64] },
      { g: ['sphere', 0.25], m: 'lantern', s: [1, 0.65, 0.7], p: [0, 0.42, 0.86] },
      { g: ['sphere', 0.19], m: 'lantern', s: [1, 0.75, 0.8], p: [0, 0.55, 1.04] },
      { g: ['sphere', 0.13, 8, 6], m: 'ink', p: [0, 0.25, -0.86] },
      { g: ['sphere', 0.04, 8, 6], m: 'white', p: [0.08, 0.31, -0.96], pair: true },
      rod([0.05, 0.32, -0.92], [0.18, 0.44, -1.14], 0.02, 'ink', { pair: true }),
      ...[-0.55, -0.3, -0.05].map((z) => rod([0.18, 0.22, z], [0.5, 0.1, z - 0.06], 0.035, 'ink', { pair: true })),
    ],
  },
  spider: {
    motion: 'idle', h: 1.1, parts: [
      { g: ['sphere', 0.45], m: 'main', s: [1, 0.85, 1.2], p: [0, 0.65, 0.35] },
      { g: ['sphere', 0.28], m: 'dark', p: [0, 0.55, -0.25] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.08, 0.66, -0.5], pair: true },
      { g: ['cylinder', 0.03, 0.03, 1, 4], m: 'dark', r: [0, -0.375, 0.95], p: [0.5, 0.42, -0.45], pair: true },
      { g: ['cylinder', 0.03, 0.03, 1, 4], m: 'dark', r: [0, -0.125, 0.95], p: [0.5, 0.42, -0.2], pair: true },
      { g: ['cylinder', 0.03, 0.03, 1, 4], m: 'dark', r: [0, 0.125, 0.95], p: [0.5, 0.42, 0.05], pair: true },
      { g: ['cylinder', 0.03, 0.03, 1, 4], m: 'dark', r: [0, 0.375, 0.95], p: [0.5, 0.42, 0.3], pair: true },
    ],
  },
  snail: { // the shell a coil in three turns
    motion: 'crawl', h: 1.1, parts: [
      { g: ['sphere', 0.3], m: 'skin', s: [0.8, 0.42, 2.5], p: [0, 0.13, 0.02] },
      { g: ['sphere', 0.2, 10, 7], m: 'skin', s: [0.9, 1.2, 1.05], r: [0.5, 0, 0], p: [0, 0.27, -0.66] },
      { g: ['sphere', 0.17, 10, 7], m: 'skin', s: [0.95, 0.9, 1.1], p: [0, 0.4, -0.8] },
      { g: ['torus', 0.32, 0.2, 8, 16], m: 'main', r: [0, 1.5708, 0], p: [0, 0.6, 0.15] },
      ...[1, -1].flatMap((side) => [
        { g: ['torus', 0.2, 0.1, 6, 12], m: 'dark', r: [0, 1.5708, 0], p: [round(side * 0.13), 0.61, 0.13] },
        { g: ['sphere', 0.13, 8, 6], m: 'main', s: [0.9, 1, 1], p: [round(side * 0.16), 0.61, 0.13] },
      ]),
      rod([0.07, 0.48, -0.84], [0.17, 0.78, -0.98], 0.025, 'skin', { pair: true }),
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.17, 0.8, -0.98], pair: true },
      rod([0.05, 0.35, -0.94], [0.09, 0.28, -1.06], 0.022, 'skin', { pair: true }),
    ],
  },
  frog: {
    motion: 'hop', h: 1.1, parts: [
      { g: ['circle', 1.15, 22, 0.3, 5.73319], m: 'leaf', r: [-1.5708, 0, 0], p: [0, 0.06, 0], two: true, ground: true },
      { g: ['sphere', 0.55], m: 'main', s: [1.1, 0.65, 1], p: [0, 0.42, 0] },
      { g: ['sphere', 0.42], m: 'light', s: [1, 0.5, 0.8], p: [0, 0.32, -0.16] },
      { g: ['sphere', 0.2], m: 'main', p: [0.28, 0.8, -0.3], pair: true },
      { g: ['sphere', 0.09, 8, 6], m: 'eye', p: [0.32, 0.86, -0.46], pair: true },
      { g: ['sphere', 0.22, 10, 6], m: 'main', s: [0.8, 0.5, 1.6], p: [0.55, 0.22, 0.25], pair: true },
      { g: ['sphere', 0.12, 8, 6], m: 'main', p: [0.35, 0.12, -0.5], pair: true },
    ],
  },
  reptile: {
    motion: 'crawl', h: 1, parts: [
      { g: ['sphere', 0.7, 7, 5], m: 'rock', s: [1.4, 0.45, 1.1], p: [0, 0.15, 0], ground: true },
      { g: ['sphere', 0.26, 10, 7], m: 'main', s: [0.95, 0.85, 3.1], p: [0, 0.56, 0] },
      { g: ['sphere', 0.22, 10, 7], m: 'light', s: [0.95, 0.75, 2.8], p: [0, 0.48, -0.02] },
      { g: ['box', 0.07, 0.05, 1], m: 'dark', p: [0, 0.77, 0.02] },
      { g: ['sphere', 0.24], m: 'head', s: [0.9, 0.7, 1.35], p: [0, 0.63, -0.72] },
      { g: ['sphere', 0.17, 8, 6], m: 'light', s: [0.95, 0.55, 1.5], p: [0, 0.55, -0.77] },
      { g: ['cone', 0.2, 0.9], m: 'main', r: [1.62, 0, 0], p: [0, 0.52, 1] },
      { g: ['cone', 0.085, 0.75, 6], m: 'dark', r: [1.72, -0.3, 0], p: [-0.12, 0.45, 1.62] },
      ...[[-0.38, -0.28], [0.42, 0.3]].flatMap(([z, foot]) => [
        rod([0.16, 0.5, z], [0.46, 0.5, round(z + foot / 2)], 0.065, 'main', { pair: true }),
        rod([0.46, 0.5, round(z + foot / 2)], [0.56, 0.34, round(z + foot)], 0.05, 'dark', { pair: true }),
      ]),
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.16, 0.71, -0.88], pair: true },
    ],
  },
  turtle: {
    motion: 'crawl', h: 1, parts: [
      { g: ['cylinder', 0.62, 0.52, 0.2, 12], m: 'light', s: [0.9, 1, 1.12], p: [0, 0.26, 0.06] },
      { g: ['dome', 0.7, 12, 6], m: 'main', s: [0.88, 0.76, 1.1], p: [0, 0.32, 0.06] },
      { g: ['cylinder', 0.72, 0.68, 0.1, 12], m: 'dark', s: [0.88, 1, 1.1], p: [0, 0.32, 0.06] },
      ...[[0, 0.84, 0.06, 0.2], [0, 0.74, -0.38, 0.17], [0, 0.74, 0.5, 0.17]].map(([x, y, z, r]) => ({ g: ['cylinder', r, round(r * 1.2), 0.05, 6], m: 'dark', r: [round((z - 0.06) * 0.95), 0, 0], p: [x, y, z] })),
      ...[-0.18, 0.3].map((z) => ({ g: ['cylinder', 0.15, 0.18, 0.05, 6], m: 'dark', r: [0, 0, -0.75], p: [0.4, 0.64, z], pair: true })),
      { g: ['cylinder', 0.12, 0.17, 0.42], m: 'cheek', r: [-1.15, 0, 0], p: [0, 0.4, -0.86] },
      { g: ['sphere', 0.2], m: 'cheek', s: [0.92, 0.85, 1.25], p: [0, 0.5, -1.12] },
      { g: ['sphere', 0.045, 8, 6], m: 'eye', p: [0.14, 0.57, -1.24], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'cheek', s: [1.5, 0.8, 1], r: [0, 0.6, -0.35], p: [0.62, 0.15, -0.46], pair: true },
      { g: ['sphere', 0.17, 8, 6], m: 'cheek', s: [1.4, 0.8, 1], r: [0, -0.6, -0.35], p: [0.58, 0.15, 0.62], pair: true },
      { g: ['cone', 0.08, 0.36, 5], m: 'cheek', r: [1.75, 0, 0], p: [0, 0.22, 0.98] },
    ],
  },
  fish: {
    motion: 'jump', h: 1.8, parts: [
      { g: ['circle', 1.3], m: 'water', o: 0.8, r: [-1.5708, 0, 0], ground: true, when: 'thaw' },
      { g: ['circle', 1.3], m: 'ice', o: 0.95, r: [-1.5708, 0, 0], ground: true, when: 'snow' },
      { g: ['ring', 0.9, 1.15, 24], m: 'white', r: [-1.5708, 0, 0], p: [0, 0.07, 0], ground: true },
      { g: ['sphere', 0.45], m: 'main', s: [0.56, 0.84, 1.55] },
      { g: ['sphere', 0.41], m: 'light', s: [0.55, 0.72, 1.5], p: [0, -0.1, -0.02] },
      ...stripes(0.45, [0.56, 0.84, 1.55], [0, 0.02, 0], [-0.2, 0.06, 0.3], 'bar', 0.07),
      { g: ['shape', [[0, 0.1], [0.5, 0.42], [0.42, 0], [0.5, -0.42], [0, -0.1]]], m: 'dark', r: [0, UP, 0], p: [0, 0, 0.6], two: true },
      { g: ['shape', [[-0.35, 0], [-0.22, 0.3], [0.3, 0.12], [0.42, 0]]], m: 'dark', r: [0, UP, 0], p: [0, 0.3, 0.02], two: true },
      { g: ['shape', [[0, 0], [0.3, -0.24], [0.34, 0.02]]], m: 'dark', r: [0, UP, 0], p: [0, -0.3, 0.2], two: true },
      { g: ['shape', [[0, 0.06], [0.32, 0.02], [0.24, -0.2]]], m: 'dark', r: [0.35, UP, 0], p: [0.24, -0.1, -0.24], two: true, pair: true },
      { g: ['sphere', 0.085, 8, 6], m: 'white', p: [0.16, 0.09, -0.46], pair: true },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.2, 0.09, -0.5], pair: true },
    ],
  },
  shell: {
    motion: 'crawl', h: 1.1, parts: [
      { g: ['sphere', 0.8, 10, 6], m: 'sand', s: [1.3, 0.16, 1.1], ground: true },
      { g: ['sphere', 0.4, 10, 6], m: 'cream', s: [0.62, 0.3, 1.25], p: [0, 0.2, -0.16] },
      { g: ['sphere', 0.17, 8, 6], m: 'cream', p: [0, 0.3, -0.62] },
      { g: ['sphere', 0.03, 6, 4], m: 'eye', p: [0.12, 0.36, -0.72], pair: true },
      rod([0.08, 0.38, -0.7], [0.2, 0.6, -0.94], 0.025, 'cream', { pair: true }),
      { g: ['sphere', 0.42, 12, 8], m: 'main', s: [1, 1, 1.04], p: [0, 0.6, -0.08] },
      { g: ['sphere', 0.29, 10, 7], m: 'main', p: [0, 0.75, 0.24] },
      { g: ['sphere', 0.18, 8, 6], m: 'main', p: [0, 0.85, 0.46] },
      { g: ['cone', 0.1, 0.22, 8], m: 'light', r: toward(0, 0.42, 0.9), p: [0, 0.93, 0.64] },
      { g: ['torus', 0.3, 0.035, 5, 14], m: 'dark', r: toward(0, 0.9, -0.42).map((v, k) => (k ? v : round(v + 1.5708))), p: [0, 0.68, 0.12] },
      { g: ['torus', 0.19, 0.03, 5, 12], m: 'dark', r: toward(0, 0.9, -0.42).map((v, k) => (k ? v : round(v + 1.5708))), p: [0, 0.81, 0.37] },
    ],
  },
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
  // --- farm animals ---
  hen: {
    motion: 'idle', h: 2.3, parts: [
      { g: ['sphere', 0.62], m: 'main', s: [0.85, 0.85, 1.15], p: [0, 0.98, 0.05] },
      { g: ['sphere', 0.44], m: 'light', s: [0.85, 0.95, 0.75], p: [0, 0.95, -0.35] },
      { g: ['cone', 0.36, 0.95, 6], m: 'main', s: [0.55, 1, 1], r: [0.7, 0, 0], p: [0, 1.5, 0.72] },
      { g: ['cone', 0.26, 0.8, 6], m: 'dark', s: [0.5, 1, 1], r: [1, 0, 0], p: [0, 1.38, 0.86] },
      { g: ['sphere', 0.44], m: 'dark', s: [0.22, 0.6, 0.95], p: [0.5, 1.02, 0.12], pair: true },
      { g: ['cylinder', 0.05, 0.05, 0.5, 5], m: 'beak', p: [0.2, 0.27, 0.05], pair: true },
      { g: ['sphere', 0.13, 8, 6], m: 'beak', s: [0.9, 0.25, 1.5], p: [0.2, 0.04, -0.04], pair: true },
      { g: ['cylinder', 0.18, 0.28, 0.62], m: 'head', r: [0.25, 0, 0], p: [0, 0.2, -0.1], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.27], m: 'head', p: [0, 0.6, -0.18], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.12, 8, 6], m: 'comb', s: [0.5, 1.2, 1], p: [0, 0.88, -0.3], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.13, 8, 6], m: 'comb', s: [0.5, 1.3, 1], p: [0, 0.94, -0.14], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.1, 8, 6], m: 'comb', s: [0.5, 1.2, 1], p: [0, 0.86, 0.01], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.1, 8, 6], m: 'comb', s: [0.7, 1.3, 0.7], p: [0, 0.4, -0.42], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['cone', 0.09, 0.25, 6], m: 'beak', r: [-1.5708, 0, 0], p: [0, 0.58, -0.52], a: 'graze', at: [0, 1.25, -0.4] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.18, 0.67, -0.35], pair: true, a: 'graze', at: [0, 1.25, -0.4] },
    ],
  },
  turkey: {
    motion: 'idle', h: 2.6, parts: [
      { g: ['circle', 1.15, 18, -0.25, 3.64], m: 'dark', r: [0.3, 0, 0], p: [0, 1.15, 0.62], two: true },
      { g: ['circle', 0.95, 18, -0.2, 3.54], m: 'light', r: [0.3, 0, 0], p: [0, 1.15, 0.57], two: true },
      { g: ['circle', 0.8, 18, -0.15, 3.44], m: 'main', r: [0.3, 0, 0], p: [0, 1.15, 0.52], two: true },
      { g: ['sphere', 0.72], m: 'main', s: [0.9, 0.9, 1.05], p: [0, 1.02, 0] },
      { g: ['sphere', 0.5], m: 'dark', s: [0.9, 1, 0.8], p: [0, 1, -0.35] },
      { g: ['sphere', 0.46], m: 'dark', s: [0.22, 0.65, 0.95], p: [0.62, 1.02, 0.08], pair: true },
      { g: ['cylinder', 0.06, 0.06, 0.5, 5], m: 'pink', p: [0.24, 0.26, 0.05], pair: true },
      { g: ['sphere', 0.14, 8, 6], m: 'pink', s: [0.9, 0.25, 1.5], p: [0.24, 0.04, -0.05], pair: true },
      { g: ['cylinder', 0.12, 0.2, 0.75], m: 'pink', r: [0.35, 0, 0], p: [0, 0.28, -0.14], a: 'graze', at: [0, 1.35, -0.55] },
      { g: ['sphere', 0.22], m: 'pink', p: [0, 0.7, -0.28], a: 'graze', at: [0, 1.35, -0.55] },
      { g: ['cone', 0.08, 0.24, 6], m: 'beak', r: [-1.5708, 0, 0], p: [0, 0.68, -0.58], a: 'graze', at: [0, 1.35, -0.55] },
      { g: ['sphere', 0.09, 8, 6], m: 'comb', s: [0.7, 2.2, 0.7], p: [0.05, 0.52, -0.5], a: 'graze', at: [0, 1.35, -0.55] },
      { g: ['sphere', 0.05, 8, 6], m: 'eye', p: [0.15, 0.76, -0.42], pair: true, a: 'graze', at: [0, 1.35, -0.55] },
    ],
  },
  pig: {
    motion: 'idle', h: 1.9, parts: [
      { g: ['sphere', 0.74], m: 'main', s: [0.85, 0.8, 1.3], p: [0, 0.88, 0.1] },
      { g: ['sphere', 0.48], m: 'main', p: [0, 1.02, -0.95] },
      { g: ['cylinder', 0.21, 0.24, 0.3, 10], m: 'light', r: [-1.5708, 0, 0], p: [0, 0.92, -1.42] },
      { g: ['sphere', 0.045, 8, 6], m: 'dark', p: [0.08, 0.93, -1.57], pair: true },
      { g: ['cone', 0.19, 0.4, 4], m: 'dark', r: [-0.55, 0, -0.35], p: [0.29, 1.46, -0.95], pair: true },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.22, 1.16, -1.32], pair: true },
      { g: ['cylinder', 0.14, 0.11, 0.5, 7], m: 'main', p: [0.34, 0.25, -0.5], pair: true },
      { g: ['cylinder', 0.14, 0.11, 0.5, 7], m: 'main', p: [0.34, 0.25, 0.68], pair: true },
      { g: ['torus', 0.13, 0.04, 6, 12], m: 'dark', r: [0, 1.5708, 0], p: [0, 0.12, 0.08], a: 'tail', at: [0, 1, 1.02] },
    ],
  },
  cow: {
    motion: 'idle', h: 3.1, parts: [
      { g: ['sphere', 0.86], m: 'white', s: [0.8, 0.8, 1.45], p: [0, 1.5, 0.1] },
      { g: ['sphere', 0.52], m: 'main', s: [0.5, 0.85, 1], p: [0.5, 1.62, 0.45] },
      { g: ['sphere', 0.44], m: 'main', s: [0.5, 0.8, 0.85], p: [-0.52, 1.5, -0.2] },
      { g: ['sphere', 0.46], m: 'main', s: [0.9, 0.5, 0.8], p: [-0.12, 2, 0.75] },
      { g: ['sphere', 0.27], m: 'pink', p: [0, 0.88, 0.62] },
      { g: ['cylinder', 0.13, 0.11, 0.95, 7], m: 'white', p: [0.38, 0.55, -0.65], pair: true },
      { g: ['cylinder', 0.13, 0.11, 0.95, 7], m: 'white', p: [0.38, 0.55, 0.85], pair: true },
      { g: ['cylinder', 0.12, 0.14, 0.16, 7], m: 'dark', p: [0.38, 0.08, -0.65], pair: true },
      { g: ['cylinder', 0.12, 0.14, 0.16, 7], m: 'dark', p: [0.38, 0.08, 0.85], pair: true },
      { g: ['cylinder', 0.28, 0.4, 0.8], m: 'main', r: [0.7, 0, 0], p: [0, 0.18, -0.22], a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['sphere', 0.37], m: 'main', s: [0.85, 0.9, 1.3], p: [0, 0.5, -0.6], a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['sphere', 0.22], m: 'white', s: [0.55, 0.9, 1.25], p: [0, 0.64, -0.78], a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['sphere', 0.25], m: 'pink', s: [1, 0.8, 0.8], p: [0, 0.36, -1.02], a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['sphere', 0.18, 8, 6], m: 'main', s: [1.5, 0.5, 0.8], p: [0.46, 0.62, -0.42], pair: true, a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['cone', 0.07, 0.3, 5], m: 'cream', r: [0, 0, -0.35], p: [0.2, 0.86, -0.45], pair: true, a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['sphere', 0.06, 8, 6], m: 'eye', p: [0.25, 0.64, -0.88], pair: true, a: 'graze', at: [0, 1.75, -0.95] },
      { g: ['cylinder', 0.035, 0.03, 1, 4], m: 'white', r: [-0.12, 0, 0], p: [0, -0.45, 0.08], a: 'tail', at: [0, 1.9, 1.28] },
      { g: ['sphere', 0.12, 8, 6], m: 'dark', s: [0.8, 1.5, 0.8], p: [0, -1, 0.15], a: 'tail', at: [0, 1.9, 1.28] },
    ],
  },
  sheep: {
    motion: 'idle', h: 2.2, parts: [
      { g: ['sphere', 0.74], m: 'main', s: [0.92, 0.88, 1.15], p: [0, 1.02, 0.1] },
      { g: ['sphere', 0.4], m: 'main', p: [0.36, 1.3, -0.3], pair: true },
      { g: ['sphere', 0.42], m: 'main', p: [0.38, 1.28, 0.5], pair: true },
      { g: ['sphere', 0.4], m: 'light', p: [0, 1.5, 0.1] },
      { g: ['sphere', 0.38], m: 'main', p: [0, 1.3, 0.8] },
      { g: ['cylinder', 0.09, 0.08, 0.7, 6], m: 'dark', p: [0.3, 0.35, -0.4], pair: true },
      { g: ['cylinder', 0.09, 0.08, 0.7, 6], m: 'dark', p: [0.3, 0.35, 0.56], pair: true },
      { g: ['sphere', 0.32], m: 'dark', s: [0.82, 1, 1.2], p: [0, 0.2, -0.32], a: 'graze', at: [0, 1.25, -0.7] },
      { g: ['sphere', 0.26], m: 'light', p: [0, 0.48, -0.14], a: 'graze', at: [0, 1.25, -0.7] },
      { g: ['sphere', 0.14, 8, 6], m: 'dark', s: [1.5, 0.5, 0.8], p: [0.35, 0.28, -0.2], pair: true, a: 'graze', at: [0, 1.25, -0.7] },
      { g: ['sphere', 0.06, 8, 6], m: 'white', p: [0.15, 0.3, -0.63], pair: true, a: 'graze', at: [0, 1.25, -0.7] },
      { g: ['sphere', 0.04, 8, 6], m: 'eye', p: [0.16, 0.3, -0.67], pair: true, a: 'graze', at: [0, 1.25, -0.7] },
    ],
  },
  goat: {
    motion: 'idle', h: 2.8, parts: [
      { g: ['sphere', 0.7], m: 'main', s: [0.75, 0.76, 1.3], p: [0, 1.22, 0.1] },
      { g: ['sphere', 0.5], m: 'light', s: [0.7, 0.6, 1.2], p: [0, 0.98, 0.1] },
      { g: ['cylinder', 0.1, 0.07, 0.9, 6], m: 'dark', p: [0.28, 0.45, -0.5], pair: true },
      { g: ['cylinder', 0.1, 0.07, 0.9, 6], m: 'dark', p: [0.28, 0.45, 0.72], pair: true },
      { g: ['cone', 0.11, 0.34, 5], m: 'light', r: [0.6, 0, 0], p: [0, 1.66, 0.98] },
      { g: ['cylinder', 0.17, 0.27, 0.75], m: 'main', r: [0.45, 0, 0], p: [0, 0.25, -0.12], a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['sphere', 0.29], m: 'main', s: [0.8, 0.9, 1.35], p: [0, 0.66, -0.4], a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['sphere', 0.18], m: 'light', p: [0, 0.56, -0.7], a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['cone', 0.1, 0.36, 5], m: 'white', r: [3.1416, 0, 0], p: [0, 0.3, -0.66], a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['cylinder', 0.03, 0.07, 0.62, 5], m: 'cream', r: [0.75, 0, -0.15], p: [0.13, 1.08, -0.15], pair: true, a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['sphere', 0.13, 8, 6], m: 'dark', s: [1.6, 0.45, 0.8], p: [0.32, 0.74, -0.28], pair: true, a: 'graze', at: [0, 1.5, -0.65] },
      { g: ['sphere', 0.055, 8, 6], m: 'eye', p: [0.18, 0.74, -0.66], pair: true, a: 'graze', at: [0, 1.5, -0.65] },
    ],
  },
};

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
