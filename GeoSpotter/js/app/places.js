// Everything on the map you can walk up to: places (OpenStreetMap, Wikipedia, map tiles, farms,
// symbolic scenes), seeded wildlife, and animals roaming around cleared areas (app/clearing.js). Merges
// the sources into the game state, decides what gets drawn, and keeps each object's look current.

import { CONFIG } from '../config.js';
import { haversineM } from '../core/geo.js';
import { groupNoun, isStill } from '../core/groups.js';
import { mergePlaces, withoutFarmSheds } from '../core/places.js';
import { FULL, recognised, renderSet } from '../core/render-set.js';
import { coatOf, skinTint } from '../core/skins.js';
import { WORDS } from '../data/words.js';
import { app, collection, game, hud, poiService, progress, sources, spawnService, view } from './app.js';
import { isSensed } from './buddy.js';
import { rescueWaiting } from './care.js';
import { updateFarms, updateScenes } from './rescue-places.js';
import { settings } from './saves.js';

export const kindOf = (poi) => CONFIG.POI_KINDS[poi.kind] || CONFIG.POI_KINDS.green;

/** The nearest things on the map for which `wanted(poi)` is true: [{poi, distanceM}]. */
export function nearestPlaces(wanted, max) {
  const { player, pois, distances } = game;
  if (!player.hasFix) return [];
  return [...pois.values()]
    .filter(wanted)
    .map((poi) => ({ poi, distanceM: distances.get(poi.id) }))
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, max);
}

/** Can the player do something here right now (observe wildlife, visit, liberate…)? */
export const actionable = (poi) => (poi.spawn ? !collection.isCollected(poi.spawn.instance) : progress.canAct(poi));

// Three visual states for everything you can interact with:
//   out of reach · in reach and ready ("near": gold, pulsing, chevron + ripple) · visited/done.
// A visited stop in reach is NOT "near": it stays lavender until it's ready again.
const readyHere = (poi) => game.isNear(poi.id) && actionable(poi);

/** An animal too far away to tell what it is: a dark shape (core/render-set.js). */
export const isHidden = ({ spawn }) => !!spawn?.who && !view.recognised.has(spawn.who);

/**
 * How a place or animal looks right now: the three states, plus the buddy's shimmer on wildlife it
 * senses and a bright beacon on landmarks where an animal waits to be rescued.
 */
const visualState = (poi) => ({
  near: readyHere(poi),
  spent: progress.isSpent(poi),
  visited: progress.visitedFraction(poi),
  sensed: isSensed(poi),
  hidden: isHidden(poi),
  rescue: rescueWaiting(poi),
});

game.on('poi:enter', ({ poi }) => {
  if (poi.spawn) view.recognised.add(poi.spawn.who);
  app.layer?.objects.setState(poi.id, { near: actionable(poi), hidden: false });
  if (view.levels.get(poi.id) !== FULL) view.renderSetAt = null; // in reach: a full model from the next frame on
});
game.on('poi:exit', ({ poi }) => app.layer?.objects.setState(poi.id, { near: false }));

// --- sources → game state ---------------------------------------------------------------------

/**
 * An animal or plant as something on the map.
 *   • Its name stays "Unknown bird" until you know the species: you met it, or saw it on a lost roll of film.
 *   • Its colours are the species' in its seeded skin (core/skins.js): `coat` for the model, `tint` for its ring and its
 *     icon. A shiny shows only in the photo scene, for the player who rolled it: a surprise up close.
 *   • `who` is this one animal, whether you know its species or not; null for what grows, which never hides (isHidden).
 *   • Its id changes with the time slot, the species (dusk can change the pick), "known" and "met" (until then it has a
 *     gem), so the model is rebuilt whenever what it shows changes.
 * @param {{instance:string, entry:object, lat:number, lng:number, skin:string, roam?:boolean}} w
 *   a seeded spawn (core/spawns.js) or an animal roaming a cleared area (core/clearing.js)
 */
export function wildlifePoi(w) {
  const { entry, instance, lat, lng, skin } = w;
  const known = collection.knows(entry.id);
  const met = collection.has(entry.id);
  const before = made.get(w);
  if (before?.spawn.known === known && before.spawn.met === met) return before;
  const poi = {
    id: `spawn:${instance}:${entry.id}:${met ? 2 : known ? 1 : 0}`,
    lat,
    lng,
    kind: 'spawn',
    name: known ? entry.name : `Unknown ${groupNoun(CONFIG.GROUPS, entry)}`,
    source: 'spawn',
    spawn: { ...w, known, met, who: isStill(CONFIG.GROUPS, entry) ? null : `${instance}:${entry.id}`, coat: skinTint(coatOf(entry), skin, false, CONFIG.SKINS), tint: skinTint(entry.tint, skin, false, CONFIG.SKINS) },
  };
  made.set(w, poi);
  return poi;
}
const made = new WeakMap(); // spawn → its object, so what didn't change isn't made again

