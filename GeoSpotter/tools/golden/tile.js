// A made-up map tile in blocks of 512 pixels (190 m), and what core/world/tile-biomes.js makes of it. The tile is written down in the golden
// file too, so a port reads the same one.
//
// A feature is [type, properties, geometry, id]: type 1 point, 2 line, 3 polygon; the geometry is a list of points, lines or rings, each as
// [x, y, x, y…] in pixels of the tile. The first one of a layer that holds a point counts.

import { CONFIG } from '../../js/config.js';
import { hashString } from '../../js/core/base/hash.js';
import { BIOME_ZOOM, TileBiomes } from '../../js/core/world/tile-biomes.js';
import { tilePixelToLatLng } from '../../js/core/world/tile-math.js';

const [POINT, LINE, POLYGON] = [1, 2, 3];
const EXTENT = 4096;
const [X, Y] = [8184, 5446]; // in London

const box = (x1, y1, x2, y2) => [x1, y1, x2, y1, x2, y2, x1, y2];
const hole = (x1, y1, x2, y2) => [x1, y1, x1, y2, x2, y2, x2, y1];
/** Block (column, row), or a part of it. */
const block = (c, r, [x1, y1, x2, y2] = [0, 0, 1, 1]) => box((c + x1) * 512, (r + y1) * 512, (c + x2) * 512, (r + y2) * 512);
/** One block after another, row by row: a polygon of each class. */
const blocks = (row, field, classes) => classes.map((c, i) => [POLYGON, { [field]: c }, [block(i % 8, row + Math.floor(i / 8))]]);
/** A round lake with a shore of many points. */
const round = (x, y, r, points) => Array.from({ length: points }, (_, i) => (i / points) * 2 * Math.PI).flatMap((a) => [Math.round(x + r * Math.cos(a)), Math.round(y + r * Math.sin(a))]);
const point = (properties, x, y, id) => [POINT, properties, [[x, y]], ...(id === undefined ? [] : [id])];

