// What's around an animal in its photo, as data: the colours of the ground and what grows there, the sky, the light, by season, weather
// and time of day, and what each biome has. Both apps paint with it (part of Data/atmosphere.json in the Unity app). How such a table
// is read: data/world/atmosphere.js; the rules: core/world/atmosphere.js backdropFor and photoLight.

export const SURROUNDINGS = {
  // The colours on and around the ground.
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
  },
  // The grass of a biome: what its colours mix with, and how far under snow.
  GRASS_OF: {
    forest: { grassLight: { TO: 'grassDark', FAR: 0.3, IN_SNOW: 0.3 }, grassDark: { TO: '#456234', FAR: 0.25, IN_SNOW: 0.25 } },
    meadow: { grassLight: { TO: '#c6d281', FAR: 0.18, IN_SNOW: 0 } },
    wetland: { grassLight: { TO: '#80ab8c', FAR: 0.25, IN_SNOW: 0 }, grassDark: { TO: '#55755e', FAR: 0.3, IN_SNOW: 0 } },
    mountain: { grassLight: { TO: '#a4a695', FAR: 0.35, IN_SNOW: 0.1 }, grassDark: { TO: '#767c6c', FAR: 0.35, IN_SNOW: 0.1 } },
    urban: { grassLight: { TO: '#9bb680', FAR: 0.2, IN_SNOW: 0 } },
  },
  // Mixed from the colours above.
  BUSH: { snow: { FROM: '#eaf0f4', TO: '#eaf0f4', FAR: 0 }, any: { FROM: 'grassDark', TO: '#44673c', FAR: 0.35 } },
  HILL_NEAR: {
    mountain: { FROM: 'grassDark', TO: '#7e8578', FAR: 0.4 },
    beach: { FROM: 'grassLight', TO: '#c7c28b', FAR: 0.3 },
    farmland: { FROM: 'grassLight', TO: 'crop', FAR: 0.35 },
    any: { FROM: 'grassDark', TO: 'grassLight', FAR: 0.35 },
  },
  HILL_FAR: { FROM: 'grassDark', TO: '#6785a0', FAR: 0.45 },
  // Water is the map's, so much richer; deeper towards the middle.
  WATER_RICHER: 1.1,
  WATER_DEEP: { snow: { TO: '#9fc9de', FAR: 0.3 }, any: { TO: '#3f7690', FAR: 0.45 } },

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
  FLOWERS_IN_THE_DARK: 0.8, // they keep a little more of their colour than the rest
  BUILDINGS: ['#f1e4cf', '#e8d3c0', '#d9e2e8', '#f3d9b8', '#cfd8cd', '#e9c9b6'],
  // How many flowers (0…1): what the season gives × what the biome has room for.
  BLOOM: { snow: 0, lush: 0.8, spring: 0.85, summer: 0.75, autumn: 0.25, any: 0.05 },
  BLOOM_OF: { meadow: 1.4, park: 1.1, farmland: 0.7, forest: 0.45, wetland: 0.6, mountain: 0.8, urban: 0.7, beach: 0.3, any: 0.6 },
  PALMS: { tropical: 16, subtropical: 6, any: 0 }, // on a beach, by how warm it is there
  PINES: { tropical: 0, any: 1 }, // …and how much of a wood's share of them

  // The sky is the map's, deeper overhead on a dry day, and all of it from so many degrees above the horizon.
  DEEPER_SKY: { clear: { TO: '#5f9fc4', FAR: 0.5 }, cloudy: { TO: '#86aac2', FAR: 0.35 } },
  SKY_FROM_DEG: { dry: 15, day: 20, twilight: 21, night: 24 },
  // How far you see (metres), further in clear mountain air, and what's left of the sun.
  HORIZON_M: { fog: 95, storm: 300, rain: 380, snow: 360, cloudy: 700, any: 820 },
  MOUNTAIN_AIR: 1.25,
  SUN: { fog: 0.7, storm: 0.55, rain: 0.65, snow: 0.75, cloudy: 0.8, any: 1 },
  WATER_OF: { water: 'lake', beach: 'sea', wetland: 'pond' },

  // The light of the real sun, or a dim blue moonlight when it's down.
  LIGHT: {
    UP: { SUN: 2.8, SKY: 1.1 },
    DOWN: { SUN: 0.8, SKY: 0.55 },
    SUN_COLOR: '#fff6e8',
    LOW_COLOR: '#ffd2a0', // under LOW degrees
    MOON_COLOR: '#9db4ff',
    LOW: 10,
    LEAST: 8, // it never shines from lower than this: the ground would go dark
    SKY_COLOR: '#ffffff',
    GRASS_COLOR: '#646e48',
    NIGHT_SKY_COLOR: '#9fb3e0',
    NIGHT_GRASS_COLOR: '#1d2a24',
    EXPOSURE_AT_NIGHT: 4, // a photo is exposed longer when the sun is down: it shows what you hardly saw through the viewfinder
  },
};
