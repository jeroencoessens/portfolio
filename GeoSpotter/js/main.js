// The start: ties the HUD and the screens to what they do, and runs the frame loop.

import './services/debug/console-log.js'; // first, so it hears everything that comes after it
import { CONFIG } from './config.js';
import { isMoving } from './core/walking/distance.js';
import { WORDS } from './data/screens/words.js';
import { GpsProvider } from './services/world/gps-provider.js';
import { BUILD } from './version.js';
import {
  app, debug, game, hud, menus, movement, overlayOpen, params, photoGame, placeCard, rollView, screens, sources, spawnService, view, world,
} from './app/app.js';
import { refreshWorld } from './app/world/environment.js';
import { act } from './app/screens/actions.js';
import { openCornerCard, refreshCorner } from './app/wildlife/corner.js';
import { updateInteraction } from './app/screens/hud.js';
import { followAvatar, speedNow } from './app/world/avatar.js';
import { retry, startGps, startSim } from './app/world/location.js';
import { refreshRenderSet, refreshVisualStates } from './app/map/world-objects.js';
import { applyDrawRadius, placesHere, updateLoader } from './app/places/places.js';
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
    const reason = !canUseGps ? WORDS.intro.needsHttps : blocked ? WORDS.intro.blocked : '';
    screens.showIntro({ canUseGps, reason });
  }
  requestAnimationFrame(loop);
}

// --- the frame loop ---

let lastFrame = performance.now();
let hudAt = 0;
let slowAt = 0;
let verySlowAt = 0;

/** Frames a second worth drawing now: fewer while nothing on the map moves much, which saves the battery. */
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
  // Under the photo game and a place's card the map rests. Under the menus and film you may be walking: all goes on, it only isn't drawn.
  if (photoGame.isOpen || placeCard.isOpen) return;
  const covered = menus.isOpen || rollView.isOpen;

  if (app.mode === 'sim' && sim) {
    sim.cameraBearing = mapView.bearing;
    sim.update(dt);
  }

  const p = game.player;
  if (p.hasFix) {
    const heading = followAvatar(now, dt);
    if (!covered) {
      layer.updatePlayer({ lat: view.lat, lng: view.lng, groundM: view.groundM, headingDeg: view.heading, moving: isMoving(speedNow()), accuracyM: app.mode === 'gps' ? p.accuracyM : 0 });
      mapView.update(dt, { lat: view.lat, lng: view.lng, elevationM: view.elevation, headingDeg: settings.followHeading && heading !== null ? view.heading : null });
      layer.setObjectScale(mapView.objectScale);
      refreshRenderSet();
    }
    if (sources.roamers.length) moveRoamers();

    refreshWorld();
    if (world.ctx) spawnService.update(p.lat, p.lng, world.ctx, CONFIG.POI.RENDER_RADIUS_M);
    trackMovement(now);
  }

  if (!covered) {
    layer.update(dt);
    mapView.map.triggerRepaint();
    hud.setBearing(mapView.bearing);
  }

  if (now - hudAt > 250) {
    hudAt = now;
    if (p.hasFix) {
      world.biome = spawnService.biomeAt(p.lat, p.lng);
      updateInteraction();
      if (hud.isShown) refreshLookout();
    }
    updateLoader();
    drawHave();
    if (sources.roamers.length) game.evaluate(); // they moved: who's in reach now?
    if (debug.open) debug.update(readings());
  }
  if (now - slowAt > 2000) {
    slowAt = now;
    refreshVisualStates();
    if (movement.dirty) menus.refresh(); // the km on the page that's open
    movement.flush();
  }
  // What comes and goes with the time.
  if (p.hasFix && now - verySlowAt > 10000) {
    verySlowAt = now;
    placesHere();
    refreshRoamers();
    refreshCorner();
  }
}

boot();
