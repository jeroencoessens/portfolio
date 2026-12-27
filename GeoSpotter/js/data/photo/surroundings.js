// What's around an animal in its photo: the ground and what grows there, the sky, the light. How a table is read: data/world/atmosphere.js.

export const SURROUNDINGS = {
  COLORS: {
    grassLight: { snow: '#f5f7fa', frost: '#d6e1d6', lush: '#97cb6f', spring: '#a8d178', summer: '#9cc66d', autumn: '#b2be79', winter: '#a0af87' },
    grassDark: { snow: '#dce4ea', frost: '#acbdae', lush: '#639750', spring: '#7dac5a', summer: '#699349', autumn: '#889559', winter: '#748560' },
    grassDry: { snow: '#ecf0f3', frost: '#e2e7e0', lush: '#b2cf7c', spring: '#bcd18b', summer: '#b6c67d', autumn: '#c6b27a', winter: '#b1b190' },
    soil: { snow: '#e6edf2', wet: '#7a6448', any: '#a58a5e' },
    litter: { snow: '#eef2f5', autumn: '#bd7d4b', any: '#877153' },
    sand: { snow: '#eef1f2', any: '#f2dfa4' },
    sandDark: { snow: '#dfe6ea', wet: '#c9ad78', any: '#dcc283' },
    paving: { snow: '#e4ebf1', any: '#cfcabe' },
    gravel: { snow: '#e8eef2', wet: '#c9b88e', any: '#e6d6aa' },
    crop: { snow: '#eff1f4', lush: '#9dc671', spring: '#aace78', summer: '#dbc47f', autumn: '#c1a26c', any: '#9f8d73' },
    cropDark: { snow: '#dee4e8', summer: '#bca366', any: '#826d55' },
    foam: { snow: '#f4f9fc', any: '#f2fbff' },
    conifer: { snow: '#e4ebef', frost: '#6d8a72', winter: '#3e5c3f', any: '#476c45' },
    trunk: { snow: '#6b5644', any: '#7a5a3c' },
    reed: { snow: '#d7d2be', autumn: '#c4b47d', winter: '#c4b47d', any: '#9abb6d' },
    reedHead: { any: '#7a4f2e' },
    rock: { snow: '#d8dee3', any: '#a9a497' },
    lilyPad: { snow: '#e5ecf0', any: '#6da053' },
    hay: { any: '#dbc180' },
    fence: { any: '#8a6a48' },
    roof: { snow: '#f4f7f9', any: '#ae7664' },
    mountainRock: { any: '#8f96a3' },
    mountainSnow: { any: '#f6f9fc' },
    straw: { any: '#c9b78a' }, // sticks out of the snow
    snowyPine: { any: '#2c5e45' }, // under its snow
    mushroomFoot: { any: '#f1e8d6' },
    shell: { any: '#f4ede2' },
    palm: { any: '#3fa850' },
    palmTrunk: { any: '#a8875a' },
    lilyFlower: { any: '#ffd1e6' },
    barn: { snow: '#a8473a', any: '#b8463a' },
    window: { any: '#a9cbe0' },
  },
  // The grass of a biome goes this FAR to another colour, or IN_SNOW.
  GRASS_OF: {
    forest: { grassLight: { TO: 'grassDark', FAR: 0.3, IN_SNOW: 0.3 }, grassDark: { TO: '#456234', FAR: 0.25, IN_SNOW: 0.25 } },
    meadow: { grassLight: { TO: '#c6d281', FAR: 0.18, IN_SNOW: 0 } },
    wetland: { grassLight: { TO: '#80ab8c', FAR: 0.25, IN_SNOW: 0 }, grassDark: { TO: '#55755e', FAR: 0.3, IN_SNOW: 0 } },
    mountain: { grassLight: { TO: '#a4a695', FAR: 0.35, IN_SNOW: 0.1 }, grassDark: { TO: '#767c6c', FAR: 0.35, IN_SNOW: 0.1 } },
    urban: { grassLight: { TO: '#9bb680', FAR: 0.2, IN_SNOW: 0 } },
  },
  // The map's water, this much richer.
  WATER_RICHER: 1.1,
  // Mixed from the colours above, from `water`, and from each other: in this order.
  MIXED: {
    bush: { snow: { FROM: '#eaf0f4', TO: '#eaf0f4', FAR: 0 }, any: { FROM: 'grassDark', TO: '#44673c', FAR: 0.35 } },
    hedge: { snow: { FROM: 'bush', TO: 'bush', FAR: 0 }, any: { FROM: 'bush', TO: '#2f6b3a', FAR: 0.2 } },
    stem: { any: { FROM: 'grassDark', TO: '#3f8a35', FAR: 0.4 } }, // of a flower
    fern: { autumn: { FROM: 'grassDark', TO: '#b8783a', FAR: 0.4 }, any: { FROM: 'grassDark', TO: '#2f7a3a', FAR: 0.4 } },
    duneGrass: { any: { FROM: 'grassLight', TO: 'sand', FAR: 0.35 } },
    ripple: { any: { FROM: 'water', TO: 'foam', FAR: 0.3 } },
    waterDeep: { snow: { FROM: 'water', TO: '#9fc9de', FAR: 0.3 }, any: { FROM: 'water', TO: '#3f7690', FAR: 0.45 } },
    hillFar: { any: { FROM: 'grassDark', TO: '#6785a0', FAR: 0.45 } },
  },
  HILL_NEAR: {
    mountain: { FROM: 'grassDark', TO: '#7e8578', FAR: 0.4 },
    beach: { FROM: 'grassLight', TO: '#c7c28b', FAR: 0.3 },
    farmland: { FROM: 'grassLight', TO: 'crop', FAR: 0.35 },
    any: { FROM: 'grassDark', TO: 'grassLight', FAR: 0.35 },
  },

  CROWNS: {
    lush: ['#5f954c', '#71ac5c', '#4f8043', '#7ebb64'],
    spring: ['#97c569', '#a9d278', '#87b55d', '#b5d784'],
    summer: ['#6a9448', '#78a554', '#59813e', '#84b05d'],
    autumn: ['#d48f54', '#be5f44', '#e0b666', '#a86a43', '#969b5a', '#ca744d'],
    winter: ['#73845a', '#64744f'],
  },
  FROSTED_CROWNS: { TO: '#dfeee8', FAR: 0.4 },
  BLOSSOM: { snow: [], lush: [], spring: ['#f9c4d8', '#ffffff', '#f4a6c4'], any: [] },
  FLOWERS: {
    snow: [],
    lush: ['#e56780', '#f1d173', '#e89357', '#fcfcfc', '#ba79e3'],
    spring: ['#fcfcfc', '#f4df7d', '#e7acc3', '#ad91e5', '#f4d2e1'],
    summer: ['#e56e6a', '#f1d173', '#fcfcfc', '#ad91e5', '#eaa063', '#e98ab1'],
    autumn: ['#d9b265', '#ad91e5', '#fcfcfc'],
    winter: ['#fcfcfc'],
  },
  FLOWERS_IN_THE_DARK: 0.8, // how much of the dark they get: the rest gets all of it
  MUSHROOMS: ['#d8432f', '#b07a45', '#e8d2a8'],
  BUILDINGS: ['#f1e4cf', '#e8d3c0', '#d9e2e8', '#f3d9b8', '#cfd8cd', '#e9c9b6'],
  // What stands around the animal, in the order it's put down (render/photo/scenery.js has a method for each `what`). In reference metres from the animal:
  //   after   near: just off it · clear: outside of where the camera walks · trees: where trees may begin; plus: so much further
  //   from    not before this; to: how far out
  //   n       how many; min, max: × their own size
  //   pine    the share of conifers; far: simpler shapes; inland: this far from any water
  //   land, water   how far from the shore, to each side
  //   seasons only then
  SCENERY: {
    forest: [
      { what: 'cover', after: 'near', to: 34, grass: 110, flowers: 30, pebbles: 10 },
      { what: 'mushrooms', after: 'near', to: 34, n: 8 },
      { what: 'mushrooms', after: 'near', to: 34, n: 14, seasons: ['autumn'] },
      { what: 'bushes', after: 'clear', to: 42, n: 34, min: 0.9, max: 1.5 },
      { what: 'ferns', after: 'clear', to: 40, n: 36 },
      { what: 'logs', after: 'clear', to: 40, n: 4 },
      { what: 'trees', after: 'trees', to: 95, n: 150, pine: 0.45 },
      { what: 'trees', from: 95, to: 150, n: 220, pine: 0.5, far: true },
    ],
    park: [
      { what: 'cover', after: 'near', to: 32, grass: 50, pebbles: 6 },
      { what: 'flowerBeds', from: 10, to: 30, n: 5 },
      { what: 'bushes', after: 'clear', to: 45, n: 30, min: 0.9, max: 1.4 },
      { what: 'trees', after: 'trees', to: 110, n: 55, pine: 0.1 },
      { what: 'trees', from: 110, to: 150, n: 200, pine: 0.15, far: true },
    ],
    meadow: [
      { what: 'cover', after: 'near', to: 36, grass: 190, flowers: 170, pebbles: 8 },
      { what: 'hedgerow', after: 'clear', plus: 12, to: 70 },
      { what: 'trees', after: 'trees', from: 40, to: 110, n: 14, pine: 0.05 },
      { what: 'trees', from: 110, to: 150, n: 160, pine: 0.1, far: true },
    ],
    wetland: [
      { what: 'cover', after: 'near', to: 32, grass: 90, flowers: 30 },
      { what: 'reeds', n: 90, land: 3.5, water: 3 },
      { what: 'lilies', n: 28 },
      { what: 'ripples', n: 30 },
      { what: 'bushes', after: 'clear', to: 45, n: 26, min: 0.9, max: 1.4 },
      { what: 'trees', after: 'trees', to: 105, n: 45, pine: 0.15 },
      { what: 'trees', from: 105, to: 150, n: 180, pine: 0.2, far: true },
    ],
    water: [
      { what: 'cover', after: 'near', to: 32, grass: 60, flowers: 20, pebbles: 6 },
      { what: 'reeds', n: 110, land: 3, water: 2.5 },
      { what: 'lilies', n: 45 },
      { what: 'ripples', n: 80 },
      { what: 'bushes', after: 'clear', to: 50, n: 22, min: 0.9, max: 1.4 },
      { what: 'trees', after: 'trees', to: 120, n: 70, pine: 0.25 },
      { what: 'trees', from: 120, to: 160, n: 200, pine: 0.3, far: true },
    ],
    beach: [
      { what: 'duneGrass', n: 90 },
      { what: 'ripples', n: 60 },
      { what: 'cover', after: 'near', to: 30, flowers: 6, pebbles: 26 },
      { what: 'palms', after: 'clear', to: 80, inland: 14 },
      { what: 'bushes', after: 'clear', to: 60, n: 14, min: 0.8, max: 1.2, inland: 30 },
      { what: 'trees', from: 70, to: 150, n: 70, pine: 0.4, far: true, inland: 45 },
    ],
    mountain: [
      { what: 'cover', after: 'near', to: 34, grass: 70, flowers: 45, pebbles: 30 },
      { what: 'rocks', after: 'clear', to: 60, n: 28, min: 1.6, max: 3.2 },
      { what: 'bushes', after: 'clear', to: 45, n: 16, min: 0.7, max: 1.1 },
      { what: 'trees', after: 'trees', to: 120, n: 60, pine: 0.85 },
      { what: 'trees', from: 120, to: 160, n: 160, pine: 0.9, far: true },
    ],
    farmland: [
      { what: 'cover', after: 'near', to: 30, grass: 60, flowers: 30, pebbles: 6 },
      { what: 'fence', after: 'clear', plus: 2 },
      { what: 'hay', after: 'clear', plus: 6, to: 80, n: 14, seasons: ['summer', 'autumn'] },
      { what: 'barn', from: 78 },
      { what: 'hedgerow', after: 'clear', plus: 18, to: 55 },
      { what: 'trees', after: 'trees', from: 40, to: 110, n: 18, pine: 0.05 },
      { what: 'trees', from: 110, to: 150, n: 170, pine: 0.1, far: true },
    ],
    urban: [
      { what: 'cover', after: 'near', to: 30, grass: 40, pebbles: 4 },
      { what: 'planters', after: 'clear', plus: -6, to: 32, n: 7 },
      { what: 'hedges', after: 'clear', to: 40, n: 18 },
      { what: 'streetTrees', after: 'trees' },
      { what: 'trees', from: 95, to: 125, n: 60, pine: 0.05, far: true },
    ],
  },
  // How many flowers (0…1): of the season × of the biome.
  BLOOM: { snow: 0, lush: 0.8, spring: 0.85, summer: 0.75, autumn: 0.25, any: 0.05 },
  BLOOM_OF: { meadow: 1.4, park: 1.1, farmland: 0.7, forest: 0.45, wetland: 0.6, mountain: 0.8, urban: 0.7, beach: 0.3, any: 0.6 },
  PALMS: { tropical: 16, subtropical: 6, any: 0 }, // how many, on a beach
  PINES: { tropical: 0, any: 1 }, // × a wood's share of conifers

  // The sun and the moon: the colours of the disc and of its glow (null: the horizon's, halfway to white), how big the disc is and how far it glows (degrees
  // from its middle), and how much of the sky's colour that takes.
  SHINES: {
    sun: { DISC: '#fffdf0', GLOW: '#fff5d6', SIZE: 1.5, FAR: 26, MOST: 0.85 },
    low: { DISC: '#fffdf0', GLOW: '#ffd4a3', SIZE: 2, FAR: 38, MOST: 0.9 }, // under LIGHT.LOW degrees
    veiled: { DISC: '#fffdf0', GLOW: null, SIZE: 0, FAR: 36, MOST: 0.6 }, // behind clouds: only a lighter place
    moon: { DISC: '#fffdf0', GLOW: '#fff5d6', SIZE: 0.9, FAR: 5, MOST: 0.35 },
    none: { DISC: '#fffdf0', GLOW: '#fff5d6', SIZE: 0, FAR: 5, MOST: 0 },
  },
  SUN_LEAST: 1.5, // degrees: it's never drawn lower
  MOON_UP: 38, // degrees; it's opposite the sun
  COVERED: ['rain', 'storm', 'snow', 'fog'], // no moon and no stars
  CLOUDS: { cloudy: 26, rain: 30, storm: 30, snow: 26, fog: 0, any: 10 }, // how many; at night none
  CLOUD_COLOR: { cloudy: '#eef2f5', snow: '#eef2f5', rain: '#aeb8c0', storm: '#aeb8c0', any: '#ffffff' }, // of which…
  CLOUD_HAZE: 0.4, // …this much becomes the horizon's

  // The sky is the map's, deeper overhead on a dry day; from so many degrees above the horizon it has its full colour.
  DEEPER_SKY: { clear: { TO: '#5f9fc4', FAR: 0.5 }, cloudy: { TO: '#86aac2', FAR: 0.35 } },
  SKY_FROM_DEG: { dry: 15, day: 20, twilight: 21, night: 24 },
  // How far you see, in metres, × MOUNTAIN_AIR in the mountains, and what's left of the sun.
  HORIZON_M: { fog: 95, storm: 300, rain: 380, snow: 360, cloudy: 700, any: 820 },
  MOUNTAIN_AIR: 1.25,
  SUN: { fog: 0.7, storm: 0.55, rain: 0.65, snow: 0.75, cloudy: 0.8, any: 1 },
  WATER_OF: { water: 'lake', beach: 'sea', wetland: 'pond' },

  // UP: the sun is; DOWN: the moon shines.
  LIGHT: {
    UP: { SUN: 2.8, SKY: 1.1 },
    DOWN: { SUN: 0.8, SKY: 0.55 },
    SUN_COLOR: '#fff6e8',
    LOW_COLOR: '#ffd2a0', // under LOW degrees
    MOON_COLOR: '#9db4ff',
    LOW: 10,
    LEAST: 8, // degrees: from lower it never shines, or the ground goes dark
    SKY_COLOR: '#ffffff',
    GRASS_COLOR: '#646e48',
    NIGHT_SKY_COLOR: '#9fb3e0',
    NIGHT_GRASS_COLOR: '#1d2a24',
    EXPOSURE_AT_NIGHT: 4, // × the light, when the sun is down: of the photo, not of the viewfinder
  },
};
