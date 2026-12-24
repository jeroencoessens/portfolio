// Where the player is: real GPS (GpsProvider → Kalman filter) or demo mode (SimProvider),
// teleports and search for testing, the exportable GPS log, and the screen wake lock.

import { CONFIG } from '../config.js';
import { downloadJson } from '../ui/device.js';
import { angleDelta, metersPerDegree, smoothDamp, smoothingFactor, wrap360 } from '../core/geo.js';
import { GpsProvider, requestCompassPermission } from '../services/gps-provider.js';
import { fetchOk } from '../services/http.js';
import { hurry } from '../services/pace.js';
import { SimProvider } from '../services/sim-provider.js';
import { storage } from '../services/storage.js';
import { app, debug, filter, game, hud, poiService, screens, spawnService, urlStart, view } from './app.js';
import { ensureMap } from './map.js';

const OFFER_DEMO_MS = 6000; // this long without a fix: say so, and offer demo mode
let waiting = null; // the timers, from startGps() until its first fix

export function startGps() {
  // Must run synchronously inside the click handler: iOS only shows the compass
  // permission prompt for a direct user gesture.
  requestCompassPermission();

  app.sim?.stop();
  app.mode = 'gps';
  debug.setMode('gps');
  filter.reset();
  view.snap = true;
  app.rawAccuracyM = NaN;

  if (!app.gps) {
    app.gps = new GpsProvider({ highAccuracy: CONFIG.GEO.HIGH_ACCURACY, timeoutMs: CONFIG.GEO.TIMEOUT_MS, maximumAgeMs: CONFIG.GEO.MAXIMUM_AGE_MS });
    app.gps.on('fix', onGpsFix);
    app.gps.on('error', onGpsError);
    app.gps.on('compass', ({ heading }) => {
      view.compassHeading = heading;
      view.compassAt = performance.now();
    });
  }
  app.gps.stop();
  app.gps.start();

  if (!game.player.hasFix) {
    screens.showStatus('Finding your location…', 'Your browser may ask for permission first.');
  } else {
    hud.setMode('gps');
    hud.toast('Switched to GPS. Waiting for a fix…', { sticky: true });
  }
  waitForFix();
  requestWakeLock();
}

function waitForFix() {
  stopWaiting();
  waiting = [
    setTimeout(() => screens.showStatus('Still looking for you…', 'Indoors this can take a while.', { offerDemo: true }), OFFER_DEMO_MS),
    setTimeout(() => screens.showError('nofix'), CONFIG.GEO.FIRST_FIX_GRACE_MS), // a fix can still come: the watch keeps running
  ];
}

function stopWaiting() {
  waiting?.forEach(clearTimeout);
  waiting = null;
}

const HURRY_MS = 12; // of a frame: behind the loading card the world is made faster
let ready = null; // the first look at the map

/**
 * The loading card, once: until the map data around you is in and everything stands where it belongs (the frame loop
 * already runs behind it), then all screens go. CONFIG.LOADING limits how long.
 */
function worldReady() {
  ready ??= new Promise((done) => {
    const { MIN_MS, MAX_MS } = CONFIG.LOADING;
    const since = performance.now();
    hurry(HURRY_MS);
    const look = () => {
      const ms = performance.now() - since;
      const { loaded } = spawnService.biomes;
      screens.showLoading(Math.max(loaded, ms / MAX_MS));
      if (ms < MIN_MS || (ms < MAX_MS && (loaded < 1 || !spawnService.settled))) return setTimeout(look, 100);
      console.info(`[start] the world was ready after ${(ms / 1000).toFixed(1)} s (${Math.round(loaded * 100)} % of the map data)`);
      hurry();
      done();
    };
    look();
  });
  return ready.then(() => screens.hideScreens());
}

export function startSim(start) {
  app.gps?.stop();
  stopWaiting();
  const from =
    start ||
    (game.player.hasFix ? { lat: game.player.lat, lng: game.player.lng } : null) ||
    urlStart ||
    storage.get('lastpos')?.data ||
    CONFIG.SIM.DEFAULT_POSITION;

  app.sim?.stop();
  app.sim = new SimProvider({ start: from, walkSpeedMps: CONFIG.SIM.WALK_SPEED_MPS, runSpeedMps: CONFIG.SIM.RUN_SPEED_MPS });
  app.sim.on('fix', onSimFix);
  const wasSim = app.mode === 'sim';
  app.mode = 'sim';
  debug.setMode('sim');
  app.rawAccuracyM = NaN;
  view.snap = true;

  ensureMap(from.lat, from.lng).then(async (ok) => {
    if (!ok || app.mode !== 'sim') return; // or you chose your real location meanwhile
    app.sim.start();
    await worldReady();
    hud.showHud('sim');
    if (!wasSim) hud.toast(matchMedia('(pointer: coarse)').matches ? 'Demo mode: tap the map to walk.' : 'Demo mode: click the map or use WASD to walk.');
  });
}

