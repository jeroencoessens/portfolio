// Seeded wildlife spawns: the same world for everyone, with no server.
//
// How it works (Pokémon GO's spawn-point idea, done with hashing instead of a backend):
//   1. The world is cut into fixed grid cells of ~CELL_M metres (core/world/grid.js).
//   2. Each cell gets a spawn *point* from hash(WORLD_SEED, row, column): the same spot
//      on every phone, forever (until the seed changes).
//   3. The point is kept only if the real-world biome under it (from the map data:
//      forest, park, water…) is natural enough: a dice roll from the same hash against
//      DENSITY[biome]. Buildings, zoos and closed ground (prisons, barracks, railways…) never spawn wildlife.
//      Nothing stands in water either: ducks, fish and other water life are on the bank. A point on land with water
//      BANK.PROBE_M to the north, east, south or west counts as 'water' for BANK.SHARE of them, and one with water on all four sides is an islet: nothing (core/wildlife/habitat.js).
//   4. Every SLOT_MIN minutes (offset per cell, so they don't all change at once) the
//      point re-rolls *what* is there: hash(seed, cell, time slot) picks a species from
//      the catalogue entries that fit here and now (region, biome, season, daylight),
//      weighted by rarity and by how close to home it is (core/world/regions.js: Lapland's own
//      far more often than what lives all over Europe). Plants are out day and night, most
//      animals aren't, so they share the picks (STILL). An implicit "nothing" option
//      (EMPTY_WEIGHT) competes too, so when only rare species fit (an otter on a winter
//      night) the spot is usually empty instead of always showing the rarity. Now and then
//      (VISITOR_CHANCE) it's a species that doesn't live here at all: a rare visitor.
//   5. Weather only *adds* bonus spawns (snails and toads after rain) on top, so a
//      player without weather data still sees the same base world.
//   6. Stops (the "Pokéstops": nature places, drinking water, vegan places) draw a crowd:
//      a point within NEAR_STOP.RADIUS_M of a stop spawns at least at NEAR_STOP.DENSITY, so
//      every stop has several animals around it and going to nature pays off. The grid points
//      themselves don't move; only their odds go up, so the result stays seeded.
//
//   7. Each spawn carries its seeded colour skin (core/wildlife/skins.js skinOf, salt 7) when the skin
//      rules are given, so everyone sees the same look at the same spot. Salts 0–6, 31 (banks), 41 and 42 (visitors) are used here.
//
// Same inputs → same output on every device: seed, catalogue version, map data (OSM via
// OpenFreeMap, refreshed weekly; the stops from OSM too) and the clock. Pure functions: port
// 1:1 to C#/GDScript.

import { hash32, pickWeighted, unit } from '../base/hash.js';
import { clamp, RAD } from '../base/maths.js';
import { cellsAround, M_PER_DEG_LAT, rowSteps, spotIn } from '../world/grid.js';
import { regionsAt } from '../world/regions.js';
import { isStill } from './groups.js';
import { byId, habitatAt, homeNow, weightOf } from './habitat.js';
import { skinOf } from './skins.js';

/** The fixed spawn point of a cell, plus its dice rolls. */
function spawnPoint(seed, iy, ix, cellM) {
  return {
    ...spotIn(iy, ix, cellM, unit(hash32(seed, iy, ix, 1)), unit(hash32(seed, iy, ix, 2))),
    roll: unit(hash32(seed, iy, ix, 0)), // vs biome density
    phase: unit(hash32(seed, iy, ix, 3)), // when this cell's time slots start
  };
}

/**
 * Grid cells whose spawn point lies within `radiusM` of a stop: "iy_ix" keys.
 * @param {{lat:number, lng:number}[]} stops
 */
function cellsNearStops(seed, stops, radiusM, cellM) {
  const near = new Set();
  for (const s of stops) {
    const cosLat = Math.cos(s.lat * RAD);
    for (const [iy, ix] of cellsAround(s.lat, s.lng, radiusM, cellM)) {
      const p = spawnPoint(seed, iy, ix, cellM);
      const dy = (p.lat - s.lat) * M_PER_DEG_LAT;
      const dx = (p.lng - s.lng) * M_PER_DEG_LAT * cosLat;
      if (dx * dx + dy * dy <= radiusM * radiusM) near.add(`${iy}_${ix}`);
    }
  }
  return near;
}

const total = (weights) => weights.reduce((sum, w) => sum + w, 0);

/** How many times as much each plant weighs, so that together they get STILL.SHARE of what comes up, as far as that may go. */
function plantsWeigh(plants, animals, { SHARE, LEAST, MOST }) {
  return plants ? clamp(((SHARE / (1 - SHARE)) * animals) / plants, LEAST, MOST) : 1;
}

