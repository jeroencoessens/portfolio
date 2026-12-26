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
//   • A wild corner (core/wildlife/corner.js) draws them in the same way, one after another.

import { clamp, TAU } from '../base/maths.js';
import { metersPerDegree, haversineM } from '../base/geo.js';
import { hash32, hashString, pickWeighted, unit } from '../base/hash.js';
import { homeHere } from '../world/regions.js';
import { byId, fits, weightOf } from './habitat.js';
import { groupHas } from './groups.js';
import { skinOf } from './skins.js';

const FALLBACK_BIOMES = ['park', 'forest', 'meadow']; // when nothing roams in the stop's own biome
const WALK_IN_S = 25; // from further away to their loop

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
 * The animals that come out after a clear, or to a wild corner.
 * @param {{stopId:string, clearedAt:number, as:{biome:string|null, grounds?:string[], regions:object[], season:string, daylight:string},
 *          catalog:object[], groups:object, rules:object, spawns:object, first?:object[], worldSeed?:number, skins?:object}} o
 *   as: the biome and the moment it was cleared, and the regions the stop is in (core/world/regions.js); rules = CONFIG.CLEAR, a corner's
 *   (CONFIG.CORNER.GUESTS) over them; spawns = CONFIG.SPAWNS; first: species that come for sure, before the others, each in the first of its
 *   biomes that's in `grounds`; worldSeed = hashString(WORLD_SEED) and skins = CONFIG.SKINS: each gets its seeded `skin` (left out without them)
 * @returns {{entry:object, instance:string, biome:string, skin?:string, roam:{start:number, r:number, phase:number, speed:number, dir:number, far:number}}[]}
 *   start: when it comes; speed 0: it doesn't walk (a flower, a mushroom, a snail), it's just there
 */
export function roamersFor({ stopId, clearedAt, as, catalog, groups, rules, spawns, first = [], worldSeed = 0, skins = null }) {
  const biome = !as.biome || as.biome === 'urban' ? 'park' : as.biome;
  const animals = byId(catalog).filter((e) => groupHas(groups, e, 'roams'));
  let pool = animals.filter((e) => fits(e, biome, as));
  if (!pool.length) pool = animals.filter((e) => FALLBACK_BIOMES.some((b) => fits(e, b, as)));
  const weights = pool.map((e) => weightOf(e, homeHere(e, as.regions).ring, spawns) * rules.RARITY_BOOST[e.rarity] * (rules.LIKED_BY[e.role] ?? 1));
  const h = hashString(`${stopId}:${clearedAt}`);
  const n = pool.length ? rules.ROAMERS[0] + (h % (rules.ROAMERS[1] - rules.ROAMERS[0] + 1)) : first.length;
  const [r0, r1] = rules.ROAM_RADIUS_M;
  const out = [];
  for (let k = 0; k < n; k++) {
    const instance = `roam:${stopId}:${clearedAt}:${k}`;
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
        start: clearedAt + k * rules.EVERY_MIN * 60000,
        r: r0 + (r1 - r0) * unit(hash32(h, k, 2)),
        phase: unit(hash32(h, k, 3)) * TAU,
        speed: walks ? 0.5 + unit(hash32(h, k, 4)) * 0.6 : 0, // m/s
        dir: unit(hash32(h, k, 5)) < 0.5 ? -1 : 1,
        far: walks ? rules.FAR_M : 0, // it comes in from so many metres away
      },
    });
  }
  return out;
}

const ROAM_STEPS = 48;
const ROAM_SIZES = [1, 0.7, 0.5, 0.3, 0.15]; // of the seeded loop: the largest that stays on open land
const SIDES = 8;
const BESIDE = 1.1; // so many times its size away, a loop lies wholly on one side of the middle

const WALK_STEPS = 12; // looked at on its way in, each as far from the last one

/** Where on its loop (radians), in metres east and north of the middle: a squashed figure-eight. */
const onLoop = ({ r, east = 0, north = 0 }, th) => [east + r * Math.sin(th), north + r * 0.6 * Math.sin(2 * th)];
/** Where it is after so many seconds: there, or still on its way in, from so far away. */
function spotAt(roam, t) {
  const { r, phase, speed, dir, far } = roam;
  const [x, y] = onLoop(roam, phase + (speed && ((t * speed) / r) * dir));
  const away = far * (1 - clamp(t / WALK_IN_S)) ** 2;
  return [x + away * Math.sin(phase), y + away * Math.cos(phase)];
}

/**
 * The same loop where it crosses no water or closed ground (core/world/open-land.js groundAt): around the middle, smaller if it must be; on a
 * bank beside it, at half its size or less; and without room for that it stands in the middle. If something's in the way as it comes in, it's just there.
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

/** Where a roamer is at `now` (ms): on its loop, or walking in to it. Heading: degrees clockwise from north. */
export function roamerAt(roam, center, now) {
  const at = (ms) => spotAt(roam, Math.max(0, ms - roam.start) / 1000);
  const [x, y] = at(now);
  const [nextX, nextY] = at(now + 100);
  const m = metersPerDegree(center.lat);
  return { lat: center.lat + y / m.lat, lng: center.lng + x / m.lng, heading: (Math.atan2(nextX - x, nextY - y) * 180) / Math.PI };
}
