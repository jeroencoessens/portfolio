// Clearing an area around a nature stop, and the animals that come out to roam afterwards.
// Pure; port 1:1. app/wildlife/clearing.js feeds it the spawns, the saves and the catalogue, and shows
// the result.
//
//   • An area is the stop's base spawns within CLEAR.RADIUS_M. It is cleared once the stop was visited (it's cooling
//     down) and every spot in it was photographed: whoever stands there now, before or after that visit but not before
//     the area was last cleared, or anyone who stood there since the visit. So clearing it again takes new photos.
//   • Then CLEAR.ROAMERS animals roam on loops around the stop for CLEAR.ROAM_MIN minutes, picked
//     from the groups that roam (GROUPS[g].roams), seeded by (stop, time cleared) and the biome and
//     context saved at clear time, so they're the same after a reload. Rarer ones are boosted.
//     Each carries its seeded colour skin (core/wildlife/skins.js) when the skin rules are given.

import { TAU } from '../base/maths.js';
import { metersPerDegree, haversineM } from '../base/geo.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { homeHere } from '../world/regions.js';
import { byId, fits, weightOf } from './habitat.js';
import { groupHas } from './groups.js';
import { skinOf } from './skins.js';

const FALLBACK_BIOMES = ['park', 'forest', 'meadow']; // when nothing roams in the stop's own biome

/** Is this spawn done for clearing? This encounter photographed since the last clear, or anything at its spot since the visit. */
const spotDone = (spawn, { visitedAt, clearedAt }, collection) =>
  collection.collectedAt(spawn.instance) > (clearedAt ?? -Infinity) || (visitedAt !== undefined && collection.collectedAtCellSince(spawn.cell, visitedAt));

/**
 * A stop's area right now.
 * @param {{stop:{lat:number, lng:number}, spawns:object[], radiusM:number, visiting:boolean,
 *          visitedAt?:number, clearedAt?:number, collection:object}} o
 *   visiting: the stop is cooling down after your visit
 * @returns {{visited:boolean, spawns:boolean[], cleared:boolean}}
 */
export function zoneStatus({ stop, spawns, radiusM, visiting, visitedAt, clearedAt, collection }) {
  const zone = spawns.filter((s) => !s.bonus && haversineM(s.lat, s.lng, stop.lat, stop.lng) <= radiusM);
  return {
    visited: visiting,
    spawns: zone.map((s) => spotDone(s, { visitedAt, clearedAt }, collection)),
    cleared: clearedAt !== undefined && visitedAt !== undefined && clearedAt >= visitedAt,
  };
}

/** Ready to clear: visited, not cleared since, and every spot around it done. */
export const canClear = (z) => z.visited && !z.cleared && z.spawns.length > 0 && z.spawns.every(Boolean);

/** What you've done of an area that isn't cleared yet, for a row of dots: the stop, then its wildlife. */
export const dotsOf = (z, rules) => (z.cleared || !z.spawns.length ? [] : [z.visited, ...z.spawns].slice(0, rules.DOTS));

/**
 * The animals that come out after a clear.
 * @param {{stopId:string, clearedAt:number, as:{biome:string|null, regions:object[], season:string, daylight:string},
 *          catalog:object[], groups:object, rules:object, spawns:object, likes?:object, worldSeed?:number, skins?:object}} o
 *   as: the biome and the moment it was cleared, and the regions the stop is in (core/world/regions.js); rules = CONFIG.CLEAR;
 *   spawns = CONFIG.SPAWNS; likes: role → how much more often it comes (flowers in bloom: BLOOM.LIKED_BY); worldSeed =
 *   hashString(WORLD_SEED) and skins = CONFIG.SKINS: each roamer gets its seeded `skin` (left out without them)
 * @returns {{entry:object, instance:string, biome:string, skin?:string, roam:{start:number, r:number, phase:number, speed:number, dir:number}}[]}
 */
export function roamersFor({ stopId, clearedAt, as, catalog, groups, rules, spawns, likes = {}, worldSeed = 0, skins = null }) {
  const biome = !as.biome || as.biome === 'urban' ? 'park' : as.biome;
  const animals = byId(catalog).filter((e) => groupHas(groups, e, 'roams'));
  let pool = animals.filter((e) => fits(e, biome, as));
  if (!pool.length) pool = animals.filter((e) => FALLBACK_BIOMES.some((b) => fits(e, b, as)));
  if (!pool.length) return [];
  const weights = pool.map((e) => weightOf(e, homeHere(e, as.regions).ring, spawns) * rules.RARITY_BOOST[e.rarity] * (likes[e.role] ?? 1));
  const h = hashString(`${stopId}:${clearedAt}`);
  const n = rules.ROAMERS[0] + (h % (rules.ROAMERS[1] - rules.ROAMERS[0] + 1));
  const [r0, r1] = rules.ROAM_RADIUS_M;
  const out = [];
  for (let k = 0; k < n; k++) {
    const instance = `roam:${stopId}:${clearedAt}:${k}`;
    out.push({
      entry: pickWeighted(pool, weights, unit(hash32(h, k, 1))),
      instance,
      biome,
      ...(skins && { skin: skinOf(worldSeed, instance, skins) }),
      roam: {
        start: clearedAt,
        r: r0 + (r1 - r0) * unit(hash32(h, k, 2)),
        phase: unit(hash32(h, k, 3)) * TAU,
        speed: 0.5 + unit(hash32(h, k, 4)) * 0.6, // m/s
        dir: unit(hash32(h, k, 5)) < 0.5 ? -1 : 1,
      },
    });
  }
  return out;
}

const ROAM_STEPS = 24;
const ROAM_SIZES = [1, 0.7, 0.5, 0.3, 0.15]; // of the seeded loop: the largest that stays on open land

/** The same loop, made smaller where it would cross water or closed ground (core/world/open-land.js groundAt). */
export function roamOnLand(roam, center, groundAt) {
  const m = metersPerDegree(center.lat);
  const dry = (r) => {
    for (let i = 0; i < ROAM_STEPS; i++) {
      const th = (i / ROAM_STEPS) * TAU;
      const ground = groundAt(center.lat + (r * 0.6 * Math.sin(2 * th)) / m.lat, center.lng + (r * Math.sin(th)) / m.lng);
      if (ground === 'water' || ground === 'closed') return false;
    }
    return true;
  };
  const size = ROAM_SIZES.find((s) => dry(roam.r * s)) ?? ROAM_SIZES[ROAM_SIZES.length - 1];
  return { ...roam, r: roam.r * size };
}

/** Where a roamer is at `now` (ms): on a squashed figure-eight around the stop. Heading: degrees clockwise from north. */
export function roamerAt(roam, center, now) {
  const w = (roam.speed / roam.r) * roam.dir; // rad/s
  const th = ((now - roam.start) / 1000) * w + roam.phase;
  const x = roam.r * Math.sin(th);
  const y = roam.r * 0.6 * Math.sin(2 * th);
  const dx = roam.r * Math.cos(th) * w;
  const dy = roam.r * 1.2 * Math.cos(2 * th) * w;
  const m = metersPerDegree(center.lat);
  return { lat: center.lat + y / m.lat, lng: center.lng + x / m.lng, heading: (Math.atan2(dx, dy) * 180) / Math.PI };
}
