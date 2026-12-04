// GeoSpotter bootstrap: wires location → game state → rendering/UI.
//
//   GpsProvider / SimProvider ──fix──► PositionFilter ──► GameState ──events──► ThreeLayer, UI
//                                                     │                └──► Progress (points)
//                                                     └──► PoiService (Overpass/Wikipedia) ─┐
//                                     TilePoiSource (POIs inside the map tiles) ────────────┴─► mergePois ─► GameState
//   world context (season, daylight, realm, weather) + BiomeMap ──► SpawnService (seeded wildlife) ──┘
//                                                                    └► Observe ► Collection (field guide)
//
// Only this file knows about every module. core/ has no idea MapLibre or three.js exist.

import { CONFIG } from './config.js';
import { GameState } from './core/game-state.js';
import { Progress } from './core/progress.js';
import { PositionFilter } from './core/position-filter.js';
import { angleDelta, destinationPoint, haversineM, metersPerDegree, smoothDamp, smoothingFactor, wrap360 } from './core/geo.js';
import { GpsProvider, requestCompassPermission } from './services/gps-provider.js';
import { SimProvider } from './services/sim-provider.js';
import { PoiService } from './services/poi-service.js';
import { TilePoiSource, mergePois } from './services/tile-pois.js';
import { storage } from './services/storage.js';
import { UI, formatDistance } from './ui/ui.js';
import { DebugPanel } from './ui/debug-panel.js';
import { contextAt } from './core/world.js';
import { Collection } from './core/collection.js';
import { SpawnService } from './services/spawn-service.js';
import { WeatherService } from './services/weather.js';
import { ObserveUI } from './ui/observe.js';
import { Menus, SEASON_ICON, DAYLIGHT_ICON, WEATHER_ICON } from './ui/menus.js';
import { RewardFX } from './ui/rewards.js';
import { Inventory, rollDrops } from './core/inventory.js';
import { levelProgress } from './core/progress.js';
import { fits, hash32, hashString, pickWeighted, unit } from './core/spawns.js';
import { svgIcon } from './data/icons.js';
import { paletteFor } from './render/map-style.js';

// MapLibre/three.js are imported lazily: if the CDN or WebGL fails, the intro and
// error screens still work.
let MapView;
let ThreeLayer;

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

// Links pasted through chat apps sometimes arrive HTML-escaped (?sim=1&amp;debug=1).
const params = new URLSearchParams(location.search.replace(/&amp;/g, '&'));
const urlStart = (() => {
  const lat = parseFloat(params.get('lat'));
  const lng = parseFloat(params.get('lng'));
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
})();

