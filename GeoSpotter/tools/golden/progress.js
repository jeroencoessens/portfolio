// Golden rows and stories: levels, what you carry, what you did at a place, and old saves (js/core/progress/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { Inventory, rollDrops, usableAt } from '../../js/core/progress/inventory.js';
import { oneUseEach, renameOldIds, tidyUp } from '../../js/core/progress/old-saves.js';
import { levelFor, levelGift, levelProgress, Progress } from '../../js/core/progress/progress.js';
import { DAY, luck, T0 } from './kit.js';

// Old saves: ids by source and areas by name, the sticker book, berries and seeds, places for animals in care.
const zoo = (area, first, last, count) => ({ name: 'Zoo', kind: 'captivity', area, firstAt: T0 + first, lastAt: T0 + last, count });

const quarter = (name, first, last, places, species) => ({ name, kind: 'quarter', city: 'London', firstAt: T0 + first, lastAt: T0 + last, places, species });
const met = (count, first, last, more) => ({ count, firstAt: T0 + first, lastAt: T0 + last, firstBiome: 'park', firstSeason: 'winter', firstRealm: 'palearctic', ...more });
const on = (film) => ({ count: 1, firstAt: T0, photo: { at: T0, tier: 'clear', film } });
const OLD = {
  progress: {
    points: 120,
    visits: { 'tile:1023752262': T0 + 1, 'osm:way/102375226': T0 + 5, 'tile:77': T0 + 2, 'wiki:en/1': T0 + 3 }, // 77: not an OSM id
    done: { 'tile:51': T0 },
    cleared: { 'tile:1023752262': T0 + 6, 'osm:way/9': T0 },
    clearedAs: { 'tile:1023752262': { biome: 'park' } }, // the other one has none
    stats: { visited: 3 },
  },
  passport: {
    places: { 'tile:1023752262': zoo('quarter:Camden Town:51.541,-0.143', 10, 20, 2), 'osm:way/102375226': zoo(null, 5, 15, 1) },
    areas: {
      'quarter:Camden Town:51.541,-0.143': quarter('Camden Town', 10, 20, ['tile:1023752262'], ['red-fox']),
      'quarter:Кэмден: Таун:51.541,-0.143': quarter('Кэмден', 5, 15, ['osm:way/102375226', 'osm:node/5'], ['red-fox', 'european-robin']),
    },
  },
  stickers: {
    species: {
      'red-fox': met(7, 0, 60, { best: { tier: 'perfect', bonuses: ['moment'], score: 4 }, withBuddy: true }),
      'european-robin': met(1, 5, 5, { best: { tier: 'clear', bonuses: [], score: 1 } }),
      'mallard': met(2, 6, 9), // without a photo and without skins
      'laying-hen': met(0, 7, 7, { released: 2 }),
      'eurasian-otter': met(1, 8, 8), // a shiny and its skin, in one meeting
    },
    instances: { '1_1:5': T0 },
    skins: { 'red-fox': ['dusky', 'classic', 'ember'], 'european-robin': ['golden'], 'eurasian-otter': ['frost'] },
    shiny: { 'red-fox': T0 + 30, 'eurasian-otter': T0 + 8 },
    walked: { forest: 1500, park: 700.5 }, // the walks were saved here too
  },
  bags: [
    { film: 12, finefilm: 3, profilm: 1, berry: 8, seed: 4, roll: 2, pollen: 1520 }, // 1,620 with the seeds: three rolls
    { film: 12, berry: 0, seed: 0, roll: 0, pollen: 499 }, { film: 15, pollen: 480, seed: 1 }, { pollen: 99000 }, {},
  ],
  films: { species: {}, looks: { 'red-fox': { classic: on('finefilm'), shiny: on('film') }, mallard: { dusky: on('profilm'), frost: on(undefined) } } },
  walks: {
    totalM: 1200, biomes: { park: 1200 }, buddyId: null,
    care: {
      slots: [{ id: 'home', permanent: true }, { id: 'foster1', permanent: false, uses: 1 }], nextSlot: 2, released: 3,
      patients: [{ uid: 'a', speciesId: 'red-fox', needM: 5000, doneM: 20, source: 'cleared', at: T0, slot: 'home' }, { uid: 'b', speciesId: 'mallard', needM: 2000, doneM: 0, source: 'liberated', at: T0, slot: null }],
    },
  },
  met: { species: { 'red-fox': met(1, 0, 0, { withBuddy: true }) }, looks: { 'red-fox': { classic: { count: 1, firstAt: T0, photo: { at: T0, tier: 'clear', realm: 'palearctic', biome: 'park' } }, dusky: { count: 2, firstAt: T0, photo: { at: T0 + 1, tier: 'perfect' } } } }, instances: {}, rolls: 2 },
};

