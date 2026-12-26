// How the world looks by season, weather and time of day, as data: the colours of the map, the sky, the light, falling rain
// and snow (and what's around an animal in its photo: data/photo/surroundings.js). Both apps paint with it (exported to the Unity app as Data/atmosphere.json), so
// a colour changes here, for both. core/world/atmosphere.js has the rules: which of these goes where and when.
//
// Many tables say what something looks like under different circumstances. The first that a table has counts:
//   snow – snow on the ground (it follows the real weather and temperature, not the calendar)      wet – in rain and storm
//   frost – just above freezing      lush – the tropics, all year      then the season      any – everything else
// A mix goes FROM one colour this FAR (0…1) TO another: '#rrggbb', or the name of one in PHOTO.COLORS.

import { SURROUNDINGS } from '../photo/surroundings.js';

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
    hillShadow: '#3f6f52', hillLight: '#f2ffe6',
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

  PHOTO: SURROUNDINGS, // what's around an animal in its photo
};
