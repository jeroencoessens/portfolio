// Golden rows and stories: the photo game (js/core/photo/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { isStill } from '../../js/core/wildlife/groups.js';
import { cameraOf, exposureOf, exposureText } from '../../js/core/photo/exposure.js';
import { explains, firstHint, whatHelps } from '../../js/core/photo/hints.js';
import { PhotoSession } from '../../js/core/photo/photo-session.js';
import { beatOf, bonusesFor, chanceOf, develop, goodLight, hueOfChance, nervousnessStep, orbitMoving, photoRewards, ringAt, shotTier, windowOf } from '../../js/core/photo/photo.js';
import { ENTRY, luck } from './kit.js';

const film = (id) => CONFIG.ITEMS[id].film;

// A shot at a middling animal by day, on plain film; the rows of chanceOf change one thing at a time.
const SHOT = { rarity: 2, shy: 3, plant: false, nervous: 0.15, calm: 1, daylight: 'day', light: false, moment: false, scented: false, hand: false };
// The start of an encounter with everything told already; the rows of firstHint change what's new to you.
const MET = { plant: false, sunny: true, photos: 20, newApproach: false, scents: 0, scented: 1, byHand: 1, chance: 0.7 };

export const tables = {
  'photo.ringAt': { ask: (phase, plant) => ringAt(phase, plant, CONFIG.SNAP), rows: [false, true].flatMap((plant) => [0, 0.25, 0.5, 0.6, 0.75, 1].map((phase) => [phase, plant])) },
  'photo.beatOf': {
    ask: (rarity, approach, nervous, plant) => beatOf({ rarity, approach, nervous }, plant, CONFIG.SNAP),
    rows: [...[1, 2, 3, 4].map((rarity) => [rarity, 'wary', 0, false]), [1, 'quick', 0, false], [1, 'night', 0.15, false], [4, 'quick', 1, false], [1, 'scenic', 0, true]],
  },
  'photo.windowOf': { ask: (rarity, plant) => windowOf(rarity, plant, CONFIG.SNAP), rows: [[1, false], [2, false], [3, false], [4, false], [4, true]] },
  'photo.shotTier': {
    ask: (d, w, how) => shotTier(d, w, how, CONFIG.SNAP),
    rows: [{}, { hand: true }, { plant: true }, { plant: true, hand: true }].flatMap((how) => [0.0199, 0.02, 0.0549, 0.055, 0.0999, 0.1, 0.5].map((d) => [d, 0.1, how])),
  },
  'photo.chanceOf': {
    ask: (more, id) => chanceOf({ ...SHOT, ...more, film: film(id) }, CONFIG.SNAP),
    rows: [
      ...[1, 2, 3, 4].flatMap((rarity) => [1, 5].map((shy) => [{ rarity, shy }, 'film'])),
      ...[{ nervous: 0 }, { nervous: 1 }, { calm: 1.25 }, { light: true }, { moment: true }, { scented: true }, { hand: true }, { tier: 'clear' }, { tier: 'sharp' }, { tier: 'perfect' }, { plant: true, nervous: 1 }].map((more) => [more, 'film']),
      ...['day', 'twilight', 'night'].flatMap((daylight) => ['film', 'film800', 'film3200'].map((id) => [{ daylight }, id])),
      [{ rarity: 4, shy: 5, nervous: 0.05, light: true, moment: true, scented: true, hand: true, tier: 'perfect' }, 'film3200'],
    ],
  },
  'photo.hueOfChance': { ask: (chance) => hueOfChance(chance, CONFIG.SNAP), rows: [0, 0.12, 0.2, 0.35, 0.5, 0.6, 0.8, 0.85, 1].map((chance) => [chance]) },
  'photo.develop': { ask: (roll, chance) => develop(roll, chance, CONFIG.SNAP), rows: [[0, 0.5], [0.49, 0.5], [0.5, 0.5], [0.6, 0.5], [0.7, 0.5], [0.99, 0.5], [0.5, 0.89], [0.5, 0.9], [0.95, 0.9], [0.999, 1]] },
  'photo.bonusesFor': {
    ask: (ease, moment, zoom, light, hand, plant) => bonusesFor({ ease, moment, zoom, light, hand }, plant, CONFIG.SNAP),
    rows: [[true, true, 0.7, true, true, false], [false, false, 0.69, false, false, false], [true, false, 0.5, false, false, false], [false, false, 0.5, false, true, false], [true, true, 1, true, true, true], [false, true, 1, false, false, true]],
  },
  'photo.orbitMoving': { ask: (degPerS) => orbitMoving(degPerS, CONFIG.SNAP), rows: [[0], [60], [119.9], [120], [240], [-90]] },
  // Half a second of coming close, walking around it, both, and holding back; and the first two while you smell of the place.
  'photo.nervousnessStep': {
    ask: (approach, nervous, zoom, moving, scented) => nervousnessStep(nervous, { zoom, moving, approach, scented }, 0.5, CONFIG.SNAP),
    rows: Object.keys(CONFIG.SNAP.APPROACH).flatMap((a) => [[a, 0.1, 1, 0], [a, 0.1, 0.35, 1.5], [a, 0.5, 0.8, 0.3], [a, 0.5, 0.2, 0], [a, 0.01, 0.2, 0], [a, 0.99, 1, 1]].map((row) => [...row, false])).concat([['wary', 0.1, 1, 0, true], ['wary', 0.1, 0.35, 1.5, true]]),
  },
  'photo.goodLight': { ask: (sunAltitude, sunBehindDeg) => goodLight({ sunAltitude, sunBehindDeg }, CONFIG.SNAP), rows: [[-4, 0], [-3.9, 0], [40, 59.9], [40, 60], [40, 180]] },
  'photo.photoRewards': {
    ask: (rarity, shy, first, tier, bonuses, id) => photoRewards({ rarity, shy, first, tier, bonuses, film: id }, CONFIG),
    rows: [
      ...[1, 2, 3, 4].flatMap((rarity) => [[rarity, 1, true, 'clear', [], 'film800'], [rarity, 1, false, 'sharp', ['light'], 'film'], [rarity, 5, false, 'perfect', ['ease', 'moment', 'closeup', 'light', 'hand'], 'film3200']]),
      ...[1, 2, 3, 4, 5].map((shy) => [1, shy, false, 'clear', [], 'film']),
    ],
  },
  // The more photos you've taken, the fewer hints. By day and at night (no sun: no good light), of an animal and of a plant.
  'hints.firstHint': {
    ask: (more) => firstHint({ ...MET, ...more }, CONFIG.SNAP),
    rows: [
      ...[0, 1, 2, 5, 6, 7, 8, 9, 12, 13].flatMap((photos) => [{ photos }, { plant: true, photos }]),
      ...[1, 2, 6, 13].flatMap((photos) => [{ photos, newApproach: true }, { plant: true, photos, newApproach: true }]), { plant: true, photos: 3, newApproach: true }, { plant: true, photos: 4 },
      ...[6, 7, 8].flatMap((photos) => [{ sunny: false, photos }, { plant: true, sunny: false, photos }]),
      ...[{ scents: 1, scented: 0 }, { photos: 22, scents: 1, scented: 0 }, { photos: 22, scents: 1 }, { photos: 22, scented: 0 }, { photos: 22, plant: true, scents: 1, scented: 0 }, { photos: 1, scents: 1, scented: 0 }], // a scent, for who never used one
      ...[2, 3, 4, 6, 30].flatMap((photos) => [{ photos, byHand: 0 }, { photos, byHand: 0, plant: true }]), // turning the lens, for who never did
      ...[{ photos: 5, chance: 0.44 }, { photos: 5, chance: 0.45 }, { photos: 12, chance: 0.1 }, { photos: 13, chance: 0.1 }],
    ].map((row) => [row]),
  },
  'hints.whatHelps': {
    ask: (edgy, faster, scents, scented, hand) => whatHelps({ edgy, faster, scents, scented, hand }),
    rows: [[true, true, 3, false, false], [false, true, 3, false, false], [false, false, 3, false, false], [false, false, 3, true, false], [false, false, 0, false, false], [false, false, 0, false, true]],
  },
  'hints.explains': {
    ask: (bonus, plant, sunny, photos) => explains(bonus, { plant, sunny, photos }, CONFIG.SNAP),
    rows: [
      ...[['moment', 1], ['ease', 2], ['closeup', 2], ['light', 3]].flatMap(([bonus, from]) => [[bonus, false, true, from - 1], [bonus, false, true, from], [bonus, false, true, 12], [bonus, false, true, 13]]),
      ['light', true, true, 0], ['moment', true, true, 5], ['light', false, false, 5], ['light', true, false, 5], ['hand', false, true, 5],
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
    new: (store, id, more, numbers) =>
      new PhotoSession({ ...ENTRY(id), plant: isStill(CONFIG.GROUPS, ENTRY(id)), ...more, rules: CONFIG.SNAP, rand: luck(numbers) }),
    chance: (it, id, light, shot) => it.chance({ film: film(id), light }, shot),
    snap: (it, id, light) => {
      const seen = it.hold(); // null: the shutter rests
      return seen && it.snap(seen, { film: film(id), light });
    },
  },
};

export const stories = [ // steps of an eighth of a second and such, so their sums are exact
  {
    title: 'A fox: zoom, nerves, a miss and a moment',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', {}, [0.5]],
      ['beat'], ['ready'], ['hold'], ['update', 0.125], ['ring'], ['release'], ['update', 0.125], ['ring'], ['zoomBy', 0.3], ['zoomBy', 0.05], ['zoomBy', 0.05], ['zoomBy', 9], ['zoom'], ['zoomBy', -9], ['zoom'], ['zoomBy', 0.5], ['zoomBy', 0.5], ['closeup'],
      ['orbitBy', 10], ['orbitBy', -10], ['update', 0], ['moving'], ['update', 0.125], ['orbitSpeed'], ['moving'], ['nervous'], ['update', 0.125], ['moving'], ['nervous'], ['ease'],
      ['snap', 'film', false], ['misses'], ['nervous'], ['ease'], ['ready'], { do: ['update', 0.125], times: 3 }, ['ready'], ['ring'], ['update', 0.125], ['ready'], ['ring'],
      ['zoomBy', -1], { do: ['update', 0.125], times: 13 }, ['moment'], ['update', 0.125], ['moment'], { do: ['update', 0.125], times: 12 }, ['moment'], ['update', 0.125], ['moment'], ['hold'], ['release'], ['update', 0.125], ['hold'], ['release'], ['nextMoment'],
      ['zoomBy', 1], ['edgy'], ...[1, 2, 3, 4, 5].flatMap(() => [['orbitBy', 90], ['update', 0.25]]), ['nervous'], ['edgy'], ['restless'],
      { do: ['update', 0.25], times: 16 }, ['nervous'], ['restless'], ['moment'], ['nextMoment'], ['beat'], // too nervous for the moment that was due; and its heart beats faster
      ['zoomBy', -1], { do: ['update', 0.25], times: 30 }, ['nervous'], ['ease'], // calm again, but you did worry it
    ],
  },
  {
    title: 'A fox: the ring lands, it moves, and then it holds still',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', { shy: 4 }, [0.9, 0.1]], ['chance', 'film', false], ['chance', 'film', false, { tier: 'perfect' }],
      ...[1, 2, 3, 4, 5].flatMap(() => [{ do: ['update', 0.0625], times: 2 }, ['ring'], ['distance']]), ['snap', 'film', false], ['misses'], ['nervous'],
      ['update', 0.25], ['ring'], ['settle'], ['ring'], ['nervous'], { do: ['update', 0.0625], times: 11 }, ['ring'], ['snap', 'film3200', true],
      ['update', 0.5], ['ring'], // it's yours: the ring stays where it was
    ],
  },
  {
    title: 'By hand: all the way round, back a little, and let go',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', {}, [0.9]],
      ['turnBy', 200], ['byHand'], ['turnBy', 129], ['turnBy', 1], ['byHand'], ['chance', 'film', false], ['turnBy', 90], ['turned'], ['turnBy', -60], ['byHand'], ['turnBy', -7], ['byHand'], ['turnBy', 67],
      ['letGo'], ['turned'], ['byHand'], ['turnBy', -400], ['turned'], ['byHand'],
      { do: ['update', 0.0625], times: 11 }, ['ring'], ['snap', 'film', false], ['turned'], ['byHand'], // it lands well: Great, or Perfect
      ['new', 'red-fox', {}, [0.9]], ['turnBy', 330], { do: ['update', 0.0625], times: 10 }, ['ring'], ['snap', 'film', false], ['byHand'], // what would have been a Good shot
      ['new', 'red-fox', {}, [0.9]], ['turnBy', 100], { do: ['update', 0.0625], times: 10 }, ['snap', 'film', false], // not all the way: no more than a tap
    ],
  },
  {
    title: 'A scent: it calms down, minds you less, and soon looks up',
    of: 'PhotoSession',
    steps: [
      ['new', 'roe-deer', { shy: 5 }, [0.5]], ['zoomBy', 0.6], { do: ['update', 0.25], times: 6 }, ['nervous'], ['ease'], ['chance', 'film', false], ['nextMoment'],
      ['scent'], ['scented'], ['nervous'], ['ease'], ['nextMoment'], ['chance', 'film', false], { do: ['update', 0.25], times: 6 }, ['nervous'], ['moment'],
      ['new', 'roe-deer', {}, [0.5]], { do: ['update', 0.25], times: 9 }, ['scent'], ['nextMoment'], ['nervous'], // it was about to look up anyway
    ],
  },
  {
    title: 'The same fox: by night, and with a buddy that calms it',
    of: 'PhotoSession',
    steps: [{}, { daylight: 'night' }, { calm: 1.25 }].flatMap((more) => [['new', 'red-fox', { shy: 3, ...more }, [0.5]], ['chance', 'film', false], ['chance', 'film3200', false], ['chance', 'film', true, { moment: true, tier: 'sharp' }]]),
  },
  {
    title: 'A robin, and a deer: how close is too close',
    of: 'PhotoSession',
    steps: ['european-robin', 'roe-deer'].flatMap((id) => [
      ['new', id, {}, [0.99]], ['zoomBy', 0.35], { do: ['update', 0.25], times: 8 }, ['nervous'], ['ease'], { do: ['update', 0.25], times: 12 }, ['nervous'], ['ease'],
      ['zoomBy', -0.5], { do: ['update', 0.25], times: 8 }, ['ring'], ['snap', 'film3200', false],
    ]),
  },
  {
    title: 'A fox and a hurry: every miss makes it more nervous',
    of: 'PhotoSession',
    steps: [['new', 'red-fox', {}, [0]], ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap(() => [{ do: ['update', 0.03125], times: 4 }, ['ring'], ['snap', 'film', true]]), ['nervous'], ['misses']], // after a miss the ring stands still
  },
  {
    title: 'An oak: nothing to be nervous about',
    of: 'PhotoSession',
    steps: [
      ['new', 'english-oak', {}, [0.999]],
      ['ring'], ['distance'], ['snap', 'film', true], ['settle'], ['zoomBy', 1], ['closeup'], ['orbitBy', 200], { do: ['update', 0.125], times: 24 }, ['nervous'], ['ease'], ['moment'], ['chance', 'film', false], ['ring'], ['snap', 'film', false], ['misses'],
      ['settle'], ['turnBy', 330], { do: ['update', 0.125], times: 8 }, ['ring'], ['snap', 'film', true],
    ],
  },
];