/** Jump the (simulated) player somewhere. Switches to demo mode if needed. */
export function goTo({ lat, lng, name }) {
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return hud.toast('Those coordinates are out of range.', { warn: true });
  // Toast first: landing next to a place can trigger a reward popup, which should win.
  hud.toast(`Moved to ${name}`);
  if (app.mode === 'sim' && app.sim) {
    app.sim.teleport(lat, lng);
    view.snap = true;
  } else {
    startSim({ lat, lng });
  }
}

/** Debug search: "lat, lng" or a place name (OpenStreetMap Nominatim, max 1 request/s). */
export async function search(q) {
  const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (m) return goTo({ lat: Number(m[1]), lng: Number(m[2]), name: `${m[1]}, ${m[2]}` });
  try {
    const url = `${CONFIG.SIM.GEOCODER_URL}?${new URLSearchParams({ q, format: 'jsonv2', limit: '1' })}`;
    const [hit] = await (await fetchOk(url, { timeoutMs: 15000, headers: { 'Accept-Language': navigator.language || 'en' } })).json();
    if (!hit) return hud.toast(`No place found for “${q}”.`, { warn: true });
    goTo({ lat: Number(hit.lat), lng: Number(hit.lon), name: hit.display_name.split(',').slice(0, 2).join(',') });
  } catch (err) {
    hud.toast(`Search failed (${err.message}).`, { warn: true });
  }
}

/** Switch to demo mode at your real position, so you can test nearby places without walking. */
export function walkFromRealPosition() {
  if (app.mode === 'gps' && filter.hasEstimate) return goTo({ lat: filter.lat, lng: filter.lng, name: 'your real position' });
  if (app.lastGps) return goTo({ ...app.lastGps, name: 'your last GPS position' });
  if (!('geolocation' in navigator) || !window.isSecureContext) return hud.toast('Location is not available here.', { warn: true });
  hud.toast('Getting your position…', { sticky: true });
  requestCompassPermission();
  navigator.geolocation.getCurrentPosition(
    (pos) => goTo({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'your real position' }),
    (err) => hud.toast(`Couldn't get your position (${err.message}).`, { warn: true }),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
  );
}

export function retry() {
  if (screens.errorKind === 'webgl') return location.reload();
  if (screens.errorKind === 'nofix' && app.mode === 'gps') {
    // Keep the existing watch running and just give it more time.
    screens.showStatus('Still looking for you…', '', { offerDemo: true });
    return waitForFix();
  }
  startGps();
}

const STALE_MS = 10000; // a phone that lies still may not send fixes at all

/** How fast you go now (m/s): with GPS what the filter makes of it, as long as fixes come in. */
export function speedNow() {
  if (app.mode !== 'gps') return game.player.speedMps;
  return Date.now() - filter.receivedAt < STALE_MS ? filter.speedMps : 0;
}

function onGpsFix(fix) {
  if (app.mode !== 'gps') return;
  app.rawAccuracyM = fix.accuracy;
  const accepted = filter.update(fix);
  const log = app.gpsLog;
  log.push({ t: fix.timestamp, lat: fix.lat, lng: fix.lng, acc: fix.accuracy, heading: fix.heading, speed: fix.speed, accepted, fLat: filter.lat, fLng: filter.lng, fAcc: +filter.accuracyM.toFixed(2) });
  if (log.length > 5000) log.shift();
  if (!accepted) return; // rejected as too inaccurate

  const minCourse = CONFIG.GEO.MIN_SPEED_FOR_COURSE_MPS;
  const course = fix.heading !== null && (fix.speed ?? filter.speedMps) >= minCourse ? fix.heading : filter.speedMps >= minCourse ? filter.courseDeg : null;

  game.setPlayer({ lat: filter.lat, lng: filter.lng, accuracyM: fix.accuracy, headingDeg: course, speedMps: fix.speed ?? filter.speedMps });
  app.lastGps = { lat: filter.lat, lng: filter.lng };
  poiService.update(filter.lat, filter.lng);
  saveLastPosition(filter.lat, filter.lng);
  hud.setMode('gps', fix.accuracy);

  if (waiting) {
    stopWaiting();
    view.snap = true; // jump there, also from a demo position
    ensureMap(filter.lat, filter.lng).then(async (ok) => {
      if (!ok) return;
      await worldReady();
      hud.showHud('gps');
      hud.toast('');
    });
  }
}

