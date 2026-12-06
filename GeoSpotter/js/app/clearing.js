// Clearing an area: visit a nature stop, then observe every wild spawn within CLEAR.RADIUS_M of
// it. Then 3–5 animals come out and roam around the stop for a while (derived from the stop and
// the time it was cleared, so they survive a reload; personal to this player). Sometimes a hurt
// animal is found there too (app/care.js).

import { CONFIG } from '../config.js';
import { haversineM, metersPerDegree } from '../core/geo.js';
import { fits, hash32, hashString, pickWeighted, unit } from '../core/spawns.js';
import { app, collection, game, hud, inventory, progress, sources, spawnService, world } from './app.js';
import { kindOf, publishPois, unknownName } from './places.js';
import { maybeRescue } from './care.js';
import { dropsFor, rewardFlow, screenPointOf } from './rewards.js';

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
    hud.toast('Animals are coming out to play!', { icon: 'ui:paw-print', ms: 3500 });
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
