// Golden tables: rules that answer one question, each with the questions and the answers in the file
// (tools/golden/tables.json): {"photo.shotTier": [[[0.05, 0.16, false], "perfect"], …]}.
//
// A port knows a rule by its name and asks it every question in the file, so a row added here is checked there without any
// work, and a rule it doesn't know yet makes its test fail. Mostly borders: what happens exactly at, just before and just
// after the point where the answer changes. tools/mutate.py shows which changes to a rule nobody would notice.
//
// What goes in a row is plain JSON: a species by its id, a map as rectangles (stubMap) and luck as a list of numbers.

import { CONFIG } from '../js/config.js';
import { ATMOSPHERE } from '../js/data/atmosphere.js';
import { CATALOG } from '../js/data/catalog.js';
import { SPECIES_INFO } from '../js/data/species-info.js';
import * as LABELS from '../js/data/world-labels.js';
import { areaOf, cityOf } from '../js/core/areas.js';
import { backdropFor, mapLight, paletteFor, photoLight } from '../js/core/atmosphere.js';
import { flowerPool, flowersOf } from '../js/core/bloom.js';
import { calmFactor, senses } from '../js/core/buddy.js';
import { roamerAt, roamersFor, roamOnLand, zoneStatus } from '../js/core/clearing.js';
import { hexOf } from '../js/core/colour.js';
import { cameraOf, exposureOf, exposureText } from '../js/core/exposure.js';
import { farmsAround } from '../js/core/farms.js';
import { angleDelta, bboxAround, smoothDamp, smoothingFactor } from '../js/core/geo.js';
import { foodLabel, groupHas, homeOf } from '../js/core/groups.js';
import { hashString, pickWeighted } from '../js/core/hash.js';
import { dropsAtLevel, rollDrops } from '../js/core/inventory.js';
import { biomeOf, overpassFilters, placeOfElement, placeOfTags, placeOfTile, placeOfTitle } from '../js/core/map-classes.js';
import { bondLevel, markerDrops, speedBand } from '../js/core/movement.js';
import { openSpot } from '../js/core/open-land.js';
import { bonusesFor, goodLight, photoRewards, shotTier } from '../js/core/photo.js';
import { blockOf, cellAt, cellDistanceM, cellsAround, nextCells } from '../js/core/place-cells.js';
import { mergePlaces, osmIdOf, tilePlaceId, withoutFarmSheds } from '../js/core/places.js';
import { levelFor, levelGift, levelProgress } from '../js/core/progress.js';
import { beamsFor, recognised, renderSet } from '../js/core/render-set.js';
import { patientFor, releaseRewards, rescueHappens } from '../js/core/rescue.js';
import { clueOf } from '../js/core/rolls.js';
import { generateScenes } from '../js/core/scenes.js';
import { lengthText, sizeClass, weightText } from '../js/core/size.js';
import { lookOdds, lookTint } from '../js/core/skins.js';
import { chunksAround, habitatAt } from '../js/core/spawns.js';
import { inTiles, pixelsPerMetre, tilePixelToLatLng, tileXY, tilesAway, tilesWithin } from '../js/core/tile-math.js';
import { climateZone, daylightAt, groundCover, noteFor, realmAt, seasonAt, weatherOf } from '../js/core/world.js';
import { ENTRY, T0, canonical, luck, spawnsAround, stubMap } from './golden-kit.js';

const SEED = hashString(CONFIG.SPAWNS.WORLD_SEED);
const SPRING_DAY = { realm: 'palearctic', season: 'spring', daylight: 'day', weather: null };

/** What something is at every step, written as its changes: [[0, 'night'], [372, 'twilight'], …]. */
function changes(steps, what) {
  const out = [];
  for (let i = 0; i < steps; i++) if (what(i) !== out.at(-1)?.[1]) out.push([i, what(i)]);
  return out;
}

/** A few points on a circle, starting in the north: enough to see that all sides are looked at. */
const allRound = (metres) => [[metres, 0], [metres, metres], [0, metres], [-metres, metres], [-metres, 0], [-metres, -metres], [0, -metres], [metres, -metres]];
const byMetres = (lat, lng, [north, east]) => [lat + north / 111195, lng + east / (111195 * Math.cos((lat * Math.PI) / 180))];
const now = (season, zone, daylight, weather = null, ground = null) => ({ season, zone, daylight, weather, ground });

/** One number for how something looks in every kind of weather and light of a season. */
function everyLook(season, look) {
  const seen = [];
  for (const zone of ['temperate', 'tropical'])
    for (const daylight of ['day', 'twilight', 'night'])
      for (const weather of [null, 'clear', 'cloudy', 'fog', 'rain', 'snow', 'storm'])
        for (const ground of zone === 'tropical' ? [null] : [null, 'frost', 'snow']) seen.push(printedLook(look(now(season, zone, daylight, weather, ground))));
  return [seen.length, hashString(seen.join('\n'))];
}

/** Its values in the order of their names, numbers to a thousandth. */
const printedLook = (o) => Object.keys(o).sort().map((k) => `${k}=${[o[k]].flat().map((v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)).join('+')}`).join(' ');

/** Colours as [r, g, b] are fractions: written as '#rrggbb' they're the same in every language. */
const inHex = (style) => Object.fromEntries(Object.entries(style).map(([k, v]) => [k, !Array.isArray(v) || !v.length ? v : Array.isArray(v[0]) ? v.map(hexOf) : hexOf(v)]));

const place = (id, [lat, lng], name, kind, more) => ({ id, lat, lng, name, kind, ...more });

/** A made-up world for whole areas: bands of land, water and buildings. */
const bands = (lat, lng) => ['park', 'forest', 'urban', 'water', 'meadow', null, 'farmland', 'wetland'][(((Math.floor(lat * 900) * 3 + Math.floor(lng * 700) * 5) % 8) + 8) % 8];

