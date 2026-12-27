// Golden rows and stories: what's drawn and how, what's in reach, and zooming with one finger (js/core/map/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { GameState } from '../../js/core/map/game-state.js';
import { beamsFor, recognised, renderSet, sizeAt } from '../../js/core/map/render-set.js';
import { TapZoom } from '../../js/core/map/tap-zoom.js';
import { north } from './kit.js';

const poi = (id, metres, kind = 'green') => ({ id, lat: north(metres), lng: -0.1, kind });

export const tables = {
  // Budgets: places get at least half (rounded up), what they don't use goes to wildlife, and landmarks come on top.
  'renderSet.renderSet': {
    ask: (what, limits, before) => {
      const items = what.map(([id, d, live]) => ({ id, d, live: !!live, place: id[0] !== 'w', landmark: id[0] === 'L' }));
      return [...renderSet(items, limits, CONFIG.RENDER, new Map(Object.entries(before)))];
    },
    rows: [
      [[['p1', 200], ['p2', 210], ['p3', 220], ['p4', 230], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230]], { radiusM: 1000, landmarkM: 1000, max: 5 }, {}],
      [[['p1', 200], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230], ['w5', 240]], { radiusM: 1000, landmarkM: 1000, max: 5 }, {}],
      [[['w1', 300], ['p1', 200], ['w2', 100]], { radiusM: 1000, landmarkM: 1000, max: 2 }, {}], // in any order
      [[['p1', 200], ['p2', 210], ['p3', 220], ['p4', 230], ['w1', 300]], { radiusM: 1000, landmarkM: 1000, max: 4 }, {}],
      [[['p1', 1000], ['p2', 1000.1], ['w1', 1000], ['w2', 1000.1], ['L1', 1500], ['L2', 2000], ['L3', 2000.1]], { radiusM: 1000, landmarkM: 2000, max: 9 }, {}],
      [[['L1', 900], ['L2', 1000.1]], { radiusM: 1000, landmarkM: 500, max: 9 }, {}],
      [[['L1', 100], ['p1', 200], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230], ['w5', 1100]], { radiusM: 1000, landmarkM: 1000, max: 4 }, {}], // only what's within the circle counts
      [[...Array.from({ length: 34 }, (_, i) => [`${i % 2 ? 'w' : 'p'}${i}`, 10 + i]), ['w99', 99, true]], { radiusM: 1000, landmarkM: 1000, max: 99 }, {}], // no more than so many whole models
      [[['w1', 115], ['w2', 115.1], ['w3', 145], ['w4', 145.1], ['w5', 575], ['w6', 575.1], ['w7', 625], ['w8', 625.1], ['w9', 900, true]], { radiusM: 1000, landmarkM: 1000, max: 99 }, { w3: 'full', w4: 'full', w7: 'model', w8: 'full' }],
    ],
  },
  'renderSet.sizeAt': { ask: (d, zoom, quiet) => sizeAt(d, zoom, CONFIG.RENDER, quiet), rows: [0, 130, 400, 1000, 2400, 5000].flatMap((d) => [[1], [1.5], [3], [1.5, 1], [1.5, 0.5]].map((more) => [d, ...more])) },
  // Which animals you recognise: near enough, for sure, or known from before.
  'renderSet.recognised': {
    ask: (animals, before) => [...recognised(animals.map(([id, d, sure]) => ({ id, d, sure: !!sure })), CONFIG.RENDER, new Set(before))],
    rows: [
      [[['a', 0], ['b', CONFIG.RENDER.KNOW_M], ['c', CONFIG.RENDER.KNOW_M + 0.1], ['d', 900, true]], []],
      [[['a', 900], ['b', 900]], ['b', 'gone']],
      [[], ['b']],
    ],
  },
  'renderSet.beamsFor': {
    ask: (list, spacingM) => [...beamsFor(list.map(([id, metres, rank]) => ({ id, rank, lat: 51.5 + metres / 111195, lng: -0.1 })), spacingM)],
    rows: [
      [[['b', 0, 0], ['a', 10, 0], ['c', 20, 0]], 90], // the same rank: the first by id
      [[['b', 0, 0], ['a', 10, 0], ['c', 20, 1]], 90],
      [[['a', 0, 1], ['b', 89.9, 1], ['c', 90.1, 1]], 90],
      [[['a', 0, 1], ['a', 200, 1], ['Z', 0, 1]], 90],
      [[['a', 0, 3], ['b', 300, 4], ['c', 650, 3], ['d', 750, 3]], 400], // the rarest of a neighbourhood
    ],
  },
};

export const classes = {
  TapZoom: { new: () => new TapZoom(CONFIG.CAMERA.TAP_ZOOM) },
  GameState: {
    new: () => new GameState({ proximityRadiusM: CONFIG.PROXIMITY.RADIUS_M, hysteresisM: CONFIG.PROXIMITY.HYSTERESIS_M, kinds: CONFIG.POI_KINDS }),
    events: ['poi:enter', 'poi:exit'],
    setPlayer: (it, lat, lng) => it.setPlayer({ lat, lng }),
    nearestOf: (it, many) => it.nearestOf(() => true, many).map(({ poi, distanceM }) => [poi.id, distanceM]),
    nearIds: (it) => [...it.nearIds],
    distances: (it) => [...it.distances],
  },
};

export const stories = [
  {
    title: 'Zooming with one finger',
    of: 'TapZoom',
    steps: [
      ['down', 100, 200, 0], ['move', 300], ['up', 50], // the first touch is an ordinary one
      ['tapped', 100, 200, 50], ['down', 110, 205, 350], ['move', 208], ['move', 209], ['move', 273], ['move', 241], ['up', 900], // slides: closer, then a bit back
      ['tapped', 100, 200, 1000], ['down', 100, 200, 1300], ['up', 1600], // a double tap: one step closer
      ['tapped', 100, 200, 2000], ['down', 100, 200, 2100], ['up', 2401], // it only rested there
      ['tapped', 100, 200, 3000], ['down', 100, 200, 3301], ['tapped', 100, 200, 3400], ['down', 140, 200, 3500], ['cancel'], ['move', 500], ['move', 600], ['up', 3600], // too late; just near enough, but a second finger came
      ['tapped', 100, 200, 4000], ['down', 129, 229, 4100], ['down', 100, 200, 4200], // too far away, and that forgets the first
      ['tapped', 100, 200, 5000], ['down', 100, 200, 5100], ['move', 72], ['up', 5150], ['down', 100, 72, 5200], // up: further away. A slide isn't a first tap
    ],
  },
  {
    title: 'In reach, and out of it again',
    of: 'GameState',
    steps: [
      ['setPois', [poi('a', 99.9), poi('b', 100.1), poi('c', 249, 'farm'), poi('d', -30, 'fountain')]], ['nearIds'], ['nearestOf', 9], ['setPlayer', 51.5, -0.1], ['nearIds'], ['nearestOf', 9], ['nearestOf', 1],
      ['setPlayer', north(-4), -0.1], ['setPlayer', north(-4.2), -0.1], ['setPlayer', 51.5, -0.1], ['isNear', 'a'], ['isNear', 'b'], ['reachOf', poi('a', 0)], ['reachOf', poi('c', 0, 'farm')],
      ['setPois', [poi('b', 100.1), poi('c', 249, 'farm'), poi('e', 60)]], ['nearIds'], ['distances'],
      ['setProximityRadius', 50], ['setProximityRadius', 0], ['reachOf', poi('a', 0)], ['setPois', []], ['nearestOf', 1],
    ],
  },
];
