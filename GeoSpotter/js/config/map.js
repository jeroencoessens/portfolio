// The map, the camera and how things on it look in 3D.

import { MAP_CLASSES } from './world.js';

export const MAP = {
  // OpenFreeMap: free, no API key, no request limits (https://openfreemap.org).
  // Vector tiles use the OpenMapTiles schema; the style in render/map/map-style.js
  // is our own, so we can make it look like a game instead of a road map.
  TILEJSON_URL: 'https://tiles.openfreemap.org/planet',
  GLYPHS_URL: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  // Pokémon GO-style camera: pinch/scroll moves the camera along ONE curve that couples
  // zoom and tilt. Zoomed in, the camera drops low behind you and tilts up until the
  // horizon and sky show; zoomed out it rises and tilts toward straight down. Unlike
  // Pokémon GO it keeps going to a bird's-eye view, to plan a walk.
  START_ZOOM: 17.1, // 25 % further back than the old 17.4 (log2(1.25) ≈ 0.32 zoom levels)
  MIN_ZOOM: 13.2, // bird's-eye: a few kilometres across
  MAX_ZOOM: 19.2,
  // [zoom, tilt in degrees from straight down], eased between the stops.
  // Tilt starts early (Pokémon GO is already well tilted at its farthest zoom) and reaches the
  // horizon at zoom 18; above that only the distance changes. (Dec 2026: 25 % faster than the
  // old curve, whose stops sat at 14.2 / 15.2 / 16.2 / 17.2 / 18.3 / 19.2.)
  PITCH_CURVE: [[13.2, 0], [14.0, 26], [14.8, 45], [15.6, 57], [16.4, 64], [17.3, 72], [18.0, 79]],
  // The player sits this far below the screen centre (fraction of the viewport height)
  // when the camera is tilted; it slides to the centre as the view turns top-down.
  PLAYER_SCREEN_OFFSET: 0.15,
  // Objects grow when you zoom out below this zoom, so they stay visible from the sky
  // (×2 per zoom level × this factor, capped).
  OBJECT_ZOOM_REF: 16.4,
  OBJECT_ZOOM_GROWTH: 0.75,
  OBJECT_ZOOM_MAX_SCALE: 7,
  MAX_PIXEL_RATIO: 2, // caps GPU load on high-DPI phones
};

