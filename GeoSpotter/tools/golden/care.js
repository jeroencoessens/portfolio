// Golden rows: rescued animals: who waits where, who's in care, and letting them go (js/core/care/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { dropsHere } from '../../js/core/places/places.js';
import { Care } from '../../js/core/care/care.js';
import { patientFor, patientPool, releaseRewards, rescueHappens, rescueWaiting, takeIn } from '../../js/core/care/rescue.js';
import { dated, DAY, digest, ENTRY, LONDON, luck, MINUTE, regionsOf, T0 } from './kit.js';

const RULES = CONFIG.MOVEMENT.CARE;
const patient = (uid, slot, doneM, needM = 2000) => ({ uid, speciesId: 'european-robin', needM, doneM, source: 'liberated', at: T0, slot });
const home = (id) => ({ id, permanent: true });

export const tables = {
  'rescue.rescueWaiting': {
    ask: (kind, done, sanctuaryReady) => rescueWaiting(CONFIG.POI_KINDS[kind], { done, sanctuaryReady }),
    rows: [['captivity', false, true], ['captivity', true, true], ['sanctuary', false, false], ['sanctuary', false, true], ['green', false, true]],
  },
  // Who can be waiting where, by kind of place or of farm: how many, all of them in one number, and the first few.
  'rescue.patientPool': {
    ask: (from, at) => {
      const ids = patientPool({ catalog: CATALOG, groups: CONFIG.GROUPS, regions: regionsOf(at), from: CONFIG.POI_KINDS[from] ?? CONFIG.FARMS.TYPES[from] }).map((e) => e.id);
      return [digest(ids), ids.slice(0, 5)];
    },
    rows: [...Object.keys(CONFIG.POI_KINDS).filter((k) => CONFIG.POI_KINDS[k].rescue), ...Object.keys(CONFIG.FARMS.TYPES)].flatMap((from) => [[from, LONDON], [from, [-23.55, -46.63]]]),
  },
  'rescue.rescueHappens': { ask: (source, lucky) => rescueHappens(source, RULES, luck([lucky])), rows: [['cleared', 0.29], ['cleared', 0.3], ['liberated', 0.99], ['sanctuary', 0.99]] },
  // A liberated place always hands over the same animal; elsewhere it's luck, also when the place is known.
  'rescue.patientFor': {
    ask: (source, placeId, lucky, at = LONDON, from) => patientFor({ from: CONFIG.POI_KINDS[from], catalog: CATALOG, regions: regionsOf(at), groups: CONFIG.GROUPS, spawns: CONFIG.SPAWNS, source, placeId, rand: luck([lucky]) }),
    rows: [...['truck', 'snare', 'pettrade', 'ghostnet'].flatMap((kind) => [1, 2, 3].map((n) => ['liberated', `scene:${n}_0:5`, 0, LONDON, kind])), ['liberated', 'osm:way/7', 0.1], ['liberated', 'osm:way/7', 0.9], ['cleared', 'osm:way/7', 0.1], ['cleared', 'osm:way/7', 0.9], ['liberated', null, 0.9], ['sanctuary', 'osm:way/7', 0.5], ['liberated', 'osm:way/7', 0.5, [-33.87, 151.21]]],
  },
  'rescue.releaseRewards': {
    ask: (id) => releaseRewards(ENTRY(id), RULES),
    rows: [['european-robin'], ['red-fox'], ['eurasian-otter'], ['bengal-tiger']],
  },
};

export const classes = {
  Care: {
    new: (store) => {
      const it = new Care(RULES, () => { store.save(it.data); it.emit('changed'); });
      it.load(store.load() || Care.blank(RULES));
      return it;
    },
    events: ['recovered', 'changed'],
    admit: (it, id, ...given) => it.admit(ENTRY(id), ...given),
    ...dated('hasToday', 'takeToday', 'tidy', 'addFosterSlot', 'release', 'feed'),
    takeIn: (it, id, source, placeId, now) => takeIn(it, ENTRY(id), { source, placeId, now }),
    dropsHere: (it, kind, now) => dropsHere(kind, CONFIG.POI_KINDS, it, new Date(now)),
  },
};

