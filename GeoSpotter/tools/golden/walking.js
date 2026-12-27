// Golden rows and stories: kilometres and what they bring, and your buddy (js/core/walking/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { buddyInfo, BuddyMood, calmFactor, hasPerk, senses } from '../../js/core/walking/buddy.js';
import { DistanceTracker, speedBand } from '../../js/core/walking/distance.js';
import { bondLevel, markerDrops, metresToRoll, Movement } from '../../js/core/walking/movement.js';
import { dated, DAY, ENTRY, MINUTE, north, SECOND, T0 } from './kit.js';

export const tables = {
  'distance.speedBand': { ask: (mps) => speedBand(mps, CONFIG.MOVEMENT.BANDS), rows: [[-1], [0], [2], [2.01], [4.2], [4.21], [8.3], [8.31], [40]] },
  'movement.markerDrops': { ask: (km) => markerDrops(km, CONFIG.MOVEMENT), rows: [[1], [2], [3], [4], [5], [6], [105]] },
  'movement.metresToRoll': { ask: (totalM, nextAtM) => metresToRoll({ totalM, markers: { nextAtM } }, CONFIG.MOVEMENT), rows: [[0, 1000], [4200, 5000], [5000, 6000], [9999.5, 10000]] },
  'movement.bondLevel': { ask: (hearts) => bondLevel(hearts, CONFIG.MOVEMENT.BUDDY.LEVELS), rows: [[0], [4], [5], [14], [15], [39], [40], [99], [100], [101]] },
  'buddy.hasPerk': { ask: (perk, level) => hasPerk(perk, level, CONFIG.MOVEMENT.BUDDY), rows: CONFIG.MOVEMENT.BUDDY.PERKS.flatMap(({ id }, i) => [[id, i], [id, i + 1]]) },
  'buddy.senses': {
    ask: (level, buddy, id, distanceM, paired) => senses({ level, buddy: buddy && ENTRY(buddy), entry: ENTRY(id), distanceM, paired }, CONFIG.MOVEMENT.BUDDY),
    rows: [[1, 'eurasian-jay', 'english-oak', 5, true], [2, 'eurasian-jay', 'english-oak', 5, true], [2, 'eurasian-jay', 'english-oak', 5, false], [2, 'eurasian-jay', 'english-oak', 500, true], [1, 'red-fox', 'eurasian-otter', 5], [2, 'red-fox', 'eurasian-otter', CONFIG.MOVEMENT.BUDDY.SENSE_RADIUS_M], [2, 'red-fox', 'eurasian-otter', CONFIG.MOVEMENT.BUDDY.SENSE_RADIUS_M + 0.1], [2, 'red-fox', 'mallard', 5], [2, 'laying-hen', 'mallard', 5], [2, null, 'mallard', 5]],
  },
  'buddy.calmFactor': {
    ask: (level, buddy, id) => calmFactor({ level, buddy: buddy && ENTRY(buddy), entry: ENTRY(id) }, CONFIG.MOVEMENT.BUDDY),
    rows: [[2, 'red-fox', 'eurasian-otter'], [3, 'red-fox', 'eurasian-otter'], [3, 'red-fox', 'mallard'], [3, 'pig', 'red-fox'], [4, 'red-fox', 'mallard'], [4, null, 'red-fox']],
  },
};

export const classes = {
  Movement: {
    new: (store, now) => new Movement({ rules: CONFIG.MOVEMENT, store, now: new Date(now) }),
    events: ['marker', 'weekly', 'heart', 'gift', 'care.recovered', 'badge', 'changed'],
    credit: (it, metres, band, biome, buddy, now) => it.credit(metres, { band, biome, buddy: buddyInfo(ENTRY(buddy)) }, new Date(now)),
    'care.admit': (it, id, now) => it.care.admit(ENTRY(id), new Date(now)),
    ...dated('setBuddy', 'todayM', 'weekM', 'weekReached', 'care.takeToday', 'care.release', 'flush', 'reset'),
    calendar: (it) => { const days = Object.keys(it.data.days).sort(); return [days.length, days[0], days.at(-1)]; },
  },
  DistanceTracker: { new: () => new DistanceTracker(CONFIG.MOVEMENT) },
  BuddyMood: { new: () => new BuddyMood(CONFIG.MOVEMENT.BUDDY), update: (it, now, speedMps, biome, buddy) => it.update(now, speedMps, biome, ENTRY(buddy)) },
};

export const stories = [
  {
    title: 'A week of walking, with a fox',
    of: 'Movement',
    steps: [
      ['new', T0],
      ['buddyLevel'], ['buddyBond'], ['setBuddy', 'red-fox', T0], ['credit', 0, 'walk', 'park', 'red-fox', T0], ['credit', -5, 'walk', 'park', 'red-fox', T0], ['credit', 100, 'vehicle', 'park', 'red-fox', T0], ['dirty'],
      { do: ['credit', 1000, 'walk', 'urban', 'red-fox', T0 + MINUTE], times: 5, every: MINUTE }, ['dirty'], ['flush', T0 + 9 * MINUTE], ['dirty'], ['flush', T0 + 9 * MINUTE],
      ['credit', 1000, 'bike', null, 'red-fox', T0 + 10 * MINUTE], ['credit', 1000, 'run', 'forest', null, T0 + 10 * MINUTE], ['buddyBond'], ['buddyLevel'],
      ['todayM', T0], ['todayM', T0 + DAY], ['weekM', T0 + 6 * DAY], ['weekReached', T0 + 6 * DAY], ['weekM', T0 + 7 * DAY], ['weekReached', T0 + 7 * DAY],
      { do: ['credit', 1000, 'walk', 'forest', 'red-fox', T0 + 11 * MINUTE], times: 20, every: MINUTE }, // more than MARKERS_PER_DAY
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
    title: 'Somebody in care',
    of: 'Movement',
    steps: [
      ['new', T0], ['care.admit', 'common-blackbird', T0], ['credit', 1999, 'walk', 'park', null, T0], ['care.readyCount'], ['credit', 5, 'walk', 'park', null, T0], ['care.readyCount'],
      ['credit', 5000, 'bike', null, null, T0], ['care.admit', 'common-blackbird', T0 + 1], ['credit', 4000, 'bike', null, null, T0], ['care.release', `common-blackbird:${T0}`, T0], ['reset', T0 + DAY], ['care.data'], // what you cycle counts half, for them too
    ],
  },
  {
    title: 'A calendar of about a year',
    of: 'Movement',
    steps: [['new', T0], ['care.takeToday', 'osm:way/9', T0], { do: ['credit', 20, 'walk', null, null, T0], times: 401, every: DAY }, ['calendar'], ['flush', T0 + 400 * DAY], ['calendar'], ['reset', T0]],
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
    title: 'How the fox feels',
    of: 'BuddyMood',
    steps: [
      ['update', 1000, 0, 'urban', 'red-fox'], ['update', 121000, 0, 'urban', 'red-fox'], ['update', 121001, 0, 'urban', 'red-fox'], ['update', 122000, 0.4, 'urban', 'red-fox'], ['update', 123000, 0.41, 'urban', 'red-fox'],
      ['update', 124000, 0, 'forest', 'red-fox'], ['update', 125000, 0, 'urban', null], ['update', 126000, 0, null, 'red-fox'],
    ],
  },
];
