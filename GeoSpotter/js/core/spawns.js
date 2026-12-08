// Seeded wildlife spawns: the same world for everyone, with no server.
//
// How it works (Pokémon GO's spawn-point idea, done with hashing instead of a backend):
//   1. The world is cut into fixed grid cells of ~CELL_M metres (rows of latitude, each
//      row with its own longitude step so cells stay square on the ground).
//   2. Each cell gets a spawn *point* from hash(WORLD_SEED, row, column): the same spot
//      on every phone, forever (until the seed changes).
//   3. The point is kept only if the real-world biome under it (from the map data:
//      forest, park, water…) is natural enough: a dice roll from the same hash against
//      DENSITY[biome]. Buildings and zoos never spawn wildlife.
//   4. Every SLOT_MIN minutes (offset per cell, so they don't all change at once) the
//      point re-rolls *what* is there: hash(seed, cell, time slot) picks a species from
//      the catalogue entries that fit here and now (realm, biome, season, daylight),
//      weighted by rarity. An implicit "nothing" option (EMPTY_WEIGHT) competes too, so
//      when only rare species fit (an otter on a winter night) the spot is usually empty
//      instead of always showing the rarity.
//   5. Weather only *adds* bonus spawns (snails and toads after rain) on top, so a
//      player without weather data still sees the same base world.
//   6. Stops (the "Pokéstops": nature places, drinking water, plant-based shops) draw a crowd:
//      a point within NEAR_STOP.RADIUS_M of a stop spawns at least at NEAR_STOP.DENSITY, so
//      every stop has several animals around it and going to nature pays off. The grid points
//      themselves don't move; only their odds go up, so the result stays seeded.
//
// Same inputs → same output on every device: seed, catalogue version, map data (OSM via
// OpenFreeMap, refreshed weekly; the stops from OSM too) and the clock. Pure functions: port
// 1:1 to C#/GDScript.

const RAD = Math.PI / 180;
const M_PER_DEG_LAT = 111320;

/** FNV-1a of a string: turns the world seed into a number. */
export function hashString(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** MurmurHash3-style mix of a few integers into a well-spread 32-bit hash. */
export function hash32(...values) {
  let h = 0x9747b28c ^ values.length;
  for (const v of values) {
    let k = v | 0;
    k = Math.imul(k, 0xcc9e2d51);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, 0x1b873593);
    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = (Math.imul(h, 5) + 0xe6546b64) | 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Hash → [0, 1). */
export const unit = (h) => h / 4294967296;

/** Grid geometry of row `iy`: cell height/width in degrees. */
function rowSteps(iy, cellM) {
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

/** Pick one item with probability ∝ weight, using u ∈ [0, 1). */
export function pickWeighted(items, weights, u) {
  let total = 0;
  for (const w of weights) total += w;
  if (total <= 0) return null;
  let x = u * total;
  for (let i = 0; i < items.length; i++) {
    x -= weights[i];
    if (x < 0) return items[i];
  }
  return items[items.length - 1];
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
 * @returns {{spawns: object[], pending: number}}
 */
export function generateSpawns({ seed, lat, lng, radiusM, timeMs, ctx, catalog, biomeAt, rules, stops = [] }) {
  const slotMs = rules.SLOT_MIN * 60000;
  const nearStop = cellsNearStops(seed, stops, rules.NEAR_STOP.RADIUS_M, rules.CELL_M);
  const maxDensity = Math.max(...Object.values(rules.DENSITY), nearStop.size ? rules.NEAR_STOP.DENSITY : 0) + (ctx.weather ? rules.WEATHER_BONUS_DENSITY : 0);
  // Sorted by id so the pick doesn't depend on the order entries were written in.
  const entries = byId(catalog);
  const byBiome = new Map(); // cache: biome → {items, weights, bonusItems, bonusWeights}
  const poolFor = (biome) => {
    if (byBiome.has(biome)) return byBiome.get(biome);
    const items = entries.filter((e) => fits(e, biome, ctx));
    const bonusItems = ctx.weather ? items.filter((e) => e.weather?.includes(ctx.weather)) : [];
    const w = (e) => rules.RARITY_WEIGHT[e.rarity] ?? 1;
    const empty = rules.EMPTY_WEIGHT ?? 0;
    const pool = {
      items: [...items, null],
      weights: [...items.map(w), empty],
      bonusItems: [...bonusItems, null],
      bonusWeights: [...bonusItems.map(w), empty],
    };
    byBiome.set(biome, pool);
    return pool;
  };

  const spawns = [];
  let pending = 0;
  const cosLat = Math.cos(lat * RAD);
  for (const [iy, ix] of cellsAround(lat, lng, radiusM, rules.CELL_M)) {
    const p = spawnPoint(seed, iy, ix, rules.CELL_M);
    if (p.roll >= maxDensity) continue; // cheap early out: this cell never spawns
    const dy = (p.lat - lat) * M_PER_DEG_LAT;
    const dx = (p.lng - lng) * M_PER_DEG_LAT * cosLat;
    if (dx * dx + dy * dy > radiusM * radiusM) continue;

    const biome = biomeAt(p.lat, p.lng);
    if (biome === undefined) {
      pending++;
      continue;
    }
    if (biome === null) continue;
    const cell = `${iy}_${ix}`;
    const busy = nearStop.has(cell);
    const density = Math.max(rules.DENSITY[biome] ?? 0, busy ? rules.NEAR_STOP.DENSITY : 0);
    const bonus = p.roll >= density;
    if (bonus && (!ctx.weather || p.roll >= density + rules.WEATHER_BONUS_DENSITY)) continue;

    // Which slot is this cell in right now? Offsetting by phase staggers the changes.
    const slot = Math.floor(timeMs / slotMs + p.phase);
    if (!bonus && unit(hash32(seed, iy, ix, slot, 4)) >= rules.ACTIVE_CHANCE) continue; // resting this slot
    const pool = poolFor(biome);
    const entry = bonus
      ? pickWeighted(pool.bonusItems, pool.bonusWeights, unit(hash32(seed, iy, ix, slot, 6)))
      : pickWeighted(pool.items, pool.weights, unit(hash32(seed, iy, ix, slot, 5)));
    if (!entry) continue;

    spawns.push({
      cell,
      instance: `${cell}:${slot}`, // what you collect; the next slot is a new encounter
      nearStop: busy,
      lat: p.lat,
      lng: p.lng,
      biome,
      entry,
      bonus,
      expiresAt: (slot + 1 - p.phase) * slotMs,
    });
  }
  return { spawns, pending };
}
