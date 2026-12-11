// Golden outputs: every rule in js/core/ run on fixed inputs (a fixed clock, seed, catalogue, a stub
// biome function and stub stops), as canonical JSON. tools/golden.html compares a run with the
// checked-in files in tools/golden/; a port (C#) or a refactor must reproduce them exactly.
//
// Rules for keeping this stable on any machine and in any language:
//   • no Math.random and no wall clock: randomness comes from mulberry32 below, time from fixed dates
//   • dates are at noon UTC, so the local calendar day is the same from UTC−11 to UTC+11
//   • numbers are rounded to 9 decimals (sin/cos/atan2 may differ in the last bits between runtimes)
//   • object keys are sorted
// When a rule changes on purpose, open the page and save the new outputs (and say so in the commit).

import { CONFIG } from '../js/config.js';
import { CATALOG, CATALOG_VERSION } from '../js/data/catalog.js';
import { angleDelta, bearingDeg, destinationPoint, haversineM, smoothDamp, wrap360, wrapPi } from '../js/core/geo.js';
import { climateZone, contextAt, daylightAt, groundCover, realmAt, seasonAt, sunPositionDeg } from '../js/core/world.js';
import { cellsNearStops, fits, generateSpawns, hash32, hashString, spawnPoint, unit } from '../js/core/spawns.js';
import { groupHas, groupNoun, isStill } from '../js/core/groups.js';
import { bonusesFor, escapeChance, nervousnessStep, orbitMoving, photoRewards, ringFor, ringScale, shotTier } from '../js/core/photo.js';
import { isShiny, skinOf, skinTint } from '../js/core/skins.js';
import { Progress, levelFor, xpForLevel } from '../js/core/progress.js';
import { Inventory, dropsAtLevel, rollDrops } from '../js/core/inventory.js';
import { Collection, shotScore } from '../js/core/collection.js';
import { Movement, bondLevel, dayKey, speedBand, weekKey } from '../js/core/movement.js';
import { DistanceTracker } from '../js/core/distance.js';
import { canClear, roamerAt, roamersFor, spotDone, zoneStatus } from '../js/core/clearing.js';
import { patientFor, releaseRewards, rescueHappens, rescueWaiting } from '../js/core/rescue.js';
import { BuddyMood, bestFriends, buddyInfo, calmFactor, senses } from '../js/core/buddy.js';
import { PositionFilter } from '../js/core/position-filter.js';
import { GameState } from '../js/core/game-state.js';

// --- helpers -------------------------------------------------------------------------------------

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

/** Sorted keys, numbers rounded to 9 decimals, -0 → 0, undefined dropped. */
export function canonical(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Math.round(v * 1e9) / 1e9;
    return Object.is(r, -0) ? 0 : r;
  }
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') {
    const out = {};
    for (const k of Object.keys(v).sort()) if (v[k] !== undefined && typeof v[k] !== 'function') out[k] = canonical(v[k]);
    return out;
  }
  return v;
}

const noon = (y, m, d, h = 12) => new Date(Date.UTC(y, m - 1, d, h, 0, 0));
const T0 = noon(2026, 12, 7).getTime(); // a Monday
const ENTRY = (id) => CATALOG.find((e) => e.id === id);
const mod = (a, n) => ((a % n) + n) % n;

/** The stub biome map every port must copy exactly: a pattern over ~55 m cells, with buildings (null). */
const STUB_BIOMES = ['park', 'forest', 'urban', 'water', 'meadow', 'urban', null];
const stubBiome = (lat, lng) => STUB_BIOMES[mod(Math.floor(lat * 2000) * 7 + Math.floor(lng * 2000) * 13, 7)];
const STUB_STOPS = [
  { lat: 51.5316, lng: -0.1604 },
  { lat: 51.5303, lng: -0.1589 },
  { lat: 51.5322, lng: -0.1581 },
];

/** Every emitted event of an Emitter, as [type, payload] (payload slimmed by `slim`). */
function record(emitter, slim = (p) => p) {
  const log = [];
  const emit = emitter.emit.bind(emitter);
  emitter.emit = (type, payload) => {
    if (type !== 'changed') log.push([type, slim(payload)]);
    return emit(type, payload);
  };
  return log;
}

// --- the cases -------------------------------------------------------------------------------------

