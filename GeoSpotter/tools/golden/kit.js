// What the golden cases share: a fixed clock, luck and maps you can write down, and how the answers are written (tools/golden.js runs them
// all). A port needs the same few helpers, and nothing else from here.

import { CONFIG } from '../../js/config.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { hashString } from '../../js/core/base/hash.js';
import { regionsAt } from '../../js/core/world/regions.js';
import { chunksAround, chunkSpawns, spawnPools } from '../../js/core/wildlife/spawns.js';

// --- when and where --------------------------------------------------------------------------------

export const T0 = Date.UTC(2026, 11, 7, 12); // a Monday, at noon UTC: the same calendar day from UTC−11 to UTC+11
export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const DAY = 24 * 60 * MINUTE;

export const SEED = hashString(CONFIG.SPAWNS.WORLD_SEED);
export const LONDON = [51.5313, -0.16];
export const regionsOf = (at) => regionsAt(...at, REGIONS);
/** The regions of a city, for each part of the world (core/world/regions.js). */
export const IN = Object.fromEntries(
  Object.entries({ palearctic: LONDON, nearctic: [40.71, -74.01], neotropic: [-23.55, -46.63], afrotropic: [-1.29, 36.82], indomalayan: [1.35, 103.82], australasian: [-33.87, 151.21] }).map(([realm, at]) => [realm, regionsOf(at)])
);

/** So many metres north and east of a point. */
export const byMetres = (lat, lng, [north, east]) => [lat + north / 111195, lng + east / (111195 * Math.cos((lat * Math.PI) / 180))];
/** The latitude so many metres north of 51.5. */
export const north = (metres) => 51.5 + metres / 111195;
export const CAMDEN = { id: 'suburb:Camden', name: 'Camden', kind: 'suburb', city: 'London' };
export const VIC = { id: 'town:Vic', name: 'Vic', kind: 'town' };

// --- what can be written down ----------------------------------------------------------------------

/** A species of the catalogue by its id. */
export const ENTRY = (id) => CATALOG.find((e) => e.id === id);

/** Luck: these numbers in turn, over and over. */
export function luck(numbers) {
  let i = 0;
  return () => numbers[i++ % numbers.length];
}

/**
 * A map: rectangles [what, south, west, north, east], the first one that holds a point says what is there; `otherwise` everywhere
 * else. 'unknown' = the map data isn't loaded there (undefined).
 */
export const stubMap = (boxes, otherwise) => (lat, lng) => {
  const [what] = boxes.find(([, south, west, north, east]) => lat >= south && lat < north && lng >= west && lng < east) || [otherwise];
  return what === 'unknown' ? undefined : what;
};
export const orUnknown = (it) => (it === undefined ? 'unknown' : it);

/** A made-up world for whole areas: bands of land, water and buildings. */
export const bands = (lat, lng) => ['park', 'forest', 'urban', 'water', 'meadow', null, 'farmland', 'wetland'][(((Math.floor(lat * 900) * 3 + Math.floor(lng * 700) * 5) % 8) + 8) % 8];

/** Many ids in one number, whatever their order. */
export const digest = (ids) => [ids.length, hashString([...ids].sort().join(' '))];

/** Every spawn within radiusM, made as the game makes them: chunk by chunk. In order of row and column. */
export function spawnsAround({ lat, lng, radiusM, ctx, rules, ...more }) {
  const poolsAt = spawnPools({ catalog: CATALOG, ctx, rules, regions: REGIONS, groups: CONFIG.GROUPS });
  const chunkM = rules.CHUNK_CELLS * rules.CELL_M;
  const made = chunksAround(lat, lng, radiusM + chunkM, rules).map((c) => chunkSpawns(c, { ctx, rules, poolsAt, ...more }));
  const cosLat = Math.max(0.05, Math.cos((lat * Math.PI) / 180)); // as the grid does, near the poles
  const within = (s) => Math.hypot(s.lat - lat, (s.lng - lng) * cosLat) * 111320 <= radiusM;
  const [row, column] = [(s) => +s.cell.split('_')[0], (s) => +s.cell.split('_')[1]];
  return made.flatMap((c) => c.spawns).filter(within).sort((a, b) => row(a) - row(b) || column(a) - column(b));
}

// --- steps -----------------------------------------------------------------------------------------

/** Call a method, or read a property, by its name; 'care.release' is one of what it has as `care`. */
export function take(it, name, ...given) {
  const [of, key] = name.includes('.') ? [it[name.split('.')[0]], name.split('.')[1]] : [it, name];
  return typeof of[key] === 'function' ? of[key](...given) : of[key];
}
/** For a class: these methods are given a date at the end, which is written in ms. */
export const dated = (...names) => Object.fromEntries(names.map((name) => [name, (it, ...given) => take(it, name, ...given.slice(0, -1), new Date(given.at(-1)))]));

// --- how it's written ------------------------------------------------------------------------------

/** Sorted keys, numbers rounded to 9 decimals, -0 → 0, undefined and functions dropped, a species as its id. */
export function canonical(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Number.isInteger(v) ? v : Math.round(v * 1e9) / 1e9; // a time in ms times 1e9 is too big to be exact
    return Object.is(r, -0) ? 0 : r;
  }
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') {
    if (CATALOG.includes(v)) return v.id;
    const out = {};
    for (const k of Object.keys(v).sort()) if (v[k] !== undefined && typeof v[k] !== 'function') out[k] = canonical(v[k]);
    return out;
  }
  return v;
}

/** The same number, for another engine or language too: they don't agree on the last digits of a sine. */
export const sameNumber = (a, b) => Math.abs(a - b) <= 1e-8 + 1e-15 * Math.abs(a);

const WIDTH = 150;

/** JSON as it's saved: whatever fits on a line stays on one, so a row reads as a row. */
export function printed(v, indent = '') {
  const flat = JSON.stringify(v);
  if (flat.length + indent.length <= WIDTH || !v || typeof v !== 'object') return flat;
  const inner = `${indent} `;
  const lines = Array.isArray(v) ? v.map((x) => inner + printed(x, inner)) : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${printed(x, inner)}`);
  return Array.isArray(v) ? `[\n${lines.join(',\n')}\n${indent}]` : `{\n${lines.join(',\n')}\n${indent}}`;
}
