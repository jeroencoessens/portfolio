// Everything on the map you can walk up to: places (OpenStreetMap, Wikipedia, map tiles),
// seeded wildlife, and animals roaming around cleared areas. Merges the sources into the
// game state, decides what gets drawn, and keeps each object's look (three states) current.

import { CONFIG } from '../config.js';
import { destinationPoint, haversineM, metersPerDegree } from '../core/geo.js';
import { fits, hash32, hashString, pickWeighted, unit } from '../core/spawns.js';
import { mergePois } from '../services/tile-pois.js';
import { app, collection, game, inventory, poiService, progress, settings, sources, spawnService, ui, view, world } from './app.js';
import { dropsFor, rewardFlow, screenPointOf } from './interact.js';
import { isSensed, maybeRescue, rescueWaiting } from './walking.js';

export const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;

/** Can the player do something here right now (observe wildlife, visit, liberate…)? */
export const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

// Three visual states for everything you can interact with:
//   out of reach · in reach and ready ("near": gold, pulsing, chevron + ripple) · visited/done.
// A visited stop in reach is NOT "near": it stays lavender until it's ready again.
export const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);

/**
 * How a place or animal looks right now: the three states, plus the buddy's shimmer on wildlife it
 * senses and a bright beacon on landmarks where an animal waits to be rescued.
 */
const visualState = (poi) => ({
  near: readyHere(poi),
  spent: progress.isSpent(poi),
  visited: progress.visitedFraction(poi),
  sensed: isSensed(poi),
  rescue: rescueWaiting(poi),
});

game.on('poi:enter', ({ poi }) => app.layer?.setPoiState(poi.id, { near: actionable(poi) }));
game.on('poi:exit', ({ poi }) => app.layer?.setPoiState(poi.id, { near: false }));

const GROUP_NOUN = { bird: 'bird', mammal: 'mammal', insect: 'insect', spider: 'spider', mollusc: 'snail', amphibian: 'amphibian', reptile: 'reptile', fish: 'fish', plant: 'plant', tree: 'tree', fungus: 'fungus' };
const unknownName = (entry) => `Unknown ${GROUP_NOUN[entry.group] || 'creature'}`;

// --- sources → game state ---------------------------------------------------------------------

/** Overpass/Wikipedia first; tile POIs only where they add something new; then wildlife. */
export function publishPois() {
  game.setPois([...mergePois(sources.primary, settings.tilePois ? sources.tiles : []), ...sources.spawns, ...sources.roamers]);
  refreshRenderSet(true);
}

/** Seeded spawns → POI objects (minus the ones this player already observed). */
spawnService.on('spawns', ({ spawns }) => {
  sources.spawns = spawns
    .filter((s) => !collection.isCollected(s.instance))
    .map((s) => {
      const known = collection.has(s.entry.id);
      return {
        // The id changes with the time slot and with "known", so the model is rebuilt then.
        id: `spawn:${s.instance}:${known ? 1 : 0}`,
        lat: s.lat,
        lng: s.lng,
        kind: 'spawn',
        name: known ? s.entry.name : unknownName(s.entry),
        source: 'spawn',
        spawn: { ...s, known },
      };
    });
  publishPois();
});

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPois();
});

poiService.on('status', ({ state, message }) => {
  // Progress while loading is the loader dot (updateLoader); toasts are for outcomes.
  if (state === 'fallback') ui.toast(message, { warn: true, ms: 6000 });
  else if (state === 'error') ui.toast(message, { warn: true, sticky: true });
  else if (state === 'ready' && message) ui.toast(message);
});