const COOLDOWN = CONFIG.GAME.VISIT_COOLDOWN_MS;
const PARK = { id: 'osm:way/1', kind: 'green' };
const LAKE = { id: 'osm:way/2', kind: 'water' };
const FOREST = { id: 'osm:way/3', kind: 'forest' };
const ZOO = { id: 'osm:way/4', kind: 'captivity' };
const TRUCK = { id: 'scene:11473_-22:164000', kind: 'truck' };
const FOX = { id: '11473_-22:3200', kind: 'wildlife' }; // not a place: nothing to claim there
const THEN = { biome: 'park', season: 'winter', daylight: 'day' };

export const tables = {
  'inventory.rollDrops': { ask: (table, numbers) => rollDrops(table, luck(numbers)), rows: [0, 0.333, 0.334, 0.667, 0.999].map((u) => [{ film: [2, 4], meal: [0, 2], roll: [0, 0] }, [u]]) },
  'inventory.usableAt': { ask: (counts, level) => usableAt(level, counts, CONFIG.ITEMS), rows: [1, 2, 3, 5, 6].map((level) => [{ film: 2, film800: 1, film3200: 1, meal: 3 }, level]) },
  'progress.levelFor': { ask: levelFor, rows: [[0], [199], [200], [599], [600], [1199], [1200], [123456]] },
  'progress.levelGift': { ask: (level) => levelGift(level, CONFIG.LEVEL_GIFTS), rows: [[2], [3], [4], [5], [9], [10], [25]] },
  'progress.levelProgress': { ask: levelProgress, rows: [[0], [100], [199], [200], [400], [599], [123456]] },
  'oldSaves.renameOldIds': { ask: renameOldIds, rows: [[{}], [{ progress: OLD.progress, passport: OLD.passport }]] },
  'oldSaves.oneUseEach': { ask: oneUseEach, rows: [[{}], ...OLD.bags.map((counts) => [{ inventory: { counts } }]), [{ collection: OLD.films }]] },
  'oldSaves.tidyUp': { ask: tidyUp, rows: [[{}], [{ collection: OLD.stickers }], [{ progress: OLD.progress, movement: OLD.walks, collection: OLD.met }]] },
};

export const classes = {
  Progress: {
    new: (store) => new Progress({ kinds: CONFIG.POI_KINDS, cooldownMs: COOLDOWN, store }),
    events: ['reward', 'changed', 'level'],
  },
  Inventory: { new: (store) => new Inventory({ items: CONFIG.ITEMS, store }), events: ['changed'] },
};

