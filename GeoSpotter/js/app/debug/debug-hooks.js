// The debug panel's knobs, its live read-outs, and (with ?debug=1) window.geospotter for poking
// around in the browser console. Nothing here is needed to play.

import { CONFIG } from '../../config.js';
import { speedBand } from '../../core/walking/distance.js';
import { frameOf } from '../../core/film/finish.js';
import {
  app, care, collection, debug, filter, flight, game, hud, inventory, menus, movement, params, passport, photoGame, poiService, progress, rollView, sources, spawnService, view, world,
} from '../app.js';
import { lookOverride } from '../photo/photo.js';
import { refreshWorld } from '../world/environment.js';
import { consoleLog } from '../../services/debug/console-log.js';
import { BUILD } from '../../version.js';
import { pageInfo } from '../../ui/debug/device.js';
import { topColors } from '../../ui/base/status-bar.js';
import { act, tapPlace } from '../screens/actions.js';
import { bloomWhenFull } from '../wildlife/bloom.js';
import { speedNow } from '../world/avatar.js';
import { startGps, startSim } from '../world/location.js';
import { exportGpsLog, goTo, search, walkFromRealPosition } from './travel.js';
import { setDecoys } from './decoys.js';
import { select } from '../map/in-reach.js';
import { refreshRenderSet, refreshVisualStates } from '../map/world-objects.js';
import { applyDrawRadius, publishPlaces } from '../places/places.js';
import { checkClears, refreshRoamers, zoneStatus } from '../wildlife/clearing.js';
import { creditTest, fastHint } from '../walking/walking.js';
import { buddyEntry, buddyMood, chooseBuddy, drawBuddy } from '../walking/buddy.js';
import { release, rescue, showRescue } from '../care/care.js';
import { openBag, resetCollection } from '../screens/pages.js';
import { farms } from '../places/rescue-places.js';
import { saveSettings, settings } from '../base/settings.js';
import { playerSeed } from '../progress/saves.js';
import { openRolls } from '../film/rolls.js';
import { addSamplePhotos } from './sample-photos.js';

/** A control that changes a saved setting (app/progress/saves.js), and what that does right away. */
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
    reverseDrag: setting('reverseDrag', (v) => app.mapView && (app.mapView.dragRotateSign = v ? -1 : 1)),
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
      world.overrides[name] = value || null; // empty: as it is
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
      inventory.add({ film: 60, film800: 40, film3200: 30, scent: 10, meal: 10, pollen: Math.max(0, CONFIG.BLOOM.POLLEN - 60 - inventory.count('pollen')) });
      hud.toast('Film, scents, meals, and nearly enough pollen.');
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
      drawBuddy();
      hud.toast('Walks, buddy and care reset.');
    },
    logText: () => consoleLog.text(deviceInfo()),
    logCounts: () => consoleLog.counts(),
    logTail: () => consoleLog.tail(40),
    clearLog: () => consoleLog.clear(),
    logCopied: (ok, lines) => hud.toast(ok ? `Log copied (${lines} lines). Paste it into the chat.` : 'Couldn’t copy: the log is selected below, copy it by hand.', { icon: 'ui:check' }),
  });
  debug.open = params.has('debug');
  hud.setDebugOpen(debug.open);
  window.addEventListener('keydown', (e) => e.key === '`' && toggleDebug());
  if (params.has('debug')) exposeConsoleHelpers();
}

/** The header of a copied log: build, device, screen, home-screen app or not, status bar colours, data sources. */
function deviceInfo() {
  const top = topColors();
  return {
    GeoSpotter: `build ${BUILD.number} (${BUILD.date})`,
    Copied: new Date().toString(),
    Device: navigator.userAgent,
    ...pageInfo(),
    'Top colour': `map ${top.map} · view ${top.view || '–'} · applied ${top.applied}`,
    Mode: `${app.mode || '–'} · ${game.pois.size} things around · film ${inventory.filmTotal}`,
    Places: placesState(),
  };
}

export function toggleDebug() {
  debug.open = !debug.open;
  hud.setDebugOpen(debug.open);
  if (debug.open) debug.update(readings());
}