/** Names on the map around 51.5, −0.1: [kind, name, metres north, metres east]. */
const labels = (list) => list.map(([kind, name, ...metres]) => ({ kind, name, lat: byMetres(51.5, -0.1, metres)[0], lng: byMetres(51.5, -0.1, metres)[1] }));

/** Many ids in one number, whatever their order. */
const digest = (ids) => [ids.length, hashString([...ids].sort().join(' '))];

const TABLES = {
  // --- geometry and hashes ---
  'geo.angleDelta': { ask: angleDelta, rows: [[0, 180], [180, 0], [0, 180.5], [0, 179.5], [190, 10], [10, 190], [350, 170], [90, -90], [-450, 0], [0, 720]] },
  'geo.bboxAround': { ask: bboxAround, rows: [[51.5, -0.1, 1000], [0, 0, 500], [-60, 170, 2000], [90, 0, 1000]] },
  'geo.smoothingFactor': { ask: smoothingFactor, rows: [[6, 0.033], [6, 0], [0, 1], [3, 2]] },
  'geo.smoothDamp': { ask: smoothDamp, rows: [[0, 10, 0, 0, 0.016], [0, 10, 5, 2.5, 0.5], [10, 0, -3, 1, 0.1]] },
  // The first item whose share holds u; with u at the very end, the last one; nothing at all without weight.
  'hash.pickWeighted': {
    ask: (weights, u) => pickWeighted(weights.map((_, i) => i), weights, u),
    rows: [[[1, 1, 2], 0], [[1, 1, 2], 0.25], [[1, 1, 2], 0.2499], [[1, 1, 2], 0.5], [[1, 1, 2], 0.999], [[1, 1, 2], 1], [[2, 0, 2], 0.5], [[0, 3], 0], [[0, 0], 0.5], [[], 0.5]],
  },

  // --- the real world ---
  'world.seasonAt': {
    ask: (at, lat) => seasonAt(new Date(at), lat),
    rows: [
      ...Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(2026, m, 1)).toISOString()).flatMap((first) => [[first, 51.5], [first, -33.9]]),
      ['2026-02-28T23:59:59Z', 51.5], ['2026-08-31T23:59:59Z', -33.9], ['2026-07-01T00:00:00Z', 0],
    ],
  },
  'world.climateZone': {
    ask: climateZone,
    rows: [
      ...[0, 23.43, 23.44, -23.44, 34.99, 35, 54.99, 55, 66.55, 66.56, -66.56, 90].map((lat) => [lat, 0]),
      [29.99, 3500], [29.99, 3501], [30, 2000], [30, 2001], [-29.99, 2001], [-30, 2001],
    ],
  },
  'world.realmAt': {
    ask: (city, lat, lng) => realmAt(lat, lng),
    rows: [
      ['Reykjavik', 64.15, -21.94], ['Ittoqqortoormiit', 70.48, -21.96], ['Tasiilaq', 65.6, -37.6], ['Jan Mayen', 71, -8.5], ['London', 51.51, -0.13], ['Flores, Azores', 39.45, -31.2],
      ['Las Palmas', 28.1, -15.4], ['Praia', 14.9, -23.5], ['Dakar', 14.7, -17.4], ['Nouakchott', 18.1, -15.9], ['Khartoum', 15.5, 32.5], ['Sanaa', 15.4, 44.2], ['Muscat', 23.6, 58.4], ['Rodrigues', -19.7, 63.4], ['St Helena', -15.9, -5.7],
      ['Quetta', 30.2, 67], ['Karachi', 24.9, 67], ['Islamabad', 33.7, 73], ['Lahore', 31.5, 74.3], ['Leh', 34.2, 77.6], ['Delhi', 28.6, 77.2], ['Dehradun', 30.3, 78], ['Kathmandu', 27.7, 85.3], ['Thimphu', 27.5, 89.6], ['Lhasa', 29.65, 91.1],
      ['Kunming', 25, 102.7], ['Hong Kong', 22.3, 114.2], ['Shanghai', 31.2, 121.5], ['Naha', 26.2, 127.7], ['Tokyo', 35.7, 139.7], ['Cocos Islands', -12.2, 96.8], ['Colombo', 6.9, 79.9],
      ['Manila', 14.6, 121], ['Zamboanga', 6.9, 122.1], ['Tawau', 4.2, 117.9], ['Toli-Toli', 1.05, 120.8], ['Balikpapan', -1.3, 116.8], ['Makassar', -5.1, 119.4], ['Denpasar', -8.65, 115.2], ['Mataram', -8.58, 116.1], ['Christmas Island', -10.5, 105.7],
      ['Perth', -31.95, 115.9], ['Darwin', -12.5, 130.8], ['Auckland', -36.8, 174.8], ['Palau', 7.5, 134.6], ['Guam', 13.4, 144.8], ['Majuro', 7.1, 171.2], ['Apia', -13.8, -171.8], ['Papeete', -17.5, -149.6], ['Honolulu', 21.3, -157.9],
      ['Adak', 51.9, -176.6], ['Nome', 64.5, -165.4], ['Provideniya', 64.4, -173.2], ['Anchorage', 61.2, -149.9], ['Los Angeles', 34, -118.2], ['Clipperton', 10.3, -109.2], ['New York', 40.7, -74],
      ['Monterrey', 25.7, -100.3], ['Mexico City', 19.4, -99.1], ['Cancun', 21.2, -86.8], ['Havana', 23.1, -82.4], ['Key West', 24.55, -81.8], ['Miami', 25.8, -80.2], ['Nassau', 25.05, -77.35], ['Bermuda', 32.3, -64.8],
      ['Quito', -0.2, -78.5], ['Rio de Janeiro', -22.9, -43.2], ['Fernando de Noronha', -3.85, -32.4], ['Ushuaia', -54.8, -68.3],
    ],
  },
  // The same, every half degree of a band of latitude, as one number per band: no border can move without anyone noticing.
  'world.realms': {
    ask: (south, north) => {
      const map = [];
      for (let lat = south + 0.25; lat < north; lat += 0.5) for (let lng = -179.75; lng < 180; lng += 0.5) map.push(realmAt(lat, lng));
      return hashString(map.join(' '));
    },
    rows: Array.from({ length: 18 }, (_, i) => [i * 10 - 90, i * 10 - 80]),
  },
  // A whole day (UTC), minute by minute: when it gets light and dark.
  'world.daylightAt': {
    ask: (day, lat, lng) => changes(24 * 60, (minute) => daylightAt(new Date(Date.parse(day) + minute * 60e3), lat, lng)),
    rows: [
      ['2026-03-20T00:00:00Z', 51.5, -0.1], ['2026-06-21T00:00:00Z', 51.5, -0.1], ['2026-12-21T00:00:00Z', -33.9, 151.2], ['2026-09-23T00:00:00Z', 0, 0],
      ['2026-06-21T00:00:00Z', 78.2, 15.6], ['2026-12-21T00:00:00Z', 78.2, 15.6], // Longyearbyen: midnight sun, and polar night
    ],
  },
  'world.groundCover': {
    ask: (zone, weather, tempC) => groundCover({ zone, weather, tempC }, CONFIG.WORLD),
    rows: [['temperate', null, 0], ['temperate', null, 0.1], ['temperate', 'rain', 5], ['temperate', 'rain', 5.1], ['temperate', 'snow', 9], ['alpine', 'snow', null], ['polar', null, null], ['tropical', 'snow', -3], ['tropical', null, 4]],
  },

  // Every code there is.
  'world.noteFor': {
    ask: (season, daylight, weather) => noteFor({ season, daylight, weather }, LABELS),
    rows: [['spring', 'day', 'clear'], ['spring', 'night', 'clear'], ['summer', 'twilight', 'rain'], ['autumn', 'day', 'fog'], ['winter', 'night', 'cloudy'], ['winter', 'day', null]],
  },
  'world.weatherOf': { ask: (codes) => changes(codes, weatherOf), rows: [[100]] },

  // --- how it looks: the colours of the map, the light, and what's around a photo ---
  'atmosphere.paletteFor': {
    ask: (ctx) => paletteFor(ctx, ATMOSPHERE),
    rows: [[now('summer', 'temperate', 'day')], [now('autumn', 'temperate', 'twilight', 'rain')], [now('winter', 'alpine', 'night', 'snow', 'snow')], [now('winter', 'temperate', 'day', 'fog', 'frost')], [now('winter', 'tropical', 'day', 'storm')]],
  },
  // All of them in one number per season.
  'atmosphere.palettes': { ask: (season) => everyLook(season, (ctx) => paletteFor(ctx, ATMOSPHERE)), rows: [['spring'], ['summer'], ['autumn'], ['winter']] },
  'atmosphere.mapLight': {
    ask: (ctx) => mapLight(ctx, ATMOSPHERE),
    rows: [[now('summer', 'temperate', 'day')], [now('summer', 'temperate', 'twilight', 'storm')], [now('summer', 'temperate', 'night', 'cloudy')], [now('winter', 'temperate', 'day', 'snow', 'snow')], [now('winter', 'temperate', 'night', 'snow', 'snow')], [now('winter', 'temperate', 'day', 'fog', 'frost')]],
  },
  'atmosphere.photoLight': {
    ask: (altitude, sunUp, daylight, weather) => photoLight({ sun: { altitude }, sunUp, daylight, weather }, ATMOSPHERE),
    rows: [[40, true, 'day', null], [10, true, 'day', 'clear'], [9.9, true, 'twilight', 'cloudy'], [3, true, 'twilight', 'rain'], [-1, false, 'twilight', 'fog'], [-20, false, 'night', 'storm']],
  },
  'atmosphere.backdropFor': {
    ask: (biome, ctx) => inHex(backdropFor(biome, ctx, ATMOSPHERE)),
    rows: [['meadow', now('spring', 'temperate', 'day')], ['forest', now('autumn', 'temperate', 'twilight', 'rain')], ['mountain', now('winter', 'alpine', 'night', 'snow', 'snow')], ['wetland', now('winter', 'temperate', 'day', 'cloudy', 'frost')], ['beach', now('winter', 'tropical', 'day', 'storm')]],
  },
  'atmosphere.backdrops': {
    ask: (season, biome) => everyLook(season, (ctx) => inHex(backdropFor(biome, ctx, ATMOSPHERE))),
    rows: Object.keys(CONFIG.BIOMES).map((biome, i) => [['spring', 'summer', 'autumn', 'winter'][i % 4], biome]),
  },

  // --- the map's tiles ---
  'tileMath.tileXY': { ask: tileXY, rows: [[51.5313, -0.16, 14], [0, 0, 0], [-33.8688, 151.2093, 12], [85, 179.9, 14], [-85, -180, 3]] },
  'tileMath.tilePixelToLatLng': { ask: tilePixelToLatLng, rows: [[14, 8184, 5446, 0, 0, 4096], [14, 8184, 5446, 4096, 2048, 4096], [0, 0, 0, 256, 256, 512], [12, 3768, 2457, -64, 4160, 4096]] },
  'tileMath.pixelsPerMetre': { ask: pixelsPerMetre, rows: [[14, 8184, 5446, 4096], [14, 8192, 8192, 4096], [14, 9088, 3700, 4096]] },
  'tileMath.tilesAway': { ask: (px, py, x, y) => tilesAway({ x: px, y: py }, x, y), rows: [[5.5, 5.5, 5, 5], [5.5, 5.5, 6, 5], [5.5, 5.5, 4, 5], [5.5, 5.5, 5, 7], [5.25, 5.75, 6, 6], [5.25, 5.75, 3, 3]] },
  'tileMath.inTiles': { ask: inTiles, rows: [[1000, 0, 14], [1000, 51.5, 14], [2600, 69.65, 14], [500, -33.9, 12]] },
  // The tiles that touch the circle, nearest first.
  'tileMath.tilesWithin': {
    ask: (lat, lng, radiusM, z) => tilesWithin(lat, lng, radiusM, z).map(({ x, y }) => `${x}/${y}`),
    rows: [[51.5313, -0.16, 100, 14], [51.5313, -0.16, 1500, 14], [51.5313, -0.16, 2600, 14], [-33.8688, 151.2093, 2600, 14], [69.65, 18.96, 1500, 14], [0.001, 0.001, 300, 14]],
  },

  // --- places ---
  // Every tag we know, and with more than one of them the first line that fits.
  'mapClasses.placeOfTags': {
    ask: (tags) => placeOfTags(tags, CONFIG.MAP_CLASSES),
    rows: [
      ...CONFIG.MAP_CLASSES.TAGS.flatMap(([tag, values]) => values.map((v) => [{ [tag]: v }])),
      ...['tourism=zoo', 'industrial=slaughterhouse', 'building=sty', 'diet:vegan=only', 'natural=tree'].map((t) => t.split('=')).map(([tag, v]) => [{ [tag]: v, name: 'Smith & Sons' }]),
      [{ attraction: 'animal', animal: 'polar_bear' }], [{ attraction: 'animal', animal: 'lion', name: 'Leo' }], [{ attraction: 'carousel' }],
      [{ leisure: 'park', tourism: 'zoo', name: 'Artis' }], [{ leisure: 'nature_reserve', natural: 'wood', name: 'The woods' }], [{ 'diet:vegan': 'yes', amenity: 'restaurant', name: 'A bit of everything' }], [{ shop: 'butcher' }], [{}],
    ],
  },
  'mapClasses.placeOfTile': {
    ask: (properties) => placeOfTile(properties, CONFIG.MAP_CLASSES),
    rows: [
      ...CONFIG.MAP_CLASSES.TILE_VALUES.flatMap((v) => [[{ class: 'x', subclass: v }], [{ class: 'x', subclass: v, name: 'Its name' }]]),
      [{ class: 'spring' }], [{ class: 'park', subclass: 'playground', name: 'Swings' }], [{ class: 'zoo', name: '動物園', 'name:latin': 'Dōbutsuen' }], [{ class: 'cafe', subclass: 'cafe', name: 'A cafe' }], [{}],
    ],
  },
  // Both apps ask OpenStreetMap the same, and read its answer the same.
  'mapClasses.overpassFilters': { ask: () => overpassFilters(CONFIG.MAP_CLASSES), rows: [[]] },
  'mapClasses.placeOfElement': {
    ask: (element) => placeOfElement(element, CONFIG.MAP_CLASSES),
    rows: [
      [{ type: 'node', id: 12, lat: 51.5, lon: -0.1, tags: { 'diet:vegan': 'only', amenity: 'restaurant', name: 'Green Leaf' } }],
      [{ type: 'way', id: 9876543210, center: { lat: 51.5, lon: -0.1 }, tags: { building: 'cowshed' } }],
      [{ type: 'way', id: 5, center: { lat: 51.5, lon: -0.1 }, tags: { industrial: 'slaughterhouse', building: 'industrial', name: 'Smith & Sons' } }],
      [{ type: 'relation', id: 7, tags: { leisure: 'park', name: 'Nowhere' } }], [{ type: 'node', id: 8, lat: 51.5, lon: -0.1 }], [{ type: 'node', id: 9, lat: 51.5, lon: -0.1, tags: { shop: 'butcher' } }],
    ],
  },
  'mapClasses.placeOfTitle': {
    ask: (title) => placeOfTitle(title, CONFIG.MAP_CLASSES),
    rows: [
      ...Object.values(CONFIG.MAP_CLASSES.TITLES).flat().map((word) => [`Some ${word}`]),
      ...["Regent's Park", 'Telegraph Hill, San Francisco', 'Pioneer Park (San Francisco)', 'EPPING FOREST', 'Woods', 'Peak District National Park'].map((t) => [t]),
      // Not the place itself: buildings, businesses, stations, what happened there.
      ...["Regent's Park Barracks", "Queen's Hotel, Primrose Hill", "St John's Wood tube station", '125 Park Road', 'Penguin Pool, London Zoo', 'Ballpark', 'Sutton-on-the-Hill', ''].map((t) => [t]),
    ],
  },
  // Which cells of the world to ask for: west and south of zero too, and high up north where they're narrow.
  'placeCells.cellAt': { ask: (lat, lng) => cellAt(lat, lng, 0.01), rows: [[51.5313, -0.16], [51.5399, -0.1501], [-33.8688, 151.2093], [0, 0], [-0.0001, -0.0001]] },
  'placeCells.cellDistanceM': { ask: (key, lat, lng) => cellDistanceM(key, lat, lng, 0.01), rows: [['5153_-17', 51.5313, -0.16], ['-1_-1', 0, 0]] },
  'placeCells.cellsAround': { ask: (lat, lng, metres) => cellsAround(lat, lng, metres, 0.01), rows: [[51.5313, -0.16, 500], [51.535, -0.165, 100], [0, 0, 1000], [-33.8688, 151.2093, 1000], [69.65, 18.96, 1000]] },
  'placeCells.nextCells': {
    ask: (keys, lat, lng) => nextCells(keys, lat, lng, 0.01),
    rows: [
      [cellsAround(51.5313, -0.16, 1000, 0.01), 51.5313, -0.16], [cellsAround(51.5313, -0.16, 1000, 0.01), 51.5389, -0.1689], [['5153_-17'], 51.5313, -0.16],
      [['5153_-17', '5153_-15', '5155_-17'], 51.5313, -0.16], [['5153_-17', '5154_-18', '5152_-17', '5152_-16'], 51.5313, -0.16], [['5153_-17', '5154_-18', '5154_-17', '5152_-16'], 51.5313, -0.16],
    ],
  },
  'placeCells.blockOf': { ask: (keys) => blockOf(keys, 0.01), rows: [[['5153_-17']], [['5153_-17', '5154_-18']], [['-1_-1', '0_0', '-1_0']]] },
  'mapClasses.biomeOf': {
    ask: (use, cover, grass, building, reserve) => biomeOf({ use: use ?? undefined, cover: cover ?? undefined, grass: grass ?? undefined, building, reserve }, CONFIG.MAP_CLASSES),
    rows: [
      ...Object.keys(CONFIG.MAP_CLASSES.USE).map((use) => [use, null, null, false, false]),
      ...Object.keys(CONFIG.MAP_CLASSES.COVER).map((cover) => ['residential', cover, null, false, true]),
      ...[...CONFIG.MAP_CLASSES.PARK_GRASS, 'meadow'].map((grass) => ['residential', 'grass', grass, false, false]),
      [null, null, null, false, false], [null, null, null, false, true], ['residential', null, null, false, true], ['zoo', 'wood', null, false, false], ['park', 'wood', null, true, false], ['brownfield', 'moss', null, false, true], [null, 'wood', 'park', false, false],
    ],
  },
  'places.tilePlaceId': { ask: tilePlaceId, rows: [[1234567892, 'green', 51.5, -0.1], [null, 'fountain', 51.5, -0.1], [7, 'wild', -33.8688197, 151.2092955], [1234567895, 'water', 0, 0]] },
  'places.osmIdOf': { ask: osmIdOf, rows: [[10], [11], [12], [13], [14], [1], [21], [142703596013]] },
  // The same name within 60 m, or the same kind within 15 m, is the same place: also across the borders of the buckets.
  'places.mergePlaces': {
    ask: (...lists) => mergePlaces(...lists).map((p) => p.id),
    rows: [
      ...[59, 61].map((metres) => [[place('osm:node/1', [51.4999999, -0.1000001], 'Kew', 'green')], allRound(metres / Math.SQRT2).map((at, i) => place(`tiles:${i}`, byMetres(51.4999999, -0.1000001, at), 'KEW', 'wild'))]),
      ...[59, 61].map((metres) => [[place('osm:node/1', [51.5, -0.1], 'Kew', 'green')], [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map((at, i) => place(`tiles:${i}`, byMetres(51.5, -0.1, at), 'KEW', 'wild'))]),
      ...[14.8, 15.2].map((metres) => [[place('osm:node/1', [51.5, -0.1], 'Tap', 'fountain')], [[metres, 0], [0, metres], [-metres, 0], [0, -metres]].map((at, i) => place(`tiles:${i}`, byMetres(51.5, -0.1, at), 'Well', 'fountain'))]),
      [[place('osm:node/1', [51.5, -0.1], '', 'green')], [place('osm:node/2', [51.5002, -0.1], '', 'wild')]], // no name isn't the same name
    ],
  },
  'places.withoutFarmSheds': {
    ask: (places, farms, metres) => withoutFarmSheds(places, farms, metres).map((p) => p.id),
    rows: [[[190, 199.9, 200.1, 210].map((m) => place(`osm:way/${m}`, byMetres(51.5, -0.1, [m, 0]), 'Shed', 'exploitation', { shed: true })), [{ lat: 51.5, lng: -0.1 }], 200]],
  },
  // Farms are listed by whole degree: look in the neighbours too, near a border and near a pole.
  'farms.farmsAround': {
    ask: (cells, lat, lng, radiusM) => farmsAround(cells, lat, lng, radiusM).map((f) => f.id),
    rows: [[51.0002, 0.0002], [50.9998, -0.0002], [51.5, 0.5]].map(([lat, lng]) => [{ '51_0': [10, 10, 'e'], '51_-1': [10, 9990, 'p'], '50_0': [9990, 10, 's'], '50_-1': [9990, 9990, 'b'] }, lat, lng, 400])
      .concat([[{ '89_10': [9000, 0, 'e'], '89_12': [9000, 0, 'p'] }, 89.9, 11, 5000]]),
  },
  'openLand.openSpot': {
    ask: (boxes, lat, lng, open) => {
      const at = openSpot({ lat, lng }, stubMap(boxes, 'land'), CONFIG.OPEN_LAND, open);
      return at === undefined ? 'unknown' : at;
    },
    rows: [
      [[['water', 51.499, -0.1, 51.501, -0.09]], 51.5, -0.0995, false], // the nearest bank is west
      [[['closed', 51.499, -0.102, 51.501, -0.1], ['water', 51.499, -0.1, 51.501, -0.09]], 51.5, -0.0995, false], // closed ground there: another one
      [[['water', 51.499, -0.1, 51.501, -0.09], ['unknown', 51.499, -0.102, 51.501, -0.1]], 51.5, -0.0995, false], // not loaded there
      [[['land', 51.49995, -0.1001, 51.50005, -0.1], ['water', 51.49, -0.11, 51.51, -0.09]], 51.5, -0.0999, false], // only an islet: no room behind it
      [[['closed', 51, -1, 52, 1]], 51.5, -0.1, false],
      [[['closed', 51, -1, 52, 1]], 51.5, -0.1, true],
      [[['land', 51.4999, -0.1001, 51.5001, -0.0995], ['water', 51.499, -0.0995, 51.501, -0.09], ['unknown', 51.49, -0.11, 51.51, -0.09]], 51.5, -0.0994, false], // a bank, but what's behind it isn't loaded
    ],
  },

  // --- where a stamp is from ---
  'areas.areaOf': {
    ask: (list) => areaOf(labels(list), 51.5, -0.1, CONFIG.AREAS),
    rows: [
      [[['suburb', 'Near', 900, 0], ['quarter', 'Nearer', 0, -800], ['neighbourhood', 'No area of its own', 0, 10]]],
      [[['village', 'Just near enough', 5999, 0]]],
      [[['town', 'Too far', 6001, 0]]],
      [[['city', 'A', 300, 0], ['city', 'The same distance: the first', 300, 0]]],
      [[]],
    ],
  },
  'areas.cityOf': {
    ask: (kind, list) => cityOf({ kind, name: 'Soho' }, labels(list), 51.5, -0.1, CONFIG.AREAS),
    rows: [
      ['quarter', [['city', 'London', 0, 5000], ['town', 'Not a city', 0, 100], ['city', 'Further', 9000, 0]]],
      ['city', [['city', 'London', 0, 5000]]],
      ['quarter', [['city', 'Soho', 0, 5000]]],
      ['village', [['city', 'Just near enough', 24999, 0]]],
      ['village', [['city', 'Too far', 25001, 0]]],
    ],
  },

  // --- wildlife and scenes ---
  // What lives at a point: water on one side, on each of the four, on all of them; map data that stops there.
  'spawns.habitatAt': {
    ask: (boxes, iy, ix) => {
      const is = habitatAt(SEED, iy, ix, { lat: 51.5, lng: -0.1 }, stubMap(boxes, 'park'), CONFIG.SPAWNS.BANK);
      return is === undefined ? 'unknown' : is;
    },
    rows: [
      ...[[51.5002, -0.1002, 51.5004, -0.0998], [51.4998, -0.0997, 51.5001, -0.0994], [51.4996, -0.1002, 51.4998, -0.0998], [51.4998, -0.1006, 51.5001, -0.1003]].flatMap((box) => [[1, 1], [1, 2], [2, 1], [3, 5]].map(([iy, ix]) => [[['water', ...box]], iy, ix])),
      [[['unknown', 51.5002, -0.1002, 51.5004, -0.0998]], 1, 1],
      [[['park', 51.4999, -0.1001, 51.5001, -0.0999], ['water', 51, -1, 52, 1]], 1, 1],
      [[[null, 51, -1, 52, 1]], 1, 1],
    ],
  },
  // Whole areas in one number: the chunks around you, and every spawn of a circle (so none is missing, or in two chunks).
  'spawns.chunksAround': {
    ask: (lat, lng, radiusM) => digest(chunksAround(lat, lng, radiusM, CONFIG.SPAWNS).map((c) => c.key)),
    rows: [[51.5313, -0.16, 1500], [-33.86, 151.2, 1500], [0.01, 0.01, 1500], [69.65, 18.96, 1500], [89, 20, 600]],
  },
  'spawns.chunkSpawns': {
    ask: (lat, lng, radiusM, hours) => digest(spawnsAround({ seed: SEED, lat, lng, radiusM, timeMs: T0 + hours * 3600e3, ctx: SPRING_DAY, biomeAt: bands, rules: CONFIG.SPAWNS }).map((s) => `${s.instance}/${s.entry.id}/${s.biome}`)),
    rows: [[51.5313, -0.16, 1200, 0], [51.5313, -0.16, 1200, 5.3], [-33.86, 151.2, 1200, 0], [0.01, 0.01, 1200, 0], [69.65, 18.96, 1200, 0], [89, 20, 400, 0]],
  },
  'scenes.generateScenes': {
    ask: (lat, lng, hours) => digest(generateScenes({ seed: SEED, lat, lng, timeMs: T0 + hours * 3600e3, biomeAt: bands, rules: CONFIG.SCENES }).scenes.map((s) => `${s.id}/${s.kind}/${s.land}`)),
    rows: [[51.5313, -0.16, 0], [51.5313, -0.16, 2], [-33.86, 151.2, 0], [0.01, 0.01, 0], [69.65, 18.96, 0]],
  },
  'scenes.knownSpot': {
    // Looked up now, with map data only west of a meridian, and again some hours later with all of it: what was remembered each time, and that it changes nothing.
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

  // --- clearing an area ---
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
    ask: (stopId, clearedAt, as, likes = {}) =>
      roamersFor({ stopId, clearedAt, as, likes, catalog: CATALOG, groups: CONFIG.GROUPS, rules: CONFIG.CLEAR, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT, worldSeed: SEED, skins: CONFIG.SKINS }).map((r) => [r.entry.id, r.skin, r.roam.dir]),
    rows: [
      ...['a', 'b', 'c', 'd', 'e'].map((id) => [`osm:node/${id}`, T0, { ...SPRING_DAY, biome: 'forest' }]),
      ['osm:node/f', T0, { ...SPRING_DAY, biome: null }], // unknown: like a park
      ['osm:node/g', T0, { biome: 'water', realm: 'australasian', season: 'winter', daylight: 'night' }], // nothing roams there: what lives on land nearby
      ...[1, 2, 3].map((n) => [`bloom:${T0 + n}`, T0 + n, { ...SPRING_DAY, biome: 'meadow' }, CONFIG.BLOOM.LIKED_BY]), // flowers in bloom: bees and butterflies first
    ],
  },
  'bloom.flowerPool': {
    ask: (realm, season) => flowerPool({ catalog: CATALOG, groups: CONFIG.GROUPS, realm, season }),
    // In summer a water lily is in flower, and where the lotus grows it is all year: neither opens on dry land.
    rows: [['palearctic', 'spring'], ['palearctic', 'summer'], ['palearctic', 'winter'], ['nearctic', 'winter'], ['nearctic', 'summer'], ['indomalayan', 'summer'], ['nowhere', 'summer']],
  },
  'bloom.flowersOf': {
    ask: (id, season) => flowersOf({ id, as: { ...SPRING_DAY, season }, catalog: CATALOG, groups: CONFIG.GROUPS, rules: { ...CONFIG.BLOOM, FLOWERS: 6 }, worldSeed: SEED, skins: CONFIG.SKINS }),
    rows: [[`bloom:${T0}`, 'spring'], [`bloom:${T0 + 1}`, 'winter']],
  },
  // The loop shrinks until it's on open land: a strip of water, a closed field, or an island that is too small for any.
  'clearing.roamOnLand': {
    ask: (boxes, r, dir) => roamOnLand({ start: 0, r, phase: 0, speed: 1, dir }, { lat: 51.5, lng: -0.1 }, stubMap(boxes, 'land')),
    rows: [
      ...[45, 33, 24, 15, 7].map((metres) => [[['water', byMetres(51.5, -0.1, [0, metres])[0] - 1, byMetres(51.5, -0.1, [0, metres])[1], 53, 1]], 46, 1]),
      ...[27, 14, 8].map((metres) => [[['closed', byMetres(51.5, -0.1, [metres, 0])[0], -1, 53, 1]], 46, -1]),
      [[['unknown', 51, -1, 53, 1]], 46, 1],
    ],
  },
  'clearing.roamerAt': {
    ask: (r, phase, speed, dir, seconds) => roamerAt({ start: T0, r, phase, speed, dir }, { lat: 51.5, lng: -0.1 }, T0 + seconds * 1000),
    rows: [[30, 0, 0.5, 1, 0], [30, 0, 0.5, -1, 0], [30, 1, 0.8, 1, 60], [30, 1, 0.8, -1, 60], [18, 3, 1.1, -1, 600]],
  },

  // --- rescue ---
  'rescue.rescueHappens': { ask: (source, lucky) => rescueHappens(source, CONFIG.MOVEMENT.CARE, luck([lucky])), rows: [['cleared', 0.29], ['cleared', 0.3], ['liberated', 0.99], ['sanctuary', 0.99]] },
  // A liberated place always hands over the same animal; elsewhere it's luck, also when the place is known.
  'rescue.patientFor': {
    ask: (source, placeId, lucky) => patientFor({ catalog: CATALOG, realm: 'palearctic', groups: CONFIG.GROUPS, rarityWeight: CONFIG.SPAWNS.RARITY_WEIGHT, source, placeId, rand: luck([lucky]) }),
    rows: [['liberated', 'osm:way/7', 0.1], ['liberated', 'osm:way/7', 0.9], ['cleared', 'osm:way/7', 0.1], ['cleared', 'osm:way/7', 0.9], ['liberated', null, 0.9], ['sanctuary', 'osm:way/7', 0.5]],
  },
  'rescue.releaseRewards': {
    ask: (id) => releaseRewards(ENTRY(id), CONFIG.MOVEMENT.CARE),
    rows: [['european-robin'], ['red-fox'], ['eurasian-otter'], ['bengal-tiger']],
  },

  // --- the photo game ---
  'photo.shotTier': {
    ask: shotTier,
    rows: [false, true].flatMap((plant) => [[0.0499, 0.15], [0.05, 0.15], [0.0999, 0.15], [0.1, 0.15], [0.1499, 0.15], [0.15, 0.15], [0.5, 0.15]].map(([d, w]) => [d, w, plant])),
  },
  'photo.bonusesFor': { ask: (ease, moment, zoom, light, plant) => bonusesFor({ ease, moment, zoom, light }, plant, CONFIG.SNAP), rows: [[true, true, 0.7, true, false], [false, false, 0.69, false, false], [true, false, 0.5, false, false], [true, true, 1, true, true], [false, true, 1, false, true]] },
  'photo.goodLight': { ask: (sunAltitude, sunBehindDeg) => goodLight({ sunAltitude, sunBehindDeg }, CONFIG.SNAP), rows: [[-4, 0], [-3.9, 0], [40, 59.9], [40, 60], [40, 180]] },
  'photo.photoRewards': {
    ask: (rarity, first, tier, bonuses) => photoRewards({ rarity, first, tier, bonuses }, CONFIG.SNAP, CONFIG.SPAWNS.POINTS[rarity]),
    rows: [1, 2, 3, 4].flatMap((rarity) => [[rarity, true, 'clear', []], [rarity, false, 'sharp', ['light']], [rarity, false, 'perfect', ['ease', 'moment', 'closeup', 'light']]]),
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

  // --- looks and sizes ---
  'skins.lookOdds': { ask: (look) => lookOdds(look, CONFIG.SKINS), rows: [...CONFIG.SKINS.LIST.map((s) => [s.id]), ['shiny']] },
  'skins.lookTint': { ask: (tint, look) => lookTint(tint, look, CONFIG.SKINS), rows: ['#000000', '#ffffff', '#010203', '#7f8081'].flatMap((tint) => ['classic', 'golden', 'dusky', 'ember', 'frost', 'shiny', 'unknown'].map((look) => [tint, look])) },
  'size.sizeClass': { ask: (size) => sizeClass(size, CONFIG.SIZES).id, rows: [[0], [0.17], [0.1701], [0.32], [0.3201], [0.68], [0.6801], [0.83], [0.8301], [1]] },
  'size.lengthText': { ask: lengthText, rows: [[0.05], [1.99], [2], [19.94], [19.99], [20], [20.6], [99.4], [99.9], [100], [100.6], [999.9], [1000], [2549]] },
  'size.weightText': { ask: weightText, rows: [[0.04], [99.94], [100], [999.6], [1000], [9999], [10000], [99999], [100000], [372500]] },

  // --- the bag, levels and walking ---
  'inventory.rollDrops': { ask: (table, numbers) => rollDrops(table, luck(numbers)), rows: [0, 0.333, 0.334, 0.667, 0.999].map((u) => [{ film: [2, 4], meal: [0, 2], roll: [0, 0] }, [u]]) },
  'inventory.dropsAtLevel': {
    ask: (table, level, numbers) => dropsAtLevel(table, level, CONFIG.ITEMS, luck(numbers)),
    rows: [1, 2, 3, 5, 6].map((level) => [{ film: [2, 4], film800: [1, 2], film3200: [1, 1], meal: [0, 2] }, level, [0.5]]),
  },
  'progress.levelFor': { ask: levelFor, rows: [[0], [199], [200], [599], [600], [1199], [1200], [123456]] },
  'progress.levelGift': { ask: (level) => levelGift(level, CONFIG.LEVEL_GIFTS), rows: [[2], [3], [4], [5], [9], [10], [25]] },
  'progress.levelProgress': { ask: levelProgress, rows: [[0], [100], [199], [200], [400], [599], [123456]] },
  'movement.speedBand': { ask: (mps) => speedBand(mps, CONFIG.MOVEMENT.BANDS), rows: [[-1], [0], [2], [2.01], [5.5], [5.51], [8.3], [8.31], [40]] },
  'movement.markerDrops': { ask: (km) => markerDrops(km, CONFIG.MOVEMENT), rows: [[1], [2], [3], [4], [5], [6], [105]] },
  'movement.bondLevel': { ask: (hearts) => bondLevel(hearts, CONFIG.MOVEMENT.BUDDY.LEVELS), rows: [[0], [4], [5], [14], [15], [39], [40], [99], [100], [101]] },
  'buddy.senses': {
    ask: (level, buddy, id, distanceM) => senses({ level, buddy: buddy && ENTRY(buddy), entry: ENTRY(id), distanceM }, CONFIG.MOVEMENT.BUDDY),
    rows: [[1, 'red-fox', 'eurasian-otter', 5], [2, 'red-fox', 'eurasian-otter', CONFIG.MOVEMENT.BUDDY.SENSE_RADIUS_M], [2, 'red-fox', 'eurasian-otter', CONFIG.MOVEMENT.BUDDY.SENSE_RADIUS_M + 0.1], [2, 'red-fox', 'mallard', 5], [2, 'laying-hen', 'mallard', 5], [2, null, 'mallard', 5]],
  },
  'buddy.calmFactor': {
    ask: (level, buddy, id) => calmFactor({ level, buddy: buddy && ENTRY(buddy), entry: ENTRY(id) }, CONFIG.MOVEMENT.BUDDY),
    rows: [[2, 'red-fox', 'eurasian-otter'], [3, 'red-fox', 'eurasian-otter'], [3, 'red-fox', 'mallard'], [4, 'pig', 'red-fox'], [4, null, 'red-fox']],
  },

  'groups.homeOf': { ask: (id) => homeOf(CONFIG.GROUPS, ENTRY(id)), rows: [['red-fox'], ['mallard'], ['laying-hen'], ['english-oak']] },
  'groups.foodLabel': { ask: (id) => foodLabel(CONFIG.GROUPS, ENTRY(id)), rows: [['red-fox'], ['laying-hen'], ['common-daisy'], ['english-oak'], ['fly-agaric']] },
  // What you guess by, for everything that can be on a roll.
  'rolls.clueOf': { ask: (id) => clueOf(ENTRY(id), SPECIES_INFO[id]), rows: CATALOG.filter((e) => !groupHas(CONFIG.GROUPS, e, 'farmed')).map((e) => [e.id]) },

  // --- what's drawn ---
  // Budgets: places get at least half (rounded up), what they don't use goes to wildlife, and landmarks come on top.
  'renderSet.renderSet': {
    ask: (what, limits, before) => {
      const items = what.map(([id, d, live]) => ({ id, d, live: !!live, place: id[0] !== 'w', landmark: id[0] === 'L' }));
      return [...renderSet(items, limits, CONFIG.RENDER, new Map(Object.entries(before)))];
    },
    rows: [
      [[['p1', 200], ['p2', 210], ['p3', 220], ['p4', 230], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230]], { radiusM: 1000, landmarkM: 1000, max: 5 }, {}],
      [[['p1', 200], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230], ['w5', 240]], { radiusM: 1000, landmarkM: 1000, max: 5 }, {}],
      [[['p1', 200], ['p2', 210], ['p3', 220], ['p4', 230], ['w1', 300]], { radiusM: 1000, landmarkM: 1000, max: 4 }, {}],
      [[['p1', 1000], ['p2', 1000.1], ['w1', 1000], ['w2', 1000.1], ['L1', 1500], ['L2', 2000], ['L3', 2000.1]], { radiusM: 1000, landmarkM: 2000, max: 9 }, {}],
      [[['L1', 900], ['L2', 1000.1]], { radiusM: 1000, landmarkM: 500, max: 9 }, {}],
      [[['L1', 100], ['p1', 200], ['w1', 200], ['w2', 210], ['w3', 220], ['w4', 230], ['w5', 1100]], { radiusM: 1000, landmarkM: 1000, max: 4 }, {}], // only what's within the circle counts
      [[['w1', 115], ['w2', 115.1], ['w3', 145], ['w4', 145.1], ['w5', 575], ['w6', 575.1], ['w7', 625], ['w8', 625.1], ['w9', 900, true]], { radiusM: 1000, landmarkM: 1000, max: 99 }, { w3: 'full', w4: 'full', w7: 'model', w8: 'full' }],
    ],
  },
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
    ask: (list, spacingM) => [...beamsFor(list.map(([id, metres, waiting]) => ({ id, waiting, lat: 51.5 + metres / 111195, lng: -0.1 })), spacingM)],
    rows: [
      [[['b', 0, false], ['a', 10, false], ['c', 20, false]], 90], // nobody waits: the first by id
      [[['b', 0, false], ['a', 10, false], ['c', 20, true]], 90],
      [[['a', 0, true], ['b', 89.9, true], ['c', 90.1, true]], 90],
      [[['a', 0, true], ['a', 200, true], ['Z', 0, true]], 90],
    ],
  },
};

/** Every table: name → [[question, answer], …]. A question is rounded before it's asked, so a port that reads it from the file asks the same one. */
export const tables = () =>
  Object.fromEntries(Object.entries(TABLES).map(([name, { ask, rows }]) => [name, rows.map(canonical).map((question) => [question, ask(...question)])]));
