// Every service, save and screen, made once, and the state they share. The rest of app/ imports them from here.

import { CONFIG } from '../config.js';
import { GameState } from '../core/map/game-state.js';
import { Progress } from '../core/progress/progress.js';
import { PositionFilter } from '../core/world/position-filter.js';
import { Collection } from '../core/collection/collection.js';
import { Lookout } from '../core/collection/lookout.js';
import { Pairs } from '../core/collection/pairs.js';
import { Inventory } from '../core/progress/inventory.js';
import { Movement } from '../core/walking/movement.js';
import { Passport } from '../core/places/passport.js';
import { PoiService } from '../services/places/poi-service.js';
import { SpawnService } from '../services/wildlife/spawn-service.js';
import { WeatherService } from '../services/world/weather.js';
import { AreaNames } from '../services/world/area-names.js';
import { Screens } from '../ui/screens/screens.js';
import { Hud } from '../ui/screens/hud.js';
import { DebugPanel } from '../ui/debug/panel.js';
import { PhotoGame } from '../ui/photo/photo-game.js';
import { Menus } from '../ui/screens/menus.js';
import { ContextPopover } from '../ui/screens/context-popover.js';
import { MomentCard } from '../ui/screens/moment.js';
import { CornerCard } from '../ui/wildlife/corner-card.js';
import { RewardFlight } from '../ui/progress/flight.js';
import { PlaceCard } from '../ui/places/place-card.js';
import { RollView } from '../ui/film/roll-view.js';
import { REGIONS } from '../data/world/regions.js';
import { WORDS } from '../data/screens/words.js';
import { Sound } from '../ui/base/sound.js';
import { saveSettings, settings } from './base/settings.js';
import { savedIn } from './progress/saves.js';

// Links pasted through chat apps sometimes arrive HTML-escaped (?sim=1&amp;debug=1).
export const params = new URLSearchParams(location.search.replace(/&amp;/g, '&'));
export const urlStart = (() => {
  const lat = parseFloat(params.get('lat'));
  const lng = parseFloat(params.get('lng'));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
})();

// --- services ---

/** Where a core/ class keeps its data. The player hears it, once, when this browser won't. */
const saved = (key) => savedIn(key, () => hud.toast(WORDS.toast.notSaved, { warn: true, sticky: true }));

export const game = new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M, kinds: CONFIG.POI_KINDS });
export const progress = new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: CONFIG.GAME.VISIT_COOLDOWN_MS, store: saved('progress') });
export const filter = new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M });
export const poiService = new PoiService(CONFIG.POI, CONFIG.MAP_CLASSES);
export const collection = new Collection({ store: saved('collection'), skins: CONFIG.SKINS, rolls: CONFIG.ROLLS });
export const pairs = new Pairs({ store: saved('pairs') });
export const lookout = new Lookout({ most: CONFIG.LOOKOUT.MOST, store: saved('lookout') });
export const inventory = new Inventory({ items: CONFIG.ITEMS, store: saved('inventory') });
export const movement = new Movement({ rules: CONFIG.MOVEMENT, store: saved('movement') });
export const care = movement.care; // part of the same save
export const passport = new Passport({ store: saved('passport') });
export const weather = new WeatherService(CONFIG.WEATHER);
export const spawnService = new SpawnService({
  tileJsonUrl: CONFIG.MAP.TILEJSON_URL,
  rules: CONFIG.SPAWNS,
  regions: REGIONS,
  groups: CONFIG.GROUPS,
  scenes: CONFIG.SCENES,
  boxes: CONFIG.BOXES,
  openLand: CONFIG.OPEN_LAND,
  classes: CONFIG.MAP_CLASSES,
  skins: CONFIG.SKINS,
  stopKinds: new Set(Object.entries(CONFIG.POI_KINDS).filter(([, k]) => k.stop).map(([id]) => id)),
});
export const areaNames = new AreaNames({ tileJsonUrl: CONFIG.MAP.TILEJSON_URL, rules: CONFIG.AREAS });

// --- screens ---

