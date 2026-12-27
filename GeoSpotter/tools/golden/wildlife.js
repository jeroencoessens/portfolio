// Golden rows: what lives where and when, looks and sizes, clearing an area, flowers (js/core/wildlife/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { PEAK, QUIRKS } from '../../js/data/models/quirks.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { SPECIES_INFO } from '../../js/data/wildlife/species-info.js';
import { hashString } from '../../js/core/base/hash.js';
import { canClear, dotsOf, roamerAt, roamersFor, roamOnLand, zoneStatus } from '../../js/core/wildlife/clearing.js';
import { comesHere, didCome, flowerPool, flowersOf, groundsAt, whoComes } from '../../js/core/wildlife/corner.js';
import { foodLabel, groupGuess, groupNoun, homeOf } from '../../js/core/wildlife/groups.js';
import { chanceNow, habitatAt } from '../../js/core/wildlife/habitat.js';
import { poseAt, quirkAt, quirkOf } from '../../js/core/wildlife/quirks.js';
import { shyestAt, shynessOf } from '../../js/core/wildlife/shyness.js';
import { lengthRange, lengthText, measure, sizeClass, sizeOf, weightRange, weightText } from '../../js/core/wildlife/size.js';
import { coatOf, isShiny, lookName, lookOdds, lookTint } from '../../js/core/wildlife/skins.js';
import { chunkAt, chunksAround, chunksOfStop, chunkSpawns, spawnPools } from '../../js/core/wildlife/spawns.js';
import { bands, byMetres, digest, ENTRY, LONDON, orUnknown, regionsOf, SEED, spawnsAround, stubMap, T0 } from './kit.js';

const SPRING_DAY = { season: 'spring', daylight: 'day', weather: null };