function hashes() {
  return {
    worldSeed: hashString(CONFIG.SPAWNS.WORLD_SEED),
    strings: ['', 'a', 'geospotter', 'Ünïcödé', 'osm:node/123'].map((s) => [s, hashString(s)]),
    hash32: [[0], [1], [-1], [1, 2, 3], [-163898, 998139, 7], [2147483647, -2147483648]].map((v) => [v, hash32(...v)]),
    unit: [0, 1, 2147483648, 4294967295].map((h) => [h, unit(h)]),
    spawnPoint: [[0, 0], [163898, -323], [-5, 7]].map(([iy, ix]) => [iy, ix, spawnPoint(hashString(CONFIG.SPAWNS.WORLD_SEED), iy, ix, 35)]),
  };
}

function geo() {
  const pairs = [
    [51.5313, -0.16, 51.5353, -0.1534],
    [37.8024, -122.4058, 37.7749, -122.4194],
    [-33.8688, 151.2093, -33.8568, 151.2153],
    [0, 179.9, 0, -179.9],
  ];
  return {
    haversine: pairs.map((p) => [p, haversineM(...p)]),
    bearing: pairs.map((p) => [p, bearingDeg(...p)]),
    destination: [[51.5313, -0.16, 45, 1000], [0, 0, 270, 5000]].map((a) => [a, destinationPoint(...a)]),
    angleDelta: [[10, 350], [350, 10], [0, 180]].map((a) => [a, angleDelta(...a)]),
    wrap360: [-30, 370, 720].map((a) => [a, wrap360(a)]),
    wrapPi: [4, -4, 7].map((a) => [a, wrapPi(a)]),
    smoothDamp: (() => {
      let x = 0;
      let v = 0;
      const out = [];
      for (let i = 0; i < 10; i++) {
        let step;
        [step, v] = smoothDamp(x, 10, v, 1, 0.1);
        x += step;
        out.push([x, v]);
      }
      return out;
    })(),
  };
}

function world() {
  const places = [
    { lat: 51.5313, lng: -0.16 },
    { lat: -33.8688, lng: 151.2093 },
    { lat: 1.29, lng: 103.85 },
    { lat: 64.15, lng: -21.94 },
  ];
  const dates = [noon(2026, 3, 21), noon(2026, 6, 21, 4), noon(2026, 12, 7), noon(2026, 12, 7, 17)];
  return {
    sun: places.flatMap((p) => dates.map((d) => [p, d.toISOString(), sunPositionDeg(d, p.lat, p.lng)])),
    season: places.flatMap((p) => [1, 4, 7, 10].map((m) => [p.lat, m, seasonAt(noon(2026, m, 15), p.lat)])),
    daylight: places.flatMap((p) => dates.map((d) => [p, d.toISOString(), daylightAt(d, p.lat, p.lng)])),
    zone: [[0, 0], [30, 0], [51, 0], [65, 0], [80, 0], [46, 2500]].map(([lat, el]) => [lat, el, climateZone(lat, el)]),
    realm: places.map((p) => [p, realmAt(p.lat, p.lng)]),
    groundCover: [
      [{ zone: 'temperate', weather: 'snow', tempC: 4 }],
      [{ zone: 'temperate', weather: null, tempC: -1 }],
      [{ zone: 'temperate', weather: 'clear', tempC: 3 }],
      [{ zone: 'temperate', weather: 'rain', tempC: 9 }],
      [{ zone: 'tropical', weather: 'snow', tempC: -5 }],
      [{ zone: 'boreal', weather: null, tempC: null }],
    ].map(([c]) => [c, groundCover(c, { snowBelowC: CONFIG.WORLD.SNOW_BELOW_C, frostBelowC: CONFIG.WORLD.FROST_BELOW_C })]),
    context: contextAt({ lat: 51.5313, lng: -0.16, date: noon(2026, 12, 7), weather: { condition: 'rain', tempC: 2 }, cover: { snowBelowC: 0, frostBelowC: 5 } }),
  };
}

