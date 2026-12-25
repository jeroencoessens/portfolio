// The debug panel's knobs, its live read-outs, and (with ?debug=1) window.geospotter for poking
// around in the browser console. Nothing here is needed to play.

import { CONFIG } from '../config.js';
import { speedBand } from '../core/movement.js';
import { frameOf } from '../core/rolls.js';
import {
  app, collection, debug, filter, flight, game, hud, inventory, menus, movement, params, passport, photoGame, poiService, progress, rollView, sources, spawnService, view, world,
} from './app.js';
import { lookOverride } from './photo.js';
import { refreshWorld, topColorInfo } from './environment.js';
import { consoleLog } from '../services/console-log.js';
import { BUILD } from '../version.js';
import { pageInfo } from '../ui/device.js';
import { act, tapPlace } from './actions.js';
import { bloomWhenFull } from './bloom.js';
import { exportGpsLog, goTo, search, speedNow, startGps, startSim, walkFromRealPosition } from './location.js';
import { setDecoys } from './decoys.js';
import { applyDrawRadius, publishPlaces, refreshRenderSet, refreshVisualStates } from './places.js';
import { checkClears, refreshRoamers, zoneStatus } from './clearing.js';
import { creditTest, fastHint } from './walking.js';
import { buddyEntry, buddyMood, chooseBuddy, syncBuddy } from './buddy.js';
import { release, rescue, showRescue } from './care.js';
import { openBag, resetCollection } from './pages.js';
import { farms } from './rescue-places.js';
import { playerSeed, saveSettings, settings } from './saves.js';
import { refreshBadges, select } from './hud.js';
import { openRolls } from './rolls.js';
import { addSamplePhotos } from './sample-photos.js';

/** A control that changes a saved setting (app/saves.js), and what that does right away. */
const setting = (name, apply) => (v) => {
  settings[name] = v;
  saveSettings();
  apply?.(v);
};

/** Fill the ring of pollen, and let it go: flowers open here. */
function bloom() {
  inventory.add({ pollen: Math.max(0, CONFIG.BLOOM.POLLEN - inventory.count('pollen')) });
  bloomWhenFull();
}

