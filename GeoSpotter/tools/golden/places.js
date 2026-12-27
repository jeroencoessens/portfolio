// Golden rows and stories: which places there are, farms, symbolic scenes, and stamps (js/core/places/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { farmsAround } from '../../js/core/places/farms.js';
import { Passport } from '../../js/core/places/passport.js';
import { blockOf, cellAt, cellDistanceM, cellsAround, nextCells } from '../../js/core/places/place-cells.js';
import { mergePlaces, withoutFarmSheds } from '../../js/core/places/places.js';
import { generateScenes, sceneSpot } from '../../js/core/places/scenes.js';
import { bands, byMetres, CAMDEN, digest, orUnknown, SEED, stubMap, T0, VIC } from './kit.js';

/** The middles of the sides and the corners of a square around a point, starting in the north. */
const allRound = (metres) => [[metres, 0], [metres, metres], [0, metres], [-metres, metres], [-metres, 0], [-metres, -metres], [0, -metres], [metres, -metres]];

const place = (id, [lat, lng], name, kind, more) => ({ id, lat, lng, name, kind, ...more });
const KEW = { id: 'osm:way/7', name: 'Kew Gardens', kind: 'green', lat: 51.4787, lng: -0.2956 };
const VIC_PARK = { id: 'osm:way/8', name: 'Vic park', kind: 'green', lat: 41.93, lng: 2.2545 };