function onGpsError({ kind, fatal, message }) {
  if (app.mode !== 'gps') return;
  console.warn('[gps]', kind, message);
  if (fatal) {
    stopWaiting();
    screens.showError(kind === 'denied' ? 'denied' : kind);
  } else if (game.player.hasFix) {
    hud.toast('GPS signal is weak…', { warn: true });
  }
  // Not fatal, and no fix yet: keep waiting (waitForFix() gives up in the end).
}

function onSimFix(fix) {
  if (app.mode !== 'sim') return;
  game.setPlayer({ lat: fix.lat, lng: fix.lng, accuracyM: 0, headingDeg: fix.heading, speedMps: fix.speed });
  poiService.update(fix.lat, fix.lng);
}

let lastSaved = 0;
function saveLastPosition(lat, lng) {
  // Stored only on this device, rounded to ~10 m, so demo mode can start where you were.
  if (Date.now() - lastSaved < 30000) return;
  lastSaved = Date.now();
  storage.set('lastpos', { lat: +lat.toFixed(4), lng: +lng.toFixed(4) });
}

/** Download the raw + filtered fixes as JSON (debug panel → Tools), to tune the filter offline. */
export function exportGpsLog() {
  if (!app.gpsLog.length) return hud.toast('No GPS fixes recorded yet. Play in GPS mode first.');
  const data = {
    app: 'GeoSpotter',
    exportedAt: new Date().toISOString(),
    userAgent: navigator.userAgent,
    filterConfig: CONFIG.GEO,
    fixes: app.gpsLog, // lat/lng = raw from the device, fLat/fLng = after the Kalman filter
  };
  downloadJson(`geospotter-gps-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`, data);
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
  if (document.visibilityState === 'visible' && app.mode === 'gps' && (!wakeLock || wakeLock.released)) requestWakeLock();
});

// --- the displayed avatar ------------------------------------------------------------------

/**
 * Move the displayed avatar toward the player and turn it. Demo mode is already smooth. With
 * GPS, aim at where the filter predicts you are now (it keeps walking between the ~1 Hz fixes)
 * and glide there on a spring. Returns the heading target (null = keep the last one).
 */
export function followAvatar(now, dt) {
  const p = game.player;
  if (view.snap || app.mode === 'sim') {
    if (view.snap) view.elevSnap = true; // teleport / first fix: no slow camera rise either
    view.lat = p.lat;
    view.lng = p.lng;
    view.vN = 0;
    view.vE = 0;
    view.snap = false;
  } else {
    const aim = filter.predict(CONFIG.GEO.PREDICT_MAX_S) || p;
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
  // Ground height under the avatar, smoothed; the camera orbits this height. A big jump means
  // elevation data just arrived (or we teleported): snap, or the camera would sit in a hill.
  const ground = (view.groundM = app.layer.elevationAt(view.lat, view.lng));
  if (view.elevSnap || Math.abs(ground - view.elevation) > 15) view.elevation = ground;
  else view.elevation += (ground - view.elevation) * smoothingFactor(CONFIG.CAMERA.ELEVATION_SHARPNESS, dt);
  view.elevSnap = false;

  // Heading: compass (if fresh) > direction of travel > keep the last one.
  let target = null;
  if (app.mode === 'gps' && view.compassHeading !== null && now - view.compassAt < 1500) {
    target = view.compassHeading;
    view.headingSource = 'compass';
  } else if (p.headingDeg !== null && (app.mode === 'sim' ? p.speedMps > 0 : true)) {
    target = p.headingDeg;
    view.headingSource = app.mode === 'sim' ? 'movement' : 'gps course';
  }
  if (target !== null) view.heading = wrap360(view.heading + angleDelta(view.heading, target) * smoothingFactor(10, dt));
  return target;
}
