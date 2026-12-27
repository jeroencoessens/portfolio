// Golden rows and stories: seasons, light and weather, where species are at home, how it looks, the map's tiles, open land, areas, and where
// you are (js/core/world/). How they work: tools/golden.js.

import { CONFIG } from '../../js/config.js';
import { ATMOSPHERE } from '../../js/data/world/atmosphere.js';
import { REGIONS } from '../../js/data/world/regions.js';
import { CATALOG } from '../../js/data/wildlife/catalog.js';
import { hexOf } from '../../js/core/base/colour.js';
import { hashString } from '../../js/core/base/hash.js';
import { areaOf, cityOf } from '../../js/core/world/areas.js';
import { backdropFor, mapLight, paletteFor, photoLight, skyOf } from '../../js/core/world/atmosphere.js';
import { biomeOf, osmIdOf, overpassFilters, placeOfElement, placeOfTags, placeOfTile, placeOfTitle, tilePlaceId } from '../../js/core/world/map-classes.js';
import { openSpot } from '../../js/core/world/open-land.js';
import { PositionFilter } from '../../js/core/world/position-filter.js';
import { homeHere, isFrom, placesByContinent, realmAt, regionsAt, seasonsHere } from '../../js/core/world/regions.js';
import { inTiles, pixelsPerMetre, tilePixelToLatLng, tilesAway, tilesWithin, tileXY } from '../../js/core/world/tile-math.js';
import { climateZone, contextAt, daylightAt, groundCover, noteFor, seasonAt, seasonThere, signOf, sunPositionDeg, weatherOf } from '../../js/core/world/world.js';
import * as LABELS from '../../js/data/world/world-labels.js';
import { byMetres, ENTRY, LONDON, north, orUnknown, SECOND, stubMap } from './kit.js';

/** What something is at every step, written as its changes: [[0, 'night'], [372, 'twilight'], …]. */
function changes(steps, what) {
  const out = [];
  for (let i = 0; i < steps; i++) if (what(i) !== out.at(-1)?.[1]) out.push([i, what(i)]);
  return out;
}

const now = (season, zone, daylight, weather = null, ground = null) => ({ season, zone, daylight, weather, ground });
/** How something looks in every kind of weather and light of a season, as [how many, one number for all of them]. */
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

/** Names on the map around 51.5, −0.1: [kind, name, metres north, metres east]. */
const labels = (list) => list.map(([kind, name, ...metres]) => ({ kind, name, lat: byMetres(51.5, -0.1, metres)[0], lng: byMetres(51.5, -0.1, metres)[1] }));

const whereItIs = ({ lat, lng, vN, vE, accuracyM, speedMps, courseDeg }) => ({ lat, lng, vN, vE, accuracyM, speedMps, courseDeg });

