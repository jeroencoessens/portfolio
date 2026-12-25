// Golden stories: the classes that remember something, told step by step (tools/golden/stories.json): what each step gave,
// which events it set off, how often it saved, and what the save looked like in the end.
//
// A port plays the steps from the file. So a step or a story added here is checked there without any work, as long as the port
// knows the class, its methods and its events by name (one line each); a name it doesn't know makes its test fail.
//
//   here         [method or property, …what it's given], or {do: […], times, every}: the same step again, `every` ms later each time
//   in the file  [name, given, gave, {events, saves, times, every}], the last part only when there's something in it
//
// A species is its id, a time is in ms, an event is [name, what it says] ('changed' says nothing).

import { CONFIG } from '../js/config.js';
import { BuddyMood, buddyInfo } from '../js/core/buddy.js';
import { Collection } from '../js/core/collection.js';
import { DistanceTracker } from '../js/core/distance.js';
import { GameState } from '../js/core/game-state.js';
import { isStill } from '../js/core/groups.js';
import { Inventory } from '../js/core/inventory.js';
import { Movement } from '../js/core/movement.js';
import { Passport } from '../js/core/passport.js';
import { PhotoSession } from '../js/core/photo-session.js';
import { PositionFilter } from '../js/core/position-filter.js';
import { Progress } from '../js/core/progress.js';
import { TapZoom } from '../js/core/tap-zoom.js';
import { ENTRY, T0, canonical, luck } from './golden-kit.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;
const COOLDOWN = CONFIG.GAME.VISIT_COOLDOWN_MS;

// --- the classes --------------------------------------------------------------------------------------
// new: how one is made (what the first step is given, and where it saves). The other functions are for methods that take
// something you can't write down (a species, a date, a roll of film); every other step calls the method, or reads the property.

const film = (id) => CONFIG.ITEMS[id].film;
const dated = (...names) => Object.fromEntries(names.map((name) => [name, (it, ...given) => it[name](...given.slice(0, -1), new Date(given.at(-1)))]));
const whereItIs = ({ lat, lng, vN, vE, accuracyM, speedMps, courseDeg }) => ({ lat, lng, vN, vE, accuracyM, speedMps, courseDeg });

const CLASSES = {
  Progress: {
    new: (store) => new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: COOLDOWN, store }),
    events: ['reward', 'changed', 'total', 'level'],
  },
  Inventory: { new: (store) => new Inventory({ items: CONFIG.ITEMS, store }), events: ['changed'] },
  Collection: {
    new: (store) => new Collection({ store, skins: CONFIG.SKINS, rolls: CONFIG.ROLLS }),
    events: ['changed'],
    observe: (it, id, ...given) => it.observe(ENTRY(id), ...given),
    markReleased: (it, id, ...given) => it.markReleased(ENTRY(id), ...given),
    addRoll: (it, frames, place, now) => it.addRoll(frames.map((f) => ({ ...f, entry: ENTRY(f.entry) })), { id: place }, now),
  },
  Passport: { new: (store) => new Passport({ store }), events: ['changed'] },
  Movement: {
    new: (store, now, seedBiomes) => new Movement({ rules: CONFIG.MOVEMENT, store, seedBiomes, now: new Date(now) }),
    events: ['marker', 'weekly', 'heart', 'gift', 'recovered', 'badge', 'changed'],
    credit: (it, metres, band, biome, buddy, now) => it.credit(metres, { band, biome, buddy: buddyInfo(ENTRY(buddy)) }, new Date(now)),
    admit: (it, id, ...given) => it.admit(ENTRY(id), ...given),
    ...dated('setBuddy', 'todayM', 'weekM', 'weekReached', 'hasToday', 'takeToday', 'addFosterSlot', 'release', 'feed', 'flush', 'reset'),
    calendar: (it) => { const days = Object.keys(it.data.days).sort(); return [days.length, days[0], days.at(-1)]; },
  },
  DistanceTracker: { new: () => new DistanceTracker(CONFIG.MOVEMENT) },
  BuddyMood: { new: () => new BuddyMood(CONFIG.MOVEMENT.BUDDY), update: (it, now, speedMps, biome, buddy) => it.update(now, speedMps, biome, ENTRY(buddy)) },
  PositionFilter: {
    new: () => new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M }),
    update: (it, lat, lng, accuracy, timestamp, now) => [it.update({ lat, lng, accuracy: accuracy ?? undefined, timestamp }, now), whereItIs(it)],
    predict: (it, now) => it.predict(CONFIG.GEO.PREDICT_MAX_S, now),
    reset: (it) => { it.reset(); return whereItIs(it); },
  },
  TapZoom: { new: () => new TapZoom(CONFIG.CAMERA.TAP_ZOOM) },
  GameState: {
    new: () => new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M, kinds: CONFIG.POI_KINDS }),
    events: ['poi:enter', 'poi:exit'],
    setPlayer: (it, lat, lng) => it.setPlayer({ lat, lng }),
    nearest: (it) => it.nearest?.id,
    nearIds: (it) => [...it.nearIds],
    distances: (it) => [...it.distances],
  },
  PhotoSession: {
    new: (store, id, calm, numbers) =>
      new PhotoSession({ ...ENTRY(id), plant: isStill(CONFIG.GROUPS, ENTRY(id)), calm, rules: CONFIG.SNAP, rand: luck(numbers) }),
    focusWindow: (it, id) => it.focusWindow(film(id)),
    snap: (it, id, light) => it.snap(it.aim(), { film: film(id), light }),
    startles: (it, tier, id) => it.startles(tier, film(id)),
  },
};

