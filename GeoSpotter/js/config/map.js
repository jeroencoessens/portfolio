// The map, the camera and how things on it look in 3D.

import { MAP_CLASSES } from './world.js';

export const MAP = {
  // OpenFreeMap: free, no key, no request limits (https://openfreemap.org). Its tiles have the OpenMapTiles schema.
  TILEJSON_URL: 'https://tiles.openfreemap.org/planet',
  GLYPHS_URL: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  START_ZOOM: 17.1,
  MIN_ZOOM: 13.2, // bird's-eye: a few kilometres across
  MAX_ZOOM: 19.2,
  // Zoom and tilt are one movement: [zoom, degrees from straight down], eased in between. From zoom 18 on only the distance changes.
  PITCH_CURVE: [[13.2, 0], [14.0, 26], [14.8, 45], [15.6, 57], [16.4, 64], [17.3, 72], [18.0, 79]],
  // You stand this far below the middle of the screen (share of its height) when the camera is tilted, in the middle when it looks straight down.
  PLAYER_SCREEN_OFFSET: 0.15,
  // Below this zoom everything on the map grows, so you still see it from the sky: ×2 per zoom level × GROWTH, up to MAX_SCALE.
  OBJECT_ZOOM_REF: 16.4,
  OBJECT_ZOOM_GROWTH: 0.75,
  OBJECT_ZOOM_MAX_SCALE: 7,
  MAX_PIXEL_RATIO: 2, // so many dots for each px at most: for the map, and for everything else that's drawn
};

