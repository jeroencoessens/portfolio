// Seeded wildlife spawns: the same world for everyone, with no server.
//
// How it works (Pokémon GO's spawn-point idea, done with hashing instead of a backend):
//   1. The world is cut into fixed grid cells of ~CELL_M metres (rows of latitude, each
//      row with its own longitude step so cells stay square on the ground).
//   2. Each cell gets a spawn *point* from hash(WORLD_SEED, row, column): the same spot
//      on every phone, forever (until the seed changes).
//   3. The point is kept only if the real-world biome under it (from the map data:
//      forest, park, water…) is natural enough: a dice roll from the same hash against
//      DENSITY[biome]. Buildings, zoos and closed ground (prisons, barracks, railways…) never spawn wildlife.
//      Nothing stands in water either: ducks, fish and other water life are on the bank. A point on land with water
//      BANK.PROBE_M to the north, east, south or west counts as 'water' for BANK.SHARE of them, and one with water on all four sides is an islet: nothing (habitatAt).
//   4. Every SLOT_MIN minutes (offset per cell, so they don't all change at once) the
//      point re-rolls *what* is there: hash(seed, cell, time slot) picks a species from
//      the catalogue entries that fit here and now (realm, biome, season, daylight),
//      weighted by rarity. An implicit "nothing" option (EMPTY_WEIGHT) competes too, so
//      when only rare species fit (an otter on a winter night) the spot is usually empty
//      instead of always showing the rarity.
//   5. Weather only *adds* bonus spawns (snails and toads after rain) on top, so a
//      player without weather data still sees the same base world.
//   6. Stops (the "Pokéstops": nature places, drinking water, vegan places) draw a crowd:
//      a point within NEAR_STOP.RADIUS_M of a stop spawns at least at NEAR_STOP.DENSITY, so
//      every stop has several animals around it and going to nature pays off. The grid points
//      themselves don't move; only their odds go up, so the result stays seeded.
//
//   7. Each spawn carries its seeded colour skin (core/skins.js skinOf, salt 7) when the skin
//      rules are given, so everyone sees the same look at the same spot. Salts 0–6 and 31 (banks) are used here.
//
// Same inputs → same output on every device: seed, catalogue version, map data (OSM via
// OpenFreeMap, refreshed weekly; the stops from OSM too) and the clock. Pure functions: port
// 1:1 to C#/GDScript.

import { hash32, pickWeighted, unit } from './hash.js';
import { skinOf } from './skins.js';
import { metersPerDegree } from './geo.js';

const RAD = Math.PI / 180;
const M_PER_DEG_LAT = 111320;

/** Grid geometry of row `iy`: cell height/width in degrees. */
export function rowSteps(iy, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  const rowLat = (iy + 0.5) * dLat;
  const dLng = dLat / Math.max(0.05, Math.cos(rowLat * RAD));
  return { dLat, dLng };
}

/** All grid cells whose spawn point could lie within `radiusM` of a position. */
export function cellsAround(lat, lng, radiusM, cellM) {
  const dLat = cellM / M_PER_DEG_LAT;
  const rLat = radiusM / M_PER_DEG_LAT;
  const out = [];
  for (let iy = Math.floor((lat - rLat) / dLat); iy <= Math.floor((lat + rLat) / dLat); iy++) {
    const { dLng } = rowSteps(iy, cellM);
    const rLng = rLat / Math.max(0.05, Math.cos(lat * RAD));
    for (let ix = Math.floor((lng - rLng) / dLng); ix <= Math.floor((lng + rLng) / dLng); ix++) out.push([iy, ix]);
  }
  return out;
}

/** The fixed spawn point of a cell, plus its dice rolls. */
export function spawnPoint(seed, iy, ix, cellM) {
  const { dLat, dLng } = rowSteps(iy, cellM);
  // Keep points 15 % away from the cell edges so neighbours never sit on top of each other.
  return {
    lat: (iy + 0.15 + 0.7 * unit(hash32(seed, iy, ix, 1))) * dLat,
    lng: (ix + 0.15 + 0.7 * unit(hash32(seed, iy, ix, 2))) * dLng,
    roll: unit(hash32(seed, iy, ix, 0)), // vs biome density
    phase: unit(hash32(seed, iy, ix, 3)), // when this cell's time slots start
  };
}