function spawns() {
  const seed = hashString(CONFIG.SPAWNS.WORLD_SEED);
  const slim = (r) => ({
    pending: r.pending,
    spawns: r.spawns.map((s) => ({ cell: s.cell, instance: s.instance, id: s.entry.id, lat: s.lat, lng: s.lng, biome: s.biome, bonus: s.bonus, nearStop: s.nearStop, expiresAt: s.expiresAt })),
  });
  const base = { seed, lat: 51.5313, lng: -0.16, radiusM: 200, catalog: CATALOG, biomeAt: stubBiome, rules: CONFIG.SPAWNS };
  return {
    stub: 'biome = STUB_BIOMES[mod(floor(lat*2000)*7 + floor(lng*2000)*13, 7)], STUB_BIOMES = ' + JSON.stringify(STUB_BIOMES),
    stops: STUB_STOPS,
    nearStopCells: [...cellsNearStops(seed, STUB_STOPS, CONFIG.SPAWNS.NEAR_STOP.RADIUS_M, CONFIG.SPAWNS.CELL_M)].sort(),
    winterDayWithStops: slim(generateSpawns({ ...base, timeMs: T0, ctx: { realm: 'palearctic', season: 'winter', daylight: 'day', weather: null }, stops: STUB_STOPS })),
    springNightRain: slim(generateSpawns({ ...base, timeMs: T0 + 3600e3 * 9, ctx: { realm: 'palearctic', season: 'spring', daylight: 'night', weather: 'rain' } })),
    nextSlot: slim(generateSpawns({ ...base, timeMs: T0 + 1800e3, ctx: { realm: 'palearctic', season: 'winter', daylight: 'day', weather: null }, stops: STUB_STOPS })),
    fits: [['red-fox', 'urban'], ['english-oak', 'park'], ['english-oak', 'water']].map(([id, b]) => [id, b, fits(ENTRY(id), b, { realm: 'palearctic', season: 'winter', daylight: 'night' })]),
  };
}

function groups() {
  const G = CONFIG.GROUPS;
  return Object.keys(G).map((g) => [g, isStill(G, { group: g }), groupNoun(G, { group: g }), ['roams', 'patient', 'buddy'].filter((t) => groupHas(G, { group: g }, t))]);
}

function photo() {
  const S = CONFIG.SNAP;
  const angles = Array.from({ length: 17 }, (_, i) => (i * Math.PI) / 8);
  const nervous = [];
  let n = 0.15;
  for (const zoom of [0.35, 0.8, 0.8, 0.8, 1, 0.2, 0.2]) nervous.push((n = nervousnessStep(n, { zoom, berried: false }, 0.5, S)));
  // Build 13: walking around it (moving 0…1) raises nervousness too; it settles only while neither close nor moving.
  const nervousMoving = [];
  let m = 0.15;
  for (const [zoom, moving, berried] of [[0.35, 0, false], [0.35, 0.5, false], [0.35, 1, false], [0.35, 1, true], [0.8, 1, false], [0.8, 0.5, true], [0.35, 0.25, false], [0.35, 0.1, false], [0.2, 0, false], [0.35, 0, false]]) {
    nervousMoving.push([zoom, moving, berried, (m = nervousnessStep(m, { zoom, berried, moving }, 0.5, S))]);
  }
  return {
    ring: { animal: angles.map((a) => ringScale(a, false, S)), plant: angles.map((a) => ringScale(a, true, S)) },
    ringFor: [1, 2, 3, 4].map((r) => [r, ringFor({ rarity: r }, false, S)]).concat([[1, ringFor({ rarity: 1 }, true, S)]]),
    tiers: [0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3].flatMap((d) => [[d, 0.16, false, shotTier(d, 0.16, false)], [d, 0.16, true, shotTier(d, 0.16, true)]]),
    bonuses: [
      [{ moment: true, zoom: 0.8, light: true }, false],
      [{ moment: true, zoom: 0.8, light: true }, true],
      [{ moment: false, zoom: 0.5, light: false }, false],
    ].map(([a, plant]) => [a, plant, bonusesFor(a, plant, S)]),
    nervous,
    nervousMoving,
    orbitMoving: [0, 30, 60, 119.9, 120, 240, -90].map((d) => [d, orbitMoving(d, S)]),
    escape: [
      { rarity: 1, tier: 'clear', filmEscape: 1, berried: false, calm: 1, nervous: 0 },
      { rarity: 4, tier: 'perfect', filmEscape: 0.4, berried: true, calm: 0.8, nervous: 1 },
      { rarity: 2, tier: 'sharp', filmEscape: 0.65, berried: false, calm: 1, nervous: 0.5, plant: true },
    ].map((o) => [o, escapeChance(o, S, CONFIG.BERRY_EFFECT.ESCAPE)]),
    rewards: [
      { rarity: 1, first: true, tier: 'clear', bonuses: [] },
      { rarity: 3, first: false, tier: 'perfect', bonuses: ['moment', 'closeup', 'light'] },
    ].map((o) => [o, photoRewards(o, S, CONFIG.SPAWNS.POINTS[o.rarity])]),
  };
}