/**
 * What can be picked at this moment: call it with a place, then with a biome. Made once per moment and shared: places in the same
 * regions have the same pools.
 * @param {{catalog:object[], ctx:object, rules:object, regions:object, groups:object}} o  ctx: season, daylight, weather; rules =
 *   CONFIG.SPAWNS; regions = REGIONS (data/world/regions.js); groups = CONFIG.GROUPS
 * @returns {(lat:number, lng:number) => (biome:string) => {usual:object, bonus:object, visitors:object}}
 */
export function spawnPools({ catalog, ctx: { season, daylight, weather }, rules, regions, groups }) {
  const entries = byId(catalog); // so the pick doesn't depend on the order entries were written in
  const places = new Map();
  const pool = (list, weights, empty) => ({ items: [...list.map(([e]) => e), null], weights: [...weights, empty] });
  const athome = (list) => list.map(([e, home]) => weightOf(e, home.ring, rules));
  const shared = (list) => {
    const weights = athome(list);
    const plants = list.map(([e]) => isStill(groups, e));
    const k = plantsWeigh(total(weights.filter((_, i) => plants[i])), total(weights.filter((_, i) => !plants[i])), rules.STILL);
    return weights.map((w, i) => (plants[i] ? w * k : w));
  };
  return (lat, lng) => {
    const here = regionsAt(lat, lng, regions);
    const key = here.map(({ id, south }) => id + (south ? 'S' : '')).join(); // Kenya's winter guests come at another time south of the equator
    if (!places.has(key)) {
      const out = entries.map((e) => [e, homeNow(e, { regions: here, season, daylight })]).filter(([, home]) => home);
      const pools = new Map();
      places.set(key, (biome) => {
        if (!pools.has(biome)) {
          const fit = out.filter(([e]) => e.biomes.includes(biome));
          const usual = fit.filter(([, home]) => home.how !== 'visits');
          const bonus = weather ? usual.filter(([e]) => e.weather?.includes(weather)) : [];
          const visitors = fit.filter(([, home]) => home.how === 'visits');
          pools.set(biome, {
            usual: pool(usual, shared(usual), rules.EMPTY_WEIGHT),
            bonus: pool(bonus, athome(bonus), rules.EMPTY_WEIGHT),
            visitors: pool(visitors, visitors.map(([e]) => rules.RARITY_WEIGHT[e.rarity]), 0),
          });
        }
        return pools.get(biome);
      });
    }
    return places.get(key);
  };
}

/** The highest density any cell can have now: a spawn point that rolls above it never has anything (a cheap early out). */
const highestDensity = (rules, ctx, nearStop) =>
  Math.max(...Object.values(rules.DENSITY), nearStop.size ? rules.NEAR_STOP.DENSITY : 0) + (ctx.weather ? rules.WEATHER_BONUS_DENSITY : 0);

/**
 * What's at one cell's spawn point `p` now.
 * @returns {{spawn: object|null, until: number}|undefined|null}  until = when its time slot ends;
 *   null = nothing ever; undefined = map data not loaded yet
 */
function spawnAt(iy, ix, p, { seed, timeMs, ctx, biomeAt, rules, skins, habitats, nearStop, poolFor }) {
  const cell = `${iy}_${ix}`;
  let biome = habitats.get(cell);
  if (biome === undefined) {
    biome = habitatAt(seed, iy, ix, p, biomeAt, rules.BANK);
    if (biome === undefined) return undefined;
    habitats.set(cell, biome);
  }
  if (biome === null) return null;
  const busy = nearStop.has(cell);
  const density = Math.max(rules.DENSITY[biome], busy ? rules.NEAR_STOP.DENSITY : 0);
  const bonus = p.roll >= density;
  if (bonus && (!ctx.weather || p.roll >= density + rules.WEATHER_BONUS_DENSITY)) return null;

  // Which slot is this cell in right now? Offsetting by phase staggers the changes.
  const slotMs = rules.SLOT_MIN * 60000;
  const slot = Math.floor(timeMs / slotMs + p.phase);
  const until = (slot + 1 - p.phase) * slotMs;
  if (!bonus && unit(hash32(seed, iy, ix, slot, 4)) >= rules.ACTIVE_CHANCE) return { spawn: null, until }; // resting this slot
  const { usual, bonus: wet, visitors } = poolFor(biome);
  const rare = !bonus && visitors.items.length > 1 && unit(hash32(seed, iy, ix, slot, 41)) < rules.VISITOR_CHANCE;
  const pool = rare ? visitors : bonus ? wet : usual;
  const entry = pickWeighted(pool.items, pool.weights, unit(hash32(seed, iy, ix, slot, rare ? 42 : bonus ? 6 : 5)));
  if (!entry) return { spawn: null, until };
  const instance = `${cell}:${slot}`; // what you collect; the next slot is a new encounter
  return { until, spawn: { cell, instance, lat: p.lat, lng: p.lng, biome, entry, bonus, expiresAt: until, ...(skins && { skin: skinOf(seed, instance, skins) }) } };
}

