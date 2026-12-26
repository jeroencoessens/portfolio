// Every 3D model of the game as data: animals and plants by shape (the catalogue's `art`), places by
// POI_KINDS[k].asset. One recipe, drawn by both apps (render/models/model-kit.js here, Rendering/Models in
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
export { MARKS } from './shapes/marks.js';
export { PLACES } from './shapes/places.js';
