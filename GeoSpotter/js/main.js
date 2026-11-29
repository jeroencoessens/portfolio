// GeoSpotter bootstrap: wires location → game state → rendering/UI.
//
//   GpsProvider / SimProvider ──fix──► PositionFilter ──► GameState ──events──► ThreeLayer, UI
//                                                     │                └──► Progress (points)
//                                                     └──► PoiService (Overpass/Wikipedia) ─┐
//                                     TilePoiSource (POIs inside the map tiles) ────────────┴─► mergePois ─► GameState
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
  densePois: false,
  transit: false,
  maxDrawn: CONFIG.POI.MAX_RENDERED,
  drawRadiusM: CONFIG.POI.RENDER_RADIUS_M,
  ...(storage.get('settings')?.data || {}),
};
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
  densePois: settings.densePois,
  transit: settings.transit,
  maxDrawn: settings.maxDrawn,
  drawRadiusM: settings.drawRadiusM,
  presets: CONFIG.SIM.PRESETS,
});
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
const sources = { primary: [], tiles: [] }; // Overpass/Wikipedia vs map-tile POIs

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
  ui.on({ startGps, startSim: () => startSim(), retry, toggleDebug, act });
  ui.setPoints(progress.total);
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
    densePois: (v) => {
      settings.densePois = v;
      saveSettings();
      tilePois?.setOptions({ dense: v });
      sources.tiles = [];
      tileScanAt = 0; // rescan now
      publishPois();
    },
    reload: () => {
      poiService.lastCheck = null;
      if (game.player.hasFix) poiService.update(game.player.lat, game.player.lng);
    },
    clear: () => poiService.clearCache(),
    reset: () => {
      progress.reset();
      refreshSpentStates();
      ui.toast('Points and progress reset.');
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
    mapView = new MapView(document.getElementById('map'), CONFIG, { lat, lng });
  } catch (err) {
    console.error(err);
    ui.showError('webgl', err.message);
    return false;
  }
  layer = new ThreeLayer(CONFIG);
  layer.setOrigin(lat, lng);
  tilePois = new TilePoiSource(mapView.map, { keepRadiusM: CONFIG.POI.KEEP_RADIUS_M });
  tilePois.setOptions({ enabled: settings.tilePois, dense: settings.densePois });

  // Add the 3D layer as soon as the style is parsed (don't wait for every tile).
  mapView.map.once('style.load', () => {
    mapView.map.addLayer(layer);
    if (!settings.terrain) mapView.setTerrainEnabled(false);
    mapView.setTransitVisible(settings.transit);
  });
  mapView.map.on('error', (e) => console.warn('[map]', e.error?.message || e));
  mapView.on('tap', ({ lat: tLat, lng: tLng }) => {
    if (mode === 'sim') sim.walkTo(tLat, tLng);
    else ui.toast('Tap-to-walk works in demo mode (debug panel → Simulated).');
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

/** Overpass/Wikipedia first; tile POIs only where they add something new. */
function publishPois() {
  game.setPois(mergePois(sources.primary, settings.tilePois ? sources.tiles : []));
  refreshRenderSet(true);
}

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
  const found = game.pois.size ? ` · ${game.pois.size} found` : '';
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

const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.wiki;

game.on('poi:enter', ({ poi }) => {
  layer?.setPoiState(poi.id, { near: true });
  progress.onEnter(poi); // 'good' places pay out on arrival
});
game.on('poi:exit', ({ poi }) => layer?.setPoiState(poi.id, { near: false }));

progress.on('reward', ({ poi, points, total, label }) => {
  ui.reward(points, label, poi.name);
  ui.setPoints(total, { bump: true });
  layer?.celebrate(poi.id);
  layer?.setPoiState(poi.id, { spent: progress.isSpent(poi) });
  // Haptic tick (Android only). Browsers block vibrate() until the user has tapped the page.
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([30, 40, 60]);
});
progress.on('total', ({ total }) => ui.setPoints(total));

/** Card target: an in-range place with an action waiting wins; otherwise the nearest place. */
function focusPoi() {
  let best = null;
  let bestD = Infinity;
  for (const id of game.nearIds) {
    const poi = game.pois.get(id);
    const d = game.distances.get(id) ?? Infinity;
    if (poi && progress.canAct(poi) && d < bestD) {
      best = poi;
      bestD = d;
    }
  }
  return best ? { poi: best, distance: bestD } : { poi: game.nearest, distance: game.nearestDistanceM };
}

/** Player taps the card's action button ("Liberate", "Bear witness"). */
function act() {
  const { poi } = focusPoi();
  if (poi && game.isNear(poi.id)) progress.act(poi);
}

function updateNearestCard() {
  const { poi, distance } = focusPoi();
  if (!poi) {
    return ui.updateNearest({ name: 'No places nearby yet', line: 'Keep walking, or try demo mode', inRange: false, bad: false, color: '#ccc', action: null });
  }
  const k = kindOf(poi);
  const inRange = game.isNear(poi.id);
  const state = progress.stateOf(poi);
  const away = formatDistance(distance);
  let line;
  let action = null;
  switch (state) {
    case 'open':
      line = inRange ? `${k.label} · animals need you` : `${k.label} · ${away} · walk up to ${k.action.toLowerCase()}`;
      if (inRange) action = { label: k.action, points: k.points };
      break;
    case 'done':
      line = `${k.label} · ${k.action === 'Liberate' ? 'liberated' : 'witnessed'} ✓`;
      break;
    case 'ready':
      line = `${k.label} · +${k.points} on arrival · ${away}`;
      break;
    case 'cooldown':
      line = `${k.label} · visited ✓ · again in ${Math.ceil(progress.cooldownLeft(poi) / 60000)} min`;
      break;
    default:
      line = inRange ? k.label : `${k.label} · ${away}`;
  }
  ui.updateNearest({ name: poi.name, line, inRange, bad: state === 'open', color: k.color, action });
}

/** Visits cool down over time; keep the washed-out look in sync. */
function refreshSpentStates() {
  if (!layer) return;
  for (const entry of layer.poiObjects.values()) layer.setPoiState(entry.poi.id, { spent: progress.isSpent(entry.poi) });
}

/** Choose which POIs to draw: the nearest `maxDrawn` within `drawRadiusM` (debug panel → Objects). */
function refreshRenderSet(force = false) {
  if (!layer || !game.player.hasFix) return;
  const p = game.player;
  if (!force && view.renderSetAt && haversineM(p.lat, p.lng, view.renderSetAt.lat, view.renderSetAt.lng) < 20) return;
  view.renderSetAt = { lat: p.lat, lng: p.lng };
  const r = settings.drawRadiusM;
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
  layer.syncPois(list, (poi) => ({ near: game.isNear(poi.id), spent: progress.isSpent(poi) }));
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
      const T = CONFIG.CAMERA.FOLLOW_SMOOTH_TIME_S;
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
    mapView.follow(view.lat, view.lng, settings.followHeading && target !== null ? view.heading : null, view.elevation);
    refreshRenderSet();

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
    if (p.hasFix) updateNearestCard();
    updateLoader();
    debug.update(snapshot());
  }
  if (now - spentAt > 2000) {
    spentAt = now;
    refreshSpentStates();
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
    else poisTiles++;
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
    poisLoaded: game.pois.size,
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
    teleport: (lat, lng) => goTo({ lat, lng, name: `${lat}, ${lng}` }),
  };
}

boot();
