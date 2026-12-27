// Clearing the wildlife around a nature stop, and the animals that come out to roam after that, or to a wild corner (corner.js).

import { clamp, TAU } from '../base/maths.js';
import { metersPerDegree, haversineM } from '../base/geo.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { homeHere } from '../world/regions.js';
import { byId, fits, weightOf } from './habitat.js';
import { groupHas } from './groups.js';
import { skinOf } from './skins.js';

const FALLBACK_BIOMES = ['park', 'forest', 'meadow']; // when nothing roams in the stop's own biome
const WALK_IN_S = 25; // from FAR_M away to its loop

/** This one photographed since the last clear, or anything at its spot since your visit. So clearing again takes new photos. */
const spotDone = (spawn, { visitedAt, clearedAt }, collection) =>
  collection.collectedAt(spawn.instance) > (clearedAt ?? -Infinity) || (visitedAt !== undefined && collection.collectedAtCellSince(spawn.cell, visitedAt));

/**
 * A stop's area now, without the wildlife that only the weather brings (`bonus`).
 * @param {{stop:{lat:number, lng:number}, spawns:object[], radiusM:number, visiting:boolean, visitedAt?:number, clearedAt?:number, collection:object}} o
 *   visiting: the stop rests after your visit
 * @returns {{visited:boolean, spawns:boolean[], cleared:boolean}}  spawns: is it done, for each
 */
export function zoneStatus({ stop, spawns, radiusM, visiting, visitedAt, clearedAt, collection }) {
  const zone = spawns.filter((s) => !s.bonus && haversineM(s.lat, s.lng, stop.lat, stop.lng) <= radiusM);
  return {
    visited: visiting,
    spawns: zone.map((s) => spotDone(s, { visitedAt, clearedAt }, collection)),
    cleared: clearedAt !== undefined && visitedAt !== undefined && clearedAt >= visitedAt,
  };
}

export const canClear = (z) => z.visited && !z.cleared && z.spawns.length > 0 && z.spawns.every(Boolean);

/** What's done of an area that isn't cleared yet: the stop, then its wildlife. */
export const dotsOf = (z, rules) => (z.cleared || !z.spawns.length ? [] : [z.visited, ...z.spawns].slice(0, rules.DOTS));

/**
 * The animals that come out after a clear, or to a wild corner. Seeded by its id and time, so they're the same after a reload.
 * @param {{id:string, at:number, as:{biome:string|null, grounds?:string[], regions:object[], season:string, daylight:string}, catalog:object[],
 *   groups:object, rules:object, spawns:object, first?:object[], worldSeed?:number, skins?:object}} o
 *   id, at: the stop and when it was cleared (ms), or the corner and when it opened; as: that place and moment; rules: CONFIG.CLEAR, for a corner
 *   with CORNER.GUESTS over it; spawns: CONFIG.SPAWNS; skins: CONFIG.SKINS; first: species that come for sure, before the others, each in the first of
 *   its biomes that's in `grounds`
 * @returns {{entry:object, instance:string, biome:string, skin?:string, roam:{start:number, r:number, phase:number, speed:number, dir:number, far:number}}[]}
 *   roam: when it comes (ms), its loop (metres, radians, m/s; speed 0: it's just there), and from how many metres away it walks in
 */