// Debug-panel settings survive reloads.
const settings = {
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
// v2 (Dec 2026): the camera no longer turns with the phone by default; reset an old saved "on" once.
if ((settings.v || 1) < 2) {
  settings.followHeading = CONFIG.CAMERA.ROTATE_WITH_HEADING;
  settings.v = 2;
}
const saveSettings = () => storage.set('settings', settings);

const game = new GameState({
  proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M,
  hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M,
});
const progress = new Progress({
  kinds: CONFIG.POI_KINDS,
  cooldownMs: CONFIG.GAME.VISIT_COOLDOWN_MS,
  store: { load: () => storage.get('progress')?.data, save: (d) => storage.set('progress', d) },
});
const filter = new PositionFilter({
  accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2,
  maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M,
});
const poiService = new PoiService(CONFIG.POI);
const ui = new UI();
const debug = new DebugPanel(document.getElementById('debug'), {
  radiusM: CONFIG.PROXIMITY.RADIUS_M,
  followHeading: settings.followHeading,
  terrain: settings.terrain,
  tilePois: settings.tilePois,
  transit: settings.transit,
  reverseDrag: settings.reverseDrag,
  dragSensitivity: settings.dragSensitivity,
  zoomSensitivity: settings.zoomSensitivity,
  maxDrawn: settings.maxDrawn,
  drawRadiusM: settings.drawRadiusM,
  presets: CONFIG.SIM.PRESETS,
});
const collection = new Collection({
  store: { load: () => storage.get('collection')?.data, save: (d) => storage.set('collection', d) },
});
const weather = new WeatherService();
const spawnService = new SpawnService({ rules: CONFIG.SPAWNS, tileJsonUrl: CONFIG.MAP.TILEJSON_URL });
const inventory = new Inventory({
  items: CONFIG.ITEMS,
  store: { load: () => storage.get('inventory')?.data, save: (d) => storage.set('inventory', d) },
});
const observeUI = new ObserveUI(CONFIG, inventory);
const menus = new Menus({ cfg: CONFIG, collection, inventory, progress });
const fx = new RewardFX();
let catalog = [];
let catalogInfo = { version: null, size: 0 };
// The catalogue is a big static list: load it after the first paint.
import('./data/catalog.js')
  .then(({ CATALOG, CATALOG_VERSION }) => {
    spawnService.setCatalog(CATALOG);
    menus.setCatalog(CATALOG);
    catalog = CATALOG;
    catalogInfo = { version: CATALOG_VERSION, size: CATALOG.length };
  })
  .catch((err) => console.error('[catalog]', err));

/** Where and when we are (season, daylight, realm, weather…); refreshed every few seconds. */
const world = { ctx: null, overrides: {}, biome: undefined, at: 0, walkedFrom: null };

// Draw further → load data further (within reason: big Overpass queries fail more).
const loadRadiusFor = (drawRadiusM) => Math.min(CONFIG.POI.MAX_LOAD_RADIUS_M, Math.max(CONFIG.POI.LOAD_RADIUS_M, drawRadiusM));
poiService.setLoadRadius(loadRadiusFor(settings.drawRadiusM));

let mode = 'none'; // 'gps' | 'sim'
let gps = null;
let sim = null;
let mapView = null;
let layer = null;
let tilePois = null;
let firstFixTimer = null;
let rawAccuracyM = NaN;
let lastGps = null; // last filtered GPS position, for "walk virtually from my real position"
const gpsLog = []; // raw + filtered fixes, exportable from the debug panel
const sources = { primary: [], tiles: [], spawns: [], roamers: [] }; // Overpass/Wikipedia, map-tile POIs, seeded wildlife, roaming animals

const view = {
  lat: 0,
  lng: 0,
  snap: true, // next frame jumps straight to the target (no glide)
  vN: 0, // velocity of the displayed avatar (m/s), for the follow spring
  vE: 0,
  heading: 0,
  headingSource: 'none',
  compassHeading: null,
  compassAt: 0,
  renderSetAt: null, // where we last recomputed which POIs to draw
  elevation: 0, // smoothed ground height under the avatar (m, exaggerated like the map)
  elevSnap: true,
};

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

async function boot() {
  ui.on({
    startGps,
    startSim: () => startSim(),
    retry,
    toggleDebug,
    act,
    openProfile: () => !observeUI.isOpen && menus.openProfile({ ctx: world.ctx }),
    openBag: () => !observeUI.isOpen && menus.openBag('items', world.ctx || {}),
    openContext: () => (menus.isOpen ? menus.closeContext() : menus.openContext({ ctx: world.ctx, biome: world.biome })),
  });
  ui.setXp(progress.level, levelProgress(progress.total));
  ui.setFilm(FILMS.reduce((n, id) => n + inventory.count(id), 0));
  debug.on({
    mode: (m) => (m === 'gps' ? startGps() : startSim()),
    goto: (p) => goTo(p),
    search,
    fromGps: walkFromRealPosition,
    radius: (r) => {
      game.setProximityRadius(r);
      layer?.setProximityRadius(r);
    },
    follow: (v) => {
      settings.followHeading = v;
      saveSettings();
    },
    reverseDrag: (v) => {
      settings.reverseDrag = v;
      saveSettings();
      if (mapView) mapView.dragRotateSign = (v ? -1 : 1) * CONFIG.CAMERA.DRAG_ROTATE_SIGN;
    },
    dragSensitivity: (v) => {
      settings.dragSensitivity = v;
      saveSettings();
      if (mapView) mapView.dragSensitivity = v;
    },
    zoomSensitivity: (v) => {
      settings.zoomSensitivity = v;
      saveSettings();
      if (mapView) mapView.zoomSensitivity = v;
    },
    override: (name, value) => {
      world.overrides[name] = value;
      refreshWorld(true);
    },
    resetGuide: () => {
      collection.reset();
      spawnService.dirty = true;
      ui.toast('Field guide reset.');
    },
    terrain: (v) => {
      settings.terrain = v;
      saveSettings();
      mapView?.setTerrainEnabled(v);
    },
    transit: (v) => {
      settings.transit = v;
      saveSettings();
      mapView?.setTransitVisible(v);
    },
    maxDrawn: (v) => {
      settings.maxDrawn = v;
      saveSettings();
      refreshRenderSet(true);
    },
    drawRadius: (v) => {
      settings.drawRadiusM = v;
      saveSettings();
      poiService.setLoadRadius(loadRadiusFor(v));
      if (testObjects.count) spawnTestObjects(testObjects.count); // fill the new radius
      refreshRenderSet(true);
    },
    testObjects: (n) => spawnTestObjects(n),
    objectsDefault: () => {
      settings.maxDrawn = CONFIG.POI.MAX_RENDERED;
      settings.drawRadiusM = CONFIG.POI.RENDER_RADIUS_M;
      saveSettings();
      debug.setObjectSlider('maxDrawn', settings.maxDrawn);
      debug.setObjectSlider('drawRadius', settings.drawRadiusM);
      debug.setObjectSlider('testObjects', 0);
      poiService.setLoadRadius(loadRadiusFor(settings.drawRadiusM));
      spawnTestObjects(0);
    },
    tilePois: (v) => {
      settings.tilePois = v;
      saveSettings();
      tilePois?.setOptions({ enabled: v });
      if (!v) sources.tiles = [];
      publishPois();
    },
    reload: () => {
      poiService.lastCheck = null;
      if (game.player.hasFix) poiService.update(game.player.lat, game.player.lng);
    },
    clear: () => poiService.clearCache(),
    reset: () => {
      progress.reset();
      inventory.reset();
      refreshSpentStates();
      refreshRoamers();
      ui.toast('XP, level, stops and bag reset.');
    },
    export: exportGpsLog,
  });
  debug.open = CONFIG.DEBUG.OPEN_ON_START || params.has('debug');
  ui.setDebugOpen(debug.open);

  window.addEventListener('keydown', (e) => {
    if (e.key === '`') toggleDebug();
  });

  const secure = window.isSecureContext;
  const supported = GpsProvider.isSupported();
  const permission = supported ? await GpsProvider.permissionState() : 'unknown';
  const reason = !secure
    ? 'Location needs https:// (or localhost). Demo mode still works.'
    : !supported
      ? "This browser can't share location. Demo mode still works."
      : permission === 'denied'
        ? 'Location is blocked for this site. You can allow it in your browser settings.'
        : '';

  if (params.has('sim')) startSim();
  else ui.showIntro({ canUseGps: secure && supported, reason, permission });
}

// ---------------------------------------------------------------------------
// Map / 3D (created once, at the first known position)
// ---------------------------------------------------------------------------

async function ensureMap(lat, lng) {
  if (mapView) return true;
  try {
    ({ MapView } = await import('./render/map-view.js'));
    ({ ThreeLayer } = await import('./render/three-layer.js'));
  } catch (err) {
    console.error(err);
    ui.showError('webgl', `couldn't load the 3D libraries: ${err.message}`);
    return false;
  }
  if (mapView) return true; // another caller won the race while we were importing
  try {
    refreshWorld(true, { lat, lng });
    mapView = new MapView(document.getElementById('map'), CONFIG, { lat, lng }, paletteFor(world.ctx));
    mapView.dragRotateSign = (settings.reverseDrag ? -1 : 1) * CONFIG.CAMERA.DRAG_ROTATE_SIGN;
    mapView.dragSensitivity = settings.dragSensitivity;
    mapView.zoomSensitivity = settings.zoomSensitivity;
  } catch (err) {
    console.error(err);
    ui.showError('webgl', err.message);
    return false;
  }
  layer = new ThreeLayer(CONFIG);
  layer.setOrigin(lat, lng);
  tilePois = new TilePoiSource(mapView.map, { keepRadiusM: CONFIG.POI.KEEP_RADIUS_M });
  tilePois.setOptions({ enabled: settings.tilePois });

  // Add the 3D layer as soon as the style is parsed (don't wait for every tile).
  mapView.map.once('style.load', () => {
    mapView.map.addLayer(layer);
    if (!settings.terrain) mapView.setTerrainEnabled(false);
    mapView.setTransitVisible(settings.transit);
    applyEnvironment();
  });
  mapView.map.on('error', (e) => console.warn('[map]', e.error?.message || e));
  mapView.on('tap', ({ x, y, lat: tLat, lng: tLng }) => {
    // Tapped an object? Select it (and observe it straight away if it's wildlife in range).
    const el = mapView.map.getContainer();
    const hit = layer.pick(x, y, el.clientWidth, el.clientHeight);
    if (hit && !hit.id.startsWith('test:')) {
      if (game.isNear(hit.id)) {
        view.selected = { id: hit.id, at: performance.now() };
        updateInteraction();
        act();
      } else {
        ui.toast(formatDistance(game.distances.get(hit.id)), { icon: 'ui:footprints', ms: 1600 });
        if (mode === 'sim') sim.walkTo(hit.lat, hit.lng);
      }
      return;
    }
    if (mode === 'sim') sim.walkTo(tLat, tLng);
  });
  requestAnimationFrame(loop);
  return true;
}

// ---------------------------------------------------------------------------
// Location modes
// ---------------------------------------------------------------------------

function startGps() {
  // Must run synchronously inside the click handler: iOS only shows the compass
  // permission prompt for a direct user gesture.
  requestCompassPermission();

  sim?.stop();
  mode = 'gps';
  debug.setMode('gps');
  filter.reset();
  view.snap = true;
  rawAccuracyM = NaN;

  if (!gps) {
    gps = new GpsProvider({
      highAccuracy: CONFIG.GEO.HIGH_ACCURACY,
      timeoutMs: CONFIG.GEO.TIMEOUT_MS,
      maximumAgeMs: CONFIG.GEO.MAXIMUM_AGE_MS,
    });
    gps.on('fix', onGpsFix);
    gps.on('error', onGpsError);
    gps.on('compass', ({ heading }) => {
      view.compassHeading = heading;
      view.compassAt = performance.now();
    });
  }
  gps.stop();
  gps.start();

  if (!game.player.hasFix) {
    ui.showStatus('Finding your location…', 'Your browser may ask for permission first.');
    clearTimeout(firstFixTimer);
    firstFixTimer = setTimeout(() => {
      if (mode === 'gps' && !filter.hasEstimate) ui.showError('nofix');
    }, CONFIG.GEO.FIRST_FIX_GRACE_MS);
    setTimeout(() => {
      if (mode === 'gps' && !filter.hasEstimate)
        ui.showStatus('Still looking for you…', 'Indoors this can take a while.', { offerDemo: true });
    }, 6000);
  } else {
    ui.setMode('gps');
    ui.toast('Switched to GPS. Waiting for a fix…', { sticky: true });
  }
  requestWakeLock();
}

function startSim(start) {
  gps?.stop();
  clearTimeout(firstFixTimer);
  const from =
    start ||
    (game.player.hasFix ? { lat: game.player.lat, lng: game.player.lng } : null) ||
    urlStart ||
    storage.get('lastpos')?.data ||
    CONFIG.SIM.DEFAULT_POSITION;

  sim?.stop();
  sim = new SimProvider({ start: from, walkSpeedMps: CONFIG.SIM.WALK_SPEED_MPS, runSpeedMps: CONFIG.SIM.RUN_SPEED_MPS });
  sim.on('fix', onSimFix);
  const wasSim = mode === 'sim';
  mode = 'sim';
  debug.setMode('sim');
  rawAccuracyM = NaN;
  view.snap = true;

  ensureMap(from.lat, from.lng).then((ok) => {
    if (!ok) return;
    ui.hideScreens();
    ui.showHud('sim');
    if (!wasSim) {
      ui.toast(
        matchMedia('(pointer: coarse)').matches ? 'Demo mode: tap the map to walk.' : 'Demo mode: click the map or use WASD to walk.'
      );
    }
    sim.start();
  });
}

/** Jump the (simulated) player somewhere. Switches to demo mode if needed. */
function goTo({ lat, lng, name }) {
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return ui.toast('Those coordinates are out of range.', { warn: true });
  // Toast first: landing next to a place can trigger a reward popup, which should win.
  ui.toast(`Moved to ${name}`);
  if (mode === 'sim' && sim) {
    sim.teleport(lat, lng);
    view.snap = true;
  } else {
    startSim({ lat, lng });
  }
}

/** Debug search: "lat, lng" or a place name (OpenStreetMap Nominatim). */
async function search(q) {
  const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (m) return goTo({ lat: Number(m[1]), lng: Number(m[2]), name: `${m[1]}, ${m[2]}` });
  try {
    const url = `${CONFIG.SIM.GEOCODER_URL}?${new URLSearchParams({ q, format: 'jsonv2', limit: '1' })}`;
    const res = await fetch(url, { headers: { 'Accept-Language': navigator.language || 'en' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const [hit] = await res.json();
    if (!hit) return ui.toast(`No place found for “${q}”.`, { warn: true });
    goTo({ lat: Number(hit.lat), lng: Number(hit.lon), name: hit.display_name.split(',').slice(0, 2).join(',') });
  } catch (err) {
    ui.toast(`Search failed (${err.message}).`, { warn: true });
  }
}

/** Switch to demo mode at your real position, so you can test nearby places without walking. */
function walkFromRealPosition() {
  if (mode === 'gps' && filter.hasEstimate) return goTo({ lat: filter.lat, lng: filter.lng, name: 'your real position' });
  if (lastGps) return goTo({ ...lastGps, name: 'your last GPS position' });
  if (!('geolocation' in navigator) || !window.isSecureContext) return ui.toast('Location is not available here.', { warn: true });
  ui.toast('Getting your position…', { sticky: true });
  requestCompassPermission();
  navigator.geolocation.getCurrentPosition(
    (pos) => goTo({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'your real position' }),
    (err) => ui.toast(`Couldn't get your position (${err.message}).`, { warn: true }),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
  );
}

function retry() {
  if (ui.errorKind === 'webgl') return location.reload();
  if (ui.errorKind === 'nofix' && mode === 'gps') {
    // Keep the existing watch running and just give it more time.
    ui.showStatus('Still looking for you…', '', { offerDemo: true });
    clearTimeout(firstFixTimer);
    firstFixTimer = setTimeout(() => {
      if (mode === 'gps' && !filter.hasEstimate) ui.showError('nofix');
    }, CONFIG.GEO.FIRST_FIX_GRACE_MS);
    return;
  }
  startGps();
}

function onGpsFix(fix) {
  if (mode !== 'gps') return;
  rawAccuracyM = fix.accuracy;
  const accepted = filter.update(fix);
  gpsLog.push({
    t: fix.timestamp,
    lat: fix.lat,
    lng: fix.lng,
    acc: fix.accuracy,
    heading: fix.heading,
    speed: fix.speed,
    accepted,
    fLat: filter.lat,
    fLng: filter.lng,
    fAcc: +filter.accuracyM.toFixed(2),
  });
  if (gpsLog.length > 5000) gpsLog.shift();
  if (!accepted) return; // rejected as too inaccurate

  const firstFix = !game.player.hasFix || view.snap;
  const course =
    fix.heading !== null && (fix.speed ?? filter.speedMps) >= CONFIG.GEO.MIN_SPEED_FOR_COURSE_MPS
      ? fix.heading
      : filter.speedMps >= CONFIG.GEO.MIN_SPEED_FOR_COURSE_MPS
        ? filter.courseDeg
        : null;

  game.setPlayer({
    lat: filter.lat,
    lng: filter.lng,
    accuracyM: fix.accuracy,
    headingDeg: course,
    speedMps: fix.speed ?? filter.speedMps,
    source: 'gps',
    timestamp: fix.timestamp,
  });
  lastGps = { lat: filter.lat, lng: filter.lng };
  poiService.update(filter.lat, filter.lng);
  saveLastPosition(filter.lat, filter.lng);
  ui.setMode('gps', fix.accuracy);

  if (firstFix) {
    clearTimeout(firstFixTimer);
    ensureMap(filter.lat, filter.lng).then((ok) => {
      if (!ok) return;
      ui.hideScreens();
      ui.showHud('gps');
      ui.toast('');
    });
  }
}

function onGpsError({ kind, fatal, message }) {
  if (mode !== 'gps') return;
  console.warn('[gps]', kind, message);
  if (fatal) {
    clearTimeout(firstFixTimer);
    ui.showError(kind === 'denied' ? 'denied' : kind);
  } else if (game.player.hasFix) {
    ui.toast('GPS signal is weak…', { warn: true });
  }
  // Non-fatal errors before the first fix: keep waiting; the grace timer decides.
}

function onSimFix(fix) {
  if (mode !== 'sim') return;
  game.setPlayer({
    lat: fix.lat,
    lng: fix.lng,
    accuracyM: 0,
    headingDeg: fix.heading,
    speedMps: fix.speed,
    source: 'sim',
    timestamp: fix.timestamp,
  });
  poiService.update(fix.lat, fix.lng);
}

let lastSaved = 0;
function saveLastPosition(lat, lng) {
  // Stored only on this device, rounded to ~10 m, so demo mode can start where you were.
  if (Date.now() - lastSaved < 30000) return;
  lastSaved = Date.now();
  storage.set('lastpos', { lat: +lat.toFixed(4), lng: +lng.toFixed(4) });
}

function exportGpsLog() {
  if (!gpsLog.length) return ui.toast('No GPS fixes recorded yet. Play in GPS mode first.');
  const data = {
    app: 'GeoSpotter',
    exportedAt: new Date().toISOString(),
    userAgent: navigator.userAgent,
    filterConfig: CONFIG.GEO,
    fixes: gpsLog, // lat/lng = raw from the device, fLat/fLng = after the Kalman filter
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `geospotter-gps-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ---------------------------------------------------------------------------
// POIs: merge sources → game state
// ---------------------------------------------------------------------------

/** Overpass/Wikipedia first; tile POIs only where they add something new; then wildlife. */
function publishPois() {
  game.setPois([...mergePois(sources.primary, settings.tilePois ? sources.tiles : []), ...sources.spawns, ...sources.roamers]);
  refreshRenderSet(true);
}

/** Seeded spawns → POI objects (minus the ones this player already observed). */
spawnService.on('spawns', ({ spawns }) => {
  sources.spawns = spawns
    .filter((s) => !collection.isCollected(s.instance))
    .map((s) => {
      const known = collection.has(s.entry.id);
      return {
        // The id changes with the time slot and with "known", so the badge is rebuilt then.
        id: `spawn:${s.instance}:${known ? 1 : 0}`,
        lat: s.lat,
        lng: s.lng,
        kind: 'spawn',
        name: known ? s.entry.name : `Unknown ${groupNoun(s.entry.group)}`,
        source: 'spawn',
        spawn: { ...s, known },
      };
    });
  publishPois();
});

const GROUP_NOUN = { bird: 'bird', mammal: 'mammal', insect: 'insect', spider: 'spider', mollusc: 'snail', amphibian: 'amphibian', reptile: 'reptile', fish: 'fish', plant: 'plant', tree: 'tree', fungus: 'fungus' };
const groupNoun = (g) => GROUP_NOUN[g] || 'creature';

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPois();
});

poiService.on('status', ({ state, message }) => {
  // Progress while loading is shown by the loader pill (updateLoader); toasts are for outcomes.
  if (state === 'fallback') ui.toast(message, { warn: true, ms: 6000 });
  else if (state === 'error') ui.toast(message, { warn: true, sticky: true });
  else if (state === 'ready' && message) ui.toast(message);
});

/** One short line under the place card while places load (details in the debug panel). */
function updateLoader() {
  const info = poiService.loadInfo;
  const o = info.overpass;
  const places = game.pois.size - sources.spawns.length;
  const found = places ? ` · ${places} found` : '';
  if (o) {
    const secs = Math.round((Date.now() - o.startedAt) / 1000);
    const step = o.phase === 'downloading' ? `${Math.max(1, Math.round(o.bytes / 1024))} KB` : `${secs} s`;
    const backup = o.attempt > 1 ? ' · backup server' : '';
    return ui.setLoader({
      busy: true,
      text: `Finding places · ${step}${backup}${found}`,
      detail: `OpenStreetMap (Overpass): ${o.phase === 'downloading' ? 'receiving data' : 'server working'} for ${secs} s, server ${o.attempt}/${o.attempts}, ${o.cells} map areas`,
    });
  }
  if (info.wikipedia) return ui.setLoader({ busy: true, text: `Finding landmarks${found}`, detail: 'Wikipedia GeoSearch' });
  const c = info.coverage;
  if (info.retryInMs > 0 && c.overpass < c.needed) {
    return ui.setLoader({
      busy: false,
      warn: true,
      text: `Map data busy · retry in ${Math.ceil(info.retryInMs / 1000)} s`,
      detail: `OpenStreetMap servers are busy: ${c.overpass}/${c.needed} areas loaded. Showing what we have.`,
    });
  }
  ui.setLoader(null);
}

// ---------------------------------------------------------------------------
// Game events → view
// ---------------------------------------------------------------------------

const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
// Small icon per place kind, for the "what's in reach" pill.
const KIND_ICON = {
  captivity: 'ui:lock', exploitation: 'ui:eye', sanctuary: 'ui:heart', vegan: 'ui:sprout', forest: 'art:conifer',
  green: 'art:tree', water: 'ui:waves', wild: 'ui:mountain', fountain: 'ui:droplets',
};

// Three visual states for everything you can interact with:
//   out of reach · in reach and ready ("near": gold, pulsing, chevron + ripple) · visited/done.
// A visited stop in reach is NOT "near": it stays lavender until it's ready again.
const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);
game.on('poi:enter', ({ poi }) => layer?.setPoiState(poi.id, { near: actionable(poi) }));
game.on('poi:exit', ({ poi }) => layer?.setPoiState(poi.id, { near: false }));

progress.on('reward', ({ poi }) => {
  layer?.celebrate(poi.id);
  layer?.setPoiState(poi.id, { near: readyHere(poi), spent: progress.isSpent(poi), visited: progress.visitedFraction(poi) });
  // Haptic tick (Android only). Browsers block vibrate() until the user has tapped the page.
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([30, 40, 60]);
});
progress.on('total', ({ level, progress: f }) => ui.setXp(level, f));
let pendingLevel = 0;
progress.on('level', ({ level }) => (pendingLevel = level)); // shown after the reward bubbles land
const FILMS = Object.entries(CONFIG.ITEMS).filter(([, it]) => it.film).map(([id]) => id);
const filmTotal = () => FILMS.reduce((n, id) => n + inventory.count(id), 0);
inventory.on('changed', () => {
  ui.setFilm(filmTotal());
  menus.refresh();
});

/** Roll a drop table; items above your level (better film) turn into plain film instead. */
function dropsFor(table) {
  const out = {};
  for (const [id, n] of Object.entries(rollDrops(table))) {
    const key = (CONFIG.ITEMS[id]?.minLevel || 0) > progress.level ? 'film' : id;
    out[key] = (out[key] || 0) + n;
  }
  return out;
}

/** Viewport position of an object (where reward bubbles come from). */
function screenPointOf(id) {
  const el = mapView?.map.getContainer();
  const p = el && layer?.screenPoint(id, el.clientWidth, el.clientHeight);
  if (!p) return { x: innerWidth / 2, y: innerHeight * 0.55 };
  const r = el.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

/** XP flies into the profile, items into the bag; then a level-up card if one is due. */
async function rewardFlow(from, xp, items = {}) {
  const bubbles = [];
  if (xp) bubbles.push({ kind: 'xp', count: xp, color: '#3ccf6b', target: 'profile' });
  for (const [id, n] of Object.entries(items)) bubbles.push({ icon: CONFIG.ITEMS[id].icon, color: CONFIG.ITEMS[id].color, count: n, target: 'bag' });
  await fx.burst(from, bubbles);
  if (pendingLevel) {
    const L = pendingLevel;
    pendingLevel = 0;
    const gift = inventory.add(CONFIG.LEVEL_UP_GIFT);
    await menus.levelUp(L, gift);
  }
}

/** Can the player do something here right now (observe wildlife, visit, liberate…)? */
const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

/**
 * What's in reach: something you tapped (if still in reach), else the nearest thing with an
 * action waiting (wildlife or place), else any place in reach. null = nothing in reach.
 */
function focusInteraction() {
  const sel = view.selected;
  if (sel && performance.now() - sel.at < 15000 && game.isNear(sel.id) && game.pois.has(sel.id)) return game.pois.get(sel.id);
  view.selected = null;
  let best = null;
  let bestScore = Infinity;
  for (const id of game.nearIds) {
    const poi = game.pois.get(id);
    if (!poi) continue;
    const score = (game.distances.get(id) ?? Infinity) + (actionable(poi) ? 0 : 5000);
    if (score < bestScore) {
      best = poi;
      bestScore = score;
    }
  }
  return best;
}

/** Too fast to observe? (GPS only: bikes, cars and trains don't count as a nature walk.) */
const tooFast = () => mode === 'gps' && filter.speedMps > CONFIG.SPAWNS.MAX_OBSERVE_SPEED_MPS;

let acting = false;
/** The bottom action button (or a tap on something in reach): Observe / Visit / Liberate. */
async function act() {
  const poi = focusInteraction();
  if (!poi || !game.isNear(poi.id) || acting || observeUI.isOpen || menus.isOpen) return;
  acting = true;
  try {
    if (poi.spawn) return await observe(poi);
    const k = kindOf(poi);
    const state = progress.stateOf(poi);
    if (state === 'open') {
      const xp = progress.act(poi);
      await rewardFlow(screenPointOf(poi.id), xp, inventory.add(dropsFor(k.drops)));
    } else if (state === 'ready') {
      const xp = progress.visit(poi);
      await rewardFlow(screenPointOf(poi.id), xp, inventory.add(dropsFor(k.drops)));
      checkClears();
    }
  } finally {
    acting = false;
  }
}

async function observe(poi) {
  if (tooFast()) return ui.toast('Slow down to a walk to observe.', { icon: 'ui:footprints', warn: true });
  if (!filmTotal()) return ui.toast('No film. Visit a stop for more.', { icon: 'ui:film', warn: true });
  const { entry } = poi.spawn;
  const res = await observeUI.open({ entry, known: poi.spawn.known, biomeLabel: CONFIG.BIOMES[poi.spawn.biome]?.label || 'wild' });
  if (res?.result !== 'observed') return;
  const ctx = world.ctx;
  const record = collection.observe(entry, poi.spawn, ctx);
  if (!record) return;
  // Rewards: base XP by rarity (×2 for a new species) + a bonus for the shot; pollen scales with the shot.
  const first = record.count === 1;
  const T = CONFIG.SNAP.TIERS[res.tier];
  const base = (CONFIG.SPAWNS.POINTS[entry.rarity] || 10) * (first ? 2 : 1);
  const xp = base + T.xp;
  const pollen = Math.round((CONFIG.SNAP.POLLEN[entry.rarity] || 25) * T.pollen);
  inventory.add({ pollen });
  progress.grant(poi, xp, first ? 'New species' : 'Observed');
  const B = CONFIG.BIOMES[poi.spawn.biome];
  const P = CONFIG.ITEMS.pollen;
  const closed = new Promise((resolve) => (observeUI.onClosed = resolve));
  observeUI.reveal({
    entry,
    record,
    first,
    tier: res.tier,
    rewards: [
      { icon: 'ui:star', label: first ? 'New species (×2)' : 'Observation', value: `+${base} XP`, color: '#3ccf6b' },
      { icon: 'ui:camera', label: T.label, value: `+${T.xp} XP`, color: T.color },
      { icon: P.icon, label: P.label, value: `+${pollen}`, color: P.color },
    ],
    chips: [
      B && { icon: B.icon, label: B.label },
      { icon: SEASON_ICON[ctx.season], label: cap(ctx.season) },
      { icon: DAYLIGHT_ICON[ctx.daylight], label: cap(ctx.daylight) },
    ].filter(Boolean),
  });
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([20, 30, 40]);
  spawnService.dirty = true; // drop the observed one (and turn same-species models "known")
  refreshRoamers();
  await closed;
  await rewardFlow(screenPointOf(poi.id), xp, { pollen });
  checkClears();
}

// --- clearing an area: visit a nature stop + observe all wildlife around it -----------------

/** A nature stop's area: was the stop visited, and which wildlife around it is observed? */
function zoneStatus(stop) {
  const R = CONFIG.CLEAR.RADIUS_M;
  const zone = spawnService.spawns.filter((s) => !s.bonus && haversineM(s.lat, s.lng, stop.lat, stop.lng) <= R);
  const visitedAt = progress.data.visits[stop.id];
  const clearedAt = progress.data.cleared[stop.id];
  return {
    visited: progress.stateOf(stop) === 'cooldown',
    spawns: zone.map((s) => collection.isCollected(s.instance)),
    cleared: clearedAt !== undefined && visitedAt !== undefined && clearedAt >= visitedAt,
  };
}

function checkClears() {
  const p = game.player;
  for (const poi of game.pois.values()) {
    if (!kindOf(poi).nature || poi.spawn) continue;
    if (haversineM(p.lat, p.lng, poi.lat, poi.lng) > CONFIG.CLEAR.RADIUS_M + 40) continue;
    const z = zoneStatus(poi);
    if (!z.visited || z.cleared || !z.spawns.length || !z.spawns.every(Boolean)) continue;
    progress.markCleared(poi.id);
    progress.grant(poi, CONFIG.CLEAR.XP, 'Area cleared', 'clear');
    const items = inventory.add(dropsFor(CONFIG.CLEAR.DROPS));
    refreshRoamers();
    ui.toast('Animals are coming out to play!', { icon: 'ui:paw-print', ms: 3500 });
    rewardFlow(screenPointOf(poi.id), CONFIG.CLEAR.XP, items);
  }
}

const ROAMING_GROUPS = new Set(['bird', 'mammal', 'insect', 'amphibian', 'reptile', 'spider']);

/**
 * Roaming animals around cleared areas. Derived from (stop, time cleared), so they survive a
 * reload; personal to this player (clearing is). They wander on smooth loops around the stop.
 */
function refreshRoamers() {
  const C = CONFIG.CLEAR;
  const now = Date.now();
  const list = [];
  const ctx = world.ctx;
  if (ctx && catalog.length) {
    for (const [stopId, clearedAt] of Object.entries(progress.data.cleared)) {
      if (now - clearedAt > C.ROAM_MIN * 60000) continue;
      const stop = game.pois.get(stopId) || sources.primary.find((x) => x.id === stopId) || sources.tiles.find((x) => x.id === stopId);
      if (!stop) continue;
      const h = hashString(`${stopId}:${clearedAt}`);
      let biome = spawnService.biomeAt(stop.lat, stop.lng);
      if (!biome || biome === 'urban') biome = 'park';
      let pool = catalog.filter((e) => ROAMING_GROUPS.has(e.group) && fits(e, biome, ctx)).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (!pool.length) pool = catalog.filter((e) => ROAMING_GROUPS.has(e.group) && ['park', 'forest', 'meadow'].some((b) => fits(e, b, ctx)));
      if (!pool.length) continue;
      const weights = pool.map((e) => (CONFIG.SPAWNS.RARITY_WEIGHT[e.rarity] || 1) * (C.RARITY_BOOST[e.rarity] || 1));
      const n = C.ROAMERS[0] + (h % (C.ROAMERS[1] - C.ROAMERS[0] + 1));
      for (let k = 0; k < n; k++) {
        const entry = pickWeighted(pool, weights, unit(hash32(h, k, 1)));
        const instance = `roam:${stopId}:${clearedAt}:${k}`;
        if (collection.isCollected(instance)) continue;
        const known = collection.has(entry.id);
        list.push({
          id: `${instance}:${known ? 1 : 0}`,
          lat: stop.lat,
          lng: stop.lng,
          kind: 'spawn',
          name: known ? entry.name : `Unknown ${groupNoun(entry.group)}`,
          source: 'spawn',
          moving: true,
          walking: !['butterfly', 'bat'].includes(entry.art),
          heading: 0,
          spawn: { entry, instance, biome, known, roam: true, bonus: false },
          roam: {
            center: { lat: stop.lat, lng: stop.lng },
            start: clearedAt,
            r: C.ROAM_RADIUS_M[0] + (C.ROAM_RADIUS_M[1] - C.ROAM_RADIUS_M[0]) * unit(hash32(h, k, 2)),
            phase: unit(hash32(h, k, 3)) * Math.PI * 2,
            speed: 0.5 + unit(hash32(h, k, 4)) * 0.6, // m/s
            dir: unit(hash32(h, k, 5)) < 0.5 ? -1 : 1,
          },
        });
      }
    }
  }
  sources.roamers = list;
  moveRoamers();
  publishPois();
}

/** Move roamers along their loops (a squashed figure-eight around the stop). */
function moveRoamers(now = Date.now()) {
  for (const poi of sources.roamers) {
    const R = poi.roam;
    const w = (R.speed / R.r) * R.dir; // rad/s
    const th = ((now - R.start) / 1000) * w + R.phase;
    const x = R.r * Math.sin(th);
    const y = R.r * 0.6 * Math.sin(2 * th);
    const dx = R.r * Math.cos(th) * w;
    const dy = R.r * 1.2 * Math.cos(2 * th) * w;
    const m = metersPerDegree(R.center.lat);
    poi.lat = R.center.lat + y / m.lat;
    poi.lng = R.center.lng + x / m.lng;
    poi.heading = (Math.atan2(dx, dy) * 180) / Math.PI;
  }
}

/** Map palette + 3D scene for the current season, climate, time of day and weather. */
function applyEnvironment() {
  if (!world.ctx || !mapView) return;
  const P = paletteFor({ ...world.ctx, snowCover: CONFIG.WORLD.SNOW_COVER });
  mapView.setPalette(P);
  layer?.setEnvironment({ daylight: world.ctx.daylight, weather: world.ctx.weather, snowy: P.key === 'snow' });
}

/** Context button: the season, with time of day (or rain/snow) as a badge. */
function refreshContextButton() {
  const c = world.ctx;
  if (!c) return;
  const wet = c.weather === 'rain' || c.weather === 'snow' || c.weather === 'storm';
  ui.setContextButton(SEASON_ICON[c.season], wet ? WEATHER_ICON[c.weather] : DAYLIGHT_ICON[c.daylight]);
}

/**
 * Recompute where/when we are (cheap; every few seconds, or now with force). Recolours the
 * map when the season or daylight changes, and feeds the spawn rules.
 */
function refreshWorld(force = false, at = game.player.hasFix ? game.player : null) {
  if (!at) return;
  const now = Date.now();
  if (!force && now - world.at < 5000) return;
  world.at = now;
  const elevationM = layer && mapView?.terrainEnabled ? layer.elevationAt(at.lat, at.lng) / CONFIG.TERRAIN.EXAGGERATION : 0;
  world.ctx = contextAt({ lat: at.lat, lng: at.lng, elevationM, weather: weather.current, overrides: world.overrides });
  weather.update(at.lat, at.lng).then((w) => {
    if (w && !world.overrides.weather && world.ctx && world.ctx.weather !== w.condition) refreshWorld(true);
  });
  applyEnvironment();
  refreshContextButton();
}

/** The bottom-centre pill + button: only when something is in reach. */
function updateInteraction() {
  const poi = focusInteraction();
  if (!poi) return ui.setInteraction(null);
  const film = filmTotal();
  if (poi.spawn) {
    const e = poi.spawn.entry;
    const action =
      film === 0
        ? { icon: 'ui:film', label: 'No film', style: 'observe', dim: true }
        : tooFast()
          ? { icon: 'ui:footprints', label: 'Slow down', style: 'observe', dim: true }
          : { icon: 'ui:camera', label: 'Observe', style: 'observe', cost: `${svgIcon('ui:film', { size: 14 })}1` };
    return ui.setInteraction({ key: poi.id, artSvg: svgIcon(`art:${e.art}`, { size: 20, color: '#fff' }), color: e.tint, name: poi.name, action });
  }
  const k = kindOf(poi);
  const state = progress.stateOf(poi);
  let action = null;
  if (state === 'open') action = { icon: k.action === 'Liberate' ? 'ui:lock-open' : 'ui:eye', label: k.action, style: 'bad' };
  else if (state === 'ready') action = { icon: 'ui:hand', label: 'Visit', style: 'stop' };
  else if (state === 'cooldown') action = { icon: 'ui:hourglass', label: `${Math.ceil(progress.cooldownLeft(poi) / 60000)} min`, style: 'stop', dim: true };
  let dots;
  if (k.nature) {
    const z = zoneStatus(poi);
    dots = z.cleared ? null : [z.visited, ...z.spawns].slice(0, 9);
  }
  ui.setInteraction({
    key: poi.id,
    artSvg: svgIcon(KIND_ICON[poi.kind] || 'ui:map-pin', { size: 18, color: '#fff' }),
    color: k.color,
    name: poi.name,
    dots: dots || undefined,
    action,
  });
}

/** Stops fade from "visited" back to their own colour; liberated places stay washed out. */
function refreshSpentStates() {
  if (!layer) return;
  for (const entry of layer.poiObjects.values()) {
    const poi = entry.poi;
    layer.setPoiState(poi.id, { near: readyHere(poi), spent: progress.isSpent(poi), visited: progress.visitedFraction(poi) });
  }
}

/** Choose which POIs to draw: the nearest `maxDrawn` within `drawRadiusM` (debug panel → Objects). */
function refreshRenderSet(force = false) {
  if (!layer || !game.player.hasFix) return;
  const p = game.player;
  if (!force && view.renderSetAt && haversineM(p.lat, p.lng, view.renderSetAt.lat, view.renderSetAt.lng) < 20) return;
  view.renderSetAt = { lat: p.lat, lng: p.lng };
  // Zoomed out, show places further away too (data is loaded up to ~1 km).
  const z = mapView?.zoom ?? CONFIG.MAP.START_ZOOM;
  const r = Math.min(2500, settings.drawRadiusM * (z < 16 ? 2 ** (16 - z) : 1));
  view.drawRadiusEff = r;
  const candidates = [];
  for (const poi of game.pois.values()) {
    const d = game.distances.get(poi.id) ?? Infinity;
    if (d <= r) candidates.push({ poi, d });
  }
  for (const poi of testObjects.pois) {
    const d = haversineM(p.lat, p.lng, poi.lat, poi.lng);
    if (d <= r) candidates.push({ poi, d });
  }
  candidates.sort((a, b) => a.d - b.d);
  view.drawCandidates = candidates.length;
  const list = candidates.slice(0, settings.maxDrawn).map((x) => x.poi);
  layer.syncPois(list, (poi) => ({ near: readyHere(poi), spent: progress.isSpent(poi), visited: progress.visitedFraction(poi) }));
}

// Performance testing: random decoys around the player, drawn like places but not part of
// the game (no proximity, no points). Not saved, so a reload always starts at zero.
const testObjects = { count: 0, pois: [], center: null };

function spawnTestObjects(count) {
  testObjects.count = count;
  testObjects.pois = [];
  const p = game.player;
  if (count && p.hasFix) {
    const kinds = Object.keys(CONFIG.POI_KINDS);
    const r = settings.drawRadiusM;
    for (let i = 0; i < count; i++) {
      // sqrt() spreads them evenly over the disc instead of bunching them in the middle.
      const at = destinationPoint(p.lat, p.lng, Math.random() * 360, r * Math.sqrt(Math.random()));
      testObjects.pois.push({ id: `test:${i}`, name: `Test object ${i + 1}`, kind: kinds[i % kinds.length], lat: at.lat, lng: at.lng, source: 'test' });
    }
    testObjects.center = { lat: p.lat, lng: p.lng };
  }
  refreshRenderSet(true);
}

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------

let lastFrame = performance.now();
let fps = 60;
let uiAt = 0;
let tileScanAt = 0;
let spentAt = 0;

function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  fps = fps * 0.95 + (dt > 0 ? 1 / dt : 60) * 0.05;

  if (mode === 'sim' && sim) {
    sim.cameraBearing = mapView.bearing; // WASD is relative to the camera
    sim.update(dt);
  }

  const p = game.player;
  if (p.hasFix && mapView) {
    // 1) Displayed avatar position. Demo mode is already smooth. With GPS, aim at where the
    //    filter predicts you are now (it keeps walking between the ~1 Hz fixes) and glide there.
    if (view.snap || mode === 'sim') {
      if (view.snap) view.elevSnap = true; // teleport / first fix: no slow camera rise either
      view.lat = p.lat;
      view.lng = p.lng;
      view.vN = 0;
      view.vE = 0;
      view.snap = false;
    } else {
      const aim = filter.predict(Date.now(), { maxAheadS: CONFIG.GEO.PREDICT_MAX_S }) || p;
      const m = metersPerDegree(view.lat);
      // Softer while standing still (GPS drift is pure noise then), tighter while walking.
      const C = CONFIG.CAMERA;
      const walk = Math.min(1, Math.max(0, (filter.speedMps - 0.3) / 0.7));
      const T = C.REST_SMOOTH_TIME_S + (C.FOLLOW_SMOOTH_TIME_S - C.REST_SMOOTH_TIME_S) * walk;
      let dN;
      let dE;
      [dN, view.vN] = smoothDamp(0, (aim.lat - view.lat) * m.lat, view.vN, T, dt);
      [dE, view.vE] = smoothDamp(0, (aim.lng - view.lng) * m.lng, view.vE, T, dt);
      view.lat += dN / m.lat;
      view.lng += dE / m.lng;
    }
    // Ground height under the avatar, smoothed; the camera orbits this height. A big jump
    // means elevation data just arrived (or we teleported): snap, or the camera would
    // spend a second inside a hill.
    const ground = layer.elevationAt(view.lat, view.lng);
    if (view.elevSnap || Math.abs(ground - view.elevation) > 15) view.elevation = ground;
    else view.elevation += (ground - view.elevation) * smoothingFactor(CONFIG.CAMERA.ELEVATION_SHARPNESS, dt);
    view.elevSnap = false;

    // 2) Heading: compass (if fresh) > direction of travel > keep the last one.
    let target = null;
    if (mode === 'gps' && view.compassHeading !== null && now - view.compassAt < 1500) {
      target = view.compassHeading;
      view.headingSource = 'compass';
    } else if (p.headingDeg !== null && (mode === 'sim' ? p.speedMps > 0 : true)) {
      target = p.headingDeg;
      view.headingSource = mode === 'sim' ? 'movement' : 'gps course';
    }
    if (target !== null) view.heading = wrap360(view.heading + angleDelta(view.heading, target) * smoothingFactor(10, dt));

    const moving = p.speedMps > 0.5;
    layer.updatePlayer(view.lat, view.lng, view.heading, moving, mode === 'gps' ? p.accuracyM : 0);
    mapView.update(dt, { lat: view.lat, lng: view.lng, elevationM: view.elevation, headingDeg: settings.followHeading && target !== null ? view.heading : null });
    layer.setObjectScale(mapView.objectScaleFor());
    const zoomBucket = Math.floor(mapView.zoom * 2);
    refreshRenderSet(zoomBucket !== view.zoomBucket);
    view.zoomBucket = zoomBucket;
    if (sources.roamers.length) moveRoamers();

    // 4) The living world: context, spawns, the biome you're in, distance walked per biome.
    refreshWorld();
    if (world.ctx) spawnService.update(p.lat, p.lng, world.ctx);
    world.biome = spawnService.biomeAt(p.lat, p.lng);
    if (world.walkedFrom) {
      const d = haversineM(world.walkedFrom.lat, world.walkedFrom.lng, p.lat, p.lng);
      // Count real steps only: ignore GPS jumps, teleports and anything faster than a jog.
      if (d > 5 && d < 60 && !tooFast()) {
        if (mode === 'gps') collection.addWalk(world.biome, d);
        world.walkedFrom = { lat: p.lat, lng: p.lng };
      } else if (d >= 60) world.walkedFrom = { lat: p.lat, lng: p.lng };
    } else world.walkedFrom = { lat: p.lat, lng: p.lng };

    // Test objects follow you once you leave their area (walked or teleported away).
    if (testObjects.count && haversineM(p.lat, p.lng, testObjects.center.lat, testObjects.center.lng) > settings.drawRadiusM / 2) {
      spawnTestObjects(testObjects.count);
    }

    // 3) Pick up POIs from map tiles that finished loading.
    if (tilePois && now - tileScanAt > 1500) {
      tileScanAt = now;
      if (tilePois.scan(p.lat, p.lng)) {
        sources.tiles = tilePois.list;
        publishPois();
      }
    }
  }

  layer?.update(dt);
  mapView?.map.triggerRepaint();

  // HUD text doesn't need 60 updates a second.
  if (now - uiAt > 250) {
    uiAt = now;
    if (p.hasFix) updateInteraction();
    updateLoader();
    if (sources.roamers.length) game.evaluate(); // roamers moved: re-check who's in reach
    debug.update(snapshot());
  }
  if (now - spentAt > 2000) {
    spentAt = now;
    refreshSpentStates();
    collection.flush();
    // Roaming animals leave when their time is up.
    if (Object.keys(progress.data.cleared).length && (now - (view.roamCheckAt || 0) > 10000)) {
      view.roamCheckAt = now;
      refreshRoamers();
    }
  }
  requestAnimationFrame(loop);
}

function snapshot() {
  const p = game.player;
  let poisOverpass = 0;
  let poisWiki = 0;
  let poisTiles = 0;
  for (const poi of game.pois.values()) {
    if (poi.source === 'overpass') poisOverpass++;
    else if (poi.source === 'wikipedia') poisWiki++;
    else if (poi.source === 'tiles') poisTiles++;
  }
  return {
    mode,
    hasFix: p.hasFix,
    lat: p.lat,
    lng: p.lng,
    rawAccuracyM,
    filteredAccuracyM: filter.accuracyM,
    headingDeg: p.hasFix ? view.heading : null,
    headingSource: view.headingSource,
    speedMps: p.speedMps || 0,
    nearestName: game.nearest?.name,
    nearestDistanceM: game.nearestDistanceM,
    inRange: game.nearIds.size,
    poisLoaded: game.pois.size - sources.spawns.length,
    poisOverpass,
    poisWiki,
    poisTiles,
    poisRendered: layer?.renderedCount ?? 0,
    drawCandidates: view.drawCandidates ?? 0,
    drawRadiusM: settings.drawRadiusM,
    maxDrawn: settings.maxDrawn,
    testObjects: testObjects.count,
    gpu: layer?.gpuStats ?? null,
    loadRadiusM: poiService.loadRadiusM,
    keepRadiusM: CONFIG.POI.KEEP_RADIUS_M,
    world: {
      biome: world.biome,
      ctx: world.ctx,
      spawns: sources.spawns.length,
      pending: spawnService.pending,
      seed: CONFIG.SPAWNS.WORLD_SEED,
      found: collection.speciesCount,
      catalogVersion: catalogInfo.version,
      catalogSize: catalogInfo.size,
    },
    cells: poiService.cellCount,
    coverage: poiService.coverage,
    lastSource: poiService.stats.lastSource,
    poiState: poiService.status.state,
    lastDurationMs: poiService.stats.lastDurationMs,
    lastError: poiService.stats.lastError,
    points: progress.total,
    visited: progress.data.stats.visited,
    acted: progress.data.stats.acted,
    fps,
  };
}

function toggleDebug() {
  debug.open = !debug.open;
  ui.setDebugOpen(debug.open);
  if (debug.open) debug.update(snapshot());
}

// Keep the screen awake while playing (walking with the phone in hand).
let wakeLock = null;
async function requestWakeLock() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported or refused: fine */
  }
}
document.addEventListener('visibilitychange', () => {
  // The browser drops the lock whenever the page is hidden; take it again on return.
  if (document.visibilityState === 'visible' && mode === 'gps' && (!wakeLock || wakeLock.released)) requestWakeLock();
});

// With ?debug=1, expose internals in the browser console for poking around.
if (params.has('debug')) {
  window.geospotter = {
    CONFIG,
    game,
    progress,
    poiService,
    filter,
    get map() {
      return mapView?.map;
    },
    get layer() {
      return layer;
    },
    get tilePois() {
      return tilePois;
    },
    spawnService,
    collection,
    world,
    act,
    inventory,
    checkClears,
    zoneStatus,
    /** Select something in reach (as if tapped), e.g. before act(). */
    select: (id) => (view.selected = { id, at: performance.now() }),
    teleport: (lat, lng) => goTo({ lat, lng, name: `${lat}, ${lng}` }),
  };
}

boot();