function skins() {
  const K = CONFIG.SKINS;
  const seed = hashString(CONFIG.SPAWNS.WORLD_SEED);
  const playerSeed = 3141592653; // a fixed device seed (a uint32 above 2^31: hash32 takes it as an int32)
  const ids = ['163898_-314:998139', '163898_-315:998139', '163899_-314:998140', '0_0:0', '-5_7:1234', `roam:osm:node/1:${T0}:0`, `roam:osm:node/1:${T0}:1`, `roam:osm:way/2:${T0}:4`];
  // Many generated instance ids (spawn-shaped), to show the weights: 50 / 20 / 20 / 5 / 5 %.
  const gen = (i) => `${163800 + (i % 200)}_${-400 + Math.floor(i / 200)}:${998100 + (i % 7)}`;
  const counts = Object.fromEntries(K.LIST.map((s) => [s.id, 0]));
  for (let i = 0; i < 10000; i++) counts[skinOf(seed, gen(i), K)]++;
  let shinies = 0;
  const shinyIds = [];
  for (let i = 0; i < 100000; i++) {
    if (!isShiny(playerSeed, gen(i), K)) continue;
    shinies++;
    if (shinyIds.length < 5) shinyIds.push(gen(i));
  }
  // The collection records skins in first-seen order and the first shiny's time.
  const c = new Collection({ store: null });
  const ctx = { season: 'winter', realm: 'palearctic' };
  const fox = ENTRY('red-fox');
  const recorded = [
    c.observe(fox, { instance: '10_20:5', cell: '10_20', biome: 'park', skin: 'dusky' }, ctx, { tier: 'clear', bonuses: [] }, T0),
    c.observe(fox, { instance: '10_21:5', cell: '10_21', biome: 'park', skin: 'classic' }, ctx, { tier: 'sharp', bonuses: [] }, T0 + 1),
    c.observe(fox, { instance: '10_22:5', cell: '10_22', biome: 'park', skin: 'dusky', shiny: true }, ctx, { tier: 'clear', bonuses: [] }, T0 + 2),
    c.observe(fox, { instance: '10_23:5', cell: '10_23', biome: 'park', skin: 'ember', shiny: true }, ctx, { tier: 'clear', bonuses: [] }, T0 + 3),
    c.observe(ENTRY('english-oak'), { instance: '10_24:5', cell: '10_24', biome: 'park', skin: 'frost' }, ctx, { tier: 'perfect', bonuses: [] }, T0 + 4),
    c.observe(ENTRY('european-robin'), { instance: '10_25:5', cell: '10_25', biome: 'park' }, ctx, { tier: 'clear', bonuses: [] }, T0 + 6), // no skin given: nothing recorded (T0 + 5 would print as …004.9998 after canonical's rounding)
  ].map((r) => r.count);
  return {
    skinOf: ids.map((id) => [id, skinOf(seed, id, K)]),
    counts,
    isShiny: { playerSeed, ids: ids.map((id) => [id, isShiny(playerSeed, id, K)]), first: shinyIds, of100000: shinies },
    tints: ['#c96226', '#3b80c2', '#678834', '#525a6e'].map((t) => [t, K.LIST.map((s) => skinTint(t, s.id, false, K)), skinTint(t, 'classic', true, K)]),
    collection: { recorded, skinsOf: [c.skinsOf('red-fox'), c.skinsOf('english-oak'), c.skinsOf('european-robin')], shinyOf: [c.shinyOf('red-fox'), c.shinyOf('english-oak')], data: c.data },
  };
}