export function wireDebug() {
  debug.on({
    mode: (m) => (m === 'gps' ? startGps() : startSim()),
    goto: (p) => goTo(p),
    search,
    fromGps: walkFromRealPosition,
    radiusM: (r) => {
      game.setProximityRadius(r);
      if (app.layer) app.layer.player.rangeM = r;
    },
    knowM: (m) => {
      CONFIG.RENDER.KNOW_M = m;
      view.recognised.clear();
      refreshRenderSet(true);
      refreshVisualStates();
    },
    followHeading: setting('followHeading'),
    reverseDrag: setting('reverseDrag', (v) => app.mapView && (app.mapView.dragRotateSign = (v ? -1 : 1) * CONFIG.CAMERA.DRAG_ROTATE_SIGN)),
    dragSensitivity: setting('dragSensitivity', (v) => app.mapView && (app.mapView.dragSensitivity = v)),
    zoomSensitivity: setting('zoomSensitivity', (v) => app.mapView && (app.mapView.zoomSensitivity = v)),
    terrain: setting('terrain', (v) => app.mapView?.setTerrainEnabled(v)),
    transit: setting('transit', (v) => app.mapView?.setTransitVisible(v)),
    saveBattery: setting('saveBattery'),
    tilePois: setting('tilePois', publishPlaces),
    maxDrawn: setting('maxDrawn', () => refreshRenderSet(true)),
    drawRadiusM: setting('drawRadiusM', () => {
      applyDrawRadius();
      setDecoys(sources.decoys.length); // fill the new radius
    }),
    decoys: setDecoys,
    objectsDefault: () => {
      settings.maxDrawn = CONFIG.POI.MAX_RENDERED;
      settings.drawRadiusM = CONFIG.POI.RENDER_RADIUS_M;
      saveSettings();
      debug.setSlider('maxDrawn', settings.maxDrawn);
      debug.setSlider('drawRadiusM', settings.drawRadiusM);
      debug.setSlider('decoys', 0);
      applyDrawRadius();
      setDecoys(0);
    },
    override: (name, value) => {
      world.overrides[name] = value;
      refreshWorld(true);
    },
    reload: () => poiService.reload(),
    clearCache: () => poiService.clearCache(),
    reset: () => {
      progress.reset();
      inventory.reset();
      refreshVisualStates();
      refreshRoamers();
      hud.toast('XP, level, stops and bag reset.');
    },
    fillCollection: () => addSamplePhotos().then(() => hud.toast('60 test photos added. Reset collection removes them, and your own.')),
    addRolls: () => {
      inventory.add({ roll: 3 });
      openRolls();
    },
    fillBag: () => {
      inventory.add({ film: 60, film800: 40, film3200: 30, meal: 10, pollen: Math.max(0, CONFIG.BLOOM.POLLEN - 60 - inventory.count('pollen')) });
      hud.toast('Film, meals, and nearly enough pollen.');
    },
    bloom,
    resetCollection: () => {
      resetCollection();
      hud.toast('Collection reset.');
    },
    resetStamps: () => {
      passport.reset();
      hud.toast('Stamps reset.');
    },
    exportGps: exportGpsLog,
    walk1k: () => creditTest(1000),
    walkFavourite: () => (buddyEntry() ? creditTest(1000, { favourite: true }) : hud.toast('Choose a buddy first (Profile › Buddy).')),
    rescue: () => showRescue(rescue('test')),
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

/** The header of a copied log: build, device, screen, home-screen app or not, status bar colours, data sources. */
function deviceInfo() {
  const top = topColorInfo();
  const s = poiService.stats;
  return {
    GeoSpotter: `build ${BUILD.number} (${BUILD.date})`,
    Copied: new Date().toString(),
    Device: navigator.userAgent,
    ...pageInfo(),
    'Top colour': `map ${top.map} · view ${top.view || '–'} · applied ${top.applied}`,
    Mode: `${app.mode || '–'} · ${game.pois.size} things around · film ${inventory.filmTotal}`,
    Places: `${s.lastSource || '–'} · ${poiService.status.state}${s.lastError ? ` · last error: ${s.lastError}` : ''}`,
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
  const around = {}; // things around you, by source
  for (const { source } of game.pois.values()) around[source] = (around[source] || 0) + 1;
  const speedMps = speedNow();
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
    around,
    farmsKnown: farms.count,
    drawn: app.layer?.objects.counts ?? { full: 0, model: 0, low: 0 },
    drawRadiusM: settings.drawRadiusM,
    maxDrawn: settings.maxDrawn,
    decoys: sources.decoys.length,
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
      todayM: movement.todayM(),
      weekM: movement.weekM(),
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
    visited: progress.stats.visited,
    acted: progress.stats.acted,
    fps,
  };
}

/** window.geospotter (only with ?debug=1). docs/TESTING.md lists what's in here. */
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
    photoGame,
    /** This device's player seed (decides shinies, core/skins.js). */
    playerSeed,
    /** Force the next encounter's look: forceLook({shiny: true}) or forceLook({skin: 'ember'}). */
    forceLook: (look) => (lookOverride.next = look),
    get map() {
      return app.mapView?.map;
    },
    get layer() {
      return app.layer;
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
    rescue: (source = 'test') => showRescue(rescue(source)),
    release,
    refreshBadges,
    /** What flies to the bag (ui/flight.js), and flowers here and now. */
    flight,
    bloom,
    /** Bag → Collection: a species' own page, and photos to fill it with. */
    openSpecies: (id) => {
      openBag();
      menus.openSpecies(id);
    },
    addSamplePhotos,
    /** Lost rolls of film: open the view; rollView.stage.run(seconds) plays on without frames. */
    openRolls,
    rollView,
    /** Any species on film, to see how the light moves over it: holdFilm('red-fox', 'shiny') or holdFilm('red-fox', 'classic', 3). */
    holdFilm(id, look = 'classic', finish) {
      const print = frameOf(app.byId.get(id), look, {}, { rules: CONFIG.ROLLS, groups: CONFIG.GROUPS });
      rollView.hold([{ ...print, finish: finish ?? print.finish, number: 1, note: print.entry.name }]);
    },
  };
}
