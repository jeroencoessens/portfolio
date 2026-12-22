// GeoSpotter bootstrap: wires the HUD and screens to the features, and runs the frame loop.
// Everything else lives in js/app/, one module per feature:
//
//   location (GPS / demo) ─► game state ─► places, rescue-places, clearing ─► the map and 3D layer (map)
//   environment (season, daylight, weather) · hud (what's in reach, badges) · actions (the button)
//   stops (place cards) · photo (the photo game) · rewards (bubbles, levels) · stamps
//   walking · buddy · care (movement rewards) · feedback-queue · saves · debug-hooks, decoys (testing)
//
// app/app.js creates every service once. core/ has no idea the DOM, MapLibre or three.js exist.

import './services/console-log.js'; // first: records the console and errors for Debug › Log
import { CONFIG } from './config.js';
import { levelProgress } from './core/progress.js';
import { GpsProvider } from './services/gps-provider.js';
import { BUILD } from './version.js';
import {
  app, contextPopover, debug, game, hud, inventory, menus, movement, params, photoGame, placeCard, progress, screens, sources, spawnService, view, world,
} from './app/app.js';
import { refreshWorld } from './app/environment.js';
import { act } from './app/actions.js';
import { refreshBadges, updateInteraction } from './app/hud.js';
import { followAvatar, retry, startGps, startSim } from './app/location.js';
import { applyDrawRadius, publishPlaces, refreshRenderSet, refreshVisualStates, updateLoader } from './app/places.js';
import { moveRoamers, refreshRoamers } from './app/clearing.js';
import { trackMovement } from './app/walking.js';
import { settings } from './app/saves.js';
import { snapshot, toggleDebug, wireDebug } from './app/debug-hooks.js';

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
  hud.setFilm(inventory.filmTotal);
  refreshBadges();
  applyDrawRadius();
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

/**
 * Frames per second worth drawing now: smooth while something on the map moves a lot (your finger, the
 * camera, a bounce), half that while you just walk or stand, which saves the battery and keeps the phone cool.
 */
const frameCap = () => (settings.saveBattery && !app.mapView?.busy && !app.layer?.busy ? CONFIG.RENDER.CALM_FPS : CONFIG.RENDER.MAX_FPS);

function loop(now) {
  requestAnimationFrame(loop);
  if (now - lastFrame < 1000 / frameCap() - 4) return; // not yet (4 ms of slack: screens don't tick exactly)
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
    layer.updatePlayer({ lat: view.lat, lng: view.lng, groundM: view.groundM, headingDeg: view.heading, moving: p.speedMps > 0.5, accuracyM: app.mode === 'gps' ? p.accuracyM : 0 });
    mapView.update(dt, { lat: view.lat, lng: view.lng, elevationM: view.elevation, headingDeg: settings.followHeading && heading !== null ? view.heading : null });
    layer.setObjectScale(mapView.objectScaleFor());
    const zoomBucket = Math.floor(mapView.zoom * 2);
    refreshRenderSet(zoomBucket !== view.zoomBucket);
    view.zoomBucket = zoomBucket;
    if (sources.roamers.length) moveRoamers();

    // The living world: context, spawns, distance walked.
    refreshWorld();
    if (world.ctx) spawnService.update(p.lat, p.lng, world.ctx);
    trackMovement(now);

    // Pick up places from map tiles that finished loading.
    if (app.tilePois && now - tileScanAt > 1500) {
      tileScanAt = now;
      if (app.tilePois.scan(p.lat, p.lng)) {
        sources.tiles = app.tilePois.list;
        publishPlaces();
      }
    }
  }

  layer.update(dt);
  mapView.map.triggerRepaint();

  // HUD text doesn't need 60 updates a second.
  if (now - hudAt > 250) {
    hudAt = now;
    if (p.hasFix) {
      world.biome = spawnService.biomeAt(p.lat, p.lng);
      updateInteraction();
    }
    updateLoader();
    if (sources.roamers.length) game.evaluate(); // roamers moved: re-check who's in reach
    if (debug.open) debug.update(snapshot(fps));
  }
  if (now - slowAt > 2000) {
    slowAt = now;
    refreshVisualStates();
    refreshBadges();
    movement.flush();
    // Roaming animals come back after a reload, and leave when their time is up.
    if (progress.recentClearCount() && now - roamCheckAt > 10000) {
      roamCheckAt = now;
      refreshRoamers();
    }
  }
}

boot();