export const tables = {
  'quirks.quirkOf': { ask: (art) => Object.keys(QUIRKS).find((name) => QUIRKS[name] === quirkOf(art, QUIRKS)) ?? null, rows: [['owl'], ['songbird'], ['duck'], ['fox'], ['turtle'], ['fish'], ['tree']] },
  'quirks.quirkAt': { ask: (t, phase) => quirkAt(t, phase, CONFIG.QUIRKS), rows: [[0, 0], [0.8, 0], [1.6, 0], [9.4, 0], [0, 0.5], [4.6, 0.5], [2, 3.25]] },
  'quirks.poseAt': { ask: (name, u) => poseAt(QUIRKS[name], u), rows: ['tilt', 'hop', 'dance'].flatMap((name) => [0, 0.1, 0.25, PEAK, 0.5, 0.65, 0.97, 1].map((u) => [name, u])) },
  // What can come up at a moment, with its weight: how many, the first few, and all of them in one number.
  'spawns.spawnPools': {
    ask: (at, season, daylight, weather, biome) => {
      const pools = spawnPools({ catalog: CATALOG, ctx: { season, daylight, weather }, rules: CONFIG.SPAWNS, regions: REGIONS, groups: CONFIG.GROUPS })(...at)(biome);
      const printed = ({ items, weights }) => items.map((e, i) => `${e ? e.id : '-'}=${Math.round(weights[i] * 1000)}`);
      return Object.fromEntries(Object.entries(pools).map(([pool, those]) => [pool, [those.items.length, ...printed(those).slice(0, 3), hashString(printed(those).join(' '))]]));
    },
    rows: [
      [[66.5, 25.73], 'winter', 'twilight', null, 'urban'], [[66.5, 25.73], 'summer', 'day', 'rain', 'wetland'], [[52.37, 4.9], 'winter', 'day', 'snow', 'water'], [[52.37, 4.9], 'spring', 'night', null, 'park'],
      [[6.52, 3.38], 'winter', 'day', null, 'farmland'], [[-1.29, 36.82], 'winter', 'day', null, 'farmland'], [[-1.29, 36.82], 'summer', 'day', null, 'farmland'], // a swallow's winter in Lagos is Nairobi's summer
      [[-33.87, 151.21], 'summer', 'night', null, 'forest'], [[64.15, -21.94], 'spring', 'day', null, 'meadow'],
    ],
  },
  'habitat.chanceNow': { ask: (id, season, daylight) => chanceNow(ENTRY(id), { regions: regionsOf(LONDON), season, daylight }, CONFIG.GROUPS), rows: ['european-robin', 'common-swift', 'tawny-owl', 'laying-hen', 'capybara', 'peacock-butterfly', 'rock-pigeon'].flatMap((id) => [[id, 'winter', 'night'], [id, 'summer', 'day']]) },
  // What lives at a point: water on one side, on each of the four, on all of them; map data that stops there.
  'habitat.habitatAt': {
    ask: (boxes, iy, ix) => orUnknown(habitatAt(SEED, iy, ix, { lat: 51.5, lng: -0.1 }, stubMap(boxes, 'park'), CONFIG.SPAWNS.BANK)),
    rows: [
      ...[[51.5002, -0.1002, 51.5004, -0.0998], [51.4998, -0.0997, 51.5001, -0.0994], [51.4996, -0.1002, 51.4998, -0.0998], [51.4998, -0.1006, 51.5001, -0.1003]].flatMap((box) => [[1, 1], [1, 2], [2, 1], [3, 5]].map(([iy, ix]) => [[['water', ...box]], iy, ix])),
      [[['unknown', 51.5002, -0.1002, 51.5004, -0.0998]], 1, 1],
      [[['park', 51.4999, -0.1001, 51.5001, -0.0999], ['water', 51, -1, 52, 1]], 1, 1],
      [[[null, 51, -1, 52, 1]], 1, 1],
    ],
  },
  // Whole areas in one number: the chunks around you, and every spawn of a circle (so none is missing, or in two chunks).
  'spawns.chunksAround': {
    ask: (lat, lng, radiusM) => {
      const keys = chunksAround(lat, lng, radiusM, CONFIG.SPAWNS).map((c) => c.key);
      return [keys.slice(0, 9), digest(keys)];
    },
    rows: [[51.5313, -0.16, 1500], [-33.86, 151.2, 1500], [0.01, 0.01, 1500], [69.65, 18.96, 1500], [89, 20, 600], [0, 0, 1500]], // the last: on a corner, all four as near
  },
  // One, two or four: in the middle of a chunk, near its edge and its corner; and up north, where a chunk is wider in degrees.
  'spawns.chunksOfStop': { ask: (lat, lng) => chunksOfStop({ lat, lng }, CONFIG.SPAWNS), rows: [[51.5313, -0.16], [51.5303, -0.1589], [51.5320, -0.1600], [0.0001, -0.0001], [69.65, 18.96], [89, 20]] },
  'spawns.chunkSpawns': {
    ask: (lat, lng, radiusM, hours, { weather = null, visitors = CONFIG.SPAWNS.VISITOR_CHANCE, stops } = {}) =>
      digest(spawnsAround({ seed: SEED, lat, lng, radiusM, timeMs: T0 + hours * 3600e3, ctx: { ...SPRING_DAY, weather }, biomeAt: bands, stops, rules: { ...CONFIG.SPAWNS, VISITOR_CHANCE: visitors } }).map((s) => [s.instance, s.entry.id, s.biome, s.bonus, Math.round(s.expiresAt)].join('/'))),
    rows: [[51.5313, -0.16, 1200, 0], [51.5313, -0.16, 1200, 5.3], [-33.86, 151.2, 1200, 0], [0.01, 0.01, 1200, 0], [69.65, 18.96, 1200, 0], [89, 20, 400, 0],
      [51.5313, -0.16, 400, 0, { stops: [{ lat: 51.5316, lng: -0.1604 }, { lat: 51.5303, lng: -0.1589 }] }], [51.5313, -0.16, 400, 0, { weather: 'rain' }], [51.5313, -0.16, 400, 0, { visitors: 0.5 }]],
  },
  // One chunk: who lives there, for how many the map isn't loaded, and when the first one goes.
  'spawns.chunk': {
    ask: (boxes, lat, lng) => {
      const [cy, cx] = chunkAt(lat, lng, CONFIG.SPAWNS).split('_').map(Number);
      const poolsAt = spawnPools({ catalog: CATALOG, ctx: SPRING_DAY, rules: CONFIG.SPAWNS, regions: REGIONS, groups: CONFIG.GROUPS });
      const { spawns, pending, until } = chunkSpawns({ cy, cx }, { seed: SEED, timeMs: T0, ctx: SPRING_DAY, poolsAt, biomeAt: stubMap(boxes, 'park'), rules: CONFIG.SPAWNS });
      return [cy, cx, spawns.map((s) => s.instance), pending, until];
    },
    rows: [[[], ...LONDON], [[], -33.86, 151.2], [[['unknown', 51, -1, 51.5313, 1]], ...LONDON], [[[null, 51, -1, 52, 1]], ...LONDON]],
  },
  'clearing.zoneStatus': {
    // One animal: photographed at `photoAt`, if ever. Somebody else stood on its spot too, photographed at 100.
    ask: (visitedAt, clearedAt, metres, photoAt) => {
      const [lat, lng] = byMetres(51.5, -0.1, [metres, 0]);
      const collection = { collectedAt: () => photoAt ?? undefined, collectedAtCellSince: (cell, since) => since <= 100 };
      return zoneStatus({ stop: { lat: 51.5, lng: -0.1 }, spawns: [{ cell: '1_1', instance: '1_1:1', lat, lng }], radiusM: CONFIG.CLEAR.RADIUS_M, visiting: true, visitedAt: visitedAt ?? undefined, clearedAt: clearedAt ?? undefined, collection });
    },
    rows: [
      ...[[null, null], [100, null], [101, null], [99, 100], [100, 100], [100, 99], [null, 100]].map(([visited, cleared]) => [visited, cleared, 10, null]),
      [100, 100, 49.9, null], [100, 100, 50.1, null],
      [null, null, 10, 90], [200, null, 10, 90], [200, 150, 10, 150], [200, 150, 10, 151], [200, 150, 10, 90], // clearing it again takes a new photo
    ],
  },
  'clearing.roamersFor': {
    ask: (id, at, where, as, first) =>
      roamersFor({ id, at, as: { ...as, regions: regionsOf(where) }, first: first?.map(ENTRY), catalog: CATALOG, groups: CONFIG.GROUPS, rules: { ...CONFIG.CLEAR, ...(first && CONFIG.CORNER.GUESTS) }, spawns: CONFIG.SPAWNS, worldSeed: SEED, skins: CONFIG.SKINS }).map((r) => [r.entry.id, r.biome, r.skin, r.roam]),
    rows: [
      ...['a', 'b', 'c', 'd', 'e'].map((id) => [`osm:node/${id}`, T0, LONDON, { ...SPRING_DAY, biome: 'forest' }]),
      ['osm:node/f', T0, LONDON, { ...SPRING_DAY, biome: null }], // unknown: like a park
      ['osm:node/g', T0, [-18.14, 178.44], { biome: 'water', season: 'winter', daylight: 'night' }], // nothing roams there: what lives on land nearby
      // A wild corner, one after another: first who you look out for (a flower and a snail are just there), then bees and butterflies the most.
      [`corner:${T0}`, T0, LONDON, { ...SPRING_DAY, biome: 'meadow' }, []],
      [`corner:${T0 + 1}`, T0 + 1, LONDON, { ...SPRING_DAY, biome: 'park', grounds: ['park', 'water'] }, ['common-kingfisher', 'common-daisy', 'garden-snail']],
      [`corner:${T0 + 2}`, T0 + 2, [-78, 160], { biome: 'water', season: 'winter', daylight: 'night', grounds: ['mountain', 'water'] }, ['emperor-penguin']], // nobody else about
    ],
  },
  'corner.flowerPool': {
    ask: (at, season) => flowerPool({ catalog: CATALOG, regions: at ? regionsOf(at) : [], season }),
    // In summer a water lily is in flower, and where the lotus grows it is all year: neither opens on dry land. Without a place: any.
    rows: [[LONDON, 'spring'], [LONDON, 'summer'], [LONDON, 'winter'], [[66.5, 25.73], 'summer'], [[40.71, -74.01], 'winter'], [[40.71, -74.01], 'summer'], [[1.35, 103.82], 'summer'], [null, 'summer']],
  },
  'corner.flowersOf': {
    ask: (id, season) => flowersOf({ id, as: { ...SPRING_DAY, season, regions: regionsOf(LONDON) }, catalog: CATALOG, rules: { ...CONFIG.CORNER, FLOWERS: 6 }, worldSeed: SEED, skins: CONFIG.SKINS }),
    rows: [[`corner:${T0}`, 'spring'], [`corner:${T0 + 1}`, 'winter']],
  },
  // Open ground, water to the north, a town with a wood to the east, inside a building, and where the map isn't in yet.
  'corner.groundsAt': {
    ask: (boxes, otherwise) => groundsAt({ lat: 51.5, lng: -0.1 }, CONFIG.CORNER.NEAR_M, stubMap(boxes, otherwise)),
    rows: [[[], 'meadow'], [[['water', 51.5002, -1, 53, 1]], 'meadow'], [[['forest', 51, -0.0998, 53, 1]], 'urban'], [[[null, 51, -1, 53, 1]], 'park'], [[['unknown', 51, -1, 53, 1]], 'park']],
  },
  // Each of the reasons not to come, and how likely it is when nothing's in the way: common to very rare, and after one and four corners in vain.
  'corner.comesHere': {
    ask: (id, grounds, season, daylight, tries) => comesHere(ENTRY(id), { grounds, regions: regionsOf(LONDON), season, daylight }, { groups: CONFIG.GROUPS, rules: CONFIG.CORNER }, tries),
    rows: [
      ...['english-oak', 'common-swift', 'laying-hen', 'capybara', 'common-daisy', 'garden-snail', 'european-robin'].map((id) => [id, ['park'], 'winter', 'day']),
      ['european-robin', ['wetland'], 'winter', 'day'], ['tawny-owl', ['forest'], 'winter', 'day'],
      ...['european-robin', 'red-fox', 'tawny-owl', 'barn-owl', 'eurasian-otter', 'common-kingfisher'].flatMap((id) => [0, 1, 4].map((tries) => [id, ENTRY(id).biomes, 'spring', ENTRY(id).time[0], tries])),
    ],
  },
  'corner.whoComes': {
    ask: (ids, ...luck) => whoComes(ids.map((id, i) => ({ entry: ENTRY(id), tries: i })), { grounds: ['forest', 'water'], regions: regionsOf(LONDON), ...SPRING_DAY }, { groups: CONFIG.GROUPS, rules: CONFIG.CORNER }, () => luck.shift()),
    rows: [[[]], ...[0.49, 0.5].map((luck) => [['common-kingfisher', 'english-oak', 'european-robin'], luck, 0.99])],
  },
  // Two were looked out for and one comes: who is there, who still may be, and who isn't when the last one had its turn. The owl came by itself.
  'corner.didCome': {
    ask: (id, minutes) => didCome(id, { at: T0, comes: { 'red-fox': true, mallard: false, 'tawny-owl': false } }, [['red-fox', 0], ['garden-snail', 3], ['tawny-owl', 9]].map(([who, m]) => ({ entry: ENTRY(who), roam: { start: T0 + m * 60000 } })), T0 + minutes * 60000, CONFIG.CORNER),
    rows: ['red-fox', 'mallard', 'tawny-owl'].flatMap((id) => [0, 5.9, 6, 9].map((minutes) => [id, minutes])),
  },
  // The loop shrinks until it's on open land: a strip of water, a closed field. On a bank it lies beside the middle, and on an island that's
  // too small for any the animal stands still.
  'clearing.roamOnLand': {
    ask: (boxes, r, dir, phase = 0) => roamOnLand({ start: 0, r, phase, speed: 1, dir, far: 60 }, { lat: 51.5, lng: -0.1 }, stubMap(boxes, 'land')),
    rows: [
      ...[45, 33, 24, 15, 7].map((metres) => [[['water', byMetres(51.5, -0.1, [0, metres])[0] - 1, byMetres(51.5, -0.1, [0, metres])[1], 53, 1]], 46, 1]),
      ...[27, 14, 8].map((metres) => [[['closed', byMetres(51.5, -0.1, [metres, 0])[0], -1, 53, 1]], 46, -1]),
      [[['unknown', 51, -1, 53, 1]], 46, 1], [[['closed', ...byMetres(51.5, -0.1, [26, 30]), ...byMetres(51.5, -0.1, [30, 35])]], 46, 1],
      ...[20, 6].map((metres) => [[['land', ...byMetres(51.5, -0.1, [-metres, -metres]), ...byMetres(51.5, -0.1, [metres, metres])], ['water', 51, -1, 53, 1]], 46, 1]),
      [[['water', 51, byMetres(51.5, -0.1, [0, 1])[1], 53, 1]], 46, 1], [[['water', 51, -1, 53, byMetres(51.5, -0.1, [0, -1])[1]]], 46, 1, 1], // a bank, a metre away: east, west…
      [[['water', 51, byMetres(51.5, -0.1, [0, 3])[1], 53, 1], ['water', byMetres(51.5, -0.1, [3, 0])[0], -1, 53, 1]], 46, 1], // …and a corner of land
      ...[1, -1].map((dir) => [[['water', ...byMetres(51.5, -0.1, [25, 6]), ...byMetres(51.5, -0.1, [40, 14])]], 20, dir]), // a pond beside its loop: on its way in to one side
    ],
  },
  'clearing.canClear': { ask: (visited, cleared, spawns) => canClear({ visited, cleared, spawns }), rows: [[true, false, [true, true]], [true, false, [true, false]], [false, false, [true]], [true, true, [true]], [true, false, []]] },
  // None once it's cleared or when nothing lives there, and never more than CLEAR.DOTS.
  'clearing.dotsOf': {
    ask: (visited, cleared, spawns) => dotsOf({ visited, cleared, spawns }, CONFIG.CLEAR),
    rows: [[true, false, [true, false]], [false, false, [false]], [true, true, [true]], [true, false, []], [true, false, Array(8).fill(false)], [false, false, Array(9).fill(true)]],
  },
  'clearing.roamerAt': {
    ask: (r, phase, speed, dir, seconds, far = 0, east = 0, north = 0) => roamerAt({ start: T0, r, phase, speed, dir, far, east, north }, { lat: 51.5, lng: -0.1 }, T0 + seconds * 1000),
    // On its loop, walking in (at the start, on its way, nearly there, there), a mushroom that is just there, one with no room to walk, and a
    // loop beside the middle.
    rows: [[30, 0, 0.5, 1, 0], [30, 0, 0.5, -1, 0], [30, 1, 0.8, 1, 60], [30, 1, 0.8, -1, 60], [18, 3, 1.1, -1, 600], ...[0, 10, 24, 25].map((t) => [30, 1, 0.8, 1, t, 60]), [20, 2, 0, 1, 90], [0, 2, 0, 1, 90], [10, 1, 0.8, 1, 30, 0, 11, -4]],
  },
  'skins.lookName': { ask: (look) => lookName(look, CONFIG.SKINS), rows: [['classic'], ['ember'], ['shiny']] },
  'skins.lookOdds': { ask: (look) => lookOdds(look, CONFIG.SKINS), rows: [...CONFIG.SKINS.LIST.map((s) => [s.id]), ['shiny']] },
  'skins.lookTint': { ask: (tint, look) => lookTint(tint, look, CONFIG.SKINS), rows: ['#000000', '#ffffff', '#010203', '#7f8081'].flatMap((tint) => ['classic', 'golden', 'dusky', 'ember', 'frost', 'shiny', 'unknown'].map((look) => [tint, look])) },
  'skins.coatOf': { ask: (id) => coatOf(ENTRY(id)), rows: [['european-robin'], ['red-fox'], ['grey-wolf'], ['english-oak']] },
  'skins.isShiny': { ask: (player, many) => Array.from({ length: many }, (_, i) => `1_${i}:5`).filter((id) => isShiny(player, id, CONFIG.SKINS)), rows: [[3141592653, 2000], [1, 2000]] },
  'shyness.shyestAt': { ask: (level) => shyestAt(level, CONFIG.SHYNESS), rows: [1, 2, 3, 4, 5, 6, 7, 40].map((level) => [level]) },
  // The same ten encounters in a park, a field and a forest, for a new player and for one who meets them all.
  'shyness.shynessOf': {
    ask: (biome, level) => [...Array(10).keys()].map((i) => shynessOf(SEED, `163898_-314:${998139 + i}`, { biome, level }, CONFIG.SHYNESS)),
    rows: ['park', 'farmland', 'forest'].flatMap((biome) => [[biome, 1], [biome, 9]]),
  },
  'size.sizeOf': { ask: (id) => sizeOf(SEED, id), rows: [['163898_-314:998139'], ['163898_-315:998139'], ['0_0:0'], ['-5_7:1234'], [`roam:osm:node/1:${T0}:0`]] },
  'size.measure': { ask: (id, size, build) => measure(SPECIES_INFO[id], { size, build }, CONFIG.SIZES), rows: ['european-robin', 'english-oak'].flatMap((id) => [[0, 0], [1, 1], [0.5, 0], [0.123, 0.9]].map((is) => [id, ...is])) },
  'size.lengthRange': { ask: (...cm) => lengthRange(cm), rows: [[12.5, 14], [0.5, 0.8], [30, 2000], [125, 165]] },
  'size.weightRange': { ask: (...g) => weightRange(g), rows: [[3.5, 8.5], [750, 1500], [100000, 230000]] },
  'size.sizeClass': { ask: (size) => sizeClass(size, CONFIG.SIZES).id, rows: [[0], [0.17], [0.1701], [0.32], [0.3201], [0.68], [0.6801], [0.83], [0.8301], [1]] },
  'size.lengthText': { ask: lengthText, rows: [[0.05], [1.99], [2], [19.94], [19.99], [20], [20.6], [99.4], [99.9], [100], [100.6], [999.9], [1000], [2549]] },
  'size.weightText': { ask: weightText, rows: [[0.04], [12.347], [99.94], [100], [999.6], [1000], [9999], [10000], [99999], [100000], [372500]] },
  'groups.groupNoun': { ask: (group) => [groupNoun(CONFIG.GROUPS, { group }), groupGuess(CONFIG.GROUPS, { group })], rows: Object.keys(CONFIG.GROUPS).map((group) => [group]) },
  'groups.homeOf': { ask: (id) => homeOf(CONFIG.GROUPS, ENTRY(id)), rows: [['red-fox'], ['mallard'], ['laying-hen'], ['english-oak']] },
  'groups.foodLabel': { ask: (id) => foodLabel(CONFIG.GROUPS, ENTRY(id)), rows: [['red-fox'], ['laying-hen'], ['common-daisy'], ['english-oak'], ['fly-agaric']] },
};