// --- the stories --------------------------------------------------------------------------------------

const PARK = { id: 'osm:way/1', kind: 'green' };
const LAKE = { id: 'osm:way/2', kind: 'water' };
const FOREST = { id: 'osm:way/3', kind: 'forest' };
const ZOO = { id: 'osm:way/4', kind: 'captivity' };
const TRUCK = { id: 'scene:11473_-22:164000', kind: 'truck' };
const FOX = { id: '11473_-22:3200', kind: 'wildlife' }; // not a place: nothing to claim there
const THEN = { biome: 'park', season: 'winter', daylight: 'day' };
const WORLD = { realm: 'palearctic', season: 'winter', daylight: 'day', weather: null, tempC: 3.5, zone: 'temperate' };
const CAMDEN = { id: 'suburb:Camden', name: 'Camden', kind: 'suburb', city: 'London' };
const VIC = { id: 'town:Vic', name: 'Vic', kind: 'town' };
const KEW = { id: 'osm:way/7', name: 'Kew Gardens', kind: 'green', lat: 51.4787, lng: -0.2956 };
const VIC_PARK = { id: 'osm:way/8', name: 'Vic park', kind: 'green', lat: 41.93, lng: 2.2545 };

/** So many metres north of 51.5, -0.1. */
const north = (metres) => 51.5 + metres / 111195;
const poi = (id, metres, kind = 'green') => ({ id, lat: north(metres), lng: -0.1, kind });
const patient = (uid, slot, doneM, needM = 2000) => ({ uid, speciesId: 'european-robin', needM, doneM, source: 'liberated', at: T0, slot });
const frame = (entry, look, finish, n) => ({ entry, look, finish, biome: 'forest', daylight: 'day', size: 0.5, build: 0.25, seed: n });

