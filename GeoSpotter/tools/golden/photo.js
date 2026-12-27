// Golden rows and stories: the photo game (js/core/photo/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { isStill } from '../../js/core/wildlife/groups.js';
import { Stroke, fitCircle } from '../../js/core/photo/circle.js';
import { cameraOf, exposureOf, exposureWords } from '../../js/core/photo/exposure.js';
import { explains, firstHint, shotList, whatHelps } from '../../js/core/photo/hints.js';
import { PhotoSession } from '../../js/core/photo/photo-session.js';
import { sceneOf } from '../../js/core/photo/photo-scene.js';
import { beatOf, bonusesFor, chanceOf, develop, goodLight, nervousnessStep, orbitMoving, photoRewards, ringAt, shotOf, windowOf } from '../../js/core/photo/photo.js';
import { RAD } from '../../js/core/base/maths.js';
import { ATMOSPHERE } from '../../js/data/world/atmosphere.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { ENTRY, luck } from './kit.js';

const film = (id) => CONFIG.ITEMS[id].film;

// A shot at a middling animal by day, on plain film; the rows of chanceOf change one thing at a time.
const SHOT = { rarity: 2, shy: 3, plant: false, nervous: 0.15, calm: 1, daylight: 'day', light: false, moment: false, scented: false };
// The start of an encounter with everything told already; the rows of firstHint change what's new to you.
const MET = { plant: false, sunny: true, photos: 20, approach: 'wary', newApproach: false, scents: 0, scented: 1, drawn: 9, shown: false, chance: 0.7 };

/**
 * Where a finger goes that draws round the middle of a phone's screen: n steps from the top, over so many degrees (negative: to the left).
 * round: (angle, share of the way) → how far from the middle, in parts of the screen's narrow side
 */
const drawn = (n, degrees, round) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [share, angle] = [i / n, ((degrees * i) / n) * RAD];
    const r = round(angle, share);
    return { x: 0.5 + r * Math.sin(angle), y: 1 - r * Math.cos(angle) };
  });
const oval = (angle) => 0.3 / Math.hypot(Math.sin(angle), Math.cos(angle) / 0.8);
const adds = (points) => points.map(({ x, y }) => ['add', x, y]);
const LOOK = [['share'], ['closed'], ['enough'], ['round'], ['grade']];

