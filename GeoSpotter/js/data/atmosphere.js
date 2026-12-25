// How the world looks by season, weather and time of day, as data: the colours of the map, the sky, the light, falling rain
// and snow, and the surroundings of a photo. Both apps paint with it (exported to the Unity app as Data/atmosphere.json), so
// a colour changes here, for both. core/atmosphere.js has the rules: which of these goes where and when.
//
// Many tables say what something looks like under different circumstances. The first that a table has counts:
//   snow – snow on the ground (it follows the real weather and temperature, not the calendar)      wet – in rain and storm
//   frost – just above freezing      lush – the tropics, all year      then the season      any – everything else
// A mix goes FROM one colour this FAR (0…1) TO another: '#rrggbb', or the name of one in PHOTO.COLORS.

export const ATMOSPHERE = {
  // --- the map ------------------------------------------------------------------------------------------------

  // What grows: fresh in spring, golden in autumn. A mild winter keeps normal green grass, dark woods and resting fields.
  NATURE: {
    spring: { land: '#a9e394', forest: '#4fb866', park: '#7fdc78', meadow: '#b4e88a', wetland: '#6cc7a5', farmland: '#cde69a', scrub: '#9fd98a' },
    summer: { land: '#9fdc88', forest: '#3a9f57', park: '#6fd472', meadow: '#a6dc78', wetland: '#5fbfa0', farmland: '#dfe396', scrub: '#8fcf78' },
    autumn: { land: '#bccf8a', forest: '#c98a3a', park: '#a9c95a', meadow: '#cfc676', wetland: '#8fb17a', farmland: '#dcbc72', scrub: '#c9a85a' },
    winter: { land: '#a1d68b', forest: '#4f8a5f', park: '#79c97a', meadow: '#a3d27f', wetland: '#6bb59a', farmland: '#cfd7a0', scrub: '#91c27e' },
    frost: { land: '#c9e0cc', forest: '#5d8270', park: '#b9d8bd', meadow: '#d2e4d3', wetland: '#acd0c8', farmland: '#dadfcf', scrub: '#bdd5bd' },
    snow: { land: '#f4f8fb', forest: '#4a7a62', park: '#eef5f9', meadow: '#fbfdff', wetland: '#e0eef6', farmland: '#f1f5f8', scrub: '#e6eef3' },
    lush: { land: '#86d57e', forest: '#1f9a55', park: '#52cf6b', meadow: '#93d661', wetland: '#3fb594', farmland: '#c6e07e', scrub: '#71c565' },
  },
  // Everything else. Nature is saturated; streets and buildings are muted, so they recede.
  MAP: {
    sand: '#f1df9c', rock: '#c9c4b8', ice: '#f4f9fc', water: '#3fb6ec', waterLine: '#71cff4',
    captive: '#d9a59c', // zoos: a dull, uneasy red
    urban: '#c4d3c1', building: '#d6dccf', buildingOutline: '#bcc5b6',
    roadCasing: '#a9b8a6', roadMinor: '#f7f5ec', roadMajor: '#f3e7bd', path: '#fbf7e6', rail: '#a9b4ac',
    label: '#2f5d3a', labelHalo: '#effbe9', hillShadow: '#3f6f52', hillLight: '#f2ffe6',
    train: '#4f5d63', metro: '#2f6fe0', tram: '#ff7a1a', lightRail: '#9b51e0',
  },
  // What else changes: white snow has clear light-blue ice, and darker slate streets so the town still reads.
  MAP_IN: {
    snow: {
      urban: '#e4ebf1', building: '#d6dfe7', buildingOutline: '#b4c1cd',
      roadCasing: '#6d7e8e', roadMajor: '#97a6b4', roadMinor: '#aebac6', path: '#d9e1e8', rail: '#8794a1',
      water: '#b4e2f7', waterLine: '#86cdee', sand: '#eef1f2', hillShadow: '#9cb5ca', hillLight: '#ffffff',
    },
    frost: { water: '#7fc8ea', waterLine: '#a7dbf2', hillShadow: '#6f8f86' },
  },
  // Wet ground reads a little darker: these on the map, and the ground of a photo.
  WET: { INK: '#25323a', MAP: 0.12, GRASS: 0.12, SOIL: 0.1, OF_MAP: ['land', 'forest', 'park', 'meadow', 'farmland', 'scrub', 'urban', 'roadMinor', 'roadMajor', 'path'] },
  // Twilight and night pull every colour toward a deep blue ink.
  DARK: { INK: '#101c33', BY: { day: 0, twilight: 0.2, night: 0.45 } },

  SKY: {
    day: { sky: '#7ccfff', horizon: '#e4f8ff', fog: '#d4f2e2' },
    twilight: { sky: '#6f7fc4', horizon: '#ffc58f', fog: '#f2c9a8' },
    night: { sky: '#0e1d3a', horizon: '#2a3f6e', fog: '#1d2c4a' },
  },
  // The weather's own sky by day; later it goes this far towards the one above.
  WEATHER_SKY: {
    cloudy: { sky: '#9fb6c8', horizon: '#dfe6ea', fog: '#dde5e3' },
    rain: { sky: '#74889a', horizon: '#b7c2ca', fog: '#b9c4c7' },
    storm: { sky: '#46525e', horizon: '#7d8890', fog: '#7f8a8e' },
    snow: { sky: '#c2d2e0', horizon: '#eef3f8', fog: '#f1f5f9' },
    fog: { sky: '#c3ccd2', horizon: '#dde2e5', fog: '#d8dde0' },
  },
  WEATHER_SKY_DARKER: { day: 0, twilight: 0.5, night: 0.75 },
  // Where the map starts to fade into the fog and where that turns into the horizon: 0 = the middle of the map, 1 = the horizon.
  FOG_FROM: { rain: 0.45, storm: 0.45, snow: 0.45, fog: 0.12, any: 0.7 },
  HORIZON_FROM: { fog: 1, any: 0.6 },

  // --- the light on the map -------------------------------------------------------------------------------------

  // Models are lit by the sky (from above; from below comes what the grass gives back) and by a sun with three flat steps.
  LIGHT: {
    STEPS: [110, 190, 255], // turned away from the sun, from the side, towards it (255 = all of it)
    FROM: [-0.6, 1, 0.4], // x east, y up, z south: high in the west, a little to the south
    SKY_COLOR: '#ffffff',
    GRASS_COLOR: '#6fae7a',
    BY: { day: { SKY: 2.2, SUN: 2.4, COLOR: '#ffffff' }, twilight: { SKY: 1.7, SUN: 1.6, COLOR: '#ffd2a8' }, night: { SKY: 1.1, SUN: 0.7, COLOR: '#9db4ff' } },
    SNOW_COLOR: '#eef4ff', // the sun by day over snow
    DIM: { cloudy: 0.85, fog: 0.8, rain: 0.7, snow: 0.85, storm: 0.55, any: 1 }, // the sun behind clouds…
    SKY_KEEPS: 0.6, // …but this much of the sky's light doesn't mind them
  },

  // --- falling rain and snow: a box around you (metres) -------------------------------------------------------------

  FALLING: {
    WIDE: 150,
    HIGH: 55,
    MAX_SCALE: 1.8, // zoomed out further than this it would look like a small cloud
    COLOR: '#cfe0ee',
    // drops; how clear; metres a second down and sideways; the length of a streak
    RAIN: { rain: { DROPS: 1400, OPACITY: 0.5, SPEED: 19, DRIFT: 2.5, STREAK: 1.3 }, storm: { DROPS: 2400, OPACITY: 0.7, SPEED: 26, DRIFT: 6, STREAK: 1.8 } },
    SNOW: { FLAKES: 1800, SPEED: 1.2, SPEED_MORE: 0.7, SWAY: 0.75, SIZE: 4 }, // each flake a little different; its size in points
  },

  // --- the surroundings of a photo -------------------------------------------------------------------------------------

  PHOTO: {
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
  },
};