const km = (m) => `${(m / 1000).toFixed(2)} km`;

/** What the panel's read-outs say (data-f in ui/debug/template.js); asked a few times a second while it's open. */
export function readings() {
  const p = game.player;
  const around = {}; // things around you, by source
  for (const { source } of game.pois.values()) around[source] = (around[source] || 0) + 1;
  const n = (source) => around[source] || 0;
  const { full, model, low } = app.layer?.objects.counts ?? { full: 0, model: 0, low: 0 };
  const gpu = app.layer?.gpuStats;
  const { ctx, biome } = world;
  const mps = speedNow();
  const fast = fastHint();
  const buddy = buddyEntry();
  const { patients, slots, released } = care.data;
  return {
    pos: p.hasFix ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : 'no fix',
    acc: app.mode === 'sim' ? 'simulated' : Number.isFinite(app.rawAccuracyM) ? `±${app.rawAccuracyM.toFixed(0)} m raw · ±${filter.accuracyM.toFixed(1)} m filtered` : '—',
    heading: p.hasFix ? `${view.heading.toFixed(0)}° (${view.headingSource})` : '—',
    speed: `${mps.toFixed(1)} m/s`,
    nearest: game.nearest ? `${game.nearest.name} — ${game.nearestDistanceM.toFixed(1)} m` : '—',
    inrange: game.nearIds.size,
    pois: `${n('overpass')} OSM · ${n('wikipedia')} wiki · ${n('tiles')} tiles`,
    rescues: `${n('scene')} symbolic · ${n('atlas')} farms (of ${farms.count || 'none loaded'})`,
    source: placesState(),
    points: `${progress.total} (${progress.stats.visited} visits · ${progress.stats.acted} liberated/witnessed)`,
    fps: Math.round(view.fps),
    drawn: `${full + model + low} within ${settings.drawRadiusM} m (${full} full · ${model} simple models · ${low} low-res · max ${settings.maxDrawn}${sources.decoys.length ? ` · ${sources.decoys.length} decoys` : ''})`,
    gpu: gpu ? `${gpu.calls} draw calls · ${(gpu.triangles / 1000).toFixed(0)}k triangles (3D layer)` : '—',
    data: `loaded within ${poiService.loadRadiusM} m · kept within ${CONFIG.POI.KEEP_RADIUS_M} m`,
    biome: biome === undefined ? 'loading map data…' : biome === null ? 'none (building / zoo)' : biome,
    world: ctx ? `${ctx.season} · ${ctx.daylight} · ${ctx.zone} · ${ctx.regions.map((r) => r.id).join(', ')}` : '—',
    weather: ctx?.weather ? `${ctx.weather}${ctx.tempC !== null ? ` · ${ctx.tempC} °C` : ''}` : 'unknown',
    spawns: `${sources.spawns.length} around you${spawnService.pending ? ` · ${spawnService.pending} waiting for map data` : ''} · seed "${CONFIG.SPAWNS.WORLD_SEED}"`,
    guide: `${collection.speciesCount} species found · catalogue v${app.catalogVersion ?? '?'} (${app.catalog.length} species)`,
    band: `${speedBand(mps, CONFIG.MOVEMENT.BANDS)} at ${mps.toFixed(1)} m/s${fast ? ` · pill: ${fast}` : ''}`,
    walked: `${km(movement.todayM())} today · ${km(movement.weekM())} this week · ${km(movement.data.totalM)} total`,
    buddy: buddy ? `${buddy.name} · ${movement.buddyBond?.hearts || 0} ♥ · level ${movement.buddyLevel} · ${buddyMood()}` : 'none (Profile › Buddy)',
    care: `${patients.length} patients (${care.readyCount} ready) · ${slots.length} slots · ${released} released`,
  };
}

const placesState = () => `${poiService.state || 'ready'} · ${poiService.cells.size} areas${poiService.lastError ? ` · ⚠ ${poiService.lastError}` : ''}`;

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
    /** This device's player seed (decides shinies, core/wildlife/skins.js). */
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
    /** What flies to the bag (ui/progress/flight.js), and flowers here and now. */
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