const STORIES = [
  {
    title: 'What you can do at a place, and when again',
    of: 'Progress',
    steps: [
      ...['stateOf', 'canAct', 'visit', 'act', 'visitedFraction', 'cooldownLeft'].map((ask) => [ask, FOX, T0]),
      ['canAct', PARK, T0], ['canAct', ZOO, T0], ['visit', ZOO, T0], ['act', PARK, T0], ['visitedFraction', PARK, T0], ['cooldownLeft', PARK, T0], ['visitedAt', PARK.id],
      ['visit', PARK, T0], ['visit', PARK, T0 + 1], ['visitedAt', PARK.id],
      ...[COOLDOWN - 1, COOLDOWN, COOLDOWN + 5].flatMap((later) => [...['canAct', 'cooldownLeft', 'visitedFraction'].map((ask) => [ask, PARK, T0 + later]), ['coolingDownCount', T0 + later]]),
      ['act', ZOO, T0], ['act', ZOO, T0 + 1], ['canAct', ZOO, T0 + 1], ['isSpent', ZOO, T0 + 1], ['isSpent', PARK, T0 + 1], ['visitedFraction', ZOO, T0 + 1],
      ['total'], ['level'], ['stats'], ['actedCount'],
    ],
  },
  {
    title: 'Levels: one event for each one crossed',
    of: 'Progress',
    steps: [['grant', null, 199, 'rescued', T0], ['grant', null, 1, 'cleared', T0], ['grant', PARK, 1800, 'observed', T0], ['grant', null, 0, 'released', T0], ['level'], ['stats']],
  },
  {
    title: 'What the save of the places forgets',
    of: 'Progress',
    steps: [
      ['visit', PARK, T0], ['visit', LAKE, T0 + 4 * COOLDOWN], ['visitedAt', PARK.id], ['visit', FOREST, T0 + 4 * COOLDOWN + 1], ['visitedAt', PARK.id],
      ['markCleared', PARK.id, THEN, T0 + DAY], ['markCleared', LAKE.id, null, T0 + DAY + 1], ['act', TRUCK, T0 + DAY], ['act', ZOO, T0 + DAY],
      ['clears'], ['recentClearCount', T0 + 2 * DAY - 1], ['recentClearCount', T0 + 2 * DAY], ['recentClearCount', T0 + 2 * DAY + 1],
      ['grant', null, 0, 'rescued', T0 + 2 * DAY], ['clearOf', PARK.id], ['isSpent', TRUCK, T0 + 2 * DAY],
      ['grant', null, 0, 'rescued', T0 + 2 * DAY + 1], ['clearOf', PARK.id], ['clearOf', LAKE.id], ['isSpent', TRUCK, T0 + 2 * DAY + 1], ['isSpent', ZOO, T0 + 2 * DAY + 1], ['actedCount'],
      ['reset', T0 + 3 * DAY], ['total'], ['stats'],
    ],
  },
  {
    title: 'Where flowers opened',
    of: 'Progress',
    steps: [
      ['blooms'], ['markBloom', { lat: 51.5, lng: -0.1 }, THEN, T0], ['markBloom', { lat: 51.6, lng: -0.1 }, THEN, T0 + 1], ['blooms'], ['stats'],
      ['grant', null, 0, 'rescued', T0 + DAY], ['blooms'], ['grant', null, 0, 'rescued', T0 + DAY + 1], ['blooms'], ['reset', T0 + DAY + 2], ['blooms'], ['stats'],
    ],
  },
  {
    title: 'Places from an older save',
    of: 'Progress',
    save: { points: 650, visits: { [PARK.id]: T0 }, done: { a: 1, b: 2, c: 3 }, cleared: { [LAKE.id]: T0 }, stats: { visited: 4, acted: 1 } },
    steps: [['total'], ['level'], ['stats'], ['actedCount'], ['visitedAt', PARK.id], ['clears'], ['clearOf', PARK.id], ['act', ZOO, T0]],
  },
  {
    title: 'The bag',
    of: 'Inventory',
    save: { counts: { film: 58, meal: 0, pollen: 5, compass: 1 } },
    steps: [
      ...['film', 'meal', 'roll', 'film800', 'compass'].map((id) => ['count', id]), ['filmTotal'], ['films'], ['room', 'film'], ['room', 'compass'],
      ['add', { film: 5, meal: 0, roll: -1, compass: 3 }], ['add', { film: 1 }], ['add', { film800: 2, meal: 40 }], ['filmTotal'],
      ['use', 'film3200'], ['use', 'film'], ['use', 'film', 60], ['use', 'film', 59], ['use', 'pollen', 5], ['reset'],
    ],
  },
  {
    title: 'One species, photographed again and again',
    of: 'Collection',
    steps: [
      ['observe', 'red-fox', { instance: '1_1:1', biome: 'park', skin: 'golden', size: 0.4, build: 0.5 }, WORLD, { tier: 'clear', bonuses: [], film: 'film', lat: 51.53134999, lng: -0.16005 }, T0],
      ['observe', 'red-fox', { instance: '1_1:1', biome: 'park', skin: 'golden', size: 0.4, build: 0.5 }, WORLD, { tier: 'perfect', bonuses: [] }, T0 + 1], // the same one
      ['observe', 'red-fox', { instance: '1_2:1', biome: 'forest', skin: 'golden', size: 0.2, build: 0.5 }, WORLD, { tier: 'sharp', bonuses: [], buddy: 'mallard' }, T0 + 2],
      ['observe', 'red-fox', { instance: '1_3:1', biome: 'park', skin: 'golden', size: 0.9, build: 0.5 }, WORLD, { tier: 'clear', bonuses: ['light'] }, T0 + 3], // as good: the first one stays
      ['observe', 'red-fox', { instance: '1_4:1', biome: 'park', skin: 'golden' }, WORLD, { tier: 'perfect', bonuses: [] }, T0 + 4],
      ['observe', 'red-fox', { instance: '1_5:1', biome: 'park', skin: 'golden' }, WORLD, { tier: 'sharp', bonuses: ['moment', 'closeup', 'light'] }, T0 + 5], // better, and it was perfect once
      ['observe', 'red-fox', { instance: '1_6:1', biome: 'park', skin: 'golden', shiny: true }, WORLD, { tier: 'sharp', bonuses: ['moment', 'closeup', 'light'] }, T0 + 6],
      ['cover', 'red-fox'], ['looksOf', 'red-fox'], ['picturesOf', 'red-fox', 'golden'], ['totals'], ['firstAt', 'red-fox'],
      ['setArea', 'red-fox', 'golden', T0 + 4, CAMDEN, T0 + 8], ['setArea', 'red-fox', 'golden', T0 + 5, null, T0 + 8], ['setArea', 'mallard', 'golden', T0 + 5, VIC, T0 + 8],
      ['setArea', 'red-fox', 'golden', T0 + 5, CAMDEN, T0 + 8], ['setArea', 'red-fox', 'golden', T0 + 5, VIC, T0 + 9], ['setArea', 'red-fox', 'shiny', T0 + 6, VIC, T0 + 9],
      ['tagWithBuddy', 'red-fox', T0 + 10], ['tagWithBuddy', 'red-fox', T0 + 11], ['tagWithBuddy', 'mallard', T0 + 11],
      ['collectedAtCellSince', '1_1', T0], ['collectedAtCellSince', '1_1', T0 + 1], ['collectedAtCellSince', '1', T0], ['isCollected', '1_1:1'], ['isCollected', '1_1:2'],
    ],
  },
  {
    title: 'A collection from when it still counted kilometres',
    of: 'Collection',
    save: { species: {}, looks: {}, instances: {}, walked: { forest: 1500.5, park: 20 } },
    steps: [['legacyWalked'], ['reset', T0], ['totals']],
  },
  {
    title: 'What the save of the collection forgets',
    of: 'Collection',
    steps: [
      ...[0, 2 * DAY, 2 * DAY + 1].flatMap((later, i) => [
        ['observe', 'mallard', { instance: `2_${i}:1`, biome: 'water' }, WORLD, { tier: 'clear', bonuses: [] }, T0 + later],
        ['isCollected', '2_0:1'],
      ]),
      ['record', 'mallard'], ['reset', T0 + 3 * DAY], ['totals'],
    ],
  },
  {
    title: 'Cared for, seen, and met at last',
    of: 'Collection',
    save: { species: {}, rolls: 2 },
    steps: [
      ['knows', 'laying-hen'], ['markReleased', 'laying-hen', 'farmland', WORLD, T0], ['markReleased', 'laying-hen', 'farmland', WORLD, T0 + 1], ['has', 'laying-hen'], ['cover', 'laying-hen'],
      ['addRoll', [frame('toco-toucan', 'classic', 1, 1), frame('toco-toucan', 'dusky', 2, 2), frame('laying-hen', 'classic', 0, 3)], 'neotropic', T0 + 2],
      ['has', 'toco-toucan'], ['knows', 'toco-toucan'], ['knownIds'], ['cover', 'toco-toucan'], ['foundOf', 'mallard'], ['totals'],
      ['addRoll', [frame('toco-toucan', 'classic', 1, 4), frame('toco-toucan', 'dusky', 3, 5), frame('toco-toucan', 'shiny', 4, 6)], 'night', T0 + 3],
      ['cover', 'toco-toucan'], ['firstAt', 'toco-toucan'], ['firstAt', 'laying-hen'], ['firstAt', 'mallard'], ['looksKnown'],
      ['observe', 'toco-toucan', { instance: '3_1:1', biome: 'forest', skin: 'classic', size: 0.5, build: 0.5 }, WORLD, { tier: 'clear', bonuses: [] }, T0 + 4], // your own photo comes first
      ['cover', 'toco-toucan'], ['picturesOf', 'toco-toucan', 'classic'], ['firstAt', 'toco-toucan'], ['totals'],
      ['addRoll', [frame('toco-toucan', 'classic', 2, 7), frame('toco-toucan', 'classic', 2, 8)], 'neotropic', T0 + 5],
    ],
  },
  {
    title: 'Stamps',
    of: 'Passport',
    steps: [
      ['hasPlace', KEW.id], ['setArea', KEW.id, CAMDEN, T0], ['stampPlace', KEW, T0], ['setArea', KEW.id, null, T0], ['unnamed'], ['stampPlace', VIC_PARK, T0 + 1], ['stampPlace', KEW, T0 + 1], ['unnamed'],
      ['setArea', KEW.id, CAMDEN, T0 + 1], ['setArea', KEW.id, CAMDEN, T0 + 2], ['unnamed'], ['stampPlace', KEW, T0 + 3], ['setArea', KEW.id, VIC, T0 + 4], ['hasPlace', KEW.id],
      ['document', 'red-fox', null, T0], ['document', 'red-fox', VIC, T0 - 5000], ['document', 'red-fox', VIC, T0 + 1], ['document', 'red-fox', { id: 'hamlet:Kew', name: 'Kew', kind: 'hamlet' }, T0 + 9],
      ['areasWith', 'red-fox'], ['areasWith', 'mallard'], ['placeCount'], ['areaCount'], ['reset'], ['areaCount'],
    ],
  },
  {
    title: 'Stamps from a save without areas',
    of: 'Passport',
    save: { places: { [KEW.id]: { name: 'Kew Gardens', kind: 'green', area: null, firstAt: 1, lastAt: 1, count: 1 } } },
    steps: [['placeCount'], ['areaCount'], ['unnamed'], ['stampPlace', KEW, T0], ['unnamed'], ['setArea', KEW.id, CAMDEN, T0 + 1]], // nobody knew where it was, until you came back
  },
  {
    title: 'A week of walking, with a fox',
    of: 'Movement',
    steps: [
      ['new', T0],
      ['buddyLevel'], ['buddyBond'], ['setBuddy', 'red-fox', T0], ['credit', 0, 'walk', 'park', 'red-fox', T0], ['credit', -5, 'walk', 'park', 'red-fox', T0], ['credit', 100, 'vehicle', 'park', 'red-fox', T0], ['dirty'],
      { do: ['credit', 1000, 'walk', 'urban', 'red-fox', T0 + MINUTE], times: 5, every: MINUTE }, ['dirty'], ['flush', T0 + 9 * MINUTE], ['dirty'], ['flush', T0 + 9 * MINUTE],
      ['credit', 1000, 'bike', null, 'red-fox', T0 + 10 * MINUTE], ['credit', 1000, 'run', 'forest', null, T0 + 10 * MINUTE], ['buddyBond'], ['buddyLevel'],
      ['todayM', T0], ['todayM', T0 + DAY], ['weekM', T0 + 6 * DAY], ['weekReached', T0 + 6 * DAY], ['weekM', T0 + 7 * DAY], ['weekReached', T0 + 7 * DAY],
      { do: ['credit', 1000, 'walk', 'forest', 'red-fox', T0 + 11 * MINUTE], times: 20, every: MINUTE }, // no more than 15 signposts a day
      ['credit', 1000, 'walk', 'forest', 'red-fox', T0 + DAY], ['buddyBond'], ['buddyLevel'],
      ['setBuddy', null, T0 + DAY], ['buddyLevel'], ['credit', 80000, 'walk', 'forest', null, T0 + DAY], ['credit', 1000, 'walk', 'forest', null, T0 + DAY], // each badge once
      ['credit', 10, 'walk', null, null, T0 + 7 * DAY], ['weekM', T0 + 7 * DAY], ['weekReached', T0 + 7 * DAY], ['calendar'], ['flush', T0 + 7 * DAY],
    ],
  },
  {
    title: 'Steps from before the game was opened', // health data of a native app
    of: 'Movement',
    steps: [
      ['new', T0 + DAY], ['credit', 5100, 'walk', 'park', null, T0 + DAY], ['weekReached', T0 + DAY],
      ['credit', 4000, 'walk', 'park', null, T0], ['weekM', T0 + DAY], // yesterday: this week too
      ['credit', 30000, 'walk', 'park', null, T0 - DAY], ['weekM', T0 + DAY], ['weekReached', T0 + DAY], // last week, and no more signposts than fit in a day
      ['todayM', T0 - DAY], ['todayM', T0], ['todayM', T0 + DAY], ['credit', 1000, 'walk', 'park', null, T0 + DAY], ['calendar'],
    ],
  },
  {
    title: 'Care: slots, waiting, and a foster slot that is used up',
    of: 'Movement',
    save: {
      totalM: 1200, biomes: {}, days: {}, week: { key: '2026-12-07', m: 0, claimed: [] }, markers: { nextAtM: 2000, day: '2026-12-07', count: 0 }, badges: [], buddyId: null, bonds: {},
      care: {
        slots: [{ id: 'home', permanent: true }, { id: 'home2', permanent: true }, { id: 'home3', permanent: true }, { id: 'foster1', permanent: false, uses: 2 }],
        patients: [patient('a', 'home', 1990), patient('b', 'home2', 0), patient('c', 'home3', 100, 5000), patient('d', 'foster1', 2000), patient('e', null, 0), patient('f', null, 0)],
        released: 4, nextSlot: 2, daily: { 'osm:way/9': '2026-12-06' },
      },
    },
    steps: [
      ['new', T0],
      ['readyCount'], ['waiting'], ['release', 'a', T0], ['release', 'e', T0], ['release', 'z', T0],
      ['release', 'd', T0], ['waiting'], ['credit', 9.5, 'walk', null, null, T0], ['readyCount'], ['credit', 9.5, 'walk', null, null, T0], ['credit', 9.5, 'walk', null, null, T0], ['readyCount'],
      ['release', 'a', T0], ['waiting'], ['inCare'], ['credit', 5000, 'walk', null, null, T0], ['readyCount'], ['release', 'e', T0], ['addFosterSlot', T0], // its last use: the slot is gone
      ...[1, 2, 3, 4, 5, 6].map((n) => ['admit', 'eurasian-otter', 'cleared', T0 + n]), ['waiting'],
      ['hasToday', 'osm:way/9', T0], ['takeToday', 'osm:way/9', T0], ['hasToday', 'osm:way/9', T0], ['hasToday', 'osm:way/9', T0 + DAY], ['takeToday', 'osm:way/8', T0 + DAY],
      ['hasToday', 'osm:way/9', T0],
    ],
  },
  {
    title: 'Meals: half a kilometre each, and only for who is in care',
    of: 'Movement',
    save: {
      totalM: 0, biomes: {}, days: {}, week: { key: '2026-12-07', m: 0, claimed: [] }, markers: { nextAtM: 1000, day: '2026-12-07', count: 0 }, badges: [], buddyId: null, bonds: {},
      care: { slots: [{ id: 'home', permanent: true }, { id: 'home2', permanent: true }, { id: 'home3', permanent: true }], patients: [patient('a', 'home', 1400), patient('b', 'home2', 0), patient('c', 'home3', 1500), patient('d', null, 0)], released: 0, nextSlot: 1, daily: {} },
    },
    steps: [['new', T0], ['feed', 'a', T0], ['readyCount'], ['feed', 'a', T0], ['feed', 'a', T0], ['feed', 'c', T0], ['readyCount'], ['feed', 'd', T0], ['feed', 'z', T0], ['release', 'a', T0], ['feed', 'd', T0], ['inCare']],
  },
  {
    title: 'A save from when there was one place to recover',
    of: 'Movement',
    save: {
      totalM: 0, biomes: {}, days: {}, week: { key: '2026-12-07', m: 0, claimed: [] }, markers: { nextAtM: 1000, day: '2026-12-07', count: 0 }, badges: [], buddyId: null, bonds: {},
      care: { slots: [{ id: 'home', permanent: true }, { id: 'foster1', permanent: false, uses: 1 }], patients: ['a', 'b', 'c', 'd', 'e'].map((uid, i) => patient(uid, ['home', 'foster1'][i] ?? null, 0)), released: 0, nextSlot: 2, daily: {} },
    },
    steps: [['new', T0], ['waiting'], ['addFosterSlot', T0], ['waiting'], ['inCare']],
  },
  {
    title: 'Kilometres from before walking had its own save',
    of: 'Movement',
    steps: [['new', T0, { forest: 1500, park: 700.5 }], ['credit', 800, 'walk', 'park', null, T0], ['calendar'], ['reset', T0 + DAY]],
  },
  {
    title: 'A calendar of about a year',
    of: 'Movement',
    steps: [['new', T0], { do: ['credit', 20, 'walk', null, null, T0], times: 401, every: DAY }, ['calendar'], ['flush', T0 + 400 * DAY], ['calendar'], ['reset', T0]],
  },
  {
    title: 'Which steps count',
    of: 'DistanceTracker',
    steps: [
      ['fastHint', 0], ['update', north(0), -0.1, 0, 0], ['update', north(4.99), -0.1, 1, 4 * SECOND], ['update', north(5.01), -0.1, 1, 5 * SECOND],
      ['update', north(65), -0.1, 1, 25 * SECOND], ['update', north(125.1), -0.1, 1, 45 * SECOND], ['update', north(135.1), -0.1, 1, 85.5 * SECOND], ['update', north(145.1), -0.1, 1, 125 * SECOND],
      ['update', north(152), -0.1, 1, 125 * SECOND], // no time between them
      ['update', north(152), -0.1, 3, 130 * SECOND], ['fastHint', 150 * SECOND], ['fastHint', 150.001 * SECOND], ['update', north(152), -0.1, 7, 160 * SECOND], ['fastHint', 170 * SECOND], ['fastHint', 181 * SECOND],
      ['update', north(152), -0.1, 7.5, 185 * SECOND], ['fastHint', 186 * SECOND], ['update', north(152), -0.1, 1, 190 * SECOND], ['fastHint', 300 * SECOND],
    ],
  },
  {
    title: 'The first step counts too',
    of: 'DistanceTracker',
    steps: [['update', north(0), -0.1, 1, 3600 * SECOND], ['update', north(6), -0.1, 1, 3604 * SECOND], ['update', north(12), -0.1, 1, 3606 * SECOND]],
  },
  {
    title: 'Zooming with one finger',
    of: 'TapZoom',
    steps: [
      ['down', 100, 200, 0], ['move', 300], ['up', 50], // the first touch is an ordinary one
      ['tapped', 100, 200, 50], ['down', 110, 205, 350], ['move', 208], ['move', 209], ['move', 273], ['move', 241], ['up', 900], // slides: closer, then a bit back
      ['tapped', 100, 200, 1000], ['down', 100, 200, 1300], ['up', 1600], // a double tap: one step closer
      ['tapped', 100, 200, 2000], ['down', 100, 200, 2100], ['up', 2401], // it only rested there
      ['tapped', 100, 200, 3000], ['down', 100, 200, 3301], ['tapped', 100, 200, 3400], ['down', 140, 200, 3500], ['cancel'], ['move', 500], ['up', 3600], // too late; just near enough, but a second finger came
      ['tapped', 100, 200, 4000], ['down', 129, 229, 4100], ['down', 100, 200, 4200], // too far away, and that forgets the first
      ['tapped', 100, 200, 5000], ['down', 100, 200, 5100], ['move', 72], ['up', 5150], ['down', 100, 72, 5200], // up: further away. A slide isn't a first tap
    ],
  },
  {
    title: 'How the fox feels',
    of: 'BuddyMood',
    steps: [
      ['update', 1000, 0, 'urban', 'red-fox'], ['update', 121000, 0, 'urban', 'red-fox'], ['update', 121001, 0, 'urban', 'red-fox'], ['update', 122000, 0.4, 'urban', 'red-fox'], ['update', 123000, 0.41, 'urban', 'red-fox'],
      ['update', 124000, 0, 'forest', 'red-fox'], ['update', 125000, 0, 'urban', null], ['update', 126000, 0, null, 'red-fox'],
    ],
  },
  {
    title: 'A walk in fixes: rejected ones, a gap, and one from the past',
    of: 'PositionFilter',
    steps: [
      ['hasEstimate'], ['predict', 0], ['update', 51.5, -0.1, 10, 0, 100], ['predict', 5000],
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => ['update', north(1.4 * s), -0.1 + 0.00001 * s, 6 + (s % 3) * 4, s * SECOND, s * SECOND + 100]),
      ['predict', 12100], ['predict', 12600], ['predict', 14100], ['predict', 99000], ['predict', 0],
      ['update', 51.6, -0.1, 121, 13 * SECOND, 13100], ['update', north(18), -0.0999, 120, 13 * SECOND, 13100], ['update', north(19), -0.0999, null, 14 * SECOND, 14100], ['update', north(20), -0.0999, 0.2, 15 * SECOND, 15100],
      ['update', north(21), -0.0999, 5, 15 * SECOND, 15200], ['update', north(22), -0.0999, 5, 14 * SECOND, 15300],
      ['update', north(60), -0.0999, 5, 45 * SECOND, 45100], ['update', north(300), -0.0999, 5, 75.001 * SECOND, 75100], ['predict', 76000], ['reset'], ['hasEstimate'],
    ],
  },
  {
    title: 'A bad start: poor fixes are better than none',
    of: 'PositionFilter',
    steps: [['update', 51.5, -0.1, 300, 0, 0], ['update', north(50), -0.1, 200, SECOND, SECOND], ['update', north(20), -0.1, 20, 2 * SECOND, 2 * SECOND], ['update', north(90), -0.1, 200, 3 * SECOND, 3 * SECOND]],
  },
  {
    title: 'Fixes when they come: twice a second, or every few seconds',
    of: 'PositionFilter',
    steps: [0, 0.5, 1, 3, 3.5, 6, 10, 10.5, 11, 14, 15, 17, 18.5, 22].map((s) => ['update', north(1.3 * s), -0.1 + 0.00002 * s, 4, s * SECOND, s * SECOND]),
  },
  {
    title: 'In reach, and out of it again',
    of: 'GameState',
    steps: [
      ['setPois', [poi('a', 99.9), poi('b', 100.1), poi('c', 249, 'farm'), poi('d', -30, 'fountain')]], ['nearIds'], ['nearest'], ['nearestDistanceM'], ['setPlayer', 51.5, -0.1], ['nearIds'], ['nearest'], ['nearestDistanceM'],
      ['setPlayer', north(-4), -0.1], ['setPlayer', north(-4.2), -0.1], ['setPlayer', 51.5, -0.1], ['isNear', 'a'], ['isNear', 'b'], ['reachOf', poi('a', 0)], ['reachOf', poi('c', 0, 'farm')],
      ['setPois', [poi('b', 100.1), poi('c', 249, 'farm'), poi('e', 60)]], ['nearIds'], ['distances'], ['nearest'],
      ['setProximityRadius', 50], ['setProximityRadius', 0], ['reachOf', poi('a', 0)], ['setPois', []], ['nearest'], ['nearestDistanceM'],
    ],
  },
  {
    title: 'A fox: zoom, nerves, a miss and a moment',
    of: 'PhotoSession',
    steps: [ // steps of an eighth of a second and more, so their sums are exact
      ['new', 'red-fox', 1, [0.5]],
      ['ready'], ['aim'], ['zoomBy', 0.3], ['zoomBy', 0.05], ['zoomBy', 0.05], ['zoomBy', 9], ['zoom'], ['zoomBy', -9], ['zoom'], ['zoomBy', 0.5], ['zoomBy', 0.5], ['closeup'],
      ['orbitBy', 10], ['orbitBy', -10], ['update', 0], ['moving'], ['update', 0.125], ['orbitSpeed'], ['moving'], ['nervous'], ['update', 0.125], ['moving'], ['nervous'], ['ease'],
      ['snap', 'film', false], ['misses'], ['nervous'], ['ease'], ['ready'], { do: ['update', 0.125], times: 3 }, ['ready'], ['update', 0.125], ['ready'],
      ['zoomBy', -1], { do: ['update', 0.125], times: 13 }, ['moment'], ['update', 0.125], ['moment'], { do: ['update', 0.125], times: 9 }, ['moment'], ['update', 0.125], ['moment'], ['aim'], ['update', 0.125], ['aim'], ['nextMoment'],
      ['zoomBy', 1], ['edgy'], ...[1, 2, 3, 4, 5].flatMap(() => [['orbitBy', 90], ['update', 0.25]]), ['nervous'], ['edgy'], ['restless'],
      { do: ['update', 0.25], times: 16 }, ['nervous'], ['restless'], ['moment'], ['nextMoment'], // too nervous for the moment that was due
      ['focusWindow', 'film'], ['focusWindow', 'film3200'], ['zoomBy', -1], { do: ['update', 0.25], times: 30 }, ['nervous'], ['ease'], // calm again, but you did worry it
      ['startles', 'clear', 'film'], ['ready'],
    ],
  },
  {
    title: 'The same fox, with a calming buddy and without',
    of: 'PhotoSession',
    steps: [['new', 'red-fox', 0.8, [0.13]], ['startles', 'clear', 'film'], ['new', 'red-fox', 1, [0.13]], ['startles', 'clear', 'film']],
  },
  {
    title: 'A robin, and a deer: how close is too close',
    of: 'PhotoSession',
    steps: ['european-robin', 'roe-deer'].flatMap((id) => [
      ['new', id, 1, [0.99]], ['zoomBy', 0.35], { do: ['update', 0.25], times: 8 }, ['nervous'], ['ease'], { do: ['update', 0.25], times: 12 }, ['nervous'], ['ease'],
      ['zoomBy', -0.5], { do: ['update', 0.25], times: 8 }, ['ring'], ['snap', 'film3200', false],
    ]),
  },
  {
    title: 'A fox that startles',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', 0.8, [0]],
      ['ease'], ['startles', 'perfect', 'film3200'], ['ease'], ['ready'], { do: ['update', 0.25], times: 12 }, ['moment'], ['settle'], ['nervous'], ['ready'], ['update', 0.25], ['moment'],
      ...[1, 2, 3, 4, 5, 6].flatMap(() => [{ do: ['update', 0.03125], times: 4 }, ['ring'], ['snap', 'film', true]]),
    ],
  },
  {
    title: 'An oak: nothing to be nervous about',
    of: 'PhotoSession',
    steps: [
      ['new', 'english-oak', 1, [0]],
      ['ring'], ['distance'], ['snap', 'film', true], ['zoomBy', 1], ['closeup'], ['orbitBy', 200], { do: ['update', 0.1], times: 30 }, ['nervous'], ['ease'], ['moment'], ['startles', 'clear', 'film'], ['snap', 'film', false], ['misses'],
      { do: ['update', 0.1], times: 10 }, ['ring'], ['snap', 'film', true],
    ],
  },
];