export const stories = [
  {
    title: 'What you can do at a place, and when again',
    of: 'Progress',
    steps: [
      ...['stateOf', 'canAct', 'visit', 'act', 'visitedFraction', 'minutesLeft'].map((ask) => [ask, FOX, T0]),
      ['canAct', PARK, T0], ['canAct', ZOO, T0], ['visit', ZOO, T0], ['act', PARK, T0], ['visitedFraction', PARK, T0], ['minutesLeft', PARK, T0], ['visitedAt', PARK.id],
      ['visit', PARK, T0], ['visit', PARK, T0 + 1], ['visitedAt', PARK.id],
      ...[COOLDOWN - 1, COOLDOWN, COOLDOWN + 5].flatMap((later) => ['canAct', 'minutesLeft', 'visitedFraction'].map((ask) => [ask, PARK, T0 + later])),
      ['act', ZOO, T0], ['act', ZOO, T0 + 1], ['canAct', ZOO, T0 + 1], ['isSpent', ZOO, T0 + 1], ['isSpent', PARK, T0 + 1], ['visitedFraction', ZOO, T0 + 1],
      ['total'], ['level'], ['stats'],
    ],
  },
  {
    title: 'Levels: one event for each one crossed',
    of: 'Progress',
    steps: [['grant', null, 199, 'rescued', T0], ['grant', null, 1, 'cleared', T0], ['grant', PARK, 1800, 'observed', T0], ['grant', null, 0, 'released', T0], ['level'], ['stats']],
  },
  { title: 'Circles you drew, and the best of them; and a scent', of: 'Progress', steps: [['drew', 74, T0], ['drew', 82, T0], ['drew', 61, T0], ['scented', T0], ['stats']] },
  {
    title: 'What the save of the places forgets',
    of: 'Progress',
    steps: [
      ['visit', PARK, T0], ['visit', LAKE, T0 + 4 * COOLDOWN], ['visitedAt', PARK.id], ['visit', FOREST, T0 + 4 * COOLDOWN + 1], ['visitedAt', PARK.id],
      ['markCleared', PARK.id, THEN, T0 + DAY], ['markCleared', LAKE.id, THEN, T0 + DAY + 1], ['act', TRUCK, T0 + DAY], ['act', ZOO, T0 + DAY],
      ['cleared'],
      ['grant', null, 0, 'rescued', T0 + 2 * DAY], ['cleared'], ['isSpent', TRUCK, T0 + 2 * DAY],
      ['grant', null, 0, 'rescued', T0 + 2 * DAY + 1], ['cleared'], ['isSpent', TRUCK, T0 + 2 * DAY + 1], ['isSpent', ZOO, T0 + 2 * DAY + 1],
      ['reset', T0 + 3 * DAY], ['total'], ['stats'],
    ],
  },
  {
    title: 'A wild corner, and the next one',
    of: 'Progress',
    steps: [
      ['corner'], ['growCorner', { lat: 51.5, lng: -0.1, as: THEN, comes: { 'red-fox': true } }, T0], ['corner'], ['growCorner', { lat: 51.6, lng: -0.1, as: THEN, comes: {} }, T0 + DAY], ['corner'], ['stats'],
      ['reset', T0 + DAY + 1], ['corner'], ['stats'],
    ],
  },
  {
    title: 'Places from a save',
    of: 'Progress',
    save: { points: 650, visits: { [PARK.id]: T0 }, done: { a: 1, b: 2, c: 3 }, cleared: { [LAKE.id]: { at: T0, as: THEN } }, stats: { visited: 4, acted: 1 } },
    steps: [['total'], ['level'], ['stats'], ['visitedAt', PARK.id], ['cleared'], ['act', ZOO, T0]],
  },
  {
    title: 'The bag',
    of: 'Inventory',
    save: { counts: { film: 58, meal: 0, pollen: 5, compass: 1 } },
    steps: [
      ...['film', 'meal', 'roll', 'film800', 'compass'].map((id) => ['count', id]), ['filmTotal'], ['films'], ['room', 'film'],
      ['add', { film: 5, meal: 0, roll: -1 }], ['add', { film: 1 }], ['add', { film800: 2, meal: 40 }], ['filmTotal'],
      ['add', { film: 10 }, true], ['room', 'film'], ['add', { film: 1 }], ['use', 'film', 10], // a gift always fits
      ['use', 'film3200'], ['use', 'film'], ['use', 'film', 60], ['use', 'film', 59], ['use', 'pollen', 5], ['reset'],
    ],
  },
  {
    title: 'The shop: too low a level, no room, too little pollen, and what is never for sale',
    of: 'Inventory',
    save: { counts: { film: 53, meal: 30, pollen: 700 } },
    steps: [
      ...['film', 'film800', 'film3200', 'meal', 'roll', 'pollen'].map((id) => ['offer', id, 2]), ['offer', 'film'],
      ['buy', 'film', 2], ['buy', 'film', 2], ['buy', 'film800', 2], ['buy', 'film800', 3], ['buy', 'film800', 3], ['buy', 'roll', 9], ['buy', 'meal', 3], ['use', 'meal'], ['buy', 'meal', 3], ['count', 'pollen'],
    ],
  },
];
