// GeoSpotter bootstrap: wires the HUD and screens to the features, and runs the frame loop.
// Everything else lives in js/app/, one module per feature:
//
//   location (GPS / demo) ─► game state ─► places, clearing ─► the map and 3D layer (map)
//   environment (season, daylight, weather) · hud (what's in reach, badges) · actions (the button)
//   stops (place cards) · photo (the photo game) · rewards (bubbles, levels) · stamps
//   walking · buddy · care (movement rewards) · feedback-queue · debug-hooks
//
// app/app.js creates every service once. core/ has no idea the DOM, MapLibre or three.js exist.

import './services/console-log.js'; // first: records the console and errors for Debug › Log
import { CONFIG } from './config.js';
import { angleDelta, haversineM, metersPerDegree, smoothDamp, smoothingFactor, wrap360 } from './core/geo.js';
import { levelProgress } from './core/progress.js';
import { GpsProvider } from './services/gps-provider.js';
import { BUILD } from './version.js';
import {
  app, contextPopover, debug, filter, game, hud, menus, movement, params, photoGame, placeCard, poiService, progress, screens, settings, sources, spawnService, view, world,
} from './app/app.js';
import { refreshWorld } from './app/environment.js';
import { act } from './app/actions.js';
import { refreshBadges, updateInteraction } from './app/hud.js';
import { filmTotal } from './app/rewards.js';
import { retry, startGps, startSim } from './app/location.js';
import { publishPois, refreshRenderSet, refreshVisualStates, spawnTestObjects, testObjects, updateLoader } from './app/places.js';
import { moveRoamers, refreshRoamers } from './app/clearing.js';
import { trackMovement } from './app/walking.js';
import './app/stamps.js'; // registers the stamps tab's handlers
import { loadRadiusFor, snapshot, toggleDebug, wireDebug } from './app/debug-hooks.js';

async function boot() {
  console.info(`GeoSpotter build ${BUILD.number} (${BUILD.date})`);
  screens.on({ startGps, startSim: () => startSim(), retry });
  hud.on({
    toggleDebug,
    act,
    openProfile: () => !photoGame.isOpen && menus.openProfile({ ctx: world.ctx }),
    openBag: () => !photoGame.isOpen && menus.openBag(movement.readyCount ? 'care' : 'items', world.ctx || {}),
    openContext: () => (contextPopover.isOpen ? contextPopover.close() : (menus.close(), contextPopover.open({ ctx: world.ctx, biome: world.biome }))),
  });
  hud.setXp(progress.level, levelProgress(progress.total));
  hud.setFilm(filmTotal());
  refreshBadges();
  poiService.setLoadRadius(loadRadiusFor(settings.drawRadiusM));
  wireDebug();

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
  else screens.showIntro({ canUseGps: secure && supported, reason, permission });
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------

let lastFrame = performance.now();
let fps = 60;
let hudAt = 0;
let slowAt = 0;
let tileScanAt = 0;
let roamCheckAt = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  fps = fps * 0.95 + (dt > 0 ? 1 / dt : 60) * 0.05;
  const { mapView, layer, sim } = app;
  if (!mapView) return;
  // The photo game and the place card cover the whole screen: let the map rest meanwhile.
  if (photoGame.isOpen || placeCard.isOpen) return;

  if (app.mode === 'sim' && sim) {
    sim.cameraBearing = mapView.bearing; // WASD is relative to the camera
    sim.update(dt);
  }

  const p = game.player;
  if (p.hasFix) {
    const heading = followAvatar(now, dt);
    layer.updatePlayer(view.lat, view.lng, view.heading, p.speedMps > 0.5, app.mode === 'gps' ? p.accuracyM : 0);
    mapView.update(dt, { lat: view.lat, lng: view.lng, elevationM: view.elevation, headingDeg: settings.followHeading && heading !== null ? view.heading : null });
    layer.setObjectScale(mapView.objectScaleFor());
    const zoomBucket = Math.floor(mapView.zoom * 2);
    refreshRenderSet(zoomBucket !== view.zoomBucket);
    view.zoomBucket = zoomBucket;
    if (sources.roamers.length) moveRoamers();

    // The living world: context, spawns, the biome you're in, distance walked.
    refreshWorld();
    if (world.ctx) spawnService.update(p.lat, p.lng, world.ctx);
    world.biome = spawnService.biomeAt(p.lat, p.lng);
    trackMovement(now);

    // Test objects follow you once you leave their area (walked or teleported away).
    if (testObjects.count && haversineM(p.lat, p.lng, testObjects.center.lat, testObjects.center.lng) > settings.drawRadiusM / 2) {
      spawnTestObjects(testObjects.count);
    }
    // Pick up POIs from map tiles that finished loading.
    if (app.tilePois && now - tileScanAt > 1500) {
      tileScanAt = now;
      if (app.tilePois.scan(p.lat, p.lng)) {
        sources.tiles = app.tilePois.list;
        publishPois();
      }
    }
  }

  layer.update(dt);
  mapView.map.triggerRepaint();

  // HUD text doesn't need 60 updates a second.
  if (now - hudAt > 250) {
    hudAt = now;
    if (p.hasFix) updateInteraction();
    updateLoader();
    if (sources.roamers.length) game.evaluate(); // roamers moved: re-check who's in reach
    debug.update(snapshot(fps));
  }
  if (now - slowAt > 2000) {
    slowAt = now;
    refreshVisualStates();
    refreshBadges();
    movement.flush();
    // Roaming animals leave when their time is up.
    if (Object.keys(progress.data.cleared).length && now - roamCheckAt > 10000) {
      roamCheckAt = now;
      refreshRoamers();
    }
  }
}

/**
 * Move the displayed avatar toward the player and turn it. Demo mode is already smooth. With
 * GPS, aim at where the filter predicts you are now (it keeps walking between the ~1 Hz fixes)
 * and glide there on a spring. Returns the heading target (null = keep the last one).
 */
function followAvatar(now, dt) {
  const p = game.player;
  if (view.snap || app.mode === 'sim') {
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
  // Ground height under the avatar, smoothed; the camera orbits this height. A big jump means
  // elevation data just arrived (or we teleported): snap, or the camera would sit in a hill.
  const ground = app.layer.elevationAt(view.lat, view.lng);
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

boot();
