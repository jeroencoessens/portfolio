// Seeded wildlife: the same seed, catalogue, map data and clock give the same on every device. Each cell of the grid has one spawn point, if its biome
// allows it, with something else in every time slot. Salts here: 0–6, 41 and 42, and 43–48 for where else in its cell it can be.

import { hash32, pickWeighted, unit } from '../base/hash.js';
import { clamp } from '../base/maths.js';
import { cellsAround, cosLat, M_PER_DEG_LAT, rowSteps, spotIn } from '../world/grid.js';
import { regionsAt } from '../world/regions.js';
import { isStill } from './groups.js';
import { byId, habitatAt, homeNow, weightOf } from './habitat.js';
import { skinOf } from './skins.js';

/** The fixed point of a cell, and its luck. */
function spawnPoint(seed, iy, ix, cellM) {
  return {
    ...spotIn(iy, ix, cellM, unit(hash32(seed, iy, ix, 1)), unit(hash32(seed, iy, ix, 2))),
    roll: unit(hash32(seed, iy, ix, 0)), // against the density of its biome
    phase: unit(hash32(seed, iy, ix, 3)), // when its time slots start
  };
}

/**
 * Where in its cell something lives: at its spawn point p, or, when that's in a building, in water or on closed ground, at another spot of the cell.
 * @returns {{lat:number, lng:number, biome:string}|null|undefined}  null: nowhere, undefined: not loaded yet
 */
function homeIn(seed, iy, ix, p, biomeAt, { CELL_M, TRIES, BANK }) {
  const luck = (salt) => unit(hash32(seed, iy, ix, salt));
  for (let c = 0; c < TRIES; c++) {
    const { lat, lng } = c ? spotIn(iy, ix, CELL_M, luck(41 + 2 * c), luck(42 + 2 * c)) : p;
    const biome = habitatAt(seed, iy, ix, { lat, lng }, biomeAt, BANK);
    if (biome !== null) return biome && { lat, lng, biome };
  }
  return null;
}

/** The cells, as "iy_ix", with their spawn point within radiusM of a stop. */
function cellsNearStops(seed, stops, radiusM, cellM) {
  const near = new Set();
  for (const s of stops) {
    for (const [iy, ix] of cellsAround(s.lat, s.lng, radiusM, cellM)) {
      const p = spawnPoint(seed, iy, ix, cellM);
      const dy = (p.lat - s.lat) * M_PER_DEG_LAT;
      const dx = (p.lng - s.lng) * M_PER_DEG_LAT * cosLat(s.lat);
      if (dx * dx + dy * dy <= radiusM * radiusM) near.add(`${iy}_${ix}`);
    }
  }
  return near;
}

const total = (weights) => weights.reduce((sum, w) => sum + w, 0);

/** × for the weight of each plant, so that together they get STILL.SHARE of the picks, as far as LEAST and MOST allow. */
function plantsWeigh(plants, animals, { SHARE, LEAST, MOST }) {
  return plants ? clamp(((SHARE / (1 - SHARE)) * animals) / plants, LEAST, MOST) : 1;
}

/**
 * What can be picked at this moment. Made once and shared: places in the same regions have the same pools. The item null = nothing.
 * @param {{catalog:object[], ctx:object, rules:object, regions:object, groups:object}} o
 *   ctx: contextAt(); rules: CONFIG.SPAWNS; regions: REGIONS; groups: CONFIG.GROUPS
 * @returns {(lat:number, lng:number) => (biome:string) => {usual:object, bonus:object, visitors:object}}  each {items, weights}
 */
