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
import { hash32, hashString, unit } from '../js/core/hash.js';
import { openSpot } from '../js/core/open-land.js';
import { cellsNearStops, chunkAt, chunksAround, chunkSpawns, fits, generateSpawns, habitatAt, spawnPoint, spawnPools } from '../js/core/spawns.js';
import { generateScenes, isScene, sceneSpot } from '../js/core/scenes.js';
import { farmsAround } from '../js/core/farms.js';
import { mergePlaces, osmIdOf, withoutFarmSheds } from '../js/core/places.js';
import { beamsFor, renderSet, sizeAt } from '../js/core/render-set.js';
import { canBeBuddy, groupHas, groupNoun, isStill, kinOf } from '../js/core/groups.js';
import { bonusesFor, escapeChance, goodLight, nervousnessStep, orbitMoving, photoRewards, ringFor, ringScale, shotTier } from '../js/core/photo.js';
import { PhotoSession } from '../js/core/photo-session.js';
import { isShiny, skinOf, skinTint } from '../js/core/skins.js';
import { Progress, levelFor, xpForLevel } from '../js/core/progress.js';
import { Inventory, dropsAtLevel, rollDrops } from '../js/core/inventory.js';
import { Collection, shotScore } from '../js/core/collection.js';
import { Movement, bondLevel, dayKey, speedBand, weekKey } from '../js/core/movement.js';
import { DistanceTracker } from '../js/core/distance.js';
import { canClear, roamerAt, roamersFor, roamOnLand, spotDone, zoneStatus } from '../js/core/clearing.js';
import { patientFor, patientPool, releaseRewards, rescueHappens, rescueWaiting, takeIn } from '../js/core/rescue.js';
import { BuddyMood, bestFriends, buddyInfo, calmFactor, senses } from '../js/core/buddy.js';
import { PositionFilter } from '../js/core/position-filter.js';
import { GameState } from '../js/core/game-state.js';
import { Passport } from '../js/core/passport.js';
import { renameOldIds } from '../js/core/old-saves.js';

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
    chunks: spawnChunks(base),
    fits: [['red-fox', 'urban'], ['english-oak', 'park'], ['english-oak', 'water']].map(([id, b]) => [id, b, fits(ENTRY(id), b, { realm: 'palearctic', season: 'winter', daylight: 'night' })]),
  };
}

/** The world made chunk by chunk is the same world: every spawn of the circle is in its chunk, and the other way round. */
function spawnChunks(base) {
  const { seed, rules } = base;
  const ctx = { realm: 'palearctic', season: 'spring', daylight: 'night', weather: 'rain' };
  const at = { ...base, radiusM: 300, timeMs: T0, ctx, stops: STUB_STOPS };
  const chunks = chunksAround(base.lat, base.lng, 700, rules);
  const poolFor = spawnPools({ catalog: base.catalog, ctx, rules });
  const made = chunks.map((c) => ({ ...c, ...chunkSpawns(c, { seed, timeMs: T0, ctx, poolFor, biomeAt: base.biomeAt, rules, stops: STUB_STOPS }) }));
  const inCircle = made.flatMap((c) => c.spawns).filter((s) => { // the same flat distance as generateSpawns
    const dy = (s.lat - base.lat) * 111320;
    const dx = (s.lng - base.lng) * 111320 * Math.cos((base.lat * Math.PI) / 180);
    return dx * dx + dy * dy <= 300 * 300;
  });
  const ids = (list) => list.map((s) => `${s.instance} ${s.entry.id}`).sort();
  return {
    same: JSON.stringify(ids(inCircle)) === JSON.stringify(ids(generateSpawns(at).spawns)),
    chunks: made.map((c) => [c.key, c.d, c.spawns.length, c.pending, c.until]),
    first: ids(made[0].spawns),
    keys: [[51.5313, -0.16], [-33.86, 151.2], [0, 0], [69.65, 18.96]].map(([lat, lng]) => [lat, lng, chunkAt(lat, lng, rules), chunksAround(lat, lng, 400, rules).map((c) => c.key)]),
  };
}

/** A made-up lake (a circle), a barracks east of it, and map data that stops in the north. */
const LAKE = { lat: 51.5, lng: -0.1, r: 120 };
const stubGround = (lat, lng) => {
  if (lat > 51.504) return undefined;
  if (haversineM(lat, lng, LAKE.lat, LAKE.lng) < LAKE.r) return 'water';
  return lng > LAKE.lng + 0.0017 && lng < LAKE.lng + 0.004 && lat > 51.499 ? 'closed' : 'land';
};
const groundBiome = (lat, lng) => ({ land: 'park', water: 'water', closed: null })[stubGround(lat, lng)];

