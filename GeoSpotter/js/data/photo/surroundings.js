// What's around an animal in its photo, as data: the colours of the ground and what grows there, the sky, the light, by season, weather
// and time of day, and what each biome has. Both apps paint with it (part of Data/atmosphere.json in the Unity app). How such a table
// is read: data/world/atmosphere.js; the rules: core/world/atmosphere.js backdropFor and photoLight.

export const SURROUNDINGS = {
  // The colours on and around the ground.
  COLORS: {
    grassLight: { snow: '#f7fbfe', frost: '#d3e6da', lush: '#72d85a', spring: '#93dc5c', summer: '#86d150', autumn: '#b4c45a', winter: '#9db57c' },
    grassDark: { snow: '#dde8f1', frost: '#a3c4b4', lush: '#2fa34a', spring: '#5cb846', summer: '#4a9e38', autumn: '#8a9a3e', winter: '#6e8c58' },
    grassDry: { snow: '#eef4f8', frost: '#e2ebe3', lush: '#a9d85c', spring: '#b9d870', summer: '#b8cc5c', autumn: '#d1b45e', winter: '#b6b585' },
    soil: { snow: '#e6edf2', wet: '#7a6448', any: '#a58a5e' },
    litter: { snow: '#edf2f6', autumn: '#c9762f', any: '#8c7048' },
    sand: { snow: '#eef1f2', any: '#f2dfa4' },
    sandDark: { snow: '#dfe6ea', wet: '#c9ad78', any: '#dcc283' },
    paving: { snow: '#e4ebf1', any: '#cfcabe' },
    gravel: { snow: '#e8eef2', wet: '#c9b88e', any: '#e6d6aa' },
    crop: { snow: '#f1f5f8', lush: '#86d257', spring: '#9ad85a', summer: '#e8c65a', autumn: '#cfa24e', any: '#a88e68' },
    cropDark: { snow: '#dfe8ee', summer: '#c9a443', any: '#8c6e4a' },
    foam: { snow: '#f4f9fc', any: '#f2fbff' },
    conifer: { snow: '#e2ebf1', frost: '#5f8d76', winter: '#2c5f42', any: '#2f7046' },
    trunk: { snow: '#6b5644', any: '#7a5a3c' },
    reed: { snow: '#d9d2b8', autumn: '#c9b46a', winter: '#c9b46a', any: '#8fbf5a' },
    reedHead: { any: '#7a4f2e' },
    rock: { snow: '#d8dee3', any: '#a9a497' },
    lilyPad: { snow: '#e3ecf2', any: '#4fa64a' },
    hay: { any: '#e2c069' },
    fence: { any: '#8a6a48' },
    roof: { snow: '#f3f7fa', any: '#b8705a' },
    mountainRock: { any: '#8f96a3' },
    mountainSnow: { any: '#f6f9fc' },
  },
  // The grass of a biome: what its colours mix with, and how far under snow.
  GRASS_OF: {
    forest: { grassLight: { TO: 'grassDark', FAR: 0.3, IN_SNOW: 0.3 }, grassDark: { TO: '#2f6a2e', FAR: 0.25, IN_SNOW: 0.25 } },
    meadow: { grassLight: { TO: '#c8d85a', FAR: 0.18, IN_SNOW: 0 } },
    wetland: { grassLight: { TO: '#5fb59a', FAR: 0.25, IN_SNOW: 0 }, grassDark: { TO: '#3c7d6a', FAR: 0.3, IN_SNOW: 0 } },
    mountain: { grassLight: { TO: '#a7aa92', FAR: 0.35, IN_SNOW: 0.1 }, grassDark: { TO: '#77806a', FAR: 0.35, IN_SNOW: 0.1 } },
    urban: { grassLight: { TO: '#8fbf73', FAR: 0.2, IN_SNOW: 0 } },
  },
  // Mixed from the colours above.
  BUSH: { snow: { FROM: '#e9f0f5', TO: '#e9f0f5', FAR: 0 }, any: { FROM: 'grassDark', TO: '#2f6b3a', FAR: 0.35 } },
  HILL_NEAR: {
    mountain: { FROM: 'grassDark', TO: '#7d8a78', FAR: 0.4 },
    beach: { FROM: 'grassLight', TO: '#c9c27a', FAR: 0.3 },
    farmland: { FROM: 'grassLight', TO: 'crop', FAR: 0.35 },
    any: { FROM: 'grassDark', TO: 'grassLight', FAR: 0.35 },
  },
  HILL_FAR: { FROM: 'grassDark', TO: '#5f86a8', FAR: 0.45 },
  // Water is the map's, so much richer; deeper towards the middle.
  WATER_RICHER: 1.1,
  WATER_DEEP: { snow: { TO: '#9fc9de', FAR: 0.3 }, any: { TO: '#1c6fae', FAR: 0.45 } },

  CROWNS: {
    lush: ['#2fa04a', '#3fb85a', '#1f8a45', '#4cc860'],
    spring: ['#7fd055', '#98dc62', '#6cc04c', '#a9e070'],
    summer: ['#4f9e3c', '#5cb046', '#3f8a35', '#6abb4e'],
    autumn: ['#e8892c', '#d4502a', '#efb53a', '#b9652a', '#9aa040', '#e06a2e'],
    winter: ['#6f8a52', '#5f7a48'],
  },
  FROSTED_CROWNS: { TO: '#dfeee8', FAR: 0.4 },
  BLOSSOM: { snow: [], lush: [], spring: ['#f9c4d8', '#ffffff', '#f4a6c4'], any: [] },
  FLOWERS: {
    snow: [],
    lush: ['#ff4f7b', '#ffd23f', '#ff8a2a', '#ffffff', '#c86bff'],
    spring: ['#ffffff', '#ffe14d', '#f7a8c8', '#b48cff', '#ffd1e6'],
    summer: ['#ff5a5a', '#ffd23f', '#ffffff', '#b48cff', '#ff9a3c', '#ff7eb6'],
    autumn: ['#e8b23a', '#b48cff', '#ffffff'],
    winter: ['#ffffff'],
  },
  FLOWERS_IN_THE_DARK: 0.8, // they keep a little more of their colour than the rest
  BUILDINGS: ['#f1e4cf', '#e8d3c0', '#d9e2e8', '#f3d9b8', '#cfd8cd', '#e9c9b6'],
  // How many flowers (0…1): what the season gives × what the biome has room for.
  BLOOM: { snow: 0, lush: 0.8, spring: 0.85, summer: 0.75, autumn: 0.25, any: 0.05 },
  BLOOM_OF: { meadow: 1.4, park: 1.1, farmland: 0.7, forest: 0.45, wetland: 0.6, mountain: 0.8, urban: 0.7, beach: 0.3, any: 0.6 },

  // The sky is the map's, deeper overhead on a dry day, and all of it from so many degrees above the horizon.
  DEEPER_SKY: { clear: { TO: '#2f95ee', FAR: 0.5 }, cloudy: { TO: '#6fa6d6', FAR: 0.35 } },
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
    GRASS_COLOR: '#55704f',
    NIGHT_SKY_COLOR: '#9fb3e0',
    NIGHT_GRASS_COLOR: '#1d2a24',
    EXPOSURE_AT_NIGHT: 4, // a photo is exposed longer when the sun is down: it shows what you hardly saw through the viewfinder
  },
};