// --- telling them ------------------------------------------------------------------------------------

/** What an event says, in what can be written down: a place by its id, a patient by its uid. */
const said = ({ poi: place, patient: who, ...rest }) => ({ ...rest, ...(place !== undefined && { poi: place?.id ?? null }), ...(who && { patient: who.uid }) });

function tell({ title, of, save = null, steps }) {
  const kind = CLASSES[of];
  let saved = null;
  let saves = 0;
  let events = [];
  const store = { load: () => structuredCopy(save), save: (data) => { saves++; saved = structuredCopy(data); } };
  let it;
  const take = ([name, ...given]) => {
    if (name === 'new') {
      it = kind.new(store, ...given);
      for (const type of kind.events || []) it.on(type, (e) => events.push(type === 'changed' ? [type] : [type, said(e)]));
      return null;
    }
    if (kind[name]) return kind[name](it, ...given);
    return typeof it[name] === 'function' ? it[name](...given) : it[name];
  };
  const rows = (steps[0][0] === 'new' ? steps : [['new'], ...steps]).map((step) => {
    const { do: [name, ...given], times = 1, every } = canonical(Array.isArray(step) ? { do: step } : step);
    events = [];
    saves = 0;
    let gave;
    for (let i = 0; i < times; i++) gave = take([name, ...(every ? [...given.slice(0, -1), given.at(-1) + i * every] : given)]);
    const more = { ...(events.length && { events }), ...(saves && { saves }), ...(times > 1 && { times }), ...(every && { every }) };
    return structuredCopy([name, given, gave ?? null, ...(Object.keys(more).length ? [more] : [])]); // as it is now: the next step may change it
  });
  return [title, { of, save, steps: rows, saved }];
}

const structuredCopy = (v) => v && canonical(v);

/** Every story by its title, with what happened. */
export const stories = () => Object.fromEntries(STORIES.map(tell));
