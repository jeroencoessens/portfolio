// The debug panel's knobs, its live read-outs, and (with ?debug=1) window.geospotter for poking
// around in the browser console. Nothing here is needed to play.

import { CONFIG } from '../config.js';
import { speedBand } from '../core/movement.js';
import {
  app, collection, debug, filter, game, hud, inventory, movement, params, passport, poiService, progress, saveSettings, settings, sources, spawnService, view, world,
} from './app.js';
import { refreshWorld, topColorInfo } from './environment.js';
import { consoleLog } from '../services/console-log.js';
import { BUILD } from '../version.js';
import { act, tapPlace } from './actions.js';
import { exportGpsLog, goTo, search, startGps, startSim, walkFromRealPosition } from './location.js';
import { publishPois, refreshRenderSet, refreshVisualStates, spawnTestObjects, testObjects } from './places.js';
import { checkClears, refreshRoamers, zoneStatus } from './clearing.js';
import { creditTest, fastHint } from './walking.js';
import { buddyEntry, buddyMood, chooseBuddy, syncBuddy } from './buddy.js';
import { release, rescue } from './care.js';
import { refreshBadges, select } from './hud.js';

// Draw further → load data further (within reason: big Overpass queries fail more).
export const loadRadiusFor = (drawRadiusM) => Math.min(CONFIG.POI.MAX_LOAD_RADIUS_M, Math.max(CONFIG.POI.LOAD_RADIUS_M, drawRadiusM));

const setting = (name, apply) => (v) => {
  settings[name] = v;
  saveSettings();
  apply?.(v);
};

export function wireDebug() {
  debug.on({
    mode: (m) => (m === 'gps' ? startGps() : startSim()),
    goto: (p) => goTo(p),
    search,
    fromGps: walkFromRealPosition,
    radius: (r) => {
      game.setProximityRadius(r);
      app.layer?.setProximityRadius(r);
    },
    follow: setting('followHeading'),
    reverseDrag: setting('reverseDrag', (v) => app.mapView && (app.mapView.dragRotateSign = (v ? -1 : 1) * CONFIG.CAMERA.DRAG_ROTATE_SIGN)),
    dragSensitivity: setting('dragSensitivity', (v) => app.mapView && (app.mapView.dragSensitivity = v)),
    zoomSensitivity: setting('zoomSensitivity', (v) => app.mapView && (app.mapView.zoomSensitivity = v)),
    terrain: setting('terrain', (v) => app.mapView?.setTerrainEnabled(v)),
    transit: setting('transit', (v) => app.mapView?.setTransitVisible(v)),
    tilePois: setting('tilePois', (v) => {
      app.tilePois?.setOptions({ enabled: v });
      if (!v) sources.tiles = [];
      publishPois();
    }),
    maxDrawn: setting('maxDrawn', () => refreshRenderSet(true)),
    drawRadius: setting('drawRadiusM', (v) => {
      poiService.setLoadRadius(loadRadiusFor(v));
      if (testObjects.count) spawnTestObjects(testObjects.count); // fill the new radius
      refreshRenderSet(true);
    }),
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
    override: (name, value) => {
      world.overrides[name] = value;
      refreshWorld(true);
    },
    reload: () => {
      poiService.lastCheck = null;
      if (game.player.hasFix) poiService.update(game.player.lat, game.player.lng);
    },
    clear: () => poiService.clearCache(),
    reset: () => {
      progress.reset();
      inventory.reset();
      refreshVisualStates();
      refreshRoamers();
      hud.toast('XP, level, stops and bag reset.');
    },
    resetGuide: () => {
      collection.reset();
      spawnService.dirty = true;
      hud.toast('Field guide reset.');
    },
    resetStamps: () => {
      passport.reset();
      hud.toast('Stamps reset.');
    },
    export: exportGpsLog,
    walk1k: () => creditTest(1000),
    walkFavourite: () => (buddyEntry() ? creditTest(1000, { favourite: true }) : hud.toast('Choose a buddy first (Profile › Buddy).')),
    rescue: () => rescue('test'),
    resetWalks: () => {
      movement.reset();
      syncBuddy();
      hud.toast('Walks, buddy and care reset.');
    },
    logText: () => consoleLog.text(deviceInfo()),
    logCounts: () => consoleLog.counts(),
    logTail: () => consoleLog.tail(40),
    clearLog: () => consoleLog.clear(),
    logCopied: (ok, lines) => hud.toast(ok ? `Log copied (${lines} lines). Paste it into the chat.` : 'Couldn’t copy: the log is selected below, copy it by hand.', { icon: 'ui:check' }),
  });
  debug.open = CONFIG.DEBUG.OPEN_ON_START || params.has('debug');
  hud.setDebugOpen(debug.open);
  window.addEventListener('keydown', (e) => e.key === '`' && toggleDebug());
  if (params.has('debug')) exposeConsoleHelpers();
}

/** The safe-area insets as the page sees them (a probe element: env() can't be read directly). */
function safeAreas() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);';
  document.body.append(probe);
  const cs = getComputedStyle(probe);
  const out = `top ${cs.paddingTop} · right ${cs.paddingRight} · bottom ${cs.paddingBottom} · left ${cs.paddingLeft}`;
  probe.remove();
  return out;
}

