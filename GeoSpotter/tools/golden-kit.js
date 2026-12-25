// What the golden cases share: a fixed clock, seeded luck, stub maps, and how the results are written down
// (tools/golden.js runs them all). A port needs the same few helpers, and nothing else from here.

import { CONFIG } from '../js/config.js';
import { CATALOG } from '../js/data/catalog.js';
import { REGIONS } from '../js/data/regions.js';
import { regionsAt } from '../js/core/regions.js';
import { chunksAround, chunkSpawns, spawnPools } from '../js/core/spawns.js';

export const MIN = 60e3;
export const noon = (y, m, d, h = 12) => new Date(Date.UTC(y, m - 1, d, h, 0, 0));
export const T0 = noon(2026, 12, 7).getTime(); // a Monday

/** A species of the catalogue by its id. */
export const ENTRY = (id) => CATALOG.find((e) => e.id === id);

/** The regions of a city, for each part of the world (core/regions.js). */
export const IN = Object.fromEntries(
  Object.entries({ palearctic: [51.5313, -0.16], nearctic: [40.71, -74.01], neotropic: [-23.55, -46.63], afrotropic: [-1.29, 36.82], indomalayan: [1.35, 103.82], australasian: [-33.87, 151.21] }).map(
    ([realm, at]) => [realm, regionsAt(...at, REGIONS)]
  )
);

/** Seeded randomness: mulberry32 (a C# port: uint arithmetic, unchecked). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Luck you can write down: these numbers in turn, over and over. */
export function luck(numbers) {
  let i = 0;
  return () => numbers[i++ % numbers.length];
}

/**
 * A map you can write down: rectangles [what, south, west, north, east], the first one that holds a point says what is
 * there; `otherwise` everywhere else. 'unknown' = the map data isn't loaded there (undefined).
 */
export const stubMap = (boxes, otherwise) => (lat, lng) => {
  const [what] = boxes.find(([, south, west, north, east]) => lat >= south && lat < north && lng >= west && lng < east) || [otherwise];
  return what === 'unknown' ? undefined : what;
};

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