export const stories = [
  {
    title: 'Slots, waiting, and a foster slot that is used up',
    of: 'Care',
    save: {
      slots: [home('home'), home('home2'), home('home3'), { id: 'foster1', permanent: false, uses: 2 }],
      patients: [patient('a', 'home', 1990), patient('b', 'home2', 0), patient('c', 'home3', 100, 5000), patient('d', 'foster1', 2000), patient('e', null, 0), patient('f', null, 0)],
      released: 4, nextSlot: 2, daily: { 'osm:way/9': '2026-12-06' },
    },
    steps: [
      ['readyCount'], ['waiting'], ['room'], ['release', 'a', T0], ['release', 'e', T0], ['release', 'z', T0],
      ['release', 'd', T0], ['waiting'], ['walked', 9.5], ['readyCount'], ['walked', 9.5], ['walked', 9.5], ['readyCount'],
      ['release', 'a', T0], ['waiting'], ['inCare'], ['walked', 5000], ['readyCount'], ['release', 'e', T0], ['room'], ['addFosterSlot', T0], // its last use: the slot is gone
      ...[1, 2, 3, 4, 5, 6].map((n) => ['admit', 'eurasian-otter', 'cleared', T0 + n]), ['waiting'],
      ['hasToday', 'osm:way/9', T0], ['takeToday', 'osm:way/9', T0], ['hasToday', 'osm:way/9', T0], ['hasToday', 'osm:way/9', T0 + DAY], ['takeToday', 'osm:way/8', T0 + DAY],
      ['hasToday', 'osm:way/9', T0], ['tidy', T0 + DAY], ['hasToday', 'osm:way/9', T0], ['hasToday', 'osm:way/8', T0 + DAY],
    ],
  },
  {
    title: 'Into your care, and when that is full on to a sanctuary',
    of: 'Care',
    steps: [
      ...['sanctuary', ...Array(RULES.MAX_PATIENTS).fill('liberated'), 'cleared', 'sanctuary'].flatMap((source, i) => [['takeIn', 'laying-hen', source, `osm:node/${i}`, T0 + i], ['hasToday', `osm:node/${i}`, T0]]),
      // Two cages today and one tomorrow: a lost roll with the first of each day. Other places give the same every time.
      ...[['captivity', 0], ['captivity', 1], ['farm', 1], ['green', 1], ['captivity', 24], ['captivity', 25]].map(([kind, hours]) => ['dropsHere', kind, T0 + hours * 60 * MINUTE]),
    ],
  },
  {
    title: 'Meals: half a kilometre each, and only for who is in care',
    of: 'Care',
    save: { slots: ['home', 'home2', 'home3'].map(home), patients: [patient('a', 'home', 1400), patient('b', 'home2', 0), patient('c', 'home3', 1500), patient('d', null, 0)], released: 0, nextSlot: 1, daily: {} },
    steps: [['feed', 'a', T0], ['readyCount'], ['feed', 'a', T0], ['feed', 'a', T0], ['feed', 'c', T0], ['readyCount'], ['feed', 'd', T0], ['feed', 'z', T0], ['release', 'a', T0], ['feed', 'd', T0], ['inCare']],
  },
  {
    title: 'A save from when there was one place to recover',
    of: 'Care',
    save: { slots: [home('home'), { id: 'foster1', permanent: false, uses: 1 }], patients: ['a', 'b', 'c', 'd', 'e'].map((uid, i) => patient(uid, ['home', 'foster1'][i] ?? null, 0)), released: 0, nextSlot: 2, daily: {} },
    steps: [['waiting'], ['addFosterSlot', T0], ['waiting'], ['inCare']],
  },
];
