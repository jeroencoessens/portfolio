// Where you are: GPS through the filter, or demo mode. And the lock that keeps the screen on.

import { CONFIG } from '../../config.js';
import { WORDS } from '../../data/screens/words.js';
import { GpsProvider, requestCompassPermission } from '../../services/world/gps-provider.js';
import { SimProvider } from '../../services/world/sim-provider.js';
import { storage } from '../../services/base/storage.js';
import { app, debug, filter, game, hud, poiService, screens, urlStart, view } from '../app.js';
import { ensureMap } from '../map/map.js';
import { worldReady } from '../screens/loading.js';

const OFFER_DEMO_MS = 6000; // this long without a fix: say so, and offer demo mode
let waiting = null; // the timers, from startGps() until its first fix

export function startGps() {
  // Synchronously in the click: iOS only asks for the compass on a direct tap.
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
    screens.showStatus(WORDS.loading.position, WORDS.loading.permission);
  } else {
    hud.setMode('gps');
    hud.toast(WORDS.loading.position, { sticky: true });
  }
  waitForFix();
  requestWakeLock();
}

function waitForFix() {
  stopWaiting();
  waiting = [
    setTimeout(() => screens.showStatus(WORDS.loading.looking, WORDS.loading.indoors, { offerDemo: true }), OFFER_DEMO_MS),
    setTimeout(() => screens.showError('nofix'), CONFIG.GEO.FIRST_FIX_GRACE_MS), // a fix can still come: the watch keeps running
  ];
}

function stopWaiting() {
  waiting?.forEach(clearTimeout);
  waiting = null;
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
    if (!wasSim) hud.toast(matchMedia('(pointer: coarse)').matches ? WORDS.toast.tapToWalk : WORDS.toast.clickToWalk);
  });
}

export function retry() {
  if (screens.broken) return location.reload();
  if (screens.errorKind === 'nofix' && app.mode === 'gps') {
    // The watch still runs: give it more time.
    screens.showStatus(WORDS.loading.looking, '', { offerDemo: true });
    return waitForFix();
  }
  startGps();
}

function onGpsFix(fix) {
  if (app.mode !== 'gps') return;
  app.rawAccuracyM = fix.accuracy;
  const accepted = filter.update(fix);
  const log = app.gpsLog;
  log.push({ t: fix.timestamp, lat: fix.lat, lng: fix.lng, acc: fix.accuracy, heading: fix.heading, speed: fix.speed, accepted, fLat: filter.lat, fLng: filter.lng, fAcc: +filter.accuracyM.toFixed(2) });
  if (log.length > 5000) log.shift();
  if (!accepted) return;

  const headingDeg = filter.courseOf(fix, CONFIG.GEO.MIN_SPEED_FOR_COURSE_MPS);
  game.setPlayer({ lat: filter.lat, lng: filter.lng, accuracyM: fix.accuracy, headingDeg, speedMps: fix.speed ?? filter.speedMps });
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

function onGpsError({ denied, message }) {
  if (app.mode !== 'gps') return;
  console.warn('[gps]', message);
  if (denied) {
    stopWaiting();
    screens.showError('denied');
  } else if (game.player.hasFix) hud.toast(WORDS.toast.weakGps, { warn: true }); // …and before the first fix waitForFix() gives up in the end
}

function onSimFix(fix) {
  if (app.mode !== 'sim') return;
  game.setPlayer({ lat: fix.lat, lng: fix.lng, accuracyM: 0, headingDeg: fix.heading, speedMps: fix.speed });
  poiService.update(fix.lat, fix.lng);
}

let lastSaved = 0;
function saveLastPosition(lat, lng) {
  // Only on this device, to about 10 m: demo mode can start there.
  if (Date.now() - lastSaved < 30000) return;
  lastSaved = Date.now();
  storage.set('lastpos', { lat: +lat.toFixed(4), lng: +lng.toFixed(4) });
}

let wakeLock = null;
async function requestWakeLock() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen');
  } catch {
    /* not supported or refused: fine */
  }
}
document.addEventListener('visibilitychange', () => {
  // The browser drops the lock when the page is hidden.
  if (document.visibilityState === 'visible' && app.mode === 'gps' && (!wakeLock || wakeLock.released)) requestWakeLock();
});