function progress() {
  const p = new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: CONFIG.GAME.VISIT_COOLDOWN_MS, store: null });
  const log = record(p, (e) => ({ ...e, poi: e?.poi?.id ?? null }));
  const stop = { id: 'osm:node/1', kind: 'green' };
  const zoo = { id: 'osm:way/2', kind: 'captivity' };
  const out = { levels: Array.from({ length: 12 }, (_, i) => [i + 1, xpForLevel(i + 1)]), levelFor: [0, 99, 100, 599, 600, 5000].map((x) => [x, levelFor(x)]) };
  out.before = [p.stateOf(stop, T0), p.stateOf(zoo, T0)];
  p.visit(stop, T0);
  out.afterVisit = [p.stateOf(stop, T0 + 60e3), p.visitedFraction(stop, T0 + 300e3), p.cooldownLeft(stop, T0 + 300e3), p.stateOf(stop, T0 + CONFIG.GAME.VISIT_COOLDOWN_MS + 1)];
  p.act(zoo, T0 + 1000);
  out.afterAct = [p.stateOf(zoo, T0 + 2000), p.isSpent(zoo, T0 + 2000)];
  p.grant(stop, 700, 'test', 'discovery', T0 + 3000); // crosses two levels
  p.markCleared(stop.id, { biome: 'park', realm: 'palearctic', season: 'winter', daylight: 'day' }, T0 + 4000);
  out.clear = p.clearOf(stop.id);
  out.data = p.data;
  out.events = log;
  return out;
}

function inventory() {
  const rand = mulberry32(42);
  const table = { film: [2, 4], finefilm: [0, 2], profilm: [0, 1], berry: [0, 2] };
  const inv = new Inventory({ items: CONFIG.ITEMS, store: null });
  const added = inv.add({ film: 100, berry: 2, nope: 3 });
  const used = [inv.use('film'), inv.use('profilm')];
  return {
    roll: Array.from({ length: 5 }, () => rollDrops(table, rand)),
    atLevel: [1, 3, 6].map((L) => [L, Array.from({ length: 4 }, () => dropsAtLevel(table, L, CONFIG.ITEMS, rand))]),
    bag: { added, used, counts: inv.counts },
  };
}

function collection() {
  const c = new Collection({ store: null });
  const ctx = { season: 'winter', realm: 'palearctic' };
  const spawnA = { instance: '10_20:5', cell: '10_20', biome: 'park' };
  const out = {
    first: c.observe(ENTRY('european-robin'), spawnA, ctx, { tier: 'clear', bonuses: [] }, T0),
    again: c.observe(ENTRY('european-robin'), spawnA, ctx, { tier: 'perfect', bonuses: ['moment'] }, T0 + 1),
    second: c.observe(ENTRY('european-robin'), { instance: '10_21:5', cell: '10_21', biome: 'park' }, ctx, { tier: 'sharp', bonuses: ['light', 'closeup'] }, T0 + 2),
    worse: c.observe(ENTRY('european-robin'), { instance: '10_22:5', cell: '10_22', biome: 'park' }, ctx, { tier: 'clear', bonuses: [] }, T0 + 3),
    scores: [{ tier: 'clear', bonuses: [] }, { tier: 'perfect', bonuses: ['a', 'b', 'c'] }].map((s) => shotScore(s)),
    cellSince: [c.collectedAtCellSince('10_20', T0 - 1), c.collectedAtCellSince('10_20', T0 + 5), c.collectedAtCellSince('99_99', 0)],
  };
  out.data = c.data;
  return out;
}

function movement() {
  const m = new Movement({ rules: CONFIG.MOVEMENT, store: null });
  const sunday = noon(2026, 12, 6);
  m.reset(sunday);
  const log = record(m, (e) => (e?.patient ? { ...e, patient: e.patient.uid } : e));
  const fox = ENTRY('red-fox');
  m.setBuddy(fox.id, sunday);
  const patient = m.admit(ENTRY('common-blackbird'), 'test', sunday.getTime());
  const buddy = buddyInfo(fox);
  const steps = [];
  const walk = (metres, band, biome, at) => {
    m.credit(metres, { band, biome, buddy }, at);
    steps.push([metres, band, biome, m.data.totalM]);
  };
  for (let i = 0; i < 6; i++) walk(1000, 'walk', i % 2 ? 'park' : fox.biomes[0], new Date(sunday.getTime() + i * 60e3));
  const monday = noon(2026, 12, 7);
  walk(6000, 'run', 'forest', monday);
  walk(1000, 'bike', 'urban', new Date(monday.getTime() + 60e3));
  walk(5000, 'vehicle', 'urban', new Date(monday.getTime() + 120e3));
  const tuesday = noon(2026, 12, 8);
  for (let i = 0; i < 20; i++) walk(1000, 'walk', 'meadow', new Date(tuesday.getTime() + i * 60e3)); // the daily marker cap
  const released = m.release(patient.uid, tuesday);
  m.addFosterSlot(tuesday);
  m.markSanctuary('osm:node/9', tuesday);
  const sanctuary = [m.sanctuaryReady('osm:node/9', tuesday), m.sanctuaryReady('osm:node/9', noon(2026, 12, 9))];
  m.flush(tuesday);
  return {
    bands: [0.5, 1.9, 2.1, 5.4, 6, 8.2, 9, 30].map((s) => [s, speedBand(s, CONFIG.MOVEMENT.BANDS)]),
    keys: [noon(2026, 12, 6), noon(2026, 12, 7), noon(2027, 1, 1)].map((d) => [d.toISOString(), dayKey(d), weekKey(d)]),
    bondLevels: [0, 4, 5, 15, 40, 100, 500].map((h) => [h, bondLevel(h, CONFIG.MOVEMENT.BUDDY.LEVELS)]),
    steps,
    released: released?.uid ?? null,
    sanctuary,
    level: m.buddyLevel,
    events: log,
    data: m.data,
  };
}