export const tables = {
  'photo.ringAt': { ask: (phase, plant) => ringAt(phase, plant, CONFIG.SNAP), rows: [false, true].flatMap((plant) => [0, 0.25, 0.5, 0.6, 0.75, 1].map((phase) => [phase, plant])) },
  'photo.beatOf': {
    ask: (rarity, approach, nervous, plant) => beatOf({ rarity, approach, nervous }, plant, CONFIG.SNAP),
    rows: [...[1, 2, 3, 4].map((rarity) => [rarity, 'wary', 0, false]), [1, 'quick', 0, false], [1, 'night', 0.15, false], [4, 'quick', 1, false], [1, 'scenic', 0, true]],
  },
  'photo.windowOf': { ask: (rarity, plant) => windowOf(rarity, plant, CONFIG.SNAP), rows: [[1, false], [2, false], [3, false], [4, false], [4, true]] },
  // A tap, by how well it was timed; and circles, by how round they are, off the beat and on it.
  'photo.shotOf': {
    ask: (d, w, how) => shotOf(d, w, how, CONFIG.SNAP),
    rows: [
      ...[{}, { plant: true }].flatMap((how) => [0.0119, 0.012, 0.0499, 0.05, 0.0999, 0.1, 0.5].map((d) => [d, 0.1, how])),
      ...[0, 0.5, 0.6, 0.69, 0.7, 0.79, 0.8, 0.91, 0.92, 1].map((circle) => [0.5, 0.1, { circle }]), ...[0.0499, 0.05].map((d) => [d, 0.1, { circle: 0.8 }]), [0, 0.2, { circle: 0.95, plant: true }],
    ],
  },
  'photo.chanceOf': {
    ask: (more, id) => chanceOf({ ...SHOT, ...more, film: film(id) }, CONFIG.SNAP),
    rows: [
      ...[1, 2, 3, 4].flatMap((rarity) => [1, 5].map((shy) => [{ rarity, shy }, 'film'])),
      ...[{ nervous: 0 }, { nervous: 1 }, { calm: 1.25 }, { light: true }, { moment: true }, { scented: true }, { sure: 0.5 }, { sure: 2.2 }, { tries: 1 }, { tries: 4 }, { plant: true, nervous: 1 }].map((more) => [more, 'film']),
      ...['day', 'twilight', 'night'].flatMap((daylight) => ['film', 'film800', 'film3200'].map((id) => [{ daylight }, id])),
      [{ rarity: 4, shy: 5, nervous: 0.05, light: true, moment: true, scented: true, sure: 4.5 }, 'film3200'],
    ],
  },
  'photo.develop': { ask: (roll, chance) => develop(roll, chance, CONFIG.SNAP), rows: [[0, 0.5], [0.49, 0.5], [0.5, 0.5], [0.6, 0.5], [0.7, 0.5], [0.99, 0.5], [0.5, 0.89], [0.5, 0.9], [0.95, 0.9], [0.999, 1]] },
  'photo.bonusesFor': {
    ask: (ease, moment, zoom, light, circle, beat, plant) => bonusesFor({ ease, moment, zoom, light, circle, beat }, plant, CONFIG.SNAP),
    rows: [
      [true, true, 0.7, true, 0.9, true, false], [false, false, 0.69, false, null, false, false], [true, false, 0.5, false, null, false, false], [false, false, 0.5, false, 0.7, false, false], [false, false, 0.5, false, 0.69, true, false],
      [true, true, 1, true, 1, true, true], [false, true, 1, false, null, false, true],
    ],
  },
  'photo.orbitMoving': { ask: (degPerS) => orbitMoving(degPerS, CONFIG.SNAP), rows: [[0], [60], [119.9], [120], [240], [-90]] },
  // Half a second of coming close, walking around it, both, and holding back; and the first two while you smell of the place.
  'photo.nervousnessStep': {
    ask: (approach, nervous, zoom, moving, scented) => nervousnessStep(nervous, { zoom, moving, approach, scented }, 0.5, CONFIG.SNAP),
    rows: Object.keys(CONFIG.SNAP.APPROACH).flatMap((a) => [[a, 0.1, 1, 0], [a, 0.1, 0.35, 1.5], [a, 0.5, 0.8, 0.3], [a, 0.5, 0.2, 0], [a, 0.01, 0.2, 0], [a, 0.99, 1, 1]].map((row) => [...row, false])).concat([['wary', 0.1, 1, 0, true], ['wary', 0.1, 0.35, 1.5, true]]),
  },
  // A portrait (nobody took a photo), a photo of before its view was kept, and one with it.
  'photoScene.sceneOf': {
    ask: (id, look, photo) => sceneOf(ENTRY(id), look, photo, CONFIG, { ATMOSPHERE, REGIONS }),
    rows: [
      ...[['red-fox', 'classic'], ['toco-toucan', 'shiny'], ['tawny-owl', 'dusky'], ['laying-hen', 'classic']],
      ['red-fox', 'classic', { biome: 'forest', season: 'winter', daylight: 'night', weather: 'snow', bonuses: ['moment'] }],
      ['mallard', 'golden', { biome: 'water', season: 'spring', daylight: 'twilight', weather: null, bonuses: ['hand', 'light'], view: { facing: 350, yaw: 12, zoom: 0.8, seed: 77, zone: 'temperate', ground: 'frost', sun: { azimuth: 200, altitude: -3 } } }],
    ],
  },
  'photo.goodLight': { ask: (sunAltitude, sunBehindDeg) => goodLight({ sunAltitude, sunBehindDeg }, CONFIG.SNAP), rows: [[-4, 0], [-3.9, 0], [40, 59.9], [40, 60], [40, 180]] },
  'photo.photoRewards': {
    ask: (rarity, shy, first, tier, bonuses, id, more) => photoRewards({ rarity, shy, first, tier, bonuses, film: id, ...more }, CONFIG),
    rows: [
      ...[1, 2, 3, 4].flatMap((rarity) => [[rarity, 1, true, 'clear', [], 'film800'], [rarity, 1, false, 'sharp', ['light'], 'film'], [rarity, 5, false, 'perfect', ['ease', 'moment', 'closeup', 'light', 'hand', 'beat'], 'film3200']]),
      ...[1, 2, 3, 4, 5].map((shy) => [1, shy, false, 'clear', [], 'film']),
      ...['clear', 'sharp', 'perfect'].map((tier) => [2, 1, false, tier, [], 'film', { plant: true }]), [2, 1, true, 'perfect', [], 'film', { plant: true, guest: true }], [3, 4, false, 'perfect', ['ease'], 'film', { guest: true }],
    ],
  },
  // The more photos you've taken, the fewer hints. By day and at night (no sun: no good light), of an animal and of a plant.
  'hints.firstHint': {
    ask: (more) => firstHint({ ...MET, ...more }, CONFIG.SNAP),
    rows: [
      ...[0, 1, 2, 5, 6, 7, 8, 9, 12, 13].flatMap((photos) => [{ photos }, { plant: true, photos }]),
      ...[1, 2, 6, 13].flatMap((photos) => [{ photos, newApproach: true }, { plant: true, photos, newApproach: true }]), { plant: true, photos: 3, newApproach: true }, { plant: true, photos: 4 },
      ...[6, 7, 8].flatMap((photos) => [{ sunny: false, photos }, { plant: true, sunny: false, photos }]),
      ...[{ scents: 1, scented: 0 }, { photos: 21, scents: 1, scented: 0 }, { photos: 21, scents: 1 }, { photos: 21, scented: 0 }, { photos: 21, plant: true, scents: 1, scented: 0 }, { photos: 0, scents: 1, scented: 0 }], // a scent, for who never used one
      ...[2, 3, 30].flatMap((photos) => [{ photos, drawn: 0 }, { photos, drawn: 0, plant: true }]), { photos: 30, drawn: 0, shown: true }, // a circle, for who never drew one…
      ...[1, 2, 3].map((n) => ({ photos: 30, drawn: n })), { photos: 30, drawn: 1, plant: true }, // …and when to close it
      ...[{ photos: 5, chance: 0.44 }, { photos: 5, chance: 0.45 }, { photos: 12, chance: 0.1 }, { photos: 13, chance: 0.1 }],
      ...[true, false].flatMap((sunny) => [{ sunny, approach: 'night', newApproach: true }, { sunny, approach: 'night', photos: 4 }]),
    ].map((row) => [row]),
  },
  'hints.shotList': { ask: (id) => shotList(ENTRY(id), CONFIG), rows: [['red-fox'], ['mallard'], ['tawny-owl'], ['english-oak'], ['fly-agaric']] },
  'hints.whatHelps': {
    ask: (edgy, faster, scents, scented, circle) => whatHelps({ edgy, faster, scents, scented, circle }, CONFIG.SNAP),
    rows: [[true, true, 3, false, null], [false, true, 3, false, null], [false, false, 3, false, null], [false, false, 3, true, null], [false, false, 0, false, null], [false, true, 3, false, 0.69], [false, true, 3, false, 0.7], [false, false, 0, false, 0.79], [false, false, 0, false, 0.8]],
  },
  'hints.explains': {
    ask: (bonus, plant, sunny, photos) => explains(bonus, { plant, sunny, photos }, CONFIG.SNAP),
    rows: [
      ...[['moment', 1], ['ease', 2], ['closeup', 2], ['light', 3]].flatMap(([bonus, from]) => [[bonus, false, true, from - 1], [bonus, false, true, from], [bonus, false, true, 12], [bonus, false, true, 13]]),
      ['light', true, true, 0], ['moment', true, true, 5], ['light', false, false, 5], ['light', true, false, 5], ['hand', false, true, 5], ['beat', true, true, 5],
    ],
  },
  'circle.fitCircle': {
    ask: (points) => fitCircle(points),
    rows: [drawn(8, 315, () => 0.3), drawn(8, -180, () => 0.2), drawn(12, 330, oval), drawn(8, 400, (_, share) => 0.3 - 0.1 * share), [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.2 }, { x: 0.4, y: 0.4 }], [{ x: 0.3, y: 0.3 }]].map((points) => [points]),
  },
  // What the camera did: every approach by day, wide and close, and one of them in every light, weather and film.
  'exposure.exposureOf': {
    ask: (approach, zoom, daylight, weather, iso) => {
      const e = exposureOf({ approach, zoom, daylight, weather, iso }, CONFIG.SNAP);
      return [e, exposureWords(e)];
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
      ['red-fox', { film: 'film', daylight: 'day' }], // without how it was taken…
      ['red-fox', { daylight: 'day', view: { zoom: 0.5 } }], ['red-fox', { film: 'film', view: { zoom: 0.5 } }], // …without the film, and without the time of day
    ],
  },
};