export const screens = new Screens(); // the intro, status and error screens
export const hud = new Hud();
const regionSpots = Object.values(REGIONS).filter((r) => r.shapes && r.ring < 3).map(({ name, at: [lat, lng] }) => ({ name: `What lives in: ${name}`, lat, lng }));
export const debug = new DebugPanel(document.getElementById('debug'), { ...settings, radiusM: CONFIG.PROXIMITY.RADIUS_M, knowM: CONFIG.RENDER.KNOW_M, decoys: 0, presets: [...CONFIG.SIM.PRESETS, ...regionSpots] });
const sound = new Sound(settings.sound, (on) => {
  settings.sound = on;
  saveSettings();
});
export const photoGame = new PhotoGame(inventory, sound);
export const menus = new Menus({ collection, pairs, lookout, inventory, progress, movement, care, passport, sound });
export const contextPopover = new ContextPopover();
export const cornerCard = new CornerCard();
export const flight = new RewardFlight();
export const placeCard = new PlaceCard();
export const rollView = new RollView({ sound });
export const moment = new MomentCard();

export const overlayOpen = () => [photoGame, menus, rollView, contextPopover, cornerCard, placeCard, moment].some((it) => it.isOpen);

// --- the shared state ---

export const app = {
  mode: 'none', // 'none' | 'gps' | 'sim'
  gps: null, // GpsProvider
  sim: null, // SimProvider
  mapView: null, // MapView, from the first known position on
  layer: null, // ThreeLayer, the same
  catalog: [], // every species (data/wildlife/catalog.js); empty until it's loaded
  info: {}, // their sizes, food, facts… (data/wildlife/species-info.js), loaded after that
  byId: new Map(), // species id → entry
  catalogVersion: null,
  rawAccuracyM: NaN, // of the last fix, also one that was rejected
  lastGps: null, // {lat, lng}: the last one after the filter, kept in demo mode too
  gpsLog: [], // raw and filtered fixes, for the debug panel
};

/**
 * Where and when you are.
 *   ctx: season, daylight, region, weather… (core/world/world.js contextAt); at, from: when and where that was worked out
 *   overrides: what the debug panel puts in its place; biome: under you (null = none, undefined = its tile isn't in yet)
 */
export const world = { ctx: null, overrides: {}, biome: undefined, at: 0, from: null };

/** Everything around you, by source. places: primary (Overpass or Wikipedia), tiles and farms as one list, on open land. The others come and go. */
export const sources = { primary: [], tiles: [], farms: [], places: [], scenes: [], spawns: [], roamers: [], decoys: [] };

/** What's drawn: you and the camera, smoothed (the rules go by game.player), and how things on the map look. */
export const view = {
  lat: 0,
  lng: 0,
  snap: true, // the next frame jumps to where you are
  vN: 0, // m/s, for the spring
  vE: 0,
  heading: 0,
  headingSource: 'none', // …or 'compass' | 'gps course' | 'movement'
  compassHeading: null,
  compassAt: 0, // performance.now()
  groundM: 0, // ground height under you (m, exaggerated like the map)…
  elevation: 0, // …and smoothed, for the camera
  elevSnap: true,
  selected: null, // {id, at}: what you tapped
  renderSetAt: null, // {lat, lng}: where what's drawn was chosen last; null = choose again
  levels: new Map(), // …and what was chosen: id → level of detail (core/map/render-set.js)
  led: new Set(), // ids of the nearest one of each species you look out for
  recognised: new Set(), // the animals (`who`) you've been near enough to; the others are dark shapes…
  knowM: CONFIG.RENDER.KNOW_M, // …and this is near enough
  fps: 60, // smoothed
};

// Big, so the start doesn't wait for it.
export const catalogReady = import('../data/wildlife/catalog.js')
  .then(({ CATALOG, CATALOG_VERSION }) => {
    app.catalog = CATALOG;
    app.byId = new Map(CATALOG.map((e) => [e.id, e]));
    app.catalogVersion = CATALOG_VERSION;
    spawnService.setCatalog(CATALOG);
    menus.know({ catalog: CATALOG, byId: app.byId });
  })
  .catch((err) => {
    console.error('[catalog]', err);
    screens.showError('load', err.message); // there would be no animals
  });

// Sizes, food, facts…: without them the collection's pages are only shorter.
catalogReady
  .then(() => import('../data/wildlife/species-info.js'))
  .then((info) => {
    app.info = info;
    menus.know({ info });
  })
  .catch((err) => console.error('[species info]', err));