/** The small loader dot top-left while places load (details in its tooltip and the debug panel). */
export function updateLoader() {
  const info = poiService.loadInfo;
  const o = info.overpass;
  const places = game.pois.size - sources.spawns.length;
  const found = places ? ` · ${places} found` : '';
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

// --- what's drawn ---------------------------------------------------------------------------

/** Re-apply every drawn object's look: stops fade from "visited" back to their colour, etc. */
export function refreshVisualStates() {
  if (!app.layer) return;
  for (const { poi } of app.layer.poiObjects.values()) app.layer.setPoiState(poi.id, visualState(poi));
}

/**
 * Choose which POIs to draw: the nearest `maxDrawn` within `drawRadiusM` (debug panel → Objects),
 * plus every landmark (rescue place) within POI.LANDMARK_RADIUS_M, so they show from far away.
 */
export function refreshRenderSet(force = false) {
  const { layer, mapView } = app;
  if (!layer || !game.player.hasFix) return;
  const p = game.player;
  if (!force && view.renderSetAt && haversineM(p.lat, p.lng, view.renderSetAt.lat, view.renderSetAt.lng) < 20) return;
  view.renderSetAt = { lat: p.lat, lng: p.lng };
  // Zoomed out, show places further away too (data is loaded up to ~1 km).
  const z = mapView?.zoom ?? CONFIG.MAP.START_ZOOM;
  const r = Math.min(2500, settings.drawRadiusM * (z < 16 ? 2 ** (16 - z) : 1));
  const candidates = [];
  const landmarks = [];
  for (const poi of game.pois.values()) {
    const d = game.distances.get(poi.id) ?? Infinity;
    if (kindOf(poi).landmark && !poi.spawn && d <= Math.max(r, CONFIG.POI.LANDMARK_RADIUS_M)) landmarks.push(poi);
    else if (d <= r) candidates.push({ poi, d });
  }
  for (const poi of testObjects.pois) {
    const d = haversineM(p.lat, p.lng, poi.lat, poi.lng);
    if (d <= r) candidates.push({ poi, d });
  }
  candidates.sort((a, b) => a.d - b.d);
  view.drawCandidates = candidates.length;
  layer.syncPois([...landmarks, ...candidates.slice(0, settings.maxDrawn).map((x) => x.poi)], visualState);
}

// Performance testing: random decoys around the player, drawn like places but not part of
// the game (no proximity, no points). Not saved, so a reload always starts at zero.
export const testObjects = { count: 0, pois: [], center: null };

export function spawnTestObjects(count) {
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

// --- clearing an area: visit a nature stop + observe all wildlife around it --------------------

/** A nature stop's area: was the stop visited, and which wildlife around it is observed? */
export function zoneStatus(stop) {
  const zone = spawnService.spawns.filter((s) => !s.bonus && haversineM(s.lat, s.lng, stop.lat, stop.lng) <= CONFIG.CLEAR.RADIUS_M);
  const visitedAt = progress.data.visits[stop.id];
  const clearedAt = progress.data.cleared[stop.id];
  return {
    visited: progress.stateOf(stop) === 'cooldown',
    spawns: zone.map((s) => collection.isCollected(s.instance)),
    cleared: clearedAt !== undefined && visitedAt !== undefined && clearedAt >= visitedAt,
  };
}

/** Clear every finished area around the player: XP, items, roaming animals, maybe a patient. */
export function checkClears() {
  const p = game.player;
  for (const poi of game.pois.values()) {
    if (!kindOf(poi).nature || poi.spawn) continue;
    if (haversineM(p.lat, p.lng, poi.lat, poi.lng) > CONFIG.CLEAR.RADIUS_M + 40) continue;
    const z = zoneStatus(poi);
    if (!z.visited || z.cleared || !z.spawns.length || !z.spawns.every(Boolean)) continue;
    progress.markCleared(poi.id);
    progress.grant(poi, CONFIG.CLEAR.XP, 'Area cleared', 'clear');
    const items = inventory.add(dropsFor(CONFIG.CLEAR.DROPS));
    refreshRoamers();
    ui.toast('Animals are coming out to play!', { icon: 'ui:paw-print', ms: 3500 });
    rewardFlow(screenPointOf(poi.id), CONFIG.CLEAR.XP, items).then(() => maybeRescue('cleared', poi));
  }
}

// --- roaming animals ---------------------------------------------------------------------------

const ROAMING_GROUPS = new Set(['bird', 'mammal', 'insect', 'amphibian', 'reptile', 'spider']);

/**
 * Roaming animals around cleared areas. Derived from (stop, time cleared), so they survive a
 * reload; personal to this player (clearing is). They wander on smooth loops around the stop.
 */
export function refreshRoamers() {
  const C = CONFIG.CLEAR;
  const now = Date.now();
  const list = [];
  const ctx = world.ctx;
  const catalog = app.catalog;
  if (ctx && catalog.length) {
    for (const [stopId, clearedAt] of Object.entries(progress.data.cleared)) {
      if (now - clearedAt > C.ROAM_MIN * 60000) continue;
      const stop = game.pois.get(stopId) || sources.primary.find((x) => x.id === stopId) || sources.tiles.find((x) => x.id === stopId);
      if (!stop) continue;
      const h = hashString(`${stopId}:${clearedAt}`);
      let biome = spawnService.biomeAt(stop.lat, stop.lng);
      if (!biome || biome === 'urban') biome = 'park';
      let pool = catalog.filter((e) => ROAMING_GROUPS.has(e.group) && fits(e, biome, ctx)).sort((a, b) => (a.id < b.id ? -1 : 1));
      if (!pool.length) pool = catalog.filter((e) => ROAMING_GROUPS.has(e.group) && ['park', 'forest', 'meadow'].some((b) => fits(e, b, ctx)));
      if (!pool.length) continue;
      const weights = pool.map((e) => (CONFIG.SPAWNS.RARITY_WEIGHT[e.rarity] || 1) * (C.RARITY_BOOST[e.rarity] || 1));
      const n = C.ROAMERS[0] + (h % (C.ROAMERS[1] - C.ROAMERS[0] + 1));
      for (let k = 0; k < n; k++) {
        const entry = pickWeighted(pool, weights, unit(hash32(h, k, 1)));
        const instance = `roam:${stopId}:${clearedAt}:${k}`;
        if (collection.isCollected(instance)) continue;
        const known = collection.has(entry.id);
        list.push({
          id: `${instance}:${known ? 1 : 0}`,
          lat: stop.lat,
          lng: stop.lng,
          kind: 'spawn',
          name: known ? entry.name : unknownName(entry),
          source: 'spawn',
          moving: true,
          walking: !['butterfly', 'bat'].includes(entry.art),
          heading: 0,
          spawn: { entry, instance, biome, known, roam: true, bonus: false },
          roam: {
            center: { lat: stop.lat, lng: stop.lng },
            start: clearedAt,
            r: C.ROAM_RADIUS_M[0] + (C.ROAM_RADIUS_M[1] - C.ROAM_RADIUS_M[0]) * unit(hash32(h, k, 2)),
            phase: unit(hash32(h, k, 3)) * Math.PI * 2,
            speed: 0.5 + unit(hash32(h, k, 4)) * 0.6, // m/s
            dir: unit(hash32(h, k, 5)) < 0.5 ? -1 : 1,
          },
        });
      }
    }
  }
  sources.roamers = list;
  moveRoamers();
  publishPois();
}

/** Move roamers along their loops (a squashed figure-eight around the stop). Every frame. */
export function moveRoamers(now = Date.now()) {
  for (const poi of sources.roamers) {
    const R = poi.roam;
    const w = (R.speed / R.r) * R.dir; // rad/s
    const th = ((now - R.start) / 1000) * w + R.phase;
    const x = R.r * Math.sin(th);
    const y = R.r * 0.6 * Math.sin(2 * th);
    const dx = R.r * Math.cos(th) * w;
    const dy = R.r * 1.2 * Math.cos(2 * th) * w;
    const m = metersPerDegree(R.center.lat);
    poi.lat = R.center.lat + y / m.lat;
    poi.lng = R.center.lng + x / m.lng;
    poi.heading = (Math.atan2(dx, dy) * 180) / Math.PI;
  }
}
