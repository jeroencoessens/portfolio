// Everything on the map you can walk up to: places (OpenStreetMap, Wikipedia, map tiles),
// seeded wildlife, and animals roaming around cleared areas (app/clearing.js). Merges the
// sources into the game state, decides what gets drawn, and keeps each object's look current.

import { CONFIG } from '../config.js';
import { destinationPoint, haversineM } from '../core/geo.js';
import { groupNoun } from '../core/groups.js';
import { skinTint } from '../core/skins.js';
import { mergePois } from '../services/tile-pois.js';
import { app, collection, game, hud, poiService, progress, settings, sources, spawnService, view } from './app.js';
import { isSensed } from './buddy.js';
import { rescueWaiting } from './care.js';

export const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;

/** Can the player do something here right now (observe wildlife, visit, liberate…)? */
export const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

// Three visual states for everything you can interact with:
//   out of reach · in reach and ready ("near": gold, pulsing, chevron + ripple) · visited/done.
// A visited stop in reach is NOT "near": it stays lavender until it's ready again.
const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);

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

/** Name of a species you haven't identified yet: "Unknown bird". */
export const unknownName = (entry) => `Unknown ${groupNoun(CONFIG.GROUPS, entry)}`;

/**
 * The colour a spawn or roamer shows on the map: its species tint in its seeded skin (core/skins.js).
 * A shiny shows only in the photo scene, for the player who rolled it (a surprise up close).
 */
export const mapTint = (entry, skin) => skinTint(entry.tint, skin, false, CONFIG.SKINS);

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
        // The id changes with the time slot, the species (dusk can change the pick) and "known",
        // so the model is rebuilt whenever what it shows changes.
        id: `spawn:${s.instance}:${s.entry.id}:${known ? 1 : 0}`,
        lat: s.lat,
        lng: s.lng,
        kind: 'spawn',
        name: known ? s.entry.name : unknownName(s.entry),
        source: 'spawn',
        spawn: { ...s, known, tint: mapTint(s.entry, s.skin) },
      };
    });
  publishPois();
});

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPois();
});

poiService.on('status', ({ state, message }) => {
  // Progress while loading is the loader dot (updateLoader); toasts are for outcomes players can act on.
  // A busy OpenStreetMap server isn't one: the map's own places and Wikipedia fill in, the loader
  // says "Map data busy", and the details go to the log and the debug panel.
  if (state === 'fallback') console.info('[poi]', message);
  else if (state === 'error') hud.toast(message, { warn: true, sticky: true });
  else if (state === 'ready' && message) hud.toast(message);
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
    return hud.setLoader({
      text: `Finding places · ${step}${backup}${found}`,
      detail: `OpenStreetMap (Overpass): ${o.phase === 'downloading' ? 'receiving data' : 'server working'} for ${secs} s, server ${o.attempt}/${o.attempts}, ${o.cells} map areas`,
    });
  }
  if (info.wikipedia) return hud.setLoader({ text: `Finding landmarks${found}`, detail: 'Wikipedia GeoSearch' });
  const c = info.coverage;
  if (info.retryInMs > 0 && c.overpass < c.needed) {
    return hud.setLoader({
      warn: true,
      text: `Map data busy · retry in ${Math.ceil(info.retryInMs / 1000)} s`,
      detail: `OpenStreetMap servers are busy: ${c.overpass}/${c.needed} areas loaded. Showing what we have.`,
    });
  }
  hud.setLoader(null);
}

// --- what's drawn ---------------------------------------------------------------------------

/** Re-apply every drawn object's look: stops fade from "visited" back to their colour, etc. */
export function refreshVisualStates() {
  if (!app.layer) return;
  for (const { poi } of app.layer.poiObjects.values()) app.layer.setPoiState(poi.id, visualState(poi));
}

/** Re-apply one object's look (after it was claimed, liberated…). */
export const refreshVisualState = (poi) => app.layer?.setPoiState(poi.id, visualState(poi));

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
  // Places first (they are what you navigate by; at least half the budget), then wildlife,
  // each nearest first. Far ones become pins in the layer (RENDER.FAR_M).
  candidates.sort((a, b) => a.d - b.d);
  const places = candidates.filter((c) => !c.poi.spawn);
  const wildlife = candidates.filter((c) => c.poi.spawn);
  const max = settings.maxDrawn;
  const placeBudget = Math.max(max - wildlife.length, Math.ceil(max / 2));
  const drawnPlaces = places.slice(0, placeBudget);
  const drawn = [...drawnPlaces, ...wildlife.slice(0, max - drawnPlaces.length)];
  view.drawCandidates = candidates.length;
  layer.syncPois([...landmarks, ...drawn.map((x) => x.poi)], visualState);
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