export const classes = {
  Stroke: { new: () => new Stroke(CONFIG.SNAP.CIRCLE) },
  PhotoSession: {
    new: (store, id, more, numbers) =>
      new PhotoSession({ ...ENTRY(id), plant: isStill(CONFIG.GROUPS, ENTRY(id)), ...more, rules: CONFIG.SNAP, rand: luck(numbers) }),
    chance: (it, id, light, shot) => it.chance({ film: film(id), light }, shot),
    snap: (it, id, light, circle) => {
      const seen = it.hold(circle !== undefined); // null: the shutter rests
      return seen && it.snap(seen, { film: film(id), light }, circle);
    },
  },
};

export const stories = [ // steps of an eighth of a second and such, so their sums are exact
  {
    title: 'A fox: zoom, nerves, a miss and a moment',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', {}, [0.5]],
      ['beat'], ['ready'], ['hold'], ['update', 0.125], ['ring'], ['release'], ['update', 0.125], ['ring'], ['zoomBy', 0.3], ['zoom'], ['zoomBy', 0.05], ['zoom'], ['zoomBy', 9], ['zoom'], ['zoomBy', -9], ['zoom'], ['zoomBy', 0.5], ['zoomBy', 0.5],
      ['orbitBy', 10], ['orbitBy', -10], ['update', 0], ['moving'], ['update', 0.125], ['orbitSpeed'], ['moving'], ['nervous'], ['update', 0.125], ['moving'], ['nervous'], ['ease'],
      ['snap', 'film', false], ['misses'], ['nervous'], ['ease'], ['ready'], ['hold'], ['hold', true], ['release'], { do: ['update', 0.125], times: 3 }, ['ready'], ['ring'], ['update', 0.125], ['ready'], ['ring'],
      ['zoomBy', -1], { do: ['update', 0.125], times: 13 }, ['moment'], ['posing'], ['update', 0.125], ['moment'], ['posing'], { do: ['update', 0.125], times: 12 }, ['moment'], ['posing'], ['update', 0.125], ['moment'], ['hold'], ['release'], ['update', 0.125], ['hold'], ['release'], ['nextMoment'],
      ['zoomBy', 1], ['edgy'], ...[1, 2, 3, 4, 5].flatMap(() => [['orbitBy', 90], ['update', 0.25]]), ['nervous'], ['edgy'], ['restless'],
      { do: ['update', 0.25], times: 16 }, ['nervous'], ['restless'], ['moment'], ['nextMoment'], ['beat'], // too nervous for the moment that was due; and its heart beats faster
      ['zoomBy', -1], { do: ['update', 0.25], times: 30 }, ['nervous'], ['ease'], // calm again, but you did worry it
      ['new', 'red-fox', {}, [0.5]], { do: ['update', 0.015625], times: 56 }, ['ring'], ['hold'], ['ring'], // a finger that came down a moment late: the ring goes back to where you saw it
    ],
  },
  {
    title: 'A fox: the ring lands, it moves, and then it holds still',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', { shy: 4 }, [0.9, 0.1]], ['chance', 'film', false], ['chance', 'film', false, { sure: 2.2 }],
      ...[1, 2, 3, 4, 5].flatMap(() => [{ do: ['update', 0.0625], times: 2 }, ['ring'], ['distance']]), ['snap', 'film', false], ['misses'], ['nervous'],
      ['update', 0.25], ['ring'], ['settle'], ['ring'], ['nervous'], { do: ['update', 0.0625], times: 11 }, ['ring'], ['snap', 'film3200', true],
      ['update', 0.5], ['ring'], // it's yours: the ring stays where it was
    ],
  },
  {
    title: 'A fox and four circles: rough, okay, okay on the beat, and nearly perfect',
    of: 'PhotoSession',
    steps: [[2, 0.45], [2, 0.8], [13, 0.8], [13, 0.97]].flatMap(([times, circle]) => [['new', 'red-fox', {}, [0.5]], { do: ['update', 0.0625], times }, ['ring'], ['snap', 'film', false, circle], ['misses']]), // none of them is a miss
  },
  {
    title: 'A circle to the right, all the way round',
    of: 'Stroke',
    steps: [['new'], ...LOOK, ...adds(drawn(24, 400, () => 0.3)).flatMap((add, i) => ([2, 3, 12, 20, 22].includes(i) ? [add, ...LOOK] : [add])), ...LOOK, ['length'], ['fit']],
  },
  {
    title: 'An oval to the left, and the finger lifts too soon',
    of: 'Stroke',
    steps: [['new'], ...adds(drawn(20, -320, oval)).flatMap((add, i) => ([4, 10, 18].includes(i) ? [add, ...LOOK] : [add])), ...LOOK, ['length']],
  },
  {
    title: 'What is no circle: a straight line, a bend, a scribble, to and fro; and a corner that turns into one',
    of: 'Stroke',
    steps: [
      ['new'], ...[0, 1, 2, 3, 4].map((i) => ['add', 0.2 + 0.1 * i, 0.8 + 0.001 * (i % 2)]), ['share'], ['grade'],
      ['new'], ...adds(drawn(10, 40, () => 0.8)), ['share'],
      ['new'], ...adds(drawn(16, 720, () => 0.06)), ['share'], ['length'],
      ['new'], ['add', 0.3, 0.8], ['add', 0.6, 0.8], ['share'], ['add', 0.62, 0.9], ['add', 0.62, 1.1], ['share'], ['add', 0.5, 1.15], ['add', 0.3, 1.1], ['add', 0.25, 0.95], ...LOOK, ['add', 0.3, 0.8], ['add', 0.4, 0.8], ...LOOK,
      ['new'], { do: ['add', 0.2, 0.5], times: 1 }, ...Array.from({ length: 14 }, (_, i) => ['add', i % 2 ? 0.2 : 0.6, 0.5 + i * 0.002]), ['share'], ['length'], ['add', 0.9, 0.9], ['length'], // up and down for ever
    ],
  },
  {
    title: 'Lines that waver, and how far round they are on the way: a wave, a bend that gets wider, and dented circles',
    of: 'Stroke',
    steps: [
      Array.from({ length: 30 }, (_, i) => ({ x: 0.2 + 0.012 * i, y: 0.5 + 0.01 * Math.sin(0.217 * i) })), Array.from({ length: 30 }, (_, i) => ({ x: 0.2 + 0.012 * i, y: 0.5 + 0.05 * Math.sin(0.108 * i) })),
      drawn(40, 200, (angle) => 0.25 * (1 + 0.2 * Math.sin(5 * angle))), drawn(40, -300, (angle, share) => 0.2 + 0.25 * share), drawn(60, 380, (angle) => 0.09 * (1 + 0.1 * Math.sin(3 * angle))),
      ...[0.18, 0.25].map((deep) => drawn(60, 350, (angle) => 0.25 * (1 + deep * Math.sin(7 * angle)))),
    ].flatMap((points) => [['new'], ...adds(points).flatMap((add, i) => (i % 2 ? [add, ['share']] : [add])), ['share'], ['grade'], ['length']]),
  },
  {
    title: 'A scent: it calms down, minds you less, and soon looks up',
    of: 'PhotoSession',
    steps: [
      ['new', 'roe-deer', { shy: 5 }, [0.5]], ['zoomBy', 0.6], { do: ['update', 0.25], times: 6 }, ['nervous'], ['ease'], ['chance', 'film', false], ['nextMoment'],
      ['scent'], ['scented'], ['nervous'], ['ease'], ['nextMoment'], ['chance', 'film', false], { do: ['update', 0.25], times: 6 }, ['nervous'], ['moment'],
      ['new', 'roe-deer', {}, [0.5]], { do: ['update', 0.25], times: 9 }, ['scent'], ['nextMoment'], ['nervous'], // it was about to look up anyway…
      ['new', 'roe-deer', {}, [0.5]], { do: ['update', 0.25], times: 12 }, ['nextMoment'], ['scent'], ['nextMoment'], // …and here it wasn't
    ],
  },
  {
    title: 'The same fox: by night, and with a buddy that calms it',
    of: 'PhotoSession',
    steps: [{}, { daylight: 'night' }, { calm: 1.25 }].flatMap((more) => [['new', 'red-fox', { shy: 3, ...more }, [0.5]], ['chance', 'film', false], ['chance', 'film3200', false], ['chance', 'film', true, { moment: true, sure: 1.5 }]]),
  },
  {
    title: 'A shy fox you tried twice before: every film that comes to nothing makes the next one surer',
    of: 'PhotoSession',
    steps: [
      ['new', 'red-fox', { shy: 5, tries: 2 }, [0.99, 0.99, 0]], ['chance', 'film', false], ['snap', 'film', false], ['tries'], ['chance', 'film', false], // a miss…
      { do: ['update', 0.125], times: 10 }, ['snap', 'film', false, 0.6], ['tries'], ['settle'], ['chance', 'film', false], ['snap', 'film', false, 0.6], ['tries'], ['snap', 'film', false, 0.95], ['tries'], // …it moves, twice, and then it's sharp
    ],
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
      ['ring'], ['distance'], ['snap', 'film', true], ['settle'], ['zoomBy', 1], ['zoom'], ['orbitBy', 200], { do: ['update', 0.125], times: 24 }, ['nervous'], ['ease'], ['moment'], ['chance', 'film', false], ['ring'], ['snap', 'film', false], ['misses'],
      ['settle'], { do: ['update', 0.125], times: 8 }, ['ring'], ['snap', 'film', true, 0.75],
    ],
  },
];