export function roamersFor({ id, at, as, catalog, groups, rules, spawns, first = [], worldSeed = 0, skins = null }) {
  const biome = !as.biome || as.biome === 'urban' ? 'park' : as.biome;
  const animals = byId(catalog).filter((e) => groupHas(groups, e, 'roams'));
  let pool = animals.filter((e) => fits(e, biome, as));
  if (!pool.length) pool = animals.filter((e) => FALLBACK_BIOMES.some((b) => fits(e, b, as)));
  const weights = pool.map((e) => weightOf(e, homeHere(e, as.regions).ring, spawns) * rules.RARITY_BOOST[e.rarity] * (rules.LIKED_BY[e.role] ?? 1));
  const h = hashString(`${id}:${at}`);
  const n = pool.length ? rules.ROAMERS[0] + (h % (rules.ROAMERS[1] - rules.ROAMERS[0] + 1)) : first.length;
  const [r0, r1] = rules.ROAM_RADIUS_M;
  const out = [];
  for (let k = 0; k < n; k++) {
    const instance = `roam:${id}:${at}:${k}`;
    const sure = first[k];
    const entry = sure ?? pickWeighted(pool, weights, unit(hash32(h, k, 1)));
    if (!sure) weights[pool.indexOf(entry)] *= rules.AGAIN;
    const walks = groupHas(groups, entry, 'roams');
    out.push({
      entry,
      instance,
      biome: sure?.biomes.find((b) => as.grounds.includes(b)) ?? biome,
      ...(skins && { skin: skinOf(worldSeed, instance, skins) }),
      roam: {
        start: at + k * rules.EVERY_MIN * 60000,
        r: r0 + (r1 - r0) * unit(hash32(h, k, 2)),
        phase: unit(hash32(h, k, 3)) * TAU,
        speed: walks ? 0.5 + unit(hash32(h, k, 4)) * 0.6 : 0,
        dir: unit(hash32(h, k, 5)) < 0.5 ? -1 : 1,
        far: walks ? rules.FAR_M : 0,
      },
    });
  }
  return out;
}

const ROAM_STEPS = 48;
const ROAM_SIZES = [1, 0.7, 0.5, 0.3, 0.15]; // × the seeded loop. From the third on it may also lie beside the middle
const SIDES = 8;
const BESIDE = 1.1; // × its size: that far off, a loop lies wholly on one side of the middle

const WALK_STEPS = 12; // points on its way in, equally far apart

/** Metres east and north of the middle, th radians along its loop: an ellipse, so it goes round you or the stop, never through. */
const onLoop = ({ r, east = 0, north = 0 }, th) => [east + r * Math.sin(th), north + r * 0.6 * Math.cos(th)];
/** After t seconds: on its loop, or still on its way in. */
function spotAt(roam, t) {
  const { r, phase, speed, dir, far } = roam;
  const [x, y] = onLoop(roam, phase + (speed && ((t * speed) / r) * dir));
  const away = far * (1 - clamp(t / WALK_IN_S)) ** 2;
  return [x + away * Math.sin(phase), y + away * Math.cos(phase)];
}

/**
 * The same loop where it crosses no water or closed ground: around the middle, smaller if it must be; else beside it (on a bank), at half its size or
 * less; else it stands in the middle. If something's in the way as it comes in, it's just there. Ground that isn't loaded yet counts as dry.
 */
export function roamOnLand(roam, center, groundAt) {
  const m = metersPerDegree(center.lat);
  const dry = ([x, y]) => !['water', 'closed'].includes(groundAt(center.lat + y / m.lat, center.lng + x / m.lng));
  const steps = Array.from({ length: ROAM_STEPS }, (_, i) => (i / ROAM_STEPS) * TAU);
  const around = ROAM_SIZES.map((s) => ({ ...roam, r: roam.r * s }));
  const beside = around.slice(2).flatMap((loop) =>
    Array.from({ length: SIDES }, (_, k) => {
      const side = roam.phase + (k / SIDES) * TAU;
      return { ...loop, east: BESIDE * loop.r * Math.sin(side), north: BESIDE * loop.r * Math.cos(side) };
    }),
  );
  const walk = [...around, ...beside].find((loop) => steps.every((th) => dry(onLoop(loop, th)))) ?? { ...roam, r: 0, speed: 0 };
  const comesIn = Array.from({ length: WALK_STEPS }, (_, i) => WALK_IN_S * (1 - Math.sqrt(1 - i / WALK_STEPS))).every((t) => dry(spotAt(walk, t)));
  return comesIn ? walk : { ...walk, far: 0 };
}

/** Where it is at `now` (ms). heading: degrees clockwise from north. */
export function roamerAt(roam, center, now) {
  const at = (ms) => spotAt(roam, Math.max(0, ms - roam.start) / 1000);
  const [x, y] = at(now);
  const [nextX, nextY] = at(now + 100);
  const m = metersPerDegree(center.lat);
  return { lat: center.lat + y / m.lat, lng: center.lng + x / m.lng, heading: (Math.atan2(nextX - x, nextY - y) * 180) / Math.PI };
}