const [MAJOR, MINOR] = [['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], ['minor', 'service', 'track', 'busway', 'raceway']];

// What's drawn of the tiles (OpenMapTiles' layers and classes: https://openmaptiles.org/schema/), from the bottom up; nothing that's in
// a tunnel. Both apps draw it from this list.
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
  // Nature reserves and national parks: a soft wash and a dashed edge, so you can see you're inside one.
  { id: 'nature-reserve', from: 'park', opacity: 0.25, colour: 'meadow' },
  { id: 'nature-reserve-edge', from: 'park', opacity: 0.7, colour: 'forest', width: [1, 4], dash: [3, 2] },
  { id: 'waterway', from: 'waterway', colour: 'waterLine', width: [1.5, 12] },
  { id: 'water', from: 'water', colour: 'water', outline: 'waterLine' },
  { id: 'building', from: 'building', opacity: 0.7, colour: 'building', outline: 'buildingOutline' }, // muted, so nature and what's on the map stand out
  // Roads: their casings first.
  { id: 'road-major-casing', from: 'transportation', colours: { roadCasing: MAJOR }, width: [4, 64], round: true },
  { id: 'road-minor-casing', from: 'transportation', colours: { roadCasing: MINOR }, width: [2.5, 44], round: true },
  { id: 'path', from: 'transportation', opacity: 0.9, colours: { path: ['path', 'pedestrian'] }, width: [1, 12], round: true },
  { id: 'rail', from: 'transportation', colours: { rail: ['rail', 'transit'] }, width: [1, 6], dash: [2, 2] },
  { id: 'road-minor', from: 'transportation', colours: { roadMinor: MINOR }, width: [1.5, 36], round: true },
  { id: 'road-major', from: 'transportation', colours: { roadMajor: MAJOR }, width: [3, 54], round: true },
];

export const CAMERA = {
  // Drag spins the world like a turntable around the player: the ground under your finger
  // follows it (Pokémon GO).
  DRAG_ROTATE_DEG_PER_PX: 0.3, // only used right next to the player, where angles are noisy
  // Sensitivity multipliers (also sliders in the debug panel; your choice is remembered).
  DRAG_SENSITIVITY: 1, // 1 = the world turns exactly as far as your finger travels around you
  ZOOM_SENSITIVITY: 1, // pinch / scroll / trackpad zoom speed
  SPIN_FRICTION: 4.5, // a flick keeps spinning; higher = stops sooner (per second)
  MAX_SPIN_DEG_PER_S: 300,
  KEY_ROTATE_DEG_PER_S: 90, // Q / E on desktop
  ZOOM_SHARPNESS: 10, // how fast scroll-wheel zoom eases in (per second)
  // Zooming with one finger (core/map/tap-zoom.js): tap, tap again within MS and APART_PX, hold, and slide down (closer) or up (further).
  // LEVEL_PX is one zoom level (MapLibre's own takes 128: here the whole way out has to fit under one thumb); a double tap that doesn't
  // slide is one STEP closer.
  TAP_ZOOM: { MS: 300, APART_PX: 40, SLIDE_PX: 4, LEVEL_PX: 96, STEP: 1 },
  // Off: the compass only turns your character, never the camera. Debug option to turn it on.
  ROTATE_WITH_HEADING: false,
  HEADING_SMOOTH_TIME_S: 0.6,
  HEADING_RESUME_MS: 4000, // after you rotate by hand, heading-follow waits this long
  // GPS display smoothing (spring time, seconds): the avatar and the locked camera follow
  // where the filter predicts you are. Standing still, GPS drift is pure noise, so the
  // spring gets softer; walking, it tightens so the avatar doesn't lag behind.
  FOLLOW_SMOOTH_TIME_S: 1.0,
  REST_SMOOTH_TIME_S: 2.5,
  // The camera orbits the player's own ground height (smoothed), not whatever terrain
  // happens to be under the screen centre, so slopes don't make the view bob.
  ELEVATION_SHARPNESS: 3,
};

// Gentle relief from a free elevation model (Mapterhorn: no key, no rate limit,
// commercial use OK — https://mapterhorn.com/faq). Toggle it in the debug panel.
export const TERRAIN = {
  DEM_TILEJSON_URL: 'https://tiles.mapterhorn.com/tilejson.json',
  // Finest elevation tiles to fetch. z12 (~12 m per pixel) is plenty for gentle relief and exists everywhere on
  // land; finer ones only in some countries (elsewhere every request is a 404). One tile covers a whole
  // neighbourhood, so the heights around you stay loaded.
  DEM_MAX_ZOOM: 12,
  EXAGGERATION: 1.3, // 1 = real heights. Keep it low: this is texture, not a mountain sim
  HILLSHADE_EXAGGERATION: 0.25, // soft shading on slopes, visible even when heights are small
};

export const RENDER = {
  // Location games exaggerate object size so things read from a tilted camera.
  // Multiplies every POI and the avatar (on top of their own `scale`).
  WORLD_SCALE: 2.4,
  // Level of detail: core/map/render-set.js decides, both apps draw it the same way.
  //   full  – everything in reach, roaming animals and the nearest things within FULL_M, up to FULL_MAX:
  //           the whole model with its moving parts and effects (a few draw calls each)
  //   model – everything else up to MODEL_M: the same model in one piece with fewer triangles, still
  //           moving a little (one draw call for all of a kind), so what you see is what is there
  //   low   – beyond that, out to the horizon: the same again, in as few triangles as it takes to recognise it,
  //           without its ring, shadow and gem
  FULL_M: 130,
  FULL_MAX: 32,
  FULL_HYSTERESIS_M: 15, // switch at ± this, so nothing flickers at the edge
  MODEL_M: 600,
  MODEL_HYSTERESIS_M: 25,
  MODEL_DETAIL: 0.55, // share of the full model's roundness (segments)
  LOW_DETAIL: 0.3,
  LOW_MIN_PART: 0.16, // …and parts smaller than this share of the model's height are left out
  // Far models grow with (distance / FULL_M)^MODEL_GROWTH, up to MODEL_MAX_GROWTH, so you can still
  // tell what they are.
  MODEL_GROWTH: 0.3,
  MODEL_MAX_GROWTH: 2.4,
  // Zooming out makes everything grow (MAP.OBJECT_ZOOM_…), but these only take this share of it, or they'd cover the map: animals
  // you don't recognise yet, and rescue places without a beam of their own (most enclosures of a zoo).
  QUIET_GROWTH: 0.4,
  BEAM_SPACING_M: 90, // rescue places closer together than this share one light beam
  RARE_SPACING_M: 400, // and the rarest animal within this has one of its own, a slim gold one: something to walk to, before you know what it is
  // Further away than this an animal is only a dark shape: you find out who it is by walking there (owner, Dec 2026). The same as
  // your reach, so it shows itself at the moment you can do something. Plants, trees and fungi always show.
  KNOW_M: 100,
  // Frames per second: smooth while the view moves or something happens, calmer otherwise (battery, heat).
  MAX_FPS: 60,
  CALM_FPS: 30,
};

// Player avatar.
export const PLAYER = {
  scale: 1.5, // relative to WORLD_SCALE; a bit larger than POIs so you never lose yourself
  bodyColor: '#b5503a',
};

export const COLORS = {
  POI_NEAR: '#eab94e', // material colour of a POI while the player is in range (gold = "you can act")
  POI_NEAR_EMISSIVE: '#5a3d08', // extra glow while in range
  POI_DONE: '#c3c1b0', // ring colour once liberated
  POI_VISITED: '#a79ac0', // a stop just after a visit (fades back to its own colour)
  HIDDEN: '#4c5248', // an animal too far away to tell what it is (RENDER.KNOW_M): a dark shape…
  HIDDEN_RING: '#868b7d', // …with a grey ring; only a light can say it's a rare one
  SOUGHT: '#4f9fd6', // what you look out for: its ring, the pin over it, and the light over the nearest one
  PLAYER_RANGE_RING: '#fffcf3', // ring on the ground showing the proximity radius
  ACCURACY_CIRCLE: '#416e8d', // GPS accuracy disc
};
