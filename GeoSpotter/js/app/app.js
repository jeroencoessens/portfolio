// Shared app state: every service and UI component is created here once, and the js/app/*
// feature modules import what they need from this file. Mutable "where are we" state (mode,
// map, layer…) lives on `app`. Only js/app/* and main.js know about every module; core/ has no
// idea the DOM, MapLibre or three.js exist.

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
import { Screens } from '../ui/screens.js';
import { Hud } from '../ui/hud.js';
import { DebugPanel } from '../ui/debug/panel.js';
import { PhotoGame } from '../ui/photo/photo-game.js';
import { Menus } from '../ui/menus.js';
import { ContextPopover } from '../ui/context-popover.js';
import { RewardFlight } from '../ui/flight.js';
import { PlaceCard } from '../ui/place-card.js';
import { RollView } from '../ui/rolls/roll-view.js';
import { REGIONS } from '../data/regions.js';
import { savedIn, settings } from './saves.js';

// Links pasted through chat apps sometimes arrive HTML-escaped (?sim=1&amp;debug=1).
export const params = new URLSearchParams(location.search.replace(/&amp;/g, '&'));
export const urlStart = (() => {
  const lat = parseFloat(params.get('lat'));
  const lng = parseFloat(params.get('lng'));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
})();

// --- services ----------------------------------------------------------------------------------

/** Where a core/ class keeps its data; the player hears it (once) if this browser won't keep it. */
const saved = (key) =>
  savedIn(key, () => setTimeout(() => hud.toast("This browser isn't keeping your progress: its storage is full or blocked.", { warn: true, sticky: true })));

export const game = new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M, kinds: CONFIG.POI_KINDS });
export const progress = new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: CONFIG.GAME.VISIT_COOLDOWN_MS, store: saved('progress') });
export const filter = new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M });
export const poiService = new PoiService(CONFIG.POI, CONFIG.MAP_CLASSES);
export const collection = new Collection({ store: saved('collection'), skins: CONFIG.SKINS, rolls: CONFIG.ROLLS });
export const inventory = new Inventory({ items: CONFIG.ITEMS, store: saved('inventory') });
// Distance per biome used to live in the collection's save (before Dec 2026): carried over once.
export const movement = new Movement({ rules: CONFIG.MOVEMENT, store: saved('movement'), seedBiomes: collection.legacyWalked });
export const passport = new Passport({ store: saved('passport') });
export const weather = new WeatherService(CONFIG.WEATHER);
export const spawnService = new SpawnService({
  tileJsonUrl: CONFIG.MAP.TILEJSON_URL,
  rules: CONFIG.SPAWNS,
  regions: REGIONS,
  groups: CONFIG.GROUPS,
  scenes: CONFIG.SCENES,
  openLand: CONFIG.OPEN_LAND,
  classes: CONFIG.MAP_CLASSES,
  skins: CONFIG.SKINS,
  stopKinds: new Set(Object.entries(CONFIG.POI_KINDS).filter(([, k]) => k.stop).map(([id]) => id)),
});
export const areaNames = new AreaNames({ tileJsonUrl: CONFIG.MAP.TILEJSON_URL, rules: CONFIG.AREAS });

// --- UI ------------------------------------------------------------------------------------------

export const screens = new Screens(); // intro, status and error screens
export const hud = new Hud(); // everything drawn over the map
const regionSpots = Object.values(REGIONS).filter((r) => r.shapes && r.ring < 3).map(({ name, at: [lat, lng] }) => ({ name: `What lives in: ${name}`, lat, lng }));
export const debug = new DebugPanel(document.getElementById('debug'), { ...settings, radiusM: CONFIG.PROXIMITY.RADIUS_M, knowM: CONFIG.RENDER.KNOW_M, decoys: 0, presets: [...CONFIG.SIM.PRESETS, ...regionSpots] });
export const photoGame = new PhotoGame(CONFIG, inventory);
export const menus = new Menus({ cfg: CONFIG, collection, inventory, progress, movement, passport });
export const contextPopover = new ContextPopover({ cfg: CONFIG });
export const flight = new RewardFlight();
export const placeCard = new PlaceCard();
export const rollView = new RollView(CONFIG, { sound: settings.sound });

/** Is a full-screen view or a menu open? (Then map taps, the action button and movement feedback wait.) */
export const overlayOpen = () => photoGame.isOpen || menus.isOpen || rollView.isOpen || contextPopover.isOpen || placeCard.isOpen;

// --- mutable state -------------------------------------------------------------------------------

export const app = {
  mode: 'none', // 'gps' | 'sim'
  gps: null, // GpsProvider
  sim: null, // SimProvider
  mapView: null, // MapView (created at the first known position)
  layer: null, // ThreeLayer
  catalog: [], // species, sorted as in catalog.js (loaded after the first paint)
  info: {}, // …and what the collection tells about them (data/species-info.js, loaded after that)
  byId: new Map(), // species id → entry
  catalogVersion: null,
  rawAccuracyM: NaN,
  lastGps: null, // last filtered GPS position, for "walk virtually from my real position"
  gpsLog: [], // raw + filtered fixes, exportable from the debug panel
};

/** Where and when we are (season, daylight, realm, weather…); refreshed every few seconds. */
export const world = { ctx: null, overrides: {}, biome: undefined, at: 0, from: null };

/** Everything around the player, by source: places (Overpass or Wikipedia, map tiles, farms, symbolic scenes), animals, and test decoys. */
export const sources = { primary: [], tiles: [], farms: [], scenes: [], spawns: [], roamers: [], decoys: [] };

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
  groundM: 0, // ground height under the avatar (m, exaggerated like the map)…
  elevation: 0, // …and smoothed, for the camera
  elevSnap: true,
  selected: null, // {id, at}: something the player tapped
  renderSetAt: null, // {lat, lng} where what's drawn was last chosen (app/places.js); null = choose again
  levels: new Map(), // …and the result: POI id → level of detail (core/render-set.js)
  recognised: new Set(), // the animals you've been near enough to; the others are dark shapes (app/places.js isHidden)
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

// Sizes, food, facts…: without them the collection's pages are only shorter.
catalogReady
  .then(() => import('../data/species-info.js'))
  .then((info) => {
    app.info = info;
    menus.setSpeciesInfo(info);
  })
  .catch((err) => console.error('[species info]', err));
