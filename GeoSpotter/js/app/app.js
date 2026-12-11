// Shared app state: every service and UI component is created here once, and the js/app/*
// feature modules import what they need from this file. Mutable "where are we" state (mode,
// map, layer…) lives on `app`. Only js/app/* and main.js know about every module; core/ has no
// idea the DOM, MapLibre or three.js exist.
//
// Feature modules (js/app/): location, map, environment, places, clearing, hud, actions, stops,
// photo, rewards, walking, buddy, care, stamps, feedback-queue, debug-hooks.

import { CONFIG } from '../config.js';
import { GameState } from '../core/game-state.js';
import { Progress } from '../core/progress.js';
import { PositionFilter } from '../core/position-filter.js';
import { Collection } from '../core/collection.js';
import { Inventory } from '../core/inventory.js';
import { Movement } from '../core/movement.js';
import { Passport } from '../core/passport.js';
import { PoiService } from '../services/poi-service.js';
import { SpawnService } from '../services/spawn-service.js';
import { WeatherService } from '../services/weather.js';
import { AreaNames } from '../services/area-names.js';
import { storage } from '../services/storage.js';
import { Screens } from '../ui/screens.js';
import { Hud } from '../ui/hud.js';
import { DebugPanel } from '../ui/debug-panel.js';
import { PhotoGame } from '../ui/photo-game.js';
import { Menus } from '../ui/menus.js';
import { ContextPopover } from '../ui/context-popover.js';
import { RewardBubbles } from '../ui/bubbles.js';
import { PlaceCard } from '../ui/place-card.js';

// Links pasted through chat apps sometimes arrive HTML-escaped (?sim=1&amp;debug=1).
export const params = new URLSearchParams(location.search.replace(/&amp;/g, '&'));
export const urlStart = (() => {
  const lat = parseFloat(params.get('lat'));
  const lng = parseFloat(params.get('lng'));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
})();

// Debug-panel settings survive reloads.
export const settings = {
  followHeading: CONFIG.CAMERA.ROTATE_WITH_HEADING,
  terrain: CONFIG.TERRAIN.ENABLED,
  tilePois: true,
  transit: false,
  reverseDrag: false,
  dragSensitivity: CONFIG.CAMERA.DRAG_SENSITIVITY,
  zoomSensitivity: CONFIG.CAMERA.ZOOM_SENSITIVITY,
  maxDrawn: CONFIG.POI.MAX_RENDERED,
  drawRadiusM: CONFIG.POI.RENDER_RADIUS_M,
  ...(storage.get('settings')?.data || {}),
};
// Saved settings migrate once when a default changes on purpose:
//   v2 (Dec 2026): the camera no longer turns with the phone by default.
//   v3 (Dec 2026): drag and zoom sensitivity back to 1.
//   v4 (Dec 2026, build 12): draw distance ×3 and more objects (far ones are pins now).
const SETTINGS_VERSION = 4;
const savedVersion = settings.v || 1;
if (savedVersion < 2) settings.followHeading = CONFIG.CAMERA.ROTATE_WITH_HEADING;
if (savedVersion < 3) {
  settings.dragSensitivity = CONFIG.CAMERA.DRAG_SENSITIVITY;
  settings.zoomSensitivity = CONFIG.CAMERA.ZOOM_SENSITIVITY;
}
if (savedVersion < 4) {
  settings.drawRadiusM = CONFIG.POI.RENDER_RADIUS_M;
  settings.maxDrawn = CONFIG.POI.MAX_RENDERED;
}
settings.v = SETTINGS_VERSION;
export const saveSettings = () => storage.set('settings', settings);
if (savedVersion < SETTINGS_VERSION && storage.get('settings')) saveSettings();

/** A {load, save} adapter for a localStorage key (PlayerPrefs / a save file in Unity). */
const saved = (key) => ({ load: () => storage.get(key)?.data, save: (d) => storage.set(key, d) });

/**
 * This device's player seed: a random uint32 made once and saved (storage key 'player'). It decides
 * shinies (core/skins.js isShiny): stable for this player and encounter, unpredictable for anyone else.
 */
export const playerSeed = (() => {
  const have = storage.get('player')?.data?.seed;
  if (Number.isInteger(have) && have >= 0 && have <= 0xffffffff) return have;
  let seed;
  try {
    seed = crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    seed = Math.floor(Math.random() * 4294967296) >>> 0;
  }
  storage.set('player', { seed });
  return seed;
})();