// --- chunk by chunk ------------------------------------------------------------------------------
//
// Making everything around you at once takes too long for one frame, and doing it again every few steps replaces
// things that didn't change. So the world is made in chunks: fixed blocks of CHUNK_CELLS × CHUNK_CELLS cells. A chunk is
// made once, kept while you're near it, and made again only when one of its time slots ends or the context changes.
// Every cell is in exactly one chunk, so what lives somewhere never depends on where you stand.

/** Chunk geometry: its height and width in degrees. A chunk is `CHUNK_CELLS` rows high and as wide as that many cells of its first row. */
function chunkSteps(cy, { CELL_M, CHUNK_CELLS }) {
  const { dLat, dLng } = rowSteps(cy * CHUNK_CELLS, CELL_M);
  return { dLat: dLat * CHUNK_CELLS, dLng: dLng * CHUNK_CELLS };
}

/** The chunk a point is in: its key "cy_cx". */
export function chunkAt(lat, lng, rules) {
  const cy = Math.floor(lat / chunkSteps(0, rules).dLat);
  return `${cy}_${Math.floor(lng / chunkSteps(cy, rules).dLng)}`;
}

/**
 * The chunks whose middle lies within `radiusM` of a position, nearest first.
 * @returns {{key:string, cy:number, cx:number, d:number}[]}  d = metres to its middle
 */
export function chunksAround(lat, lng, radiusM, rules) {
  const { dLat } = chunkSteps(0, rules);
  const rLat = radiusM / M_PER_DEG_LAT;
  const cosLat = Math.max(0.05, Math.cos(lat * RAD));
  const out = [];
  for (let cy = Math.floor((lat - rLat) / dLat); cy <= Math.floor((lat + rLat) / dLat); cy++) {
    const { dLng } = chunkSteps(cy, rules);
    for (let cx = Math.floor((lng - rLat / cosLat) / dLng); cx <= Math.floor((lng + rLat / cosLat) / dLng); cx++) {
      const d = Math.hypot(((cy + 0.5) * dLat - lat) * M_PER_DEG_LAT, ((cx + 0.5) * dLng - lng) * M_PER_DEG_LAT * cosLat);
      if (d <= radiusM) out.push({ key: `${cy}_${cx}`, cy, cx, d });
    }
  }
  return out.sort((a, b) => a.d - b.d || a.cy - b.cy || a.cx - b.cx);
}

/**
 * The spawns of one chunk.
 * @param {{cy:number, cx:number}} chunk
 * @param {object} o
 * @param {number} o.seed          hashString(WORLD_SEED)
 * @param {number} o.timeMs        the clock
 * @param {object} o.ctx           contextAt(): {season, daylight, weather}
 * @param {Function} o.poolsAt     spawnPools(…) of that moment; the middle of the chunk decides which regions it's in
 * @param {(lat:number, lng:number) => string|null|undefined} o.biomeAt
 *        biome id; null = no spawn here (building, zoo…); undefined = map data not loaded yet
 * @param {object} o.rules         CONFIG.SPAWNS
 * @param {{lat:number, lng:number}[]} [o.stops]  at least those within NEAR_STOP.RADIUS_M of the chunk
 * @param {object} [o.skins]       CONFIG.SKINS: each spawn gets its seeded `skin` id (left out without it)
 * @param {Map<string, string|null>} [o.habitats]  what lives where (habitatAt) by cell, kept by the caller between runs
 * @returns {{spawns: object[], pending: number, until: number}}  pending = cells whose map data isn't there yet;
 *   until = when its first time slot ends
 */
export function chunkSpawns({ cy, cx }, { seed, timeMs, ctx, poolsAt, biomeAt, rules, stops = [], skins = null, habitats = new Map() }) {
  const nearStop = cellsNearStops(seed, stops, rules.NEAR_STOP.RADIUS_M, rules.CELL_M);
  const highest = highestDensity(rules, ctx, nearStop);
  const { dLat, dLng } = chunkSteps(cy, rules);
  const o = { seed, timeMs, ctx, biomeAt, rules, skins, habitats, nearStop, poolFor: poolsAt((cy + 0.5) * dLat, (cx + 0.5) * dLng) };
  const west = cx * dLng;
  const east = (cx + 1) * dLng;
  const spawns = [];
  let pending = 0;
  let until = Infinity;
  for (let iy = cy * rules.CHUNK_CELLS; iy < (cy + 1) * rules.CHUNK_CELLS; iy++) {
    const row = rowSteps(iy, rules.CELL_M);
    for (let ix = Math.floor(west / row.dLng); ix <= Math.floor(east / row.dLng); ix++) {
      const p = spawnPoint(seed, iy, ix, rules.CELL_M);
      if (p.roll >= highest || p.lng < west || p.lng >= east) continue;
      const here = spawnAt(iy, ix, p, o);
      if (here === undefined) pending++;
      if (!here) continue;
      until = Math.min(until, here.until);
      if (here.spawn) spawns.push(here.spawn);
    }
  }
  return { spawns, pending, until };
}