function distance() {
  const t = new DistanceTracker(CONFIG.MOVEMENT);
  const out = [];
  let lat = 51.5;
  const lng = -0.1;
  let now = 0;
  const feed = (dLatM, speed, dtS) => {
    lat += dLatM / 111320;
    now += dtS * 1000;
    out.push([+(dLatM).toFixed(2), speed, t.update(lat, lng, speed, now), t.fastHint(now)]);
  };
  feed(0, 0, 0); // the first fix
  for (let i = 0; i < 4; i++) feed(1, 0.2, 5); // drift: tiny and slow
  for (let i = 0; i < 6; i++) feed(7, 1.4, 5); // walking
  feed(120, 1.4, 5); // a jump (teleport)
  for (let i = 0; i < 12; i++) feed(15, 3.5, 4); // running: the fast pill after a while
  for (let i = 0; i < 3; i++) feed(40, 12, 3); // a car
  return out;
}

function clearing() {
  const C = CONFIG.CLEAR;
  const as = { biome: 'park', realm: 'palearctic', season: 'spring', daylight: 'day' };
  const roamers = roamersFor({ stopId: 'osm:node/1', clearedAt: T0, as, catalog: CATALOG, groups: CONFIG.GROUPS, rules: C, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT });
  const center = { lat: 51.5313, lng: -0.16 };
  const done = new Set(['1_1:5']);
  const fake = { isCollected: (i) => done.has(i), collectedAtCellSince: (cell, since) => cell === '1_2' && since <= T0 };
  const stop = { lat: 51.5313, lng: -0.16 };
  const spawnsAround = [
    { instance: '1_1:5', cell: '1_1', lat: 51.5314, lng: -0.16, bonus: false },
    { instance: '1_2:6', cell: '1_2', lat: 51.5312, lng: -0.1601, bonus: false },
    { instance: '1_3:6', cell: '1_3', lat: 51.5309, lng: -0.1602, bonus: false },
    { instance: '1_4:6', cell: '1_4', lat: 51.5313, lng: -0.1599, bonus: true },
    { instance: '9_9:6', cell: '9_9', lat: 51.54, lng: -0.16, bonus: false },
  ];
  const z = zoneStatus({ stop, spawns: spawnsAround, radiusM: C.RADIUS_M, visiting: true, visitedAt: T0, clearedAt: undefined, collection: fake });
  return {
    roamers: roamers.map((r) => ({ id: r.entry.id, instance: r.instance, biome: r.biome, roam: r.roam })),
    path: roamers.slice(0, 2).map((r) => [0, 60e3, 600e3].map((dt) => roamerAt(r.roam, center, T0 + dt))),
    urbanFallsBackToPark: roamersFor({ stopId: 'x', clearedAt: T0, as: { ...as, biome: 'urban' }, catalog: CATALOG, groups: CONFIG.GROUPS, rules: C, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT }).map((r) => r.entry.id),
    zone: z,
    canClear: [canClear(z), canClear({ ...z, spawns: z.spawns.map(() => true) }), canClear({ visited: true, cleared: false, spawns: [] })],
    spotDone: spawnsAround.map((s) => spotDone(s, T0, fake)),
  };
}

