// Clearing an area: visit a nature stop, then observe every wild spawn within CLEAR.RADIUS_M of
// it (a spot counts once photographed after the visit, even if it re-rolled since). Then 3–5
// animals come out and roam around the stop for a while (derived from the stop and the time it
// was cleared, so they survive a reload; personal to this player). Sometimes a hurt animal is
// found there too (app/care.js).

import { CONFIG } from '../config.js';
import { haversineM } from '../core/geo.js';
import { canClear, roamerAt, roamersFor, zoneStatus as zoneOf } from '../core/clearing.js';
import { app, collection, game, hud, inventory, progress, sources, spawnService, world } from './app.js';
import { kindOf, mapTint, publishPois, unknownName } from './places.js';
import { maybeRescue } from './care.js';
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

/** Clear every finished area around the player: XP, items, roaming animals, maybe a patient. */
export function checkClears() {
  const p = game.player;
  for (const poi of game.pois.values()) {
    if (!kindOf(poi).nature || poi.spawn) continue;
    if (haversineM(p.lat, p.lng, poi.lat, poi.lng) > CONFIG.CLEAR.RADIUS_M + 40) continue;
    if (!canClear(zoneStatus(poi))) continue;
    const ctx = world.ctx || {};
    progress.markCleared(poi.id, { biome: spawnService.biomeAt(poi.lat, poi.lng) ?? null, realm: ctx.realm, season: ctx.season, daylight: ctx.daylight });
    progress.grant(poi, CONFIG.CLEAR.XP, 'Area cleared', 'clear');
    const items = inventory.add(dropsFor(CONFIG.CLEAR.DROPS));
    refreshRoamers();
    hud.toast('Animals are coming out to play!', { icon: 'ui:paw-print', ms: 3500 });
    rewardFlow(screenPointOf(poi.id), CONFIG.CLEAR.XP, items).then(() => maybeRescue('cleared', poi));
  }
}

// --- roaming animals ---------------------------------------------------------------------------

/**
 * Roaming animals around cleared areas (core/clearing.js roamersFor): the same after a reload;
 * personal to this player (clearing is). They wander on loops around the stop.
 */
export function refreshRoamers() {
  const now = Date.now();
  const list = [];
  const ctx = world.ctx;
  if (ctx && app.catalog.length) {
    for (const [stopId, clear] of progress.clears()) {
      if (now - clear.at > CONFIG.CLEAR.ROAM_MIN * 60000) continue;
      const stop = game.pois.get(stopId) || sources.primary.find((x) => x.id === stopId) || sources.tiles.find((x) => x.id === stopId);
      if (!stop) continue;
      // Saves from before build 12 have no context: use today's.
      const as = clear.as || { biome: spawnService.biomeAt(stop.lat, stop.lng) ?? null, realm: ctx.realm, season: ctx.season, daylight: ctx.daylight };
      const roamers = roamersFor({
        stopId, clearedAt: clear.at, as, catalog: app.catalog, groups: CONFIG.GROUPS, rules: CONFIG.CLEAR, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT,
        worldSeed: spawnService.seed, skins: CONFIG.SKINS,
      });
      for (const { entry, instance, biome, skin, roam } of roamers) {
        if (collection.isCollected(instance)) continue;
        const known = collection.has(entry.id);
        list.push({
          id: `${instance}:${entry.id}:${known ? 1 : 0}`,
          lat: stop.lat,
          lng: stop.lng,
          kind: 'spawn',
          name: known ? entry.name : unknownName(entry),
          source: 'spawn',
          moving: true,
          heading: 0,
          spawn: { entry, instance, biome, skin, tint: mapTint(entry, skin), known, roam: true, bonus: false },
          roam: { ...roam, center: { lat: stop.lat, lng: stop.lng } },
        });
      }
    }
  }
  sources.roamers = list;
  moveRoamers();
  publishPois();
}

/** Move roamers along their loops. Every frame. */
export function moveRoamers(now = Date.now()) {
  for (const poi of sources.roamers) Object.assign(poi, roamerAt(poi.roam, poi.roam.center, now));
}