// --- services ----------------------------------------------------------------------------------

export const game = new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M });
export const progress = new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: CONFIG.GAME.VISIT_COOLDOWN_MS, store: saved('progress') });
export const filter = new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M });
export const poiService = new PoiService(CONFIG.POI);
export const collection = new Collection({ store: saved('collection') });
export const inventory = new Inventory({ items: CONFIG.ITEMS, store: saved('inventory') });
// Distance per biome used to live in the field guide save (before Dec 2026): carried over once.
export const movement = new Movement({ rules: CONFIG.MOVEMENT, store: saved('movement'), seedBiomes: collection.legacyWalked });
export const passport = new Passport({ store: saved('passport') });
export const weather = new WeatherService();
export const spawnService = new SpawnService({
  rules: CONFIG.SPAWNS,
  skins: CONFIG.SKINS,
  tileJsonUrl: CONFIG.MAP.TILEJSON_URL,
  stopKinds: new Set(Object.entries(CONFIG.POI_KINDS).filter(([, k]) => k.stop).map(([id]) => id)),
});
export const areaNames = new AreaNames({ tileJsonUrl: CONFIG.MAP.TILEJSON_URL });

// --- UI ------------------------------------------------------------------------------------------

export const screens = new Screens(); // intro, status and error screens
export const hud = new Hud(); // everything drawn over the map
export const debug = new DebugPanel(document.getElementById('debug'), { ...settings, radiusM: CONFIG.PROXIMITY.RADIUS_M, presets: CONFIG.SIM.PRESETS });
export const photoGame = new PhotoGame(CONFIG, inventory);
export const menus = new Menus({ cfg: CONFIG, collection, inventory, progress, movement, passport });
export const contextPopover = new ContextPopover({ cfg: CONFIG });
export const bubbles = new RewardBubbles();
export const placeCard = new PlaceCard();

/** Is a full-screen view or a menu open? (Then map taps, the action button and movement feedback wait.) */
export const overlayOpen = () => photoGame.isOpen || menus.isOpen || contextPopover.isOpen || placeCard.isOpen;

// --- mutable state -------------------------------------------------------------------------------

export const app = {
  mode: 'none', // 'gps' | 'sim'
  gps: null, // GpsProvider
  sim: null, // SimProvider
  mapView: null, // MapView (created at the first known position)
  layer: null, // ThreeLayer
  tilePois: null, // TilePoiSource
  catalog: [], // species, sorted as in catalog.js (loaded after the first paint)
  byId: new Map(), // species id → entry
  catalogVersion: null,
  rawAccuracyM: NaN,
  lastGps: null, // last filtered GPS position, for "walk virtually from my real position"
  gpsLog: [], // raw + filtered fixes, exportable from the debug panel
};

/** Where and when we are (season, daylight, realm, weather…); refreshed every few seconds. */
export const world = { ctx: null, overrides: {}, biome: undefined, at: 0 };

/** Places, wildlife and roaming animals around the player, by source. */
export const sources = { primary: [], tiles: [], spawns: [], roamers: [] };

/** The displayed avatar and camera follow (smoothed; game logic uses the filtered fix). */
export const view = {
  lat: 0,
  lng: 0,
  snap: true, // next frame jumps straight to the target (no glide)
  vN: 0, // velocity of the displayed avatar (m/s), for the follow spring
  vE: 0,
  heading: 0,
  headingSource: 'none',
  compassHeading: null,
  compassAt: 0,
  elevation: 0, // smoothed ground height under the avatar (m, exaggerated like the map)
  elevSnap: true,
  selected: null, // {id, at}: something the player tapped
  zoomBucket: null, // the map zoom in half levels, last frame (a change redraws the render set)
  renderSetAt: null, // {lat, lng} where the render set was last chosen (app/places.js)
  drawCandidates: 0, // how many objects were within draw range then (debug panel)
};

// The catalogue is a big static list: load it after the first paint.
export const catalogReady = import('../data/catalog.js')
  .then(({ CATALOG, CATALOG_VERSION }) => {
    app.catalog = CATALOG;
    app.byId = new Map(CATALOG.map((e) => [e.id, e]));
    app.catalogVersion = CATALOG_VERSION;
    spawnService.setCatalog(CATALOG);
    menus.setCatalog(CATALOG);
    contextPopover.setCatalog(CATALOG);
  })
  .catch((err) => console.error('[catalog]', err));