export const tables = {
  'world.seasonAt': {
    ask: (at, lat) => seasonAt(new Date(at), lat),
    rows: [
      ...Array.from({ length: 12 }, (_, m) => new Date(Date.UTC(2026, m, 1)).toISOString()).flatMap((first) => [[first, 51.5], [first, -33.9]]),
      ['2026-02-28T23:59:59Z', 51.5], ['2026-08-31T23:59:59Z', -33.9], ['2026-07-01T00:00:00Z', 0],
    ],
  },
  'world.sunPositionDeg': {
    ask: (at, lat, lng) => sunPositionDeg(new Date(at), lat, lng),
    rows: ['2026-03-21T12:00:00Z', '2026-06-21T04:00:00Z', '2026-12-07T17:00:00Z'].flatMap((at) => [LONDON, [-33.8688, 151.2093], [1.29, 103.85], [64.15, -21.94]].map((city) => [at, ...city])),
  },
  // All of it together, as the map gives it, and forced by the debug panel.
  'world.contextAt': {
    ask: (at, [lat, lng], weather, overrides = {}) => contextAt({ lat, lng, date: new Date(at), weather, overrides }, CONFIG.WORLD, REGIONS),
    rows: [
      ['2026-12-07T12:00:00Z', LONDON, { condition: 'rain', tempC: 2 }], ['2026-12-07T12:00:00Z', [-33.87, 151.21], null],
      ['2026-12-07T12:00:00Z', LONDON, { condition: 'rain', tempC: 2 }, { season: 'summer', daylight: 'night', weather: 'snow', tempC: 12 }], ['2026-12-07T12:00:00Z', LONDON, null, { season: null, weather: null }],
    ],
  },
  'world.climateZone': {
    ask: climateZone,
    rows: [
      ...[0, 23.43, 23.44, -23.44, 34.99, 35, 54.99, 55, 66.55, 66.56, -66.56, 90].map((lat) => [lat, 0]),
      [29.99, 3500], [29.99, 3501], [30, 2000], [30, 2001], [-29.99, 2001], [-30, 2001],
    ],
  },
  'regions.realmAt': {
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
  // The same, every half degree of the whole map, as one number per band of latitude.
  'regions.realms': {
    ask: (south, north) => {
      const map = [];
      for (let lat = south + 0.25; lat < north; lat += 0.5) for (let lng = -179.75; lng < 180; lng += 0.5) map.push(realmAt(lat, lng));
      return hashString(map.join(' '));
    },
    rows: Array.from({ length: 18 }, (_, i) => [i * 10 - 90, i * 10 - 80]),
  },
  // Which regions a city is in, the nearest ring first.
  'regions.regionsAt': {
    ask: (city, lat, lng) => regionsAt(lat, lng, REGIONS).map(({ id }) => id).join(' '),
    rows: [
      ['Rovaniemi', 66.5, 25.73], ['Tromso', 69.65, 18.96], ['Helsinki', 60.17, 24.94], ['Stockholm', 59.33, 18.07], ['Oslo', 59.91, 10.75], ['Copenhagen', 55.68, 12.57],
      ['Reykjavik', 64.15, -21.94], ['Longyearbyen', 78.22, 15.65], ['London', 51.51, -0.13], ['Dublin', 53.35, -6.26], ['Edinburgh', 55.95, -3.19], ['Lerwick', 60.15, -1.15],
      ['Dover', 51.13, 1.3], ['Amsterdam', 52.37, 4.9], ['Brussels', 50.85, 4.35], ['Paris', 48.86, 2.35], ['Cologne', 50.94, 6.96], ['Hamburg', 53.55, 9.99], ['Bordeaux', 44.84, -0.58],
      ['Lyon', 45.76, 4.84], ['Toulouse', 43.6, 1.44], ['Strasbourg', 48.58, 7.75], ['Calais', 50.95, 1.86], ['Brest', 48.39, -4.49], ['Luxembourg', 49.61, 6.13],
      ['Groningen', 53.22, 6.57], ['Berlin', 52.52, 13.41], ['Munich', 48.14, 11.58], ['Frankfurt', 50.11, 8.68], ['Zurich', 47.37, 8.54], ['Vienna', 48.21, 16.37],
      ['Prague', 50.08, 14.44], ['Warsaw', 52.23, 21.01], ['Budapest', 47.5, 19.04], ['Ljubljana', 46.05, 14.51], ['Zagreb', 45.81, 15.98], ['Innsbruck', 47.27, 11.39],
      ['Zermatt', 46.02, 7.75], ['Gdansk', 54.35, 18.65], ['Tallinn', 59.44, 24.75], ['Vilnius', 54.69, 25.28], ['Kyiv', 50.45, 30.52], ['Moscow', 55.76, 37.62],
      ['Petersburg', 59.93, 30.34], ['Bucharest', 44.43, 26.1], ['Murmansk', 68.97, 33.08], ['Volgograd', 48.7, 44.5], ['Barcelona', 41.39, 2.17], ['Madrid', 40.42, -3.7],
      ['Lisbon', 38.72, -9.14], ['Seville', 37.39, -5.99], ['Bilbao', 43.26, -2.93], ['Palma', 39.57, 2.65], ['Valencia', 39.47, -0.38], ['Gibraltar', 36.14, -5.35],
      ['Andorra', 42.51, 1.52], ['Rome', 41.9, 12.5], ['Milan', 45.46, 9.19], ['Athens', 37.98, 23.73], ['Belgrade', 44.79, 20.45], ['Sofia', 42.7, 23.32], ['Marseille', 43.3, 5.37],
      ['Nice', 43.7, 7.26], ['Palermo', 38.12, 13.36], ['Valletta', 35.9, 14.51], ['Heraklion', 35.34, 25.13], ['Venice', 45.44, 12.32], ['Split', 43.51, 16.44], ['Istanbul', 41.01, 28.96],
      ['Casablanca', 33.57, -7.59], ['Algiers', 36.75, 3.06], ['Tunis', 36.81, 10.18], ['Marrakesh', 31.63, -7.99], ['Las Palmas', 28.12, -15.43], ['Cairo', 30.04, 31.24],
      ['Tel Aviv', 32.09, 34.78], ['Beirut', 33.89, 35.5], ['Ankara', 39.93, 32.86], ['Izmir', 38.42, 27.14], ['Dubai', 25.2, 55.27], ['Riyadh', 24.71, 46.68], ['Tehran', 35.69, 51.39],
      ['Baghdad', 33.31, 44.37], ['Baku', 40.41, 49.87], ['Tbilisi', 41.72, 44.79], ['Novosibirsk', 55.03, 82.92], ['Tashkent', 41.3, 69.24], ['Almaty', 43.24, 76.89],
      ['Ulaanbaatar', 47.89, 106.91], ['Yakutsk', 62.03, 129.73], ['Kabul', 34.56, 69.21], ['Vladivostok', 43.12, 131.89], ['Tokyo', 35.68, 139.69], ['Sapporo', 43.06, 141.35],
      ['Osaka', 34.69, 135.5], ['Fukuoka', 33.59, 130.4], ['Naha', 26.21, 127.68], ['Shanghai', 31.23, 121.47], ['Beijing', 39.9, 116.41], ['Seoul', 37.57, 126.98],
      ['Busan', 35.18, 129.08], ['Hong Kong', 22.32, 114.17], ['Taipei', 25.03, 121.57], ['Chengdu', 30.57, 104.07], ['Guangzhou', 23.13, 113.26], ['Lhasa', 29.65, 91.14],
      ['New York', 40.71, -74.01], ['Boston', 42.36, -71.06], ['Toronto', 43.65, -79.38], ['Chicago', 41.88, -87.63], ['Atlanta', 33.75, -84.39], ['Miami', 25.76, -80.19],
      ['New Orleans', 29.95, -90.07], ['Houston', 29.76, -95.37], ['Dallas', 32.78, -96.8], ['Denver', 39.74, -104.98], ['Calgary', 51.05, -114.07], ['Winnipeg', 49.9, -97.14],
      ['Salt Lake', 40.76, -111.89], ['Phoenix', 33.45, -112.07], ['Las Vegas', 36.17, -115.14], ['Los Angeles', 34.05, -118.24], ['San Diego', 32.72, -117.16],
      ['San Francisco', 37.77, -122.42], ['Seattle', 47.61, -122.33], ['Vancouver', 49.28, -123.12], ['Anchorage', 61.22, -149.9], ['Fairbanks', 64.84, -147.72], ['Juneau', 58.3, -134.42],
      ['Churchill', 58.77, -94.16], ['Iqaluit', 63.75, -68.52], ['Nuuk', 64.18, -51.72], ['Halifax', 44.65, -63.58], ['Mexico City', 19.43, -99.13], ['Cancun', 21.16, -86.85],
      ['San Jose', 9.93, -84.08], ['Panama City', 8.98, -79.52], ['Monterrey', 25.69, -100.32], ['Havana', 23.11, -82.37], ['Nassau', 25.05, -77.35], ['San Juan', 18.47, -66.11],
      ['Kingston', 17.97, -76.79], ['Bogota', 4.71, -74.07], ['Medellin', 6.25, -75.56], ['Quito', -0.18, -78.47], ['Lima', -12.05, -77.04], ['Cusco', -13.53, -71.97],
      ['La Paz', -16.5, -68.15], ['Caracas', 10.48, -66.9], ['Manaus', -3.12, -60.02], ['Belem', -1.46, -48.49], ['Sao Paulo', -23.55, -46.63], ['Rio', -22.91, -43.17],
      ['Brasilia', -15.79, -47.88], ['Recife', -8.05, -34.9], ['Porto Alegre', -30.03, -51.23], ['Buenos Aires', -34.6, -58.38], ['Montevideo', -34.9, -56.19], ['Santiago', -33.45, -70.67],
      ['Asuncion', -25.26, -57.58], ['Ushuaia', -54.8, -68.3], ['Puerto Ayora', -0.74, -90.31], ['Lagos', 6.52, 3.38], ['Accra', 5.6, -0.19], ['Dakar', 14.69, -17.44],
      ['Kinshasa', -4.32, 15.31], ['Yaounde', 3.85, 11.5], ['Luanda', -8.84, 13.23], ['Nairobi', -1.29, 36.82], ['Kampala', 0.35, 32.58], ['Addis Ababa', 9.03, 38.74],
      ['Dar Es Salaam', -6.79, 39.21], ['Kigali', -1.95, 30.06], ['Johannesburg', -26.2, 28.05], ['Cape Town', -33.92, 18.42], ['Durban', -29.86, 31.02], ['Harare', -17.83, 31.05],
      ['Windhoek', -22.56, 17.08], ['Maputo', -25.97, 32.57], ['Antananarivo', -18.88, 47.51], ['Khartoum', 15.5, 32.56], ['Delhi', 28.61, 77.21], ['Mumbai', 19.08, 72.88],
      ['Bangalore', 12.97, 77.59], ['Kolkata', 22.57, 88.36], ['Dhaka', 23.81, 90.41], ['Colombo', 6.93, 79.86], ['Karachi', 24.86, 67.01], ['Lahore', 31.55, 74.34],
      ['Kathmandu', 27.71, 85.32], ['Bangkok', 13.76, 100.5], ['Hanoi', 21.03, 105.85], ['Ho Chi Minh', 10.82, 106.63], ['Yangon', 16.87, 96.2], ['Phnom Penh', 11.56, 104.92],
      ['Kuala Lumpur', 3.14, 101.69], ['Singapore', 1.35, 103.82], ['Jakarta', -6.2, 106.85], ['Manila', 14.6, 120.98], ['Denpasar', -8.65, 115.22], ['Kota Kinabalu', 5.98, 116.07],
      ['Medan', 3.59, 98.67], ['Christmas Island', -10.45, 105.68], ['Sydney', -33.87, 151.21], ['Melbourne', -37.81, 144.96], ['Brisbane', -27.47, 153.03], ['Cairns', -16.92, 145.77],
      ['Adelaide', -34.93, 138.6], ['Hobart', -42.88, 147.33], ['Perth', -31.95, 115.86], ['Darwin', -12.46, 130.84], ['Alice Springs', -23.7, 133.88], ['Canberra', -35.28, 149.13],
      ['Auckland', -36.85, 174.76], ['Wellington', -41.29, 174.78], ['Queenstown', -45.03, 168.66], ['Port Moresby', -9.44, 147.18], ['Honolulu', 21.31, -157.86], ['Suva', -18.14, 178.44],
      ['Labuan Bajo', -8.49, 119.88], ['Ottawa', 45.42, -75.7], ['Orlando', 28.54, -81.38],
    ],
  },
  // …and the whole map, every other degree, as one number per band of latitude.
  'regions.world': {
    ask: (south, north) => {
      const map = [];
      for (let lat = south + 1; lat < north; lat += 2) for (let lng = -179; lng < 180; lng += 2) map.push(regionsAt(lat, lng, REGIONS).map(({ id }) => id).join());
      return hashString(map.join(' '));
    },
    rows: Array.from({ length: 9 }, (_, i) => [i * 20 - 90, i * 20 - 70]),
  },
  // The places you can look at from afar.
  'regions.placesByContinent': { ask: () => placesByContinent(REGIONS), rows: [[]] },
  // How a species is at home somewhere: by itself, only in winter, not in winter, brought there, or a rare visitor. The nearest region counts.
  'regions.homeHere': {
    ask: (id, city, lat, lng) => homeHere(ENTRY(id), regionsAt(lat, lng, REGIONS)),
    rows: [
      ['siberian-jay', 'Rovaniemi', 66.5, 25.73], ['siberian-jay', 'Helsinki', 60.17, 24.94], ['siberian-jay', 'Rome', 41.9, 12.5],
      ['european-robin', 'Rovaniemi', 66.5, 25.73], ['red-fox', 'Rovaniemi', 66.5, 25.73], ['red-fox', 'Melbourne', -37.81, 144.96],
      ['barn-swallow', 'London', 51.51, -0.13], ['barn-swallow', 'Lagos', 6.52, 3.38], ['barn-swallow', 'Cape Town', -33.92, 18.42],
      ['snowy-owl', 'Longyearbyen', 78.22, 15.65], ['snowy-owl', 'Rovaniemi', 66.5, 25.73], ['snowy-owl', 'Barcelona', 41.39, 2.17],
      ['rose-ringed-parakeet', 'Delhi', 28.61, 77.21], ['rose-ringed-parakeet', 'Amsterdam', 52.37, 4.9], ['bottlenose-dolphin', 'Perth', -31.95, 115.86], ['laying-hen', 'London', 51.51, -0.13],
      ['barnacle-goose', 'Copenhagen', 55.68, 12.57], ['barnacle-goose', 'Reykjavik', 64.15, -21.94], ['common-eider', 'Longyearbyen', 78.22, 15.65], ['common-eider', 'Tromso', 69.65, 18.96],
      ['canada-goose', 'Rovaniemi', 66.5, 25.73], ['canada-goose', 'London', 51.51, -0.13],
    ],
  },
  'regions.seasonsHere': {
    ask: (id, city, lat, lng) => seasonsHere(ENTRY(id), regionsAt(lat, lng, REGIONS)),
    rows: [['barn-swallow', 'London', 51.51, -0.13], ['barn-swallow', 'Cape Town', -33.92, 18.42], ['barnacle-goose', 'Copenhagen', 55.68, 12.57], ['siberian-jay', 'Rome', 41.9, 12.5]], // and far from its home
  },
  // The parts of the world a species is from: a region on a border counts for both sides only when it lives nowhere else.
  'regions.isFrom': {
    ask: (id) => Object.keys(REGIONS).filter((realm) => !REGIONS[realm].shapes && isFrom(ENTRY(id), realm, REGIONS)),
    rows: [
      'mallard', 'giant-panda', 'snow-leopard', 'spotted-dove', 'great-hornbill', 'western-honey-bee', 'citrus-swallowtail', 'pink-pigeon', 'raccoon', 'scarlet-macaw', 'red-eyed-tree-frog', 'arctic-fox', 'polar-bear',
      'mountain-hare', 'fennec-fox', 'dorcas-gazelle', 'coconut-crab', 'canada-goose', 'laying-hen', 'bottlenose-dolphin', CATALOG.find((e) => e.lives.includes('*')).id,
    ].map((id) => [id]),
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
  'world.noteFor': {
    ask: (season, zone, daylight, weather) => noteFor({ season, zone, daylight, weather }, LABELS),
    rows: [
      ['spring', 'temperate', 'day', 'clear'], ['spring', 'temperate', 'night', 'clear'], ['summer', 'temperate', 'twilight', 'rain'], ['autumn', 'alpine', 'day', 'fog'], ['winter', 'temperate', 'night', 'cloudy'], ['winter', 'temperate', 'day', null],
      ['winter', 'temperate', 'day', 'clear'], ['winter', 'tropical', 'day', 'clear'], ['winter', 'tropical', 'day', 'cloudy'], ['winter', 'tropical', 'night', 'cloudy'],
    ],
  },
  'world.seasonThere': { ask: (season, zone) => seasonThere({ season, zone }), rows: [['winter', 'tropical'], ['winter', 'subtropical'], ['autumn', 'polar']] },
  'world.signOf': {
    ask: (season, daylight, weather, zone = 'temperate') => signOf({ season, zone, daylight, weather }),
    rows: [['winter', 'day', 'clear', 'tropical'], ['winter', 'day', 'rain', 'tropical'], ['spring', 'day', 'clear'], ['autumn', 'day', 'cloudy'], ['winter', 'day', null], ['winter', 'twilight', 'clear'], ['summer', 'night', 'cloudy'], ['summer', 'night', 'rain'], ['winter', 'day', 'snow'], ['autumn', 'twilight', 'fog'], ['spring', 'day', 'storm']],
  },
  // Every code there is.
  'world.weatherOf': { ask: (codes) => changes(codes, weatherOf), rows: [[100]] },
  'atmosphere.paletteFor': {
    ask: (ctx) => paletteFor(ctx, ATMOSPHERE),
    rows: [[now('summer', 'temperate', 'day')], [now('autumn', 'temperate', 'twilight', 'rain')], [now('winter', 'alpine', 'night', 'snow', 'snow')], [now('winter', 'temperate', 'day', 'fog', 'frost')], [now('winter', 'tropical', 'day', 'storm')], [now('winter', 'subtropical', 'day')], [now('winter', 'subtropical', 'day', null, 'snow')]],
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
  'atmosphere.skyOf': {
    ask: (altitude, sunUp, daylight, weather) => skyOf({ sun: { azimuth: 200, altitude }, sunUp, daylight, weather }, '#eef2e6', ATMOSPHERE),
    rows: [[40, true, 'day', 'clear'], [40, true, 'day', null], [9.9, true, 'day', 'clear'], [1, true, 'twilight', null], [-3, false, 'twilight', null], [40, true, 'day', 'cloudy'], [5, true, 'day', 'storm'], [40, true, 'day', 'fog'], [-20, false, 'night', 'clear'], [-20, false, 'night', 'cloudy'], [-20, false, 'night', 'snow']],
  },
  'atmosphere.backdropFor': {
    ask: (biome, ctx) => inHex(backdropFor(biome, ctx, ATMOSPHERE)),
    rows: [['beach', now('winter', 'subtropical', 'day')], ['mountain', now('winter', 'tropical', 'day')], ['meadow', now('spring', 'temperate', 'day')], ['forest', now('autumn', 'temperate', 'twilight', 'rain')], ['mountain', now('winter', 'alpine', 'night', 'snow', 'snow')], ['wetland', now('winter', 'temperate', 'day', 'cloudy', 'frost')], ['beach', now('winter', 'tropical', 'day', 'storm')]],
  },
  'atmosphere.backdrops': {
    ask: (season, biome) => everyLook(season, (ctx) => inHex(backdropFor(biome, ctx, ATMOSPHERE))),
    rows: Object.keys(CONFIG.BIOMES).map((biome, i) => [['spring', 'summer', 'autumn', 'winter'][i % 4], biome]),
  },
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
  // What OpenStreetMap is asked, and how its answer is read.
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
  'mapClasses.biomeOf': {
    ask: (use, cover, grass, building, reserve) => biomeOf({ use: use ?? undefined, cover: cover ?? undefined, grass: grass ?? undefined, building, reserve }, CONFIG.MAP_CLASSES),
    rows: [
      ...Object.keys(CONFIG.MAP_CLASSES.USE).map((use) => [use, null, null, false, false]),
      ...Object.keys(CONFIG.MAP_CLASSES.COVER).map((cover) => ['residential', cover, null, false, true]),
      ...[...CONFIG.MAP_CLASSES.PARK_GRASS, 'meadow'].map((grass) => ['residential', 'grass', grass, false, false]),
      [null, null, null, false, false], [null, null, null, false, true], ['residential', null, null, false, true], ['zoo', 'wood', null, false, false], ['park', 'wood', null, true, false], ['brownfield', 'moss', null, false, true], [null, 'wood', 'park', false, false],
    ],
  },
  'mapClasses.tilePlaceId': { ask: tilePlaceId, rows: [[1234567892, 'green', 51.5, -0.1], [null, 'fountain', 51.5, -0.1], [7, 'wild', -33.8688197, 151.2092955], [1234567895, 'water', 0, 0]] },
  'mapClasses.osmIdOf': { ask: osmIdOf, rows: [[10], [11], [12], [13], [14], [1], [21], [142703596013]] },
  'openLand.openSpot': {
    ask: (boxes, lat, lng, open) => {
      return orUnknown(openSpot({ lat, lng }, stubMap(boxes, 'land'), CONFIG.OPEN_LAND, open));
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
};

export const classes = {
  PositionFilter: {
    new: () => new PositionFilter({ accelNoiseMps2: CONFIG.GEO.ACCEL_NOISE_MPS2, maxAcceptedAccuracyM: CONFIG.GEO.MAX_ACCEPTED_ACCURACY_M }),
    update: (it, lat, lng, accuracy, timestamp, now) => [it.update({ lat, lng, accuracy: accuracy ?? undefined, timestamp }, now), whereItIs(it)],
    predict: (it, now) => it.predict(CONFIG.GEO.PREDICT_MAX_S, now),
    courseOf: (it, heading, speed) => it.courseOf({ heading, speed: speed ?? undefined }, CONFIG.GEO.MIN_SPEED_FOR_COURSE_MPS),
    reset: (it) => { it.reset(); return whereItIs(it); },
  },
};

export const stories = [
  {
    title: 'A walk in fixes: rejected ones, a gap, and one from the past',
    of: 'PositionFilter',
    steps: [
      ['hasEstimate'], ['predict', 0], ['update', 51.5, -0.1, 10, 0, 100], ['predict', 5000],
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => ['update', north(1.4 * s), -0.1 + 0.00001 * s, 6 + (s % 3) * 4, s * SECOND, s * SECOND + 100]),
      ['courseOf', null, null], ['courseOf', 90, null], ['courseOf', 90, 0.1], ['courseOf', 90, 2], ['predict', 12100], ['predict', 12600], ['predict', 14100], ['predict', 99000], ['predict', 0],
      ['update', 51.6, -0.1, 121, 13 * SECOND, 13100], ['update', north(18), -0.0999, 120, 13 * SECOND, 13100], ['update', north(19), -0.0999, null, 14 * SECOND, 14100], ['update', north(20), -0.0999, 0.2, 15 * SECOND, 15100],
      ['update', north(21), -0.0999, 5, 15 * SECOND, 15200], ['update', north(22), -0.0999, 5, 14 * SECOND, 15300],
      ['update', north(60), -0.0999, 5, 45 * SECOND, 45100], ['update', north(300), -0.0999, 5, 75.001 * SECOND, 75100], ['predict', 76000], ['update', north(302), -0.0999, 5, 76 * SECOND, 76100], ['predict', 77000], ['reset'], ['hasEstimate'],
    ],
  },
  {
    title: 'A bad start: poor fixes are better than none',
    of: 'PositionFilter',
    steps: [['update', 51.5, -0.1, 300, 0, 0], ['courseOf', 90, null], ['courseOf', 90, 2], ['courseOf', null, 2], ['update', north(50), -0.1, 200, SECOND, SECOND], ['update', north(20), -0.1, 20, 2 * SECOND, 2 * SECOND], ['update', north(90), -0.1, 200, 3 * SECOND, 3 * SECOND]],
  },
  {
    title: 'Fixes when they come: twice a second, or every few seconds',
    of: 'PositionFilter',
    steps: [0, 0.5, 1, 3, 3.5, 6, 10, 10.5, 11, 14, 15, 17, 18.5, 22].map((s) => ['update', north(1.3 * s), -0.1 + 0.00002 * s, 4, s * SECOND, s * SECOND]),
  },
];