const LAYERS = {
  landcover: [
    ...blocks(0, 'class', ['wood', 'sand', 'rock', 'ice', 'farmland', 'wetland']),
    [POLYGON, { class: 'grass' }, [block(6, 0)]],
    [POLYGON, { class: 'grass', subclass: 'golf_course' }, [block(7, 0)]],
    [POLYGON, { class: 'grass', subclass: 'grassland' }, [block(0, 1)]], // over the cemetery
    [POLYGON, { class: 'moss' }, [block(1, 1)]], // we don't know it: what the land is used for decides
    [POLYGON, { class: 'grass' }, [block(6, 3), block(7, 3)]],
    [POLYGON, { class: 'wood' }, [block(7, 3)]], // the grass was first
    [POLYGON, { class: 'wood' }, [box(-64, 3072, 700, 3584), hole(128, 3200, 384, 3456)]], // a clearing in it, and it goes on in the next tile
    [POLYGON, { class: 'sand' }, [box(1024, 3072, 1280, 3328), box(1408, 3392, 1536, 3584)]], // in two parts
    [POLYGON, { class: 'wetland' }, [[3072, 2700, 3900, 3100, 3500, 3560, 2700, 3300]]], // slanted
  ],
  landuse: [
    ...blocks(1, 'class', ['cemetery', 'pitch', 'residential', 'theme_park', 'zoo', 'suburb', 'brownfield', 'park']),
    ...blocks(2, 'class', ['military', 'prison', 'railway', 'quarry', 'landfill', 'dam', 'school', 'kindergarten']),
    [POLYGON, { class: 'residential' }, [block(0, 7, [0, 0, 8, 1])]],
    [POLYGON, { class: 'hospital' }, [block(3, 7, [0, 0.5, 1, 1])]], // inside it: closed ground is looked up first
    [POLYGON, { class: 'military' }, [block(4, 3, [0, 0, 0.5, 1])]],
    [LINE, { class: 'dam' }, [[0, 3900, 4096, 3900]]], // a line isn't an area
  ],
  water: [
    [POLYGON, { class: 'lake' }, [block(0, 3, [0, 0, 2, 1]), hole(256, 1664, 640, 1920)]], // with an island
    [POLYGON, { class: 'swimming_pool' }, [block(2, 3, [0, 0, 1, 0.5])]],
    [POLYGON, { class: 'river', brunnel: 'tunnel' }, [block(2, 3, [0, 0.5, 1, 1])]],
    [POLYGON, { class: 'pond' }, [round(1792, 1792, 200, 40)]],
    [POLYGON, { class: 'ocean' }, [block(4, 3)]], // over a military zone: water
  ],
  park: [
    [POLYGON, { class: 'nature_reserve' }, [block(5, 1)]], // under the suburb, which is only a name
    [POLYGON, { class: 'nature_reserve' }, [block(5, 3)]],
  ],
  building: [[POLYGON, {}, [block(6, 3, [0.25, 0.25, 0.75, 0.75])]], [POLYGON, {}, [block(5, 3, [0, 0, 0.5, 0.5])]]],
  aeroway: [[POLYGON, { class: 'runway' }, [block(0, 4)]], [LINE, { class: 'taxiway' }, [[512, 2300, 1024, 2300]]]],
  transportation: [
    // Sampled at x = 1088, 1216, 1344…: just inside or outside its strip. A metre is 2.7 pixels.
    [LINE, { class: 'motorway' }, [[1140, 2048, 1140, 2560]]], // 52 pixels: inside 20 m
    [LINE, { class: 'motorway' }, [[1400, 2048, 1400, 2560]]], // 56: outside
    [LINE, { class: 'trunk' }, [[1504, 2048, 1632, 2560]]],
    [LINE, { class: 'rail', subclass: 'rail' }, [[1710, 2048, 1710, 2300], [1840, 2300, 1840, 2560]]], // in two parts
    [LINE, { class: 'transit', subclass: 'light_rail' }, [[1984, 2048, 1984, 2560]]], // the subclass counts first
    [LINE, { class: 'transit', subclass: 'tram' }, [[2112, 2048, 2112, 2560]]], // in the street
    [LINE, { class: 'rail', subclass: 'subway', brunnel: 'tunnel' }, [[2240, 2048, 2240, 2560]]],
    [LINE, { class: 'rail', subclass: 'subway', brunnel: 'bridge' }, [[2368, 2048, 2368, 2560]]],
    [LINE, { class: 'primary' }, [[2496, 2048, 2496, 2560]]],
    [LINE, { class: 'motorway' }, [[2600, 3500, 3300, 3150, 4040, 2600]]], // slanted, across the marsh
    [POLYGON, { class: 'motorway' }, [block(5, 4)]], // a square full of asphalt isn't a line
    // Beside these a film box can stand: a street along the houses, a path from the park through the wood and the pond…
    [LINE, { class: 'minor' }, [[40, 3700, 2200, 3700, 2200, 4060]]],
    [LINE, { class: 'path', subclass: 'footway' }, [[3700, 600, 3840, 1500, 3840, 2040], [0, 2700, 1700, 2900]]],
    // …and beside these it can't, though they're nearer: private, in the air, a driveway, a corridor, a ditch full of cars.
    [LINE, { class: 'service', access: 'no' }, [[0, 3600, 4096, 3600]]],
    [LINE, { class: 'path', brunnel: 'bridge' }, [[0, 3500, 4096, 3500]]],
    [LINE, { class: 'service', service: 'driveway' }, [[2500, 3584, 2500, 4096]]],
    [LINE, { class: 'path', indoor: 1 }, [[2900, 3584, 2900, 4096]]],
    [LINE, { class: 'motorway' }, [[3400, 3990, 4090, 3990]]],
  ],
  poi: [
    // Closed, with a circle around it.
    point({ class: 'police', subclass: 'police', name: 'Police' }, 3136, 2112),
    point({ class: 'town_hall', subclass: 'townhall' }, 3648, 2112),
    point({ class: 'fire_station', subclass: 'fire_station' }, 3904, 2368),
    point({ class: 'prison', subclass: 'prison', name: 'HMP' }, -40, 2700), // over the edge: its circle comes in here
    point({ class: 'office', subclass: 'diplomatic' }, 1600, 2752),
    point({ class: 'office', subclass: 'courthouse' }, 2368, 2816),
    // Places.
    point({ class: 'park', subclass: 'park', name: 'Regent’s Park' }, 3000, 600, 1234567892),
    point({ class: 'park', subclass: 'park' }, 3100, 700, 1234567902), // without a name: any square of grass
    point({ class: 'zoo', subclass: 'zoo' }, 2300, 700, 1234567913),
    point({ class: 'shop', subclass: 'slaughterhouse', name: 'Smith & Sons' }, 100, 3700, 1234567921), // never a company's name
    point({ class: 'drinking_water', subclass: 'drinking_water' }, 700, 3700), // without an id of OpenStreetMap
    point({ class: 'spring', name: 'Κρήνη', 'name:latin': 'Kríni' }, 900, 3700, 1234567931), // no subclass: its class
    point({ class: 'attraction', subclass: 'cave_entrance' }, 1100, 3700, 1234567941),
    point({ class: 'picnic_site', subclass: 'picnic_site' }, 1300, 3700, 1234567951),
    point({ class: 'cafe', subclass: 'cafe', name: 'A cafe' }, 1500, 3700, 1234567961),
    [POLYGON, { class: 'zoo', subclass: 'zoo' }, [block(7, 7)], 1234567972], // places are points
  ],
};

