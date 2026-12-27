// How a frame of film looks: the colours behind the animal, how each shape poses, and what the finest finishes are made of.
// After a change count FILM on in app/collection/album.js, or pictures that were made before stay as they were.

/** By day. top, low: the sky; far, mid: the hills and what stands on them; near: plants close to the lens. */
export const DAY = {
  forest: { top: '#0e5a58', low: '#a5dcae', sun: '#fff0b8', far: '#3a917c', mid: '#125049', ground: '#4b9a4f', shade: '#266b45', near: '#08302c' },
  meadow: { top: '#2f9fd6', low: '#ffeeb9', sun: '#fffbe6', far: '#8fd0a0', mid: '#46a262', ground: '#a5d14e', shade: '#6bab3b', near: '#1f6a3a' },
  park: { top: '#2ba6b8', low: '#e7f6c4', sun: '#fffde8', far: '#74c79b', mid: '#24815a', ground: '#86cf58', shade: '#4d9f45', near: '#125240' },
  urban: { top: '#d9574c', low: '#ffd9a0', sun: '#fff5d8', far: '#c9706b', mid: '#6e3a56', ground: '#7fae5e', shade: '#4b7a4d', near: '#2e1d3a' },
  farmland: { top: '#ee8f3f', low: '#ffeaa9', sun: '#fffbe2', far: '#d99a3e', mid: '#8a6a2a', ground: '#ecc24e', shade: '#c48d2f', near: '#573816' },
  beach: { top: '#ff7a66', low: '#ffe0a6', sun: '#fff8dc', far: '#2fa9bd', mid: '#1f8aa6', ground: '#f6dc9c', shade: '#dcb56c', near: '#7a5434' },
  water: { top: '#1d5fae', low: '#b6ecea', sun: '#fdfff0', far: '#4f97b4', mid: '#1d6a8e', ground: '#2fb1cf', shade: '#1b86ae', near: '#083b56' },
  wetland: { top: '#d98f4e', low: '#dff0c0', sun: '#fff8d2', far: '#7cb7a0', mid: '#2f7a6d', ground: '#6bab6c', shade: '#3c7d63', near: '#123f3a' },
  mountain: { top: '#3f6db4', low: '#f3dbe4', sun: '#ffffff', far: '#93a7d3', mid: '#4c639c', ground: '#93b57d', shade: '#5f8a69', near: '#22305a' },
};
/** At twilight and at night the colours of the day are mixed with these… */
export const DARK = {
  twilight: { top: '#3d2468', low: '#ff9e6d', sun: '#ffe08a', far: '#8b4a80', mid: '#472b5e', ground: '#6f5f78', shade: '#4a3d5e', near: '#1d1433' },
  night: { top: '#070f2e', low: '#3a4c96', sun: '#fff6d4', far: '#26376f', mid: '#141f49', ground: '#27506f', shade: '#173450', near: '#050a20' },
};
/** …this far, 0…1. */
export const DARKER = { top: 0.88, low: 0.88, sun: 0.88, far: 0.88, mid: 0.88, ground: 0.7, shade: 0.7, near: 0.88 };
/** The sun behind a white animal: deeper, or you don't see where the animal ends. */
export const DEEP_SUN = { day: '#ff9a45', twilight: '#ff7f50', night: '#eba94a' };

/** How an animal is put in its frame and lit. Its room is in frame units: a frame is 100 wide and 126 high. */
export const STUDIO = {
  FOV: 24, // degrees from top to bottom
  CAMERA_UP: 9, // degrees: it looks down a little
  MIDDLE: 57, // where its middle comes, from the top…
  WIDE: 70, // …and the most room it gets
  TALL: 60,
  GROW: 1.04, // × that…
  GROW_MIRROR: 1.18, // …from MIRROR on: it comes out of its frame
  KEY: { FROM: [-0.7, 1.1, 1.5], STRENGTH: 2, AT_NIGHT: 1.3 }, // from the front (x to the right, y up, z towards you)
  FILL: { STRENGTH: 1.5, SKY: '#ffffff', SKY_AT_NIGHT: '#aebdf5' }, // from above; from below in the colour of the ground
  RIMS: { FROM: [[1.6, 0.8, -1.3], [-1.7, 0.5, -1.5]], STRENGTH: 2.6 }, // from behind, in the colour of the sun
  WHITE: 0.18, // from this share of white on, an animal is a white one…
  SOFTER: 0.66, // …and gets softer light, or it's one bright patch
  AS_WHITE: 232, // of 255: what counts as white…
  COVERED: 61, // …and as covered by the animal
};