function openLand() {
  const rules = CONFIG.OPEN_LAND;
  const seed = hashString(CONFIG.SPAWNS.WORLD_SEED);
  const spots = { middle: [51.5, -0.1], nearEast: [51.5, -0.0985], shore: [51.49895, -0.1], land: [51.498, -0.1], closed: [51.5, -0.0975], unknown: [51.505, -0.1] };
  const { spawns } = generateSpawns({
    seed, lat: LAKE.lat, lng: LAKE.lng, radiusM: 250, timeMs: T0, ctx: { realm: 'palearctic', season: 'winter', daylight: 'day', weather: null }, catalog: CATALOG, biomeAt: groundBiome, rules: CONFIG.SPAWNS,
  });
  const roam = { r: 40, speed: 0.05, phase: 1 };
  const lone = (r) => (lat, lng) => (haversineM(lat, lng, 51.5, -0.1) > r ? 'water' : 'land'); // an island
  return {
    spots: Object.entries(spots).map(([name, [lat, lng]]) => [name, openSpot({ lat, lng }, stubGround, rules) ?? null, openSpot({ lat, lng }, stubGround, rules, true) ?? null]),
    waits: openSpot({ lat: 51.505, lng: -0.1 }, stubGround, rules) === undefined,
    atSea: openSpot({ lat: 51.5, lng: -0.1 }, () => 'water', rules),
    aroundTheLake: spawns.map((s) => [s.cell, s.biome, s.entry.id, stubGround(s.lat, s.lng)]),
    habitats: ['park', 'water', null].map((b) => [b, habitatAt(seed, 1, 1, { lat: 51.5, lng: -0.1 }, () => b, CONFIG.SPAWNS.BANK)]),
    islet: habitatAt(seed, 1, 1, LAKE, (lat, lng) => (haversineM(lat, lng, LAKE.lat, LAKE.lng) > 15 ? 'water' : 'park'), CONFIG.SPAWNS.BANK),
    roam: [100, 30, 12, 1].map((r) => [r, roamOnLand(roam, LAKE, lone(r)).r]),
  };
}

function scenes() {
  const seed = hashString(CONFIG.SPAWNS.WORLD_SEED);
  const rules = { ...CONFIG.SCENES, RADIUS_M: 700 };
  const base = { seed, lat: 51.5313, lng: -0.16, timeMs: T0, biomeAt: stubBiome, rules };
  const only = (biome) => () => biome; // the same land everywhere
  const kindsOn = (biome) => generateScenes({ ...base, biomeAt: only(biome) }).scenes.map((s) => [s.id, s.land, s.kind]);
  // Map data that stops at a meridian: cells that need the other side are pending, not guessed.
  const half = (lat, lng) => (lng < -0.16 ? 'park' : undefined);
  return {
    now: generateScenes(base),
    nextSlot: generateScenes({ ...base, timeMs: T0 + rules.SLOT_MIN * 60000 }),
    south: generateScenes({ ...base, lat: -33.8688, lng: 151.2093 }),
    land: ['forest', 'park', 'farmland', 'beach', 'urban', 'water', null].map((b) => [b, kindsOn(b)]),
    halfLoaded: generateScenes({ ...base, biomeAt: half }),
    spots: [[11473, -22], [11474, -23], [-7541, 27955]].map(([iy, ix]) => [iy, ix, sceneSpot({ seed, iy, ix, slot: 164000, biomeAt: stubBiome, rules })]),
    isScene: ['scene:11473_-22:164000', 'osm:node/1', 'farm:515000_-1600'].map((id) => [id, isScene(id)]),
  };
}

function farms() {
  const cells = {
    '51_-1': [5310, 8400, 'e', 5313, 8405, 'p', 9999, 9999, 's', 5400, 8000, 'c'],
    '51_0': [5313, 12, 'u'],
    '-34_151': [1312, 2093, 'b', 1300, 2100, 'c'],
  };
  return {
    london: farmsAround(cells, 51.5313, -0.16, 2000),
    acrossTheMeridian: farmsAround(cells, 51.5313, -0.0005, 300),
    south: farmsAround(cells, -33.8688, 151.2093, 120),
    nothing: farmsAround(cells, 10, 10, 2000),
  };
}