/** The header of a copied log: build, device, screen, home-screen app or not, status bar colours, data sources. */
function deviceInfo() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const top = topColorInfo();
  const s = poiService.stats || {};
  return {
    GeoSpotter: `build ${BUILD.number} (${BUILD.date})`,
    Copied: new Date().toString(),
    Device: navigator.userAgent,
    Screen: `${screen.width}×${screen.height} @${devicePixelRatio}x · window ${innerWidth}×${innerHeight} · visual ${Math.round(visualViewport?.width || 0)}×${Math.round(visualViewport?.height || 0)}`,
    'Home-screen app': `${standalone ? 'yes' : 'no'} · status bar style ${document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content}`,
    'Safe areas': safeAreas(),
    'Top colour': `map ${top.map} · view ${top.view || '–'} · applied ${top.applied} · body ${getComputedStyle(document.body).backgroundColor}`,
    Mode: `${app.mode || '–'} · ${game.pois.size} things around · film ${inventory.count?.('film') ?? '?'}`,
    Places: `${s.lastSource || '–'} · ${poiService.status?.state || ''}${s.lastError ? ` · last error: ${s.lastError}` : ''}`,
  };
}

export function toggleDebug() {
  debug.open = !debug.open;
  hud.setDebugOpen(debug.open);
  if (debug.open) debug.update(snapshot());
}

/** A plain object with everything the panel shows (called a few times per second while open). */
export function snapshot(fps = 0) {
  const p = game.player;
  let poisOverpass = 0;
  let poisWiki = 0;
  let poisTiles = 0;
  for (const poi of game.pois.values()) {
    if (poi.source === 'overpass') poisOverpass++;
    else if (poi.source === 'wikipedia') poisWiki++;
    else if (poi.source === 'tiles') poisTiles++;
  }
  const speedMps = (app.mode === 'gps' ? filter.speedMps : p.speedMps) || 0;
  const bond = movement.buddyBond;
  const care = movement.data.care;
  return {
    mode: app.mode,
    hasFix: p.hasFix,
    lat: p.lat,
    lng: p.lng,
    rawAccuracyM: app.rawAccuracyM,
    filteredAccuracyM: filter.accuracyM,
    headingDeg: p.hasFix ? view.heading : null,
    headingSource: view.headingSource,
    speedMps,
    nearestName: game.nearest?.name,
    nearestDistanceM: game.nearestDistanceM,
    inRange: game.nearIds.size,
    poisLoaded: game.pois.size - sources.spawns.length,
    poisOverpass,
    poisWiki,
    poisTiles,
    poisRendered: app.layer?.renderedCount ?? 0,
    drawCandidates: view.drawCandidates ?? 0,
    drawRadiusM: settings.drawRadiusM,
    maxDrawn: settings.maxDrawn,
    testObjects: testObjects.count,
    gpu: app.layer?.gpuStats ?? null,
    loadRadiusM: poiService.loadRadiusM,
    keepRadiusM: CONFIG.POI.KEEP_RADIUS_M,
    world: {
      biome: world.biome,
      ctx: world.ctx,
      spawns: sources.spawns.length,
      pending: spawnService.pending,
      seed: CONFIG.SPAWNS.WORLD_SEED,
      found: collection.speciesCount,
      catalogVersion: app.catalogVersion,
      catalogSize: app.catalog.length,
    },
    walks: {
      band: speedBand(speedMps, CONFIG.MOVEMENT.BANDS),
      fast: fastHint(),
      todayM: movement.todayM,
      weekM: movement.weekM,
      totalM: movement.data.totalM,
      buddy: buddyEntry()?.name || null,
      hearts: bond?.hearts || 0,
      level: movement.buddyLevel,
      mood: buddyMood(),
      patients: care.patients.length,
      ready: movement.readyCount,
      slots: care.slots.length,
      released: care.released,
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

/** window.geospotter (only with ?debug=1). AGENTS.md lists what's in here. */
function exposeConsoleHelpers() {
  window.geospotter = {
    CONFIG,
    app,
    game,
    progress,
    poiService,
    filter,
    spawnService,
    collection,
    inventory,
    movement,
    passport,
    world,
    get map() {
      return app.mapView?.map;
    },
    get layer() {
      return app.layer;
    },
    get tilePois() {
      return app.tilePois;
    },
    act,
    /** Open a place's card (as if tapped on the map). */
    openPlace: (id) => game.pois.get(id) && tapPlace(game.pois.get(id)),
    checkClears,
    zoneStatus,
    /** Select something in reach (as if tapped), e.g. before act(). */
    select,
    teleport: (lat, lng) => goTo({ lat, lng, name: `${lat}, ${lng}` }),
    /** Movement: walk(metres, {favourite}), buddy(speciesId), rescue(source), release(uid). */
    walk: creditTest,
    buddy: chooseBuddy,
    rescue,
    release,
    refreshBadges,
  };
}
