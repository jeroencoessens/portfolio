// Golden rows and stories: the photo game (js/core/photo/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { isStill } from '../../js/core/wildlife/groups.js';
import { cameraOf, exposureOf, exposureText } from '../../js/core/photo/exposure.js';
import { explains, firstHint } from '../../js/core/photo/hints.js';
import { PhotoSession } from '../../js/core/photo/photo-session.js';
import { bonusesFor, escapeChance, goodLight, nervousnessStep, orbitMoving, photoRewards, ringScale, shotTier } from '../../js/core/photo/photo.js';
import { ENTRY, luck } from './kit.js';

const film = (id) => CONFIG.ITEMS[id].film;

export const tables = {
  'photo.shotTier': {
    ask: shotTier,
    rows: [false, true].flatMap((plant) => [[0.0499, 0.15], [0.05, 0.15], [0.0999, 0.15], [0.1, 0.15], [0.1499, 0.15], [0.15, 0.15], [0.5, 0.15]].map(([d, w]) => [d, w, plant])),
  },
  'photo.bonusesFor': { ask: (ease, moment, zoom, light, plant) => bonusesFor({ ease, moment, zoom, light }, plant, CONFIG.SNAP), rows: [[true, true, 0.7, true, false], [false, false, 0.69, false, false], [true, false, 0.5, false, false], [true, true, 1, true, true], [false, true, 1, false, true]] },
  'photo.ringScale': { ask: (angle, plant) => ringScale(angle, plant, CONFIG.SNAP), rows: [false, true].flatMap((plant) => [0, 0.4, 1.6, 2.7, 3.5, 5.9, 7].map((angle) => [angle, plant])) },
  'photo.orbitMoving': { ask: (degPerS) => orbitMoving(degPerS, CONFIG.SNAP), rows: [[0], [60], [119.9], [120], [240], [-90]] },
  // Half a second of coming close, walking around it, both, and holding back.
  'photo.nervousnessStep': {
    ask: (approach, nervous, zoom, moving) => nervousnessStep(nervous, { zoom, moving, approach }, 0.5, CONFIG.SNAP),
    rows: Object.keys(CONFIG.SNAP.APPROACH).flatMap((a) => [[a, 0.1, 1, 0], [a, 0.1, 0.35, 1.5], [a, 0.5, 0.8, 0.3], [a, 0.5, 0.2, 0], [a, 0.01, 0.2, 0], [a, 0.99, 1, 1]]),
  },
  'photo.escapeChance': {
    ask: (rarity, tier, filmEscape, calm, nervous, plant) => escapeChance({ rarity, tier, filmEscape, calm, nervous, plant }, CONFIG.SNAP),
    rows: Object.keys(CONFIG.SNAP.TIERS).flatMap((tier) => [[1, tier, 1, 1, 0, false], [3, tier, 0.8, 0.5, 0.4, false], [4, tier, 0.6, 1, 1, false]]).concat([[4, 'clear', 1, 1, 1, true]]),
  },
  'photo.goodLight': { ask: (sunAltitude, sunBehindDeg) => goodLight({ sunAltitude, sunBehindDeg }, CONFIG.SNAP), rows: [[-4, 0], [-3.9, 0], [40, 59.9], [40, 60], [40, 180]] },
  'photo.photoRewards': {
    ask: (rarity, first, tier, bonuses) => photoRewards({ rarity, first, tier, bonuses }, CONFIG.SNAP, CONFIG.SPAWNS.POINTS[rarity]),
    rows: [1, 2, 3, 4].flatMap((rarity) => [[rarity, true, 'clear', []], [rarity, false, 'sharp', ['light']], [rarity, false, 'perfect', ['ease', 'moment', 'closeup', 'light']]]),
  },
  // The more photos you've taken, the fewer hints. By day and at night (no sun: no good light), of an animal and of a plant.
  'hints.firstHint': {
    ask: (plant, sunny, photos, newApproach) => firstHint({ plant, sunny, photos, newApproach }, CONFIG.SNAP),
    rows: [
      ...[0, 1, 2, 5, 6, 7, 8, 9, 12, 13].flatMap((photos) => [[false, true, photos, false], [true, true, photos, false]]),
      ...[1, 2, 6, 13].flatMap((photos) => [[false, true, photos, true], [true, true, photos, true]]), [true, true, 3, true], [true, true, 4, false],
      ...[6, 7, 8].flatMap((photos) => [[false, false, photos, false], [true, false, photos, false]]),
    ],
  },
  'hints.explains': {
    ask: (bonus, plant, sunny, photos) => explains(bonus, { plant, sunny, photos }, CONFIG.SNAP),
    rows: [
      ...[['moment', 1], ['ease', 2], ['closeup', 2], ['light', 3]].flatMap(([bonus, from]) => [[bonus, false, true, from - 1], [bonus, false, true, from], [bonus, false, true, 12], [bonus, false, true, 13]]),
      ['light', true, true, 0], ['moment', true, true, 5], ['light', false, false, 5], ['light', true, false, 5],
    ],
  },
  // What the camera did: every approach by day, wide and close, and one of them in every light, weather and film.
  'exposure.exposureOf': {
    ask: (approach, zoom, daylight, weather, iso) => {
      const e = exposureOf({ approach, zoom, daylight, weather, iso }, CONFIG.SNAP);
      return [e, exposureText(e)];
    },
    rows: [
      ...Object.keys(CONFIG.SNAP.APPROACH).flatMap((approach) => [[approach, 0, 'day', 'clear', 200], [approach, 0.73, 'day', 'clear', 200]]),
      ...['day', 'twilight', 'night'].flatMap((daylight) => [200, 800, 3200].map((iso) => ['wary', 0.35, daylight, null, iso])),
      ...['cloudy', 'fog', 'rain', 'storm', 'snow'].map((weather) => ['quick', 0.35, 'twilight', weather, 200]),
      ['scenic', 1, 'night', 'storm', 200],
    ],
  },
  'exposure.cameraOf': {
    ask: (id, photo) => cameraOf(ENTRY(id), photo, CONFIG),
    rows: [
      ['red-fox', { film: 'film800', daylight: 'twilight', weather: 'rain', view: { zoom: 0.5 } }],
      ['red-fox', { film: 'film', daylight: 'day', view: { zoom: 0.5 } }],
      ['red-fox', { film: 'film', daylight: 'day' }], // from before the view was kept…
      ['red-fox', { daylight: 'day', view: { zoom: 0.5 } }], ['red-fox', { film: 'film', view: { zoom: 0.5 } }], // …or the film, or the time of day
    ],
  },
};