// For what sits on a stump or a trunk: that runs out of the bottom of the picture, so the animal itself gets the room.
const SITS = { tall: 80, middle: 65, foot: 93 };
/**
 * How each shape is shown; `standing` is for all the others. tilt, turn: degrees; t: the moment of its movement (s); flies: its shadow lies further
 * down; up: how far it's off the ground (m); tall, middle, foot: another TALL and MIDDLE than usual, and how low it stands (frame units).
 */
export const POSES = {
  standing: { tilt: 0, turn: 32, t: 0.17 },
  butterfly: { tilt: 52, turn: 152, t: 0.04, flies: true }, // its head up
  dragonfly: { tilt: 46, turn: 40, t: 0, flies: true },
  bee: { tilt: 20, turn: 48, t: 0.02, flies: true },
  bat: { tilt: 4, turn: 14, t: 0.02, flies: true },
  swallow: { tilt: 30, turn: 58, t: 0, flies: true },
  fish: { tilt: 0, turn: 74, t: 0 },
  seal: { tilt: 0, turn: 46, t: 0 },
  dolphin: { tilt: 0, turn: 66, t: 0, up: 0.95 },
  platypus: { tilt: 8, turn: 52, t: 0 },
  crab: { tilt: 14, turn: 16, t: 0 },
  crocodile: { tilt: 10, turn: 52, t: 0 },
  ladybird: { tilt: 26, turn: 40, t: 0 },
  beetle: { tilt: 34, turn: 42, t: 0 },
  spider: { tilt: 30, turn: 30, t: 0 },
  ant: { tilt: 14, turn: 60, t: 0 },
  glowworm: { tilt: 10, turn: 66, t: 0 },
  snail: { tilt: 0, turn: 70, t: 0 },
  shell: { tilt: 8, turn: 62, t: 0 },
  reptile: { tilt: 14, turn: 58, t: 0 },
  turtle: { tilt: 6, turn: 44, t: 0 },
  goat: { tilt: 0, turn: 56, t: 0 },
  heron: { tilt: 0, turn: 58, t: 0 },
  wader: { tilt: 0, turn: 56, t: 0 },
  kingfisher: { tilt: 0, turn: 52, t: 0, ...SITS },
  toucan: { tilt: 0, turn: 50, t: 0, ...SITS },
  parrot: { tilt: 0, turn: 36, t: 0, ...SITS },
  cockatoo: { tilt: 0, turn: 36, t: 0, ...SITS },
  owl: { tilt: 0, turn: 20, t: 0, ...SITS },
  raptor: { tilt: 0, turn: 30, t: 0, ...SITS },
  hummingbird: { tilt: 0, turn: 48, t: 0, flies: true },
  cicada: { tilt: 0, turn: 24, t: 0, ...SITS },
  koala: { tilt: 0, turn: 24, t: 0, ...SITS },
  sloth: { tilt: 0, turn: 24, t: 0, ...SITS },
  ivy: { tilt: 0, turn: 24, t: 0, ...SITS },
  bracket: { tilt: 0, turn: 24, t: 0, ...SITS },
};

/** Film that isn't developed yet. */
export const BASE = '#9e4d21';
/** What's printed on a frame: along its edge, and on its back. */
export const INKS = {
  EDGE: '#ff9f3d', FILM: '#171310', PAPER: '#f4eee0', TEXT: '#2a241d', TITLE: '#ac4d2a', QUIET: '#6d5f49', LINE: '#e6dcc6', EMPTY: '#b8a88d',
};

/** From this finish on (index of CONFIG.ROLLS.FINISHES), the animal comes out of its frame. */
export const MIRROR = 3;
/** The texture of the finishes from MIRROR on: 0 feathers, 1 fur, 2 facets, 3 scales, 4 veins, 5 rings (`natural` in render/film/frame.js). */
export const TEXTURE_OF = { bird: 0, mammal: 1, farm: 1, insect: 2, spider: 2, shore: 2, fish: 3, reptile: 3, amphibian: 3, plant: 4, tree: 4, fungus: 5, mollusc: 5 };
