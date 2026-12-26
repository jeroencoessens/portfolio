// Clearing an area: visit a nature stop, then observe every wild spawn within CLEAR.RADIUS_M of
// it (a spot counts once photographed after the visit, even if it re-rolled since). Then 3–5
// animals come out and roam around the stop for a while (derived from the stop and the time it
// was cleared, so they survive a reload; personal to this player). Sometimes a hurt animal is
// found there too (app/care/care.js). They come to a wild corner as well (app/wildlife/corner.js).

import { CONFIG, kindOf } from '../../config.js';
import { haversineM } from '../../core/base/geo.js';
import { canClear, roamerAt, roamersFor, roamOnLand, zoneStatus as zoneOf } from '../../core/wildlife/clearing.js';
import { regionsAt } from '../../core/world/regions.js';
import { rescueHappens } from '../../core/care/rescue.js';
import { REGIONS } from '../../data/world/regions.js';
import { WORDS } from '../../data/screens/words.js';
import { app, collection, game, hud, inventory, progress, sources, spawnService, world } from '../app.js';
import { later } from '../base/one-at-a-time.js';
import { publish } from '../map/world-objects.js';
import { rescue, showRescue } from '../care/care.js';
import { screenPointOf } from '../map/points.js';
import { dropsFor, rewardFlow } from '../progress/rewards.js';
import { wildlifePoi } from './wildlife.js';

/** A nature stop's area (core/wildlife/clearing.js): was the stop visited, which wildlife around it is done, cleared? */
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

const ROAM_MS = CONFIG.CLEAR.ROAM_MIN * 60000;

/** Your wild corner (app/wildlife/corner.js) while it's open: as long as animals roam. Otherwise null. */
export const openCorner = (now = Date.now()) => (progress.corner && now - progress.corner.at < ROAM_MS ? progress.corner : null);

/** Who comes out somewhere, and when. spot: the middle of it; rules: how many, how often; first: who come before the others */
const comeOut = ({ id, at, as, spot, rules, first }) =>
  roamersFor({
    stopId: id, clearedAt: at, as: asThere(as || asNow(spot), spot), catalog: app.catalog, groups: CONFIG.GROUPS, rules, spawns: CONFIG.SPAWNS, first,
    worldSeed: spawnService.seed, skins: CONFIG.SKINS,
  });

/** Who comes to a wild corner, and when: of what you looked out for, those who would come before all others. */
export const guestsOf = (corner) =>
  comeOut({ ...corner, spot: corner, rules: { ...CONFIG.CLEAR, ...CONFIG.CORNER.GUESTS }, first: Object.keys(corner.comes).filter((id) => corner.comes[id]).map((id) => app.byId.get(id)) });

/**
 * Roaming animals around cleared areas and in your wild corner (core/wildlife/clearing.js roamersFor): the same after a reload;
 * personal to this player (both are). They wander on loops around the middle of it.
 */
export function refreshRoamers() {
  const now = Date.now();
  const list = [];
  const add = (roamers, { lat, lng }, guest) => {
    const center = { lat, lng };
    for (const { entry, instance, biome, skin, roam } of roamers) {
      if (roam.start > now || collection.isCollected(instance)) continue; // still on its way, or you have its photo
      const walk = roamOnLand(roam, center, spawnService.groundAt);
      list.push({ ...wildlifePoi({ entry, instance, biome, skin, ...center, guest }), moving: walk.speed > 0, heading: 0, roam: { ...walk, center } });
    }
  };
  if (world.ctx && app.catalog.length) {
    for (const [id, { at, as }] of progress.clears()) {
      const spot = game.pois.get(id);
      if (spot && now - at < ROAM_MS) add(comeOut({ id, at, as, spot, rules: CONFIG.CLEAR }), spot, false);
    }
    const corner = openCorner(now);
    if (corner && haversineM(game.player.lat, game.player.lng, corner.lat, corner.lng) < CONFIG.SPAWNS.RADIUS_M) add(guestsOf(corner), corner, true);
  }
  const were = sources.roamers;
  if (list.length === were.length && list.every(({ id, moving, roam }, i) => id === were[i].id && (moving || roam.r === were[i].roam.r))) {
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