export const tables = {
  // Which cells of the world to ask for: west and south of zero too, and high up north where they're narrow.
  'placeCells.cellAt': { ask: (lat, lng) => cellAt(lat, lng, 0.01), rows: [[51.5313, -0.16], [51.5399, -0.1501], [-33.8688, 151.2093], [0, 0], [-0.0001, -0.0001]] },
  'placeCells.cellDistanceM': { ask: (key, lat, lng) => cellDistanceM(key, lat, lng, 0.01), rows: [['5153_-17', 51.5313, -0.16], ['-1_-1', 0, 0]] },
  'placeCells.cellsAround': { ask: (lat, lng, metres) => cellsAround(lat, lng, metres, 0.01), rows: [[51.5313, -0.16, 500], [51.535, -0.165, 100], [0, 0, 1000], [-33.8688, 151.2093, 1000], [69.65, 18.96, 1000]] },
  'placeCells.nextCells': {
    ask: (keys, lat, lng) => nextCells(keys, lat, lng, 0.01),
    rows: [
      [cellsAround(51.5313, -0.16, 1000, 0.01), 51.5313, -0.16], [cellsAround(51.5313, -0.16, 1000, 0.01), 51.5389, -0.1689], [['5153_-17'], 51.5313, -0.16],
      [['5153_-17', '5153_-15', '5155_-17'], 51.5313, -0.16], [['5153_-17', '5154_-18', '5152_-17', '5152_-16'], 51.5313, -0.16], [['5153_-17', '5154_-18', '5154_-17', '5152_-16'], 51.5313, -0.16],
      [['5153_-17', '5152_-18', '5152_-17', '5153_-18', '5154_-17'], 51.5313, -0.16],
    ],
  },
  'placeCells.blockOf': { ask: (keys) => blockOf(keys, 0.01), rows: [[['5153_-17']], [['5153_-17', '5154_-18']], [['-1_-1', '0_0', '-1_0']]] },
  // The same name within 60 m, or the same kind within 15 m, is the same place: also across the borders of the buckets.
  'places.mergePlaces': {
    ask: (...lists) => mergePlaces(...lists).map((p) => p.id),
    rows: [
      ...[59, 61].map((metres) => [[place('osm:node/1', [51.4999999, -0.1000001], 'Kew', 'green')], allRound(metres / Math.SQRT2).map((at, i) => place(`tiles:${i}`, byMetres(51.4999999, -0.1000001, at), 'KEW', 'wild'))]),
      ...[59, 61].map((metres) => [[place('osm:node/1', [51.5, -0.1], 'Kew', 'green')], [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map((at, i) => place(`tiles:${i}`, byMetres(51.5, -0.1, at), 'KEW', 'wild'))]),
      ...[59, 61].map((metres) => [[place('osm:node/1', [69.65, 18.96], 'Prestvannet', 'water')], allRound(metres / Math.SQRT2).map((at, i) => place(`tiles:${i}`, byMetres(69.65, 18.96, at), 'Prestvannet', 'wild'))]), // far north a degree of longitude is short
      ...[14.8, 15.2].map((metres) => [[place('osm:node/1', [51.5, -0.1], 'Tap', 'fountain')], [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map((at, i) => place(`tiles:${i}`, byMetres(51.5, -0.1, at), 'Well', 'fountain'))]),
      [[place('osm:node/1', [51.5, -0.1], '', 'green')], [place('osm:node/2', [51.5002, -0.1], '', 'wild')]], // no name isn't the same name
      [[place('osm:node/1', [51.5, -0.1], 'Kew', 'green')], [place('osm:node/2', [51.6, -0.1], 'Lake', 'water')], [place('osm:node/2', [51.7, -0.1], 'Pond', 'water')]], // the same id, elsewhere
    ],
  },
  'places.withoutFarmSheds': {
    ask: (places, farms, metres) => withoutFarmSheds(places, farms, metres).map((p) => p.id),
    rows: [[[190, 199.9, 200.1, 210].map((m) => place(`osm:way/${m}`, byMetres(51.5, -0.1, [m, 0]), 'Shed', 'exploitation', { shed: true })), [{ lat: 51.5, lng: -0.1 }], 200]],
  },
  // Farms are listed by whole degree: look in the neighbours too, near a border and near a pole.
  'farms.farmsAround': {
    ask: (cells, lat, lng, radiusM) => farmsAround(cells, lat, lng, radiusM),
    rows: [[51.0002, 0.0002], [50.9998, -0.0002], [51.5, 0.5]].map(([lat, lng]) => [{ '51_0': [10, 10, 'e', 12, 14, 'u'], '51_-1': [10, 9990, 'p'], '50_0': [9990, 10, 's'], '50_-1': [9990, 9990, 'b'] }, lat, lng, 400])
      .concat([[{ '89_10': [9000, 0, 'e'], '89_12': [9000, 0, 'p', 8990, 5, 'c'] }, 89.9, 11, 5000]]),
  },
  'scenes.generateScenes': {
    ask: (lat, lng, hours) => digest(generateScenes({ seed: SEED, lat, lng, timeMs: T0 + hours * 3600e3, biomeAt: bands, rules: CONFIG.SCENES }).scenes.map((s) => `${s.id}/${s.kind}/${s.land}/${Math.round(s.expiresAt)}`)),
    rows: [[51.5313, -0.16, 0], [51.5313, -0.16, 2], [-33.86, 151.2, 0], [0.01, 0.01, 0], [69.65, 18.96, 0]],
  },
  'scenes.sceneSpot': {
    ask: (boxes, iy, ix) => orUnknown(sceneSpot({ seed: SEED, iy, ix, slot: 164000, biomeAt: stubMap(boxes, 'park'), rules: CONFIG.SCENES })),
    rows: [[[], 11473, -22], [[[null, 51, -1, 52, 1]], 11473, -22], [[['urban', 51, -1, 52, -0.1], ['water', 51, -0.1, 52, 1]], 11474, -23], [[], -7541, 27955], [[['urban', 51.5346, -0.1567, 51.5349, -0.1563], ['water', 51, -1, 52, 1]], 11473, -22]], // the last: only a seventh try would be on land
  },
  'scenes.knownSpot': {
    // Now, with map data only west of a meridian, and some hours later with all of it: what was remembered each time, and that it changes nothing.
    ask: (meridian, hours) => {
      const spots = new Map();
      const at = (h, biomeAt, known) => generateScenes({ seed: SEED, lat: 51.5313, lng: -0.16, timeMs: T0 + h * 3600e3, biomeAt, rules: CONFIG.SCENES, spots: known });
      const first = at(0, (lat, lng) => (lng < meridian ? bands(lat, lng) : undefined), spots);
      const known = spots.size;
      const again = at(hours, bands, spots);
      return [first.pending, known, spots.size - known, JSON.stringify(again) === JSON.stringify(at(hours, bands))];
    },
    rows: [[1, 0], [1, 1], [-0.16, 0], [-0.16, 4], [-1, 0]],
  },
};

export const classes = {
  Passport: { new: (store) => new Passport({ store }), events: ['changed'] },
};

export const stories = [
  {
    title: 'Stamps',
    of: 'Passport',
    steps: [
      ['hasPlace', KEW.id], ['setArea', KEW.id, CAMDEN, T0], ['stampPlace', KEW, T0], ['setArea', KEW.id, null, T0], ['unnamed'], ['stampPlace', VIC_PARK, T0 + 1], ['stampPlace', KEW, T0 + 1], ['unnamed'],
      ['setArea', KEW.id, CAMDEN, T0 + 1], ['setArea', KEW.id, CAMDEN, T0 + 2], ['unnamed'], ['stampPlace', KEW, T0 + 3], ['setArea', KEW.id, VIC, T0 + 4], ['hasPlace', KEW.id],
      ['document', 'red-fox', null, T0], ['document', 'red-fox', VIC, T0 - 5000], ['document', 'red-fox', VIC, T0 + 1], ['document', 'red-fox', { id: 'hamlet:Kew', name: 'Kew', kind: 'hamlet' }, T0 + 9],
      ['areasWith', 'red-fox'], ['areasWith', 'mallard'], ['placeCount'], ['areaCount'],
    ],
  },
  {
    title: 'Stamps from a save without areas',
    of: 'Passport',
    save: { places: { [KEW.id]: { name: 'Kew Gardens', kind: 'green', area: null, firstAt: 1, lastAt: 1, count: 1 } } },
    steps: [['placeCount'], ['areaCount'], ['unnamed'], ['stampPlace', KEW, T0], ['unnamed'], ['setArea', KEW.id, CAMDEN, T0 + 1], ['reset'], ['areaCount']], // nobody knew where it was, until you came back
  },
];