function rescue() {
  const K = CONFIG.POI_KINDS;
  const C = CONFIG.MOVEMENT.CARE;
  const rand = mulberry32(7);
  const pick = (o) => patientFor({ catalog: CATALOG, groups: CONFIG.GROUPS, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT, rand, ...o })?.id ?? null;
  return {
    waiting: [
      [K.captivity, { done: false, sanctuaryReady: true }],
      [K.captivity, { done: true, sanctuaryReady: true }],
      [K.sanctuary, { done: false, sanctuaryReady: false }],
      [K.sanctuary, { done: false, sanctuaryReady: true }],
      [K.green, { done: false, sanctuaryReady: true }],
    ].map(([k, s]) => rescueWaiting(k, s)),
    happens: ['liberated', 'sanctuary', 'cleared', 'cleared', 'cleared', 'cleared'].map((s) => [s, rescueHappens(s, C, rand)]),
    liberated: ['osm:way/42', 'osm:way/43', 'osm:way/42'].map((id) => [id, pick({ realm: 'palearctic', source: 'liberated', placeId: id })]),
    surprise: ['palearctic', 'nearctic', 'australasian'].map((realm) => [realm, pick({ realm, source: 'sanctuary' })]),
    release: ['european-robin', 'red-fox'].map((id) => [id, releaseRewards(ENTRY(id), C, rand)]),
  };
}

function buddy() {
  const B = CONFIG.MOVEMENT.BUDDY;
  const fox = ENTRY('red-fox');
  const robin = ENTRY('european-robin');
  const mood = new BuddyMood(B);
  const moods = [];
  for (const [t, speed, biome] of [[0, 1, 'park'], [10e3, 0, 'park'], [60e3, 0, fox.biomes[0]], [130e3, 0, 'park'], [400e3, 0, 'park'], [401e3, 1.2, 'urban']]) moods.push([t, mood.update(t, speed, biome, fox)]);
  return {
    info: buddyInfo(fox),
    senses: [[1, fox, 10], [2, fox, 10], [2, fox, 1000], [2, robin, 10]].map(([level, entry, d]) => senses({ level, buddy: fox, entry, distanceM: d }, B)),
    calm: [[2, fox], [3, fox], [3, robin]].map(([level, entry]) => calmFactor({ level, buddy: fox, entry }, B)),
    friends: [bestFriends(3, fox), bestFriends(4, fox), bestFriends(4, null)],
    moods,
  };
}

function positionFilter() {
  const f = new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M });
  const rand = mulberry32(99);
  const out = [];
  const t0 = T0;
  for (let i = 0; i < 20; i++) {
    const trueLat = 51.5 + (1.4 * i) / 111320; // walking north at 1.4 m/s, one fix per second
    const noise = (rand() - 0.5) * 8 / 111320;
    const r = f.update({ lat: trueLat + noise, lng: -0.1 + (rand() - 0.5) * 8 / 69000, accuracy: 6 + rand() * 4, timestamp: t0 + i * 1000 }, t0 + i * 1000);
    out.push({ accepted: r, lat: f.lat, lng: f.lng, speed: f.speedMps, predicted: f.predict(t0 + i * 1000 + 500, { maxAheadS: CONFIG.GEO.PREDICT_MAX_S }) });
  }
  return out;
}

function proximity() {
  const g = new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M });
  const log = record(g, (e) => (e?.poi !== undefined ? { id: e.poi?.id ?? null, distance: e.distance } : e?.pois ? { pois: e.pois.length } : e));
  g.setPois([
    { id: 'a', lat: 51.5, lng: -0.1 },
    { id: 'b', lat: 51.5015, lng: -0.1 },
  ]);
  for (const dM of [-200, -101, -99, 0, 102, 103, 105, 170, 260]) g.setPlayer({ lat: 51.5 + dM / 111320, lng: -0.1, timestamp: T0 });
  return log.filter(([type]) => type !== 'nearest');
}

/** Run every case. */
export function runGolden() {
  const cases = { hashes, geo, world, spawns, groups, photo, skins, progress, inventory, collection, movement, distance, clearing, rescue, buddy, positionFilter, proximity };
  const out = {};
  for (const [name, fn] of Object.entries(cases)) out[name] = canonical({ catalogVersion: CATALOG_VERSION, output: fn() });
  return out;
}