const ENOUGH_PLACES = 12;
let realPlaces = []; // the lasting ones, one per place

/**
 * Overpass or Wikipedia, the map tiles or the farms changed: merge them again (the most trusted source first), each
 * on open land: not in water, not on closed ground (core/open-land.js).
 */
export function publishPlaces() {
  const places = mergePlaces(sources.primary, settings.tilePois ? sources.tiles : []);
  realPlaces = spawnService.onOpenLand([...withoutFarmSheds(places, sources.farms, CONFIG.FARMS.SAME_SITE_M), ...sources.farms]);
  publish();
}

/** Tell the game what's around: the places plus everything that comes and goes (scenes, wildlife, roaming animals). */
export function publish() {
  game.setPois([...realPlaces, ...sources.scenes, ...sources.spawns, ...sources.roamers]);
  refreshRenderSet(true);
}

/** The seeded spawns, minus the ones this player already observed. */
spawnService.on('spawns', ({ spawns }) => {
  sources.spawns = spawns.filter((s) => !collection.isCollected(s.instance)).map(wildlifePoi);
  updateScenes(game.player.lat, game.player.lng);
  if (updateFarms(game.player.lat, game.player.lng)) publishPlaces();
  else publish();
});

/** New map data, or you walked on: the places it tells about, the farms and the scenes. */
spawnService.on('places', () => {
  const { lat, lng } = game.player;
  sources.tiles = spawnService.biomes.placesAround(lat, lng, CONFIG.POI.KEEP_RADIUS_M);
  updateFarms(lat, lng);
  updateScenes(lat, lng);
  publishPlaces();
});

poiService.on('pois', ({ pois }) => {
  sources.primary = pois;
  publishPlaces();
});

poiService.on('status', ({ state, message }) => {
  // Progress while loading is the loader dot (updateLoader); toasts are for outcomes players can act on.
  // A busy OpenStreetMap server isn't one: the map's own places and Wikipedia fill in, the loader
  // says "Map data busy", and the details go to the log and the debug panel.
  if (state === 'fallback') console.info('[poi]', message);
  else if (state === 'error') hud.toast(WORDS.toast.noPlaces, { warn: true, ms: 8000 });
});

/**
 * The small loader dot top-left while places load (details in its tooltip and the debug panel). Only while there's
 * little around you yet: later it's topping up in the background, nothing you need to know about.
 */
export function updateLoader() {
  if (realPlaces.length >= ENOUGH_PLACES) return hud.setLoader(null);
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

/** Drawing further also loads further (within reason: big Overpass queries fail more). */
export const applyDrawRadius = () => poiService.setLoadRadius(Math.min(CONFIG.POI.MAX_LOAD_RADIUS_M, Math.max(CONFIG.POI.LOAD_RADIUS_M, settings.drawRadiusM)));

/** Re-apply every drawn object's look: stops fade from "visited" back to their colour, etc. */
export function refreshVisualStates() {
  if (!app.layer) return;
  for (const { poi } of app.layer.objects.list) refreshVisualState(poi);
}

/** Re-apply one object's look (after it was claimed, liberated…). */
export const refreshVisualState = (poi) => app.layer?.objects.setState(poi.id, visualState(poi));

/**
 * Choose what to draw and in how much detail (core/render-set.js): the nearest `maxDrawn` things within
 * `drawRadiusM` (debug panel → Objects), plus every rescue place within POI.LANDMARK_RADIUS_M. And which animals you recognise.
 * Runs every frame, but only does something when you moved a bit or were asked to (force).
 */
export function refreshRenderSet(force = false) {
  const { layer } = app;
  if (!layer || !game.player.hasFix) return;
  const p = game.player;
  if (!force && view.renderSetAt && haversineM(p.lat, p.lng, view.renderSetAt.lat, view.renderSetAt.lng) < 20) return;
  view.renderSetAt = { lat: p.lat, lng: p.lng };
  const things = new Map();
  const animals = [];
  const add = (poi, d) => {
    const sure = game.isNear(poi.id) || isSensed(poi);
    things.set(poi.id, { poi, id: poi.id, d, place: !poi.spawn, landmark: !poi.spawn && !!kindOf(poi).landmark, live: !!poi.moving || sure });
    if (poi.spawn?.who) animals.push({ id: poi.spawn.who, d, sure });
  };
  for (const poi of game.pois.values()) add(poi, game.distances.get(poi.id));
  for (const poi of sources.decoys) add(poi, haversineM(p.lat, p.lng, poi.lat, poi.lng));
  view.recognised = recognised(animals, CONFIG.RENDER, view.recognised);
  view.levels = renderSet([...things.values()], { radiusM: settings.drawRadiusM, landmarkM: CONFIG.POI.LANDMARK_RADIUS_M, max: settings.maxDrawn }, CONFIG.RENDER, view.levels);
  layer.objects.sync([...view.levels].map(([id, level]) => ({ ...things.get(id), level })), visualState);
}