export const classes = {
  PhotoSession: {
    new: (store, id, calm, numbers) =>
      new PhotoSession({ ...ENTRY(id), plant: isStill(CONFIG.GROUPS, ENTRY(id)), calm, rules: CONFIG.SNAP, rand: luck(numbers) }),
    focusWindow: (it, id) => it.focusWindow(film(id)),
    snap: (it, id, light) => {
      const seen = it.hold(); // null: the shutter rests
      return seen && it.snap(seen, { film: film(id), light });
    },
    startles: (it, tier, id) => it.startles(tier, film(id)),
  },
};

export const stories = [
  {
    title: 'A fox: zoom, nerves, a miss and a moment',
    of: 'PhotoSession',
    steps: [ // steps of an eighth of a second and more, so their sums are exact
      ['new', 'red-fox', 1, [0.5]],
      ['ready'], ['hold'], ['update', 0.125], ['ring'], ['release'], ['update', 0.125], ['ring'], ['zoomBy', 0.3], ['zoomBy', 0.05], ['zoomBy', 0.05], ['zoomBy', 9], ['zoom'], ['zoomBy', -9], ['zoom'], ['zoomBy', 0.5], ['zoomBy', 0.5], ['closeup'],
      ['orbitBy', 10], ['orbitBy', -10], ['update', 0], ['moving'], ['update', 0.125], ['orbitSpeed'], ['moving'], ['nervous'], ['update', 0.125], ['moving'], ['nervous'], ['ease'],
      ['snap', 'film', false], ['misses'], ['nervous'], ['ease'], ['ready'], { do: ['update', 0.125], times: 3 }, ['ready'], ['update', 0.125], ['ready'],
      ['zoomBy', -1], { do: ['update', 0.125], times: 13 }, ['moment'], ['update', 0.125], ['moment'], { do: ['update', 0.125], times: 9 }, ['moment'], ['update', 0.125], ['moment'], ['hold'], ['release'], ['update', 0.125], ['hold'], ['release'], ['nextMoment'],
      ['zoomBy', 1], ['edgy'], ...[1, 2, 3, 4, 5].flatMap(() => [['orbitBy', 90], ['update', 0.25]]), ['nervous'], ['edgy'], ['restless'],
      { do: ['update', 0.25], times: 16 }, ['nervous'], ['restless'], ['moment'], ['nextMoment'], // too nervous for the moment that was due
      ['focusWindow', 'film'], ['focusWindow', 'film3200'], ['zoomBy', -1], { do: ['update', 0.25], times: 30 }, ['nervous'], ['ease'], // calm again, but you did worry it
      ['startles', 'clear', 'film'], ['ready'], { do: ['settle'], times: 12 }, ['nervous'],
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
      ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(() => [{ do: ['update', 0.03125], times: 4 }, ['ring'], ['snap', 'film', true]]), // a miss: the ring stands still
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