function places() {
  const at = (id, lat, lng, name, kind) => ({ id, lat, lng, name, kind });
  const osm = [
    at('osm:way/1', 51.5, -0.1, 'Regent’s Park', 'green'),
    at('osm:node/2', 51.501, -0.1, 'Drinking water', 'fountain'),
    { ...at('osm:way/3', 51.52, -0.12, 'Pig shed', 'exploitation'), shed: true }, // 111 m from the farm: the same site
    { ...at('osm:way/4', 51.53, -0.12, 'Cow shed', 'exploitation'), shed: true },
    at('osm:way/10', 51.5203, -0.12, 'Slaughterhouse', 'exploitation'), // near the farm too, but not a shed: kept
  ];
  const tiles = [
    at('osm:way/1', 51.503, -0.104, 'Regents Park', 'green'), // the same id, elsewhere in the park
    at('osm:node/5', 51.5003, -0.1002, 'REGENT’S PARK', 'wild'), // the same name, 36 m away
    at('osm:node/6', 51.50108, -0.1, 'Tap', 'fountain'), // the same kind, 9 m away
    at('osm:node/7', 51.5012, -0.1, 'Tap', 'fountain'), // the same kind, 22 m away: another one
    at('osm:node/8', 51.5012, -0.1, 'Tap', 'fountain'), // the same spot, from the same source: kept
    at('osm:node/9', 51.5006, -0.1, 'Regent’s Park', 'green'), // the same name, 67 m away: another one
  ];
  const farms = [{ id: 'farm:515210_-1200', lat: 51.521, lng: -0.12 }];
  return {
    osmIds: [12345671, 12345672, 12345673, 12345674, 12345670, 0, 3, 142703596011].map((id) => [id, osmIdOf(id)]),
    merged: mergePlaces(osm, tiles, [at('wiki:en/1', 51.5001, -0.1, 'Regent’s Park', 'green'), at('wiki:en/2', 51.6, -0.1, 'Epping Forest', 'forest')]).map((p) => p.id),
    withoutFarmSheds: withoutFarmSheds(osm, farms, CONFIG.FARMS.SAME_SITE_M).map((p) => p.id),
  };
}

function drawing() {
  const R = CONFIG.RENDER;
  const rand = mulberry32(5);
  const items = Array.from({ length: 60 }, (_, i) => ({ id: `${i % 3 ? 'w' : 'p'}${i}`, d: Math.round(rand() * 3200), place: i % 3 === 0, landmark: i % 12 === 0, live: i === 7 }));
  const crowd = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, d: 10 + i, place: i % 2 === 0, live: i === 39 }));
  const edge = (d) => [{ id: 'x', d, place: true }];
  const limits = { radiusM: CONFIG.POI.RENDER_RADIUS_M, landmarkM: CONFIG.POI.LANDMARK_RADIUS_M, max: 20 };
  const list = (m) => [...m].map(([id, level]) => `${id} ${level}`);
  // A zoo's enclosures 40 m apart in a row (the third one is the only one still waiting), and a farm further on.
  const row = Array.from({ length: 8 }, (_, i) => ({ id: `z${i}`, lat: 51.5, lng: -0.1 + (i * 40) / 69300, waiting: i === 3 }));
  const beams = (list) => [...beamsFor(list, R.BEAM_SPACING_M)];
  return {
    beams: { row: beams([...row, { id: 'farm', lat: 51.51, lng: -0.1, waiting: true }]), reversed: beams([...row].reverse()), none: beams([]) },
    items: items.map((it) => [it.id, it.d, it.landmark]),
    budget: list(renderSet(items, limits, R)),
    mostlyPlaces: list(renderSet(items.filter((it) => it.place), limits, R)),
    everything: list(renderSet(items, { ...limits, max: 100 }, R)),
    sizes: [0, 130, 400, 1000, 2400, 5000].flatMap((d) => [1, 1.5, 3].map((zoom) => [d, zoom, sizeAt(d, zoom, R)])),
    fullCap: list(renderSet(crowd, { ...limits, max: 100 }, R)),
    edges: [R.FULL_M, R.MODEL_M].flatMap((m) => [-30, -10, 10, 30].flatMap((dm) => ['full', 'model', 'low'].map((was) => [m + dm, was, renderSet(edge(m + dm), { ...limits, radiusM: 5000 }, R, new Map([['x', was]])).get('x')]))),
  };
}