export function spawnPools({ catalog, ctx: { season, daylight, weather }, rules, regions, groups }) {
  const entries = byId(catalog);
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
    const key = here.map(({ id, south }) => id + (south ? 'S' : '')).join(); // a region can lie on both sides of the equator, where the seasons differ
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

/** A spawn point that rolls above this has nothing now, whatever its biome. */
const highestDensity = (rules, ctx, nearStop) =>
  Math.max(...Object.values(rules.DENSITY), nearStop.size ? rules.NEAR_STOP.DENSITY : 0) + (ctx.weather ? rules.WEATHER_BONUS_DENSITY : 0);

/**
 * What's at a cell's spawn point p now.
 * @returns {{spawn:object|null, until:number}|null|undefined}  until: when its time slot ends; null: nothing in any slot, in this weather;
 *   undefined: not loaded yet
 */
function spawnAt(iy, ix, p, { seed, timeMs, ctx, biomeAt, rules, skins, habitats, nearStop, poolFor }) {
  const cell = `${iy}_${ix}`;
  let home = habitats.get(cell);
  if (home === undefined) {
    home = homeIn(seed, iy, ix, p, biomeAt, rules);
    if (home === undefined) return undefined;
    habitats.set(cell, home);
  }
  if (home === null) return null;
  const { lat, lng, biome } = home;
  const busy = nearStop.has(cell);
  const density = Math.max(rules.DENSITY[biome], busy ? rules.NEAR_STOP.DENSITY : 0);
  const bonus = p.roll >= density; // only there because of the weather: without it the rest stays the same
  if (bonus && (!ctx.weather || p.roll >= density + rules.WEATHER_BONUS_DENSITY)) return null;

  // The phase staggers the slots, so cells don't all change at once.
  const slotMs = rules.SLOT_MIN * 60000;
  const slot = Math.floor(timeMs / slotMs + p.phase);
  const until = (slot + 1 - p.phase) * slotMs;
  if (!bonus && unit(hash32(seed, iy, ix, slot, 4)) >= rules.ACTIVE_CHANCE) return { spawn: null, until }; // it rests
  const { usual, bonus: wet, visitors } = poolFor(biome);
  const rare = !bonus && visitors.items.length > 1 && unit(hash32(seed, iy, ix, slot, 41)) < rules.VISITOR_CHANCE;
  const pool = rare ? visitors : bonus ? wet : usual;
  const entry = pickWeighted(pool.items, pool.weights, unit(hash32(seed, iy, ix, slot, rare ? 42 : bonus ? 6 : 5)));
  if (!entry) return { spawn: null, until };
  const instance = `${cell}:${slot}`; // another slot is another encounter
  return { until, spawn: { cell, instance, lat, lng, biome, entry, bonus, expiresAt: until, ...(skins && { skin: skinOf(seed, instance, skins) }) } };
}

// --- in chunks: fixed blocks of CHUNK_CELLS × CHUNK_CELLS cells ---
// Every cell is in exactly one. A chunk may depend only on its own cells and the stops near them, never on where you stand.

/** Its height and width in degrees: as wide as that many cells of its first row. */
function chunkSteps(cy, { CELL_M, CHUNK_CELLS }) {
  const { dLat, dLng } = rowSteps(cy * CHUNK_CELLS, CELL_M);
  return { dLat: dLat * CHUNK_CELLS, dLng: dLng * CHUNK_CELLS };
}

/** The key of the chunk a point is in: "cy_cx". */
export function chunkAt(lat, lng, rules) {
  const cy = Math.floor(lat / chunkSteps(0, rules).dLat);
  return `${cy}_${Math.floor(lng / chunkSteps(cy, rules).dLng)}`;
}

/** The keys of the chunks a stop draws animals to: a circle that's smaller than a chunk is in no others than its box has a corner in. */
export function chunksOfStop({ lat, lng }, rules) {
  const dLat = rules.NEAR_STOP.RADIUS_M / M_PER_DEG_LAT;
  const dLng = dLat / cosLat(lat);
  return [...new Set([-1, 1].flatMap((y) => [-1, 1].map((x) => chunkAt(lat + y * dLat, lng + x * dLng, rules))))];
}

/** @returns {{key:string, cy:number, cx:number, d:number}[]} those with their middle within radiusM, the nearest first; d: metres to it */
export function chunksAround(lat, lng, radiusM, rules) {
  const { dLat } = chunkSteps(0, rules);
  const rLat = radiusM / M_PER_DEG_LAT;
  const rLng = rLat / cosLat(lat);
  const out = [];
  for (let cy = Math.floor((lat - rLat) / dLat); cy <= Math.floor((lat + rLat) / dLat); cy++) {
    const { dLng } = chunkSteps(cy, rules);
    for (let cx = Math.floor((lng - rLng) / dLng); cx <= Math.floor((lng + rLng) / dLng); cx++) {
      const d = Math.hypot(((cy + 0.5) * dLat - lat) * M_PER_DEG_LAT, ((cx + 0.5) * dLng - lng) * M_PER_DEG_LAT * cosLat(lat));
      if (d <= radiusM) out.push({ key: `${cy}_${cx}`, cy, cx, d });
    }
  }
  return out.sort((a, b) => a.d - b.d || a.cy - b.cy || a.cx - b.cx);
}

/**
 * @param {{cy:number, cx:number}} chunk
 * @param {object} o
 * @param {number} o.seed  hashString(WORLD_SEED)
 * @param {number} o.timeMs
 * @param {object} o.ctx  contextAt()
 * @param {Function} o.poolsAt  spawnPools() of that moment; the middle of the chunk decides which regions it's in
 * @param {(lat:number, lng:number) => string|null|undefined} o.biomeAt  null = nothing lives there, undefined = not loaded yet
 * @param {object} o.rules  CONFIG.SPAWNS
 * @param {{lat:number, lng:number}[]} [o.stops]  at least those within NEAR_STOP.RADIUS_M of the chunk
 * @param {object} [o.skins]  CONFIG.SKINS
 * @param {Map<string, object|null>} [o.habitats]  homeIn() by cell, kept between runs
 * @returns {{spawns:object[], pending:number, until:number}}  pending: cells that aren't loaded yet; until: when the first of its time slots ends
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
