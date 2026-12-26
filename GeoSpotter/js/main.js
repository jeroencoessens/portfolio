// GeoSpotter starts here: this wires the HUD and the screens to what happens when you use them, and runs the frame loop.
// app/app.js makes every service, save and screen once; app/<part>/ decides what happens in each part of the game (docs/FEATURES.md).

import './services/debug/console-log.js'; // first: records the console and errors for Debug › Log
import { CONFIG } from './config.js';
import { GpsProvider } from './services/world/gps-provider.js';
import { BUILD } from './version.js';
import {
  app, debug, game, hud, menus, movement, overlayOpen, params, photoGame, placeCard, rollView, screens, sources, spawnService, view, world,
} from './app/app.js';
import { refreshWorld } from './app/world/environment.js';
import { act } from './app/screens/actions.js';
import { openCornerCard, refreshCorner } from './app/wildlife/corner.js';
import { updateInteraction } from './app/screens/hud.js';
import { followAvatar } from './app/world/avatar.js';
import { retry, startGps, startSim } from './app/world/location.js';
import { refreshRenderSet, refreshVisualStates } from './app/map/world-objects.js';
import { applyDrawRadius, updateLoader } from './app/places/places.js';
import { moveRoamers, refreshRoamers } from './app/wildlife/clearing.js';
import { faceTo } from './app/map/in-reach.js';
import { refreshLookout } from './app/wildlife/lookout.js';
import { openBag, openContext, openProfile } from './app/screens/pages.js';
import { drawHave } from './app/progress/rewards.js';
import './app/film/rolls.js';
import { trackMovement } from './app/walking/walking.js';
import { settings } from './app/base/settings.js';
import { readings, toggleDebug, wireDebug } from './app/debug/debug-hooks.js';

async function boot() {
  console.info(`GeoSpotter build ${BUILD.number} (${BUILD.date})`);
  screens.on({ startGps, startSim: () => startSim(), retry });
  hud.on({ toggleDebug, act, openProfile, openBag, openContext, openCorner: openCornerCard, faceTo });
  drawHave();
  applyDrawRadius();
  wireDebug();

  if (params.has('sim')) startSim();
  else {
    const canUseGps = window.isSecureContext; // browsers only tell https pages (and localhost) where you are
    const blocked = (await GpsProvider.permissionState()) === 'denied';
    const reason = !canUseGps ? 'Location needs https:// (or localhost). Demo mode still works.' : blocked ? 'Location is blocked for this site. You can allow it in your browser settings.' : '';
    screens.showIntro({ canUseGps, reason });
  }
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------

let lastFrame = performance.now();
let hudAt = 0;
let slowAt = 0;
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
  view.fps = view.fps * 0.95 + (dt > 0 ? 1 / dt : 60) * 0.05;
  const { mapView, layer, sim } = app;
  if (!mapView) return;
  hud.covered = overlayOpen();
  // The photo game and the place card cover the whole screen: let the map rest meanwhile. So do the menus, but you may
  // well be walking while you look at your collection: then everything goes on, it only isn't drawn.
  if (photoGame.isOpen || placeCard.isOpen) return;
  const covered = menus.isOpen || rollView.isOpen;

  if (app.mode === 'sim' && sim) {
    sim.cameraBearing = mapView.bearing; // WASD is relative to the camera
    sim.update(dt);
  }

  const p = game.player;
  if (p.hasFix) {
    const heading = followAvatar(now, dt);
    if (!covered) {
      layer.updatePlayer({ lat: view.lat, lng: view.lng, groundM: view.groundM, headingDeg: view.heading, moving: p.speedMps > 0.5, accuracyM: app.mode === 'gps' ? p.accuracyM : 0 });
      mapView.update(dt, { lat: view.lat, lng: view.lng, elevationM: view.elevation, headingDeg: settings.followHeading && heading !== null ? view.heading : null });
      layer.setObjectScale(mapView.objectScale);
      refreshRenderSet();
    }
    if (sources.roamers.length) moveRoamers();

    // The living world: context, spawns, distance walked.
    refreshWorld();
    if (world.ctx) spawnService.update(p.lat, p.lng, world.ctx, CONFIG.POI.RENDER_RADIUS_M);
    trackMovement(now);
  }

  if (!covered) {
    layer.update(dt);
    mapView.map.triggerRepaint();
    hud.setBearing(mapView.bearing);
  }

  // HUD text doesn't need 60 updates a second.
  if (now - hudAt > 250) {
    hudAt = now;
    if (p.hasFix) {
      world.biome = spawnService.biomeAt(p.lat, p.lng);
      updateInteraction();
      if (hud.isShown) refreshLookout();
    }
    updateLoader();
    if (sources.roamers.length) game.evaluate(); // roamers moved: re-check who's in reach
    if (debug.open) debug.update(readings());
  }
  if (now - slowAt > 2000) {
    slowAt = now;
    refreshVisualStates();
    drawHave();
    if (movement.dirty) menus.refresh(); // you walked on: the km on the page that's open
    movement.flush();
    // Roaming animals and your wild corner come back after a reload, and go when their time is up.
    if (now - roamCheckAt > 10000) {
      roamCheckAt = now;
      refreshRoamers();
      refreshCorner();
    }
  }
}

boot();