function groups() {
  const G = CONFIG.GROUPS;
  return {
    traits: Object.keys(G).map((g) => [g, isStill(G, { group: g }), groupNoun(G, { group: g }), ['roams', 'patient', 'buddy', 'farmed'].filter((t) => groupHas(G, { group: g }, t))]),
    farmAnimals: CATALOG.filter((e) => e.group === 'farm').map((e) => [e.id, kinOf(e), canBeBuddy(G, e)]),
    buddies: ['european-robin', 'red-fox', 'english-oak', 'fly-agaric'].map((id) => [id, kinOf(ENTRY(id)), canBeBuddy(G, ENTRY(id))]),
  };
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
    goodLight: [[40, 0], [40, 59], [40, 60], [-3.9, 10], [-4, 10]].map(([sunAltitude, sunBehindDeg]) => [sunAltitude, sunBehindDeg, goodLight({ sunAltitude, sunBehindDeg }, S)]),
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

/** Whole encounters at 30 frames a second, played from a script: {frame: [what, …]}. */
function photoSession() {
  const S = CONFIG.SNAP;
  const play = (id, frames, script) => {
    const entry = ENTRY(id);
    const s = new PhotoSession({ rarity: entry.rarity, plant: isStill(CONFIG.GROUPS, entry), rules: S, berry: CONFIG.BERRY_EFFECT, rand: mulberry32(11) });
    const log = [];
    let settleAt = Infinity;
    for (let i = 1; i <= frames; i++) {
      if (s.update(1 / 30)) log.push([i, 'moment', s.nextMoment]);
      if (s.t >= settleAt) {
        s.settle();
        settleAt = Infinity;
        log.push([i, 'settled', s.nervous]);
      }
      for (const [what, arg, light = false] of script[i] || []) {
        if (what === 'orbit') s.orbitBy(arg);
        else if (what === 'zoom') log.push([i, what, s.zoomBy(arg), s.zoom]);
        else if (what === 'berry') log.push([i, what, s.offerBerry(), s.nervous]);
        else if (what === 'snap') {
          const film = CONFIG.ITEMS[arg].film;
          const aim = s.aim();
          if (!s.ready) {
            log.push([i, 'not ready']);
            continue;
          }
          const shot = s.snap(aim, { film, light });
          const startled = !!shot.tier && s.startles(shot.tier, film);
          if (startled) settleAt = s.t + S.STARTLE_S;
          log.push([i, what, aim, shot, startled, s.nervous]);
        }
      }
      if (i % 15 === 0) log.push([i, 'now', { ring: s.ring, nervous: s.nervous, moving: s.moving, moment: s.moment, edgy: s.edgy, closeup: s.closeup, ready: s.ready, window: s.focusWindow(CONFIG.ITEMS.film.film) }]);
    }
    return log;
  };
  const walkRound = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [60 + i, [['orbit', i % 2 ? 5 : -5]]]));
  return {
    calm: play('european-robin', 240, { 24: [['snap', 'film', true]], 40: [['snap', 'film']], 44: [['snap', 'film']], 90: [['berry'], ['berry']], 150: [['snap', 'finefilm', true]], 200: [['zoom', 0.5], ['snap', 'profilm']] }),
    hasty: play('grey-wolf', 345, { ...walkRound, 30: [['zoom', 0.6]], 52: [['snap', 'film']], 130: [['snap', 'film']], 135: [['snap', 'film']], 146: [['snap', 'film']], 177: [['snap', 'film']], 209: [['snap', 'film']], 240: [['snap', 'film', true]], 271: [['snap', 'profilm']], 302: [['snap', 'film']] }),
    plant: play('english-oak', 120, { 5: [['snap', 'film']], 30: [['snap', 'film', true]], 60: [['berry'], ['snap', 'film', true]] }),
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
  p.grant(stop, 700, 'observed', T0 + 3000); // crosses two levels
  p.markCleared(stop.id, { biome: 'park', realm: 'palearctic', season: 'winter', daylight: 'day' }, T0 + 4000);
  out.clear = p.clearOf(stop.id);
  out.recentClears = [p.recentClearCount(T0 + 5000), p.recentClearCount(T0 + 25 * 3600e3)];
  // A symbolic scene: done like a real place, forgotten a day later (the counter keeps it).
  const scene = { id: 'scene:11473_-22:164000', kind: 'truck' };
  p.act(scene, T0 + 5000);
  out.scene = [p.stateOf(scene, T0 + 6000), Object.keys(p.data.done).sort(), p.actedCount];
  p.grant(null, 0, 'released', T0 + 25 * 3600e3);
  out.dayLater = [p.stateOf(scene, T0 + 25 * 3600e3), Object.keys(p.data.done).sort(), p.actedCount];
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
    bag: { added, used, counts: inv.counts, films: inv.films, filmTotal: inv.filmTotal },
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
  // Care fills up: HOME_SLOTS + the foster slot recover, the rest waits, then there is no room (null).
  const full = Array.from({ length: CONFIG.MOVEMENT.CARE.MAX_PATIENTS + 1 }, (_, i) => m.admit(ENTRY('laying-hen'), 'liberated', tuesday.getTime() + i)?.slot);
  const readouts = [m.todayM(tuesday), m.weekM(tuesday), m.weekReached(tuesday), m.todayM(noon(2026, 12, 9)), m.weekM(noon(2026, 12, 15)), m.weekReached(noon(2026, 12, 15))];
  // A save from before build 15 (one permanent slot) gets the others.
  const old = new Movement({ rules: CONFIG.MOVEMENT, store: { load: () => ({ totalM: 0, care: { slots: [{ id: 'home', permanent: true }, { id: 'foster1', permanent: false, uses: 2 }], patients: [], released: 0, nextSlot: 2, daily: {} } }), save() {} } });
  return {
    bands: [0.5, 1.9, 2.1, 5.4, 6, 8.2, 9, 30].map((s) => [s, speedBand(s, CONFIG.MOVEMENT.BANDS)]),
    keys: [noon(2026, 12, 6), noon(2026, 12, 7), noon(2027, 1, 1)].map((d) => [d.toISOString(), dayKey(d), weekKey(d)]),
    bondLevels: [0, 4, 5, 15, 40, 100, 500].map((h) => [h, bondLevel(h, CONFIG.MOVEMENT.BUDDY.LEVELS)]),
    steps,
    released: released?.uid ?? null,
    sanctuary,
    full: full.map((slot) => (slot === undefined ? 'no room' : slot || 'waiting')),
    readouts,
    oldSlots: old.data.care.slots,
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
    // Who waits where (build 15): farm animals by id, wildlife by shape and biome.
    pools: Object.entries(K).filter(([, k]) => k.rescue).flatMap(([id, from]) => ['palearctic', 'neotropic'].map((realm) => [id, realm, patientPool({ catalog: CATALOG, groups: CONFIG.GROUPS, realm, from }).map((e) => e.id)])),
    farmPools: Object.entries(CONFIG.FARMS.TYPES).map(([type, from]) => [type, patientPool({ catalog: CATALOG, groups: CONFIG.GROUPS, realm: 'palearctic', from }).map((e) => e.id)]),
    atScenes: ['truck', 'snare', 'pettrade', 'ghostnet'].flatMap((kind) => [1, 2, 3].map((n) => [kind, n, pick({ realm: 'palearctic', source: 'liberated', placeId: `scene:${n}_0:5`, from: K[kind] })])),
    // Into your care; when that's full, on to a sanctuary (a sanctuary's own patient waits there).
    takeIn: (() => {
      const m = new Movement({ rules: CONFIG.MOVEMENT, store: null });
      m.reset(new Date(T0));
      const hen = ENTRY('laying-hen');
      const go = (source, i, placeId = `osm:node/${i}`) => {
        const { patient, xp } = takeIn(m, hen, { source, placeId, care: C, now: T0 + i });
        return [source, patient?.uid ?? null, xp, m.sanctuaryReady(placeId, new Date(T0))];
      };
      return ['sanctuary', ...Array(C.MAX_PATIENTS - 1).fill('liberated'), 'liberated', 'cleared', 'sanctuary'].map((source, i) => go(source, i));
    })(),
    nothingFits: pick({ realm: 'palearctic', source: 'liberated', placeId: 'osm:way/42', from: { wildlife: { art: ['fish'], biomes: ['water'] } } }),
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
    // A farm animal keeps the company of its wild kin: a pig is a mammal, a hen a bird.
    farmAnimals: ['pig', 'laying-hen'].flatMap((id) => [fox, robin].map((entry) => [id, entry.id, senses({ level: 2, buddy: ENTRY(id), entry, distanceM: 10 }, B), calmFactor({ level: 3, buddy: ENTRY(id), entry }, B)])),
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
  const log = record(g, ({ poi, distance }) => ({ id: poi.id, distance }));
  g.setPois([
    { id: 'a', lat: 51.5, lng: -0.1 },
    { id: 'b', lat: 51.5015, lng: -0.1 },
  ]);
  for (const dM of [-200, -101, -99, 0, 102, 103, 105, 170, 260]) g.setPlayer({ lat: 51.5 + dM / 111320, lng: -0.1, timestamp: T0 });
  // A farm is in reach from further away (POI_KINDS.farm.reachM), with the same hysteresis.
  const far = new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M, kinds: CONFIG.POI_KINDS });
  const farm = { id: 'farm', kind: 'farm', lat: 51.5, lng: -0.1 };
  const park = { id: 'park', kind: 'green', lat: 51.5, lng: -0.1 };
  far.setPois([farm, park]);
  const reach = [260, 249, 253, 255, 120, 99, 103, 105].map((dM) => {
    far.setPlayer({ lat: 51.5 + dM / 111320, lng: -0.1, timestamp: T0 });
    return [dM, far.isNear('farm'), far.isNear('park')];
  });
  return { log, reach };
}