/** One of its layers, the way a decoder gives it (@mapbox/vector-tile). */
const layer = (features) => ({
  extent: EXTENT,
  length: features.length,
  feature(i) {
    const [type, properties, geometry, id] = features[i];
    const parts = geometry.map((flat) => Array.from({ length: flat.length / 2 }, (_, k) => ({ x: flat[2 * k], y: flat[2 * k + 1] })));
    const all = (axis) => parts.flat().map((p) => p[axis]);
    return { id, type, properties, loadGeometry: () => parts, bbox: () => [Math.min(...all('x')), Math.min(...all('y')), Math.max(...all('x')), Math.max(...all('y'))] };
  },
});

const STEP = 128;
const LETTERS = {
  ground: { land: '.', water: '~', closed: '#' },
  biome: { park: 'p', forest: 'f', urban: 'u', water: '~', meadow: 'm', farmland: 'a', wetland: 'w', beach: 'b', mountain: '^', nothing: ' ' },
};

export function tile() {
  const tile = new TileBiomes(X, Y, { openLand: CONFIG.OPEN_LAND, classes: CONFIG.MAP_CLASSES, boxes: { ...CONFIG.BOXES, seed: hashString(CONFIG.SPAWNS.WORLD_SEED) } });
  const steps = [...tile.read({ layers: Object.fromEntries(Object.entries(LAYERS).map(([name, features]) => [name, layer(features)])) })].length;
  /** What's at the middle of every square of STEP pixels, a letter for each: one string per row. */
  const map = (letters, ask) =>
    Array.from({ length: EXTENT / STEP }, (_, row) =>
      Array.from({ length: EXTENT / STEP }, (_, column) => {
        const { lat, lng } = tilePixelToLatLng(BIOME_ZOOM, X, Y, (column + 0.5) * STEP, (row + 0.5) * STEP, EXTENT);
        return letters[ask(lat, lng) ?? 'nothing'];
      }).join('')
    );
  return {
    x: X, y: Y, extent: EXTENT, layers: LAYERS, letters: LETTERS, step: STEP, paused: steps > 0,
    ground: map(LETTERS.ground, (lat, lng) => tile.groundAt(lat, lng)),
    biome: map(LETTERS.biome, (lat, lng) => tile.biomeAt(lat, lng)),
    places: tile.places,
  };
}
