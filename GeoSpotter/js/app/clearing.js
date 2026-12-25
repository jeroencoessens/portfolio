// Clearing an area: visit a nature stop, then observe every wild spawn within CLEAR.RADIUS_M of
// it (a spot counts once photographed after the visit, even if it re-rolled since). Then 3–5
// animals come out and roam around the stop for a while (derived from the stop and the time it
// was cleared, so they survive a reload; personal to this player). Sometimes a hurt animal is
// found there too (app/care.js). The same animals come to flowers in bloom (app/bloom.js).

import { CONFIG } from '../config.js';
import { canClear, roamerAt, roamersFor, roamOnLand, zoneStatus as zoneOf } from '../core/clearing.js';
import { regionsAt } from '../core/regions.js';
import { rescueHappens } from '../core/rescue.js';
import { REGIONS } from '../data/regions.js';
import { WORDS } from '../data/words.js';
import { app, collection, game, hud, inventory, progress, sources, spawnService, world } from './app.js';
import { openBlooms } from './bloom.js';
import { later } from './feedback-queue.js';
import { kindOf, publish, wildlifePoi } from './places.js';
import { rescue, showRescue } from './care.js';
import { dropsFor, rewardFlow, screenPointOf } from './rewards.js';

/** A nature stop's area (core/clearing.js): was the stop visited, which wildlife around it is done, cleared? */
export function zoneStatus(stop) {
  return zoneOf({
    stop,
    spawns: spawnService.spawns,
    radiusM: CONFIG.CLEAR.RADIUS_M,
    visiting: progress.stateOf(stop) === 'cooldown',
    visitedAt: progress.visitedAt(stop.id),
    clearedAt: progress.clearOf(stop.id)?.at,
    collection,
  });
}

/** What decides which animals come out, as it's saved: the land the stop is on, and the moment. */
export const asNow = ({ lat, lng }) => ({ biome: spawnService.biomeAt(lat, lng) ?? null, season: world.ctx.season, daylight: world.ctx.daylight });
/** …and where in the world that is, which never changes. */
export const asThere = (as, { lat, lng }) => ({ ...as, regions: regionsAt(lat, lng, REGIONS) });

/** Clear every finished area around the player: XP, items, roaming animals, maybe a patient. */
export function checkClears() {
  const reachM = CONFIG.CLEAR.RADIUS_M + game.radiusM + game.hysteresisM; // you can finish it from outside
  for (const poi of game.pois.values()) {
    if (poi.spawn || !kindOf(poi).nature || game.distances.get(poi.id) > reachM || progress.stateOf(poi) !== 'cooldown') continue;
    if (!canClear(zoneStatus(poi))) continue;
    progress.markCleared(poi.id, asNow(poi));
    progress.grant(poi, CONFIG.CLEAR.XP, 'cleared');
    const items = inventory.add(dropsFor(CONFIG.CLEAR.DROPS));
    const found = rescueHappens('cleared', CONFIG.MOVEMENT.CARE) ? rescue('cleared', poi) : null;
    refreshRoamers();
    later(() => {
      hud.toast(WORDS.toast.cleared, { icon: 'ui:paw-print' });
      return rewardFlow(screenPointOf(poi.id), CONFIG.CLEAR.XP, items);
    });
    if (found) showRescue(found);
  }
}

// --- roaming animals ---------------------------------------------------------------------------

/**
 * Roaming animals around cleared areas and flowers in bloom (core/clearing.js roamersFor): the same after a reload;
 * personal to this player (both are). They wander on loops around the middle of it.
 */
export function refreshRoamers() {
  const now = Date.now();
  const list = [];
  if (world.ctx && app.catalog.length) {
    const cleared = progress.clears().filter(([id, { at }]) => now - at < CONFIG.CLEAR.ROAM_MIN * 60000 && game.pois.has(id));
    const around = [
      ...cleared.map(([id, { at, as }]) => ({ id, at, as, spot: game.pois.get(id) })),
      ...openBlooms(now).map(([id, { at, as, lat, lng }]) => ({ id, at, as, spot: { lat, lng }, likes: CONFIG.BLOOM.LIKED_BY })),
    ];
    for (const { id, at, as, spot, likes } of around) {
      const roamers = roamersFor({
        stopId: id, clearedAt: at, as: asThere(as || asNow(spot), spot), catalog: app.catalog, groups: CONFIG.GROUPS, rules: CONFIG.CLEAR, spawns: CONFIG.SPAWNS, likes,
        worldSeed: spawnService.seed, skins: CONFIG.SKINS,
      });
      const center = { lat: spot.lat, lng: spot.lng };
      for (const { entry, instance, biome, skin, roam } of roamers) {
        if (collection.isCollected(instance)) continue;
        list.push({ ...wildlifePoi({ entry, instance, biome, skin, ...center, roam: true, bonus: false }), moving: true, heading: 0, roam: { ...roamOnLand(roam, center, spawnService.groundAt), center } });
      }
    }
  }
  const were = sources.roamers;
  if (list.length === were.length && list.every(({ id }, i) => id === were[i].id)) {
    list.forEach(({ roam }, i) => (were[i].roam = roam)); // nobody came or left; new map data may tell where they can walk
    return;
  }
  sources.roamers = list;
  moveRoamers();
  publish();
}

/** Move roamers along their loops. Every frame. */
export function moveRoamers(now = Date.now()) {
  for (const poi of sources.roamers) Object.assign(poi, roamerAt(poi.roam, poi.roam.center, now));
}