/**
 * What lives at a cell's spawn point: a biome id ('water' = on the bank), null = nothing (in water, on an islet, in a
 * building, on closed ground), undefined = map data not loaded yet. It never changes, so callers may remember it.
 */
export function habitatAt(seed, iy, ix, { lat, lng }, biomeAt, { PROBE_M, SHARE }) {
  const biome = biomeAt(lat, lng);
  if (biome === undefined) return undefined;
  if (biome === null || biome === 'water') return null;
  const m = metersPerDegree(lat);
  const around = [[PROBE_M, 0], [0, PROBE_M], [-PROBE_M, 0], [0, -PROBE_M]].map(([north, east]) => biomeAt(lat + north / m.lat, lng + east / m.lng));
  const sides = around.filter((b) => b === 'water').length;
  if (sides === 4) return null; // an islet: nobody can get there
  if (around.includes(undefined)) return undefined;
  return sides && unit(hash32(seed, iy, ix, 31)) < SHARE ? 'water' : biome;
}

/**
 * Grid cells whose spawn point lies within `radiusM` of a stop: "iy_ix" keys.
 * @param {{lat:number, lng:number}[]} stops
 */
export function cellsNearStops(seed, stops, radiusM, cellM) {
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

/** Does this catalogue entry live in this realm ('*' = everywhere)? */
export const livesIn = (entry, realm) => entry.realms.includes('*') || entry.realms.includes(realm);

/** Is it out here and now: this realm, season and time of day (any biome)? */
export const outNow = (entry, ctx) => livesIn(entry, ctx.realm) && entry.seasons.includes(ctx.season) && entry.time.includes(ctx.daylight);

/** Can this catalogue entry appear in this biome, here and now? */
export const fits = (entry, biome, ctx) => outNow(entry, ctx) && entry.biomes.includes(biome);

/** The catalogue sorted by id: every seeded pick uses this order, so adding entries elsewhere in the file changes nothing. */
export const byId = (entries) => [...entries].sort((a, b) => (a.id < b.id ? -1 : 1));

/** What can be picked in a biome, here and now: call it with a biome id. Made once per context, shared by many cells. */
export function spawnPools({ catalog, ctx, rules }) {
  // Sorted by id so the pick doesn't depend on the order entries were written in.
  const entries = byId(catalog);
  const pools = new Map();
  const weigh = (items) => ({ items: [...items, null], weights: [...items.map((e) => rules.RARITY_WEIGHT[e.rarity] ?? 1), rules.EMPTY_WEIGHT ?? 0] });
  return (biome) => {
    if (!pools.has(biome)) {
      const items = entries.filter((e) => fits(e, biome, ctx));
      pools.set(biome, { usual: weigh(items), bonus: weigh(ctx.weather ? items.filter((e) => e.weather?.includes(ctx.weather)) : []) });
    }
    return pools.get(biome);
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
  const density = Math.max(rules.DENSITY[biome] ?? 0, busy ? rules.NEAR_STOP.DENSITY : 0);
  const bonus = p.roll >= density;
  if (bonus && (!ctx.weather || p.roll >= density + rules.WEATHER_BONUS_DENSITY)) return null;

  // Which slot is this cell in right now? Offsetting by phase staggers the changes.
  const slotMs = rules.SLOT_MIN * 60000;
  const slot = Math.floor(timeMs / slotMs + p.phase);
  const until = (slot + 1 - p.phase) * slotMs;
  if (!bonus && unit(hash32(seed, iy, ix, slot, 4)) >= rules.ACTIVE_CHANCE) return { spawn: null, until }; // resting this slot
  const pool = poolFor(biome)[bonus ? 'bonus' : 'usual'];
  const entry = pickWeighted(pool.items, pool.weights, unit(hash32(seed, iy, ix, slot, bonus ? 6 : 5)));
  if (!entry) return { spawn: null, until };
  const instance = `${cell}:${slot}`; // what you collect; the next slot is a new encounter
  return { until, spawn: { cell, instance, nearStop: busy, lat: p.lat, lng: p.lng, biome, entry, bonus, expiresAt: until, ...(skins && { skin: skinOf(seed, instance, skins) }) } };
}

/**
 * Generate the spawns around a position.
 * @param {object} o
 * @param {number} o.seed          hashString(WORLD_SEED)
 * @param {number} o.lat
 * @param {number} o.lng
 * @param {number} o.radiusM
 * @param {number} o.timeMs        Date.now()
 * @param {object} o.ctx           contextAt(): {realm, season, daylight, weather}
 * @param {object[]} o.catalog     CATALOG entries
 * @param {(lat:number, lng:number) => string|null|undefined} o.biomeAt
 *        biome id; null = no spawn here (building, zoo…); undefined = map data not loaded yet
 * @param {object} o.rules         CONFIG.SPAWNS
 * @param {{lat:number, lng:number}[]} [o.stops]  stops around (busier spawn points near them)
 * @param {object} [o.skins]       CONFIG.SKINS: each spawn gets its seeded `skin` id (left out without it)
 * @param {Map<string, string|null>} [o.habitats]  what lives where (habitatAt) by cell, kept by the caller between runs
 * @returns {{spawns: object[], pending: number}}
 */
export function generateSpawns({ seed, lat, lng, radiusM, timeMs, ctx, catalog, biomeAt, rules, stops = [], skins = null, habitats = new Map() }) {
  const nearStop = cellsNearStops(seed, stops, rules.NEAR_STOP.RADIUS_M, rules.CELL_M);
  const highest = highestDensity(rules, ctx, nearStop);
  const o = { seed, timeMs, ctx, biomeAt, rules, skins, habitats, nearStop, poolFor: spawnPools({ catalog, ctx, rules }) };
  const spawns = [];
  let pending = 0;
  const cosLat = Math.cos(lat * RAD);
  for (const [iy, ix] of cellsAround(lat, lng, radiusM, rules.CELL_M)) {
    const p = spawnPoint(seed, iy, ix, rules.CELL_M);
    if (p.roll >= highest) continue;
    const dy = (p.lat - lat) * M_PER_DEG_LAT;
    const dx = (p.lng - lng) * M_PER_DEG_LAT * cosLat;
    if (dx * dx + dy * dy > radiusM * radiusM) continue;
    const here = spawnAt(iy, ix, p, o);
    if (here === undefined) pending++;
    else if (here?.spawn) spawns.push(here.spawn);
  }
  return { spawns, pending };
}

// --- the same world, chunk by chunk -------------------------------------------------------------
//
// Making everything around you at once takes too long for one frame, and doing it again every few steps replaces
// things that didn't change. So the apps work in chunks: fixed blocks of CHUNK_CELLS × CHUNK_CELLS cells. A chunk is
// made once, kept while you're near it, and made again only when one of its time slots ends or the context changes.
// All chunks together give exactly what generateSpawns gives.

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
 * @param {object} o  as for generateSpawns (no position or radius), with `poolFor` = spawnPools(…) instead of the
 *   catalogue; `stops` = at least those within NEAR_STOP.RADIUS_M of the chunk
 * @returns {{spawns: object[], pending: number, until: number}}  until = when its first time slot ends
 */
export function chunkSpawns({ cy, cx }, { seed, timeMs, ctx, poolFor, biomeAt, rules, stops = [], skins = null, habitats = new Map() }) {
  const nearStop = cellsNearStops(seed, stops, rules.NEAR_STOP.RADIUS_M, rules.CELL_M);
  const highest = highestDensity(rules, ctx, nearStop);
  const o = { seed, timeMs, ctx, biomeAt, rules, skins, habitats, nearStop, poolFor };
  const { dLng } = chunkSteps(cy, rules);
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