function passport() {
  const p = new Passport({ store: null });
  const camden = { id: 'quarter:Camden', name: 'Camden', kind: 'quarter', city: 'London' };
  const steps = [
    p.stampPlace({ id: 'osm:node/1', name: 'Regent’s Park', kind: 'green' }, null, T0), // the area's name comes later
    p.setArea('osm:node/1', camden, T0 + 1000),
    p.setArea('osm:node/1', camden, T0 + 2000),
    p.setArea('osm:node/404', camden, T0 + 2000),
    p.stampPlace({ id: 'osm:way/2', name: 'London Zoo', kind: 'captivity' }, camden, T0 + 3000),
    p.stampPlace({ id: 'osm:node/1', name: 'Regent’s Park', kind: 'green' }, camden, T0 + 4000),
    p.document('red-fox', camden, T0 + 5000),
    p.document('red-fox', { id: 'village:Vic', name: 'Vic', kind: 'village', city: null }, T0 + 6000),
    p.document('red-fox', null, T0 + 7000),
  ].map((r) => (r?.record ? { ...r, record: { ...r.record } } : r));
  return { steps, counts: [p.placeCount, p.areaCount], has: [p.hasPlace('osm:way/2'), p.hasPlace('osm:way/3')], data: p.data };
}

/** Saves from before build 15: every place and area gets its one id, and doubles are joined. */
function oldSaves() {
  const place = (area, firstS, lastS, count) => ({ name: 'Zoo', kind: 'captivity', area, firstAt: T0 + firstS * 1000, lastAt: T0 + lastS * 1000, count });
  const area = (name, firstS, lastS, places, species) => ({ name, kind: 'quarter', city: 'London', firstAt: T0 + firstS * 1000, lastAt: T0 + lastS * 1000, places, species });
  const both = renameOldIds({
    progress: {
      points: 120,
      visits: { 'tile:1023752262': T0 + 1000, 'osm:way/102375226': T0 + 5000, 'tile:77': T0 + 2000, 'wiki:en/1': T0 + 3000 }, // 77: not an OSM id
      done: { 'tile:51': T0 },
      cleared: { 'tile:1023752262': T0 + 6000 },
      clearedAs: { 'tile:1023752262': { biome: 'park' } },
      stats: { visited: 3 },
    },
    passport: {
      places: { 'tile:1023752262': place('quarter:Camden Town:51.541,-0.143', 10, 20, 2), 'osm:way/102375226': place(null, 5, 15, 1) },
      areas: {
        'quarter:Camden Town:51.541,-0.143': area('Camden Town', 10, 20, ['tile:1023752262'], ['red-fox']),
        'quarter:Кэмден: Таун:51.541,-0.143': area('Кэмден', 5, 15, ['osm:way/102375226', 'osm:node/5'], ['red-fox', 'european-robin']),
      },
    },
  });
  return { both, nothing: renameOldIds({}), twice: renameOldIds(both) };
}

/** Run every case. */
export function runGolden() {
  const cases = { hashes, geo, world, spawns, openLand, scenes, farms, places, drawing, groups, photo, photoSession, skins, progress, inventory, collection, movement, distance, clearing, rescue, buddy, positionFilter, proximity, passport, oldSaves };
  const out = {};
  for (const [name, fn] of Object.entries(cases)) out[name] = canonical({ catalogVersion: CATALOG_VERSION, output: fn() });
  return out;
}