const [MAJOR, MINOR] = [['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], ['minor', 'service', 'track', 'busway', 'raceway']];

// What's drawn of the tiles (layers and classes: https://openmaptiles.org/schema/), from the bottom up; nothing that's in a tunnel.
//   from      a layer of the tiles
//   colours   a colour of the season's palette (data/world/atmosphere.js) → the classes that have it. For grass: its subclasses
//   colour    …of everything else in that layer; without one, nothing else of it is drawn
//   outline   a thin line round it (the app: a building's walls)
//   width     it's a line, this many px wide at zoom 14 and at zoom 20; dash: on and off, in widths; round: its ends and corners
export const MAP_LAYERS = [
  { id: 'landuse', from: 'landuse', opacity: 0.9, colours: { park: ['pitch', 'playground', 'cemetery', 'park'], captive: ['zoo'], farmland: ['farmland', 'farmyard', 'orchard', 'vineyard'] }, colour: 'urban' },
  {
    id: 'landcover', from: 'landcover', colours: { forest: ['wood'], wetland: ['wetland'], farmland: ['farmland'], sand: ['sand'], rock: ['rock'], ice: ['ice'] },
    grass: { park: MAP_CLASSES.PARK_GRASS, scrub: ['scrub', 'heath', 'fell'] }, colour: 'meadow',
  },
  { id: 'nature-reserve', from: 'park', opacity: 0.25, colour: 'meadow' },
  { id: 'nature-reserve-edge', from: 'park', opacity: 0.7, colour: 'forest', width: [1, 4], dash: [3, 2] },
  { id: 'waterway', from: 'waterway', colour: 'waterLine', width: [1.5, 12] },
  { id: 'water', from: 'water', colour: 'water', outline: 'waterLine' },
  { id: 'building', from: 'building', opacity: 0.7, colour: 'building', outline: 'buildingOutline' },
  // Roads: their casings first.
  { id: 'road-major-casing', from: 'transportation', colours: { roadCasing: MAJOR }, width: [4, 64], round: true },
  { id: 'road-minor-casing', from: 'transportation', colours: { roadCasing: MINOR }, width: [2.5, 44], round: true },
  { id: 'path', from: 'transportation', opacity: 0.9, colours: { path: ['path', 'pedestrian'] }, width: [1, 12], round: true },
  { id: 'rail', from: 'transportation', colours: { rail: ['rail', 'transit'] }, width: [1, 6], dash: [2, 2] },
  { id: 'road-minor', from: 'transportation', colours: { roadMinor: MINOR }, width: [1.5, 36], round: true },
  { id: 'road-major', from: 'transportation', colours: { roadMajor: MAJOR }, width: [3, 54], round: true },
];

export const CAMERA = {
  // Dragging turns the world around you like a turntable: the ground stays under your finger.
  DRAG_ROTATE_DEG_PER_PX: 0.3, // only right next to you, where the angle of a finger is noise
  DRAG_SENSITIVITY: 1, // 1 = exactly as far as your finger travels around you (a slider in the debug panel, and so is the next one)
  ZOOM_SENSITIVITY: 1,
  SPIN_FRICTION: 4.5, // a flick keeps spinning; higher = stops sooner (per second)
  MAX_SPIN_DEG_PER_S: 300,
  KEY_ROTATE_DEG_PER_S: 90, // Q / E on desktop
  ZOOM_SHARPNESS: 10, // how fast scroll-wheel zoom eases in (per second)
  // Zooming with one finger: tap, tap again within MS and APART_PX, hold, and slide down (closer) or up. LEVEL_PX: one zoom level; STEP: a double tap
  // that doesn't slide.
  TAP_ZOOM: { MS: 300, APART_PX: 40, SLIDE_PX: 4, LEVEL_PX: 96, STEP: 1 },
  ROTATE_WITH_HEADING: false, // does the compass turn the camera too, not only you? (an option in the debug panel)
  HEADING_SMOOTH_TIME_S: 0.6,
  HEADING_RESUME_MS: 4000, // after you rotate by hand, heading-follow waits this long
  // How softly you and the camera follow where the filter says you are (spring time): softer at rest, where all movement is noise.
  FOLLOW_SMOOTH_TIME_S: 1.0,
  REST_SMOOTH_TIME_S: 2.5,
  ELEVATION_SHARPNESS: 3, // how fast the camera follows the height of the ground you stand on (per second)
};

// Relief, from Mapterhorn: free, no key, no rate limit, commercial use is fine (https://mapterhorn.com/faq).
export const TERRAIN = {
  DEM_TILEJSON_URL: 'https://tiles.mapterhorn.com/tilejson.json',
  DEM_MAX_ZOOM: 12, // about 12 m per pixel; finer ones exist only in some countries (elsewhere every request is a 404)
  EXAGGERATION: 1.3, // 1 = real heights
  HILLSHADE_EXAGGERATION: 0.25,
};

export const RENDER = {
  WORLD_SCALE: 2.4, // everything on the map is this much larger than life, on top of its own `scale`
  // Level of detail (core/map/render-set.js):
  //   full   everything in reach, roaming animals and the nearest within FULL_M, up to FULL_MAX: with moving parts and effects (a few draw calls each)
  //   model  up to MODEL_M: in one piece, fewer triangles, still moving a little (one draw call for all of a kind)
  //   low    out to the horizon: as few triangles as it takes to recognise it, without ring, shadow and gem
  FULL_M: 130,
  FULL_MAX: 32,
  FULL_HYSTERESIS_M: 15, // switch at ± this, so nothing flickers at the edge
  MODEL_M: 600,
  MODEL_HYSTERESIS_M: 25,
  MODEL_DETAIL: 0.55, // share of the full model's roundness (segments)
  LOW_DETAIL: 0.3,
  LOW_MIN_PART: 0.16, // …and parts smaller than this share of the model's height are left out
  // Far models grow with (distance / FULL_M)^MODEL_GROWTH, up to MODEL_MAX_GROWTH.
  MODEL_GROWTH: 0.3,
  MODEL_MAX_GROWTH: 2.4,
  // Of the growing as you zoom out (MAP.OBJECT_ZOOM_…) this share for what would cover the map: dark shapes, and rescue places without a beam of their own.
  QUIET_GROWTH: 0.4,
  BEAM_SPACING_M: 90, // rescue places closer together than this share one light beam
  RARE_SPACING_M: 400, // the rarest animal within this has a slim gold one, also while you don't know what it is
  KNOW_M: 100, // further away an animal is only a dark shape (plants always show). The same as your reach: it shows itself when you can do something
  MAX_FPS: 60, // while the view moves or something happens…
  CALM_FPS: 30, // …and otherwise (battery, heat)
};

export const PLAYER = {
  scale: 1.5, // relative to WORLD_SCALE
  bodyColor: '#b5503a',
};

export const COLORS = {
  POI_NEAR: '#eab94e', // in reach: gold is what you can do something with…
  POI_NEAR_EMISSIVE: '#5a3d08', // …and its glow
  POI_DONE: '#c3c1b0', // ring colour once liberated
  POI_VISITED: '#a79ac0', // a stop just after a visit (fades back to its own colour)
  HIDDEN: '#4c5248', // an animal too far away to tell what it is (RENDER.KNOW_M): a dark shape…
  HIDDEN_RING: '#868b7d', // …with a grey ring; only a light can say it's a rare one
  SOUGHT: '#4f9fd6', // what you look out for: its ring, the pin over it, and the light over the nearest one
  PLAYER_RANGE_RING: '#fffcf3', // ring on the ground showing the proximity radius
  ACCURACY_CIRCLE: '#416e8d', // GPS accuracy disc
};
