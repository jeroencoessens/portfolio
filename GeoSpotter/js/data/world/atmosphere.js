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
    spring: { land: '#bbd69d', forest: '#7fa866', park: '#a4cc81', meadow: '#c2dc9b', wetland: '#94b992', farmland: '#ceddab', scrub: '#b1cc94' },
    summer: { land: '#b2cf93', forest: '#6a9055', park: '#9ac379', meadow: '#b5cf8c', wetland: '#8bb18b', farmland: '#d9dcaa', scrub: '#a4c284' },
    autumn: { land: '#b9c599', forest: '#b38a5b', park: '#aabe79', meadow: '#c4bf8d', wetland: '#94a681', farmland: '#ccb789', scrub: '#b9a474' },
    winter: { land: '#b2c69a', forest: '#687c5d', park: '#9cb784', meadow: '#b0c394', wetland: '#8da58a', farmland: '#c9ceb0', scrub: '#a1b38b' },
    frost: { land: '#d2ddcc', forest: '#6d7e6b', park: '#c5d4bd', meadow: '#d9e1d4', wetland: '#bbccbe', farmland: '#dbded3', scrub: '#c6d2be' },
    snow: { land: '#f5f8fa', forest: '#59775e', park: '#eff5f8', meadow: '#fbfdff', wetland: '#e2edf4', farmland: '#f2f5f7', scrub: '#e7eef2' },
    lush: { land: '#a4c685', forest: '#628b4f', park: '#8ebd6e', meadow: '#a8c879', wetland: '#7ba77c', farmland: '#c6d798', scrub: '#92b670' },
  },
  // Everything else. Nature is saturated; streets and buildings are muted, so they recede.
  MAP: {
    sand: '#e8d9a8', rock: '#c4bcab', ice: '#f1f5f4', water: '#7fb2c6', waterLine: '#a3cad6',
    captive: '#c99a86', // zoos: a dull, uneasy red
    urban: '#d3cfba', building: '#dfdac7', buildingOutline: '#c3bda6',
    roadCasing: '#b0ab93', roadMinor: '#f8f3e4', roadMajor: '#efdfb4', path: '#f9f2dd', rail: '#aba893',
    hillShadow: '#5c6b45', hillLight: '#fbf7e2',
    train: '#5e6657', metro: '#416e8d', tram: '#c9753f', lightRail: '#7b6391',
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
    day: { sky: '#a3cbdc', horizon: '#eef2e6', fog: '#e2e8d3' },
    twilight: { sky: '#7f84ab', horizon: '#f0c096', fog: '#e4c4a4' },
    night: { sky: '#141f33', horizon: '#33455f', fog: '#232f41' },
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
    GRASS_COLOR: '#8fa566',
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
