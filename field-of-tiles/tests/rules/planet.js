/** The planet itself, and where you can go on it. */
import { CITIES, PLANET_SIZES } from '../../js/config/cities.js';
import { UNITY_ECONOMY } from '../../js/config/economy.js';
import { COUNTRIES, LIVESTOCK } from '../../js/config/facts.js';
import { GUARDIANS, VEHICLES } from '../../js/config/guardians.js';
import { Bot } from '../../js/sim/bot.js';
import { Game } from '../../js/sim/game.js';
import { impact, largerThan } from '../../js/sim/impact.js';
import { Hexasphere } from '../../js/sim/planet/hexasphere.js';
import { farmsAround } from '../../js/sim/planet/home.js';
import { mulberry32, NetRandom, seedFromText } from '../../js/sim/planet/rng.js';
import { STATE } from '../../js/sim/planet/states.js';
import { generateWorld, KIND } from '../../js/sim/planet/worldgen.js';
import { equal, near, ok, sphere, world, LAND_REGIONS, econ, begin, saved, opened } from '../kit.js';

export const tests = [
  ['Random numbers match .NET System.Random', () => {
    const reference = {
      0: ['72,81,76,55,20,55,90,44,97,27,29,46', '227,169,353,10', 4945869],
      4: ['81,99,56,41,1,5,69,44,47,74,23,59', '137,198,281,190', 4953815],
      12345: ['6,7,77,51,79,82,16,73,26,50,23,38', '77,7,48,266', 4962601],
      2147483647: ['72,81,76,55,20,55,90,44,97,27,29,46', '227,169,353,10', 4936189],
      '-7': ['38,87,66,5,36,67,4,95,84,85,44,93', '160,40,317,144', 4927590],
    };
    for (const [seed, [a, b, sum]] of Object.entries(reference)) {
      const r = new NetRandom(Number(seed));
      equal(Array.from({ length: 12 }, () => r.next(0, 100)).join(), a, `seed ${seed}`);
      equal(Array.from({ length: 4 }, () => r.next(0, 360)).join(), b, `seed ${seed}`);
      let t = 0;
      for (let i = 0; i < 100000; i++) t += r.next(0, 100);
      equal(t, sum, `seed ${seed} sum`);
    }
    equal(seedFromText('12345'), 12345);
    equal(seedFromText('hello'), 99162322); // the classic 31-hash
  }],

  ['The planet has the Unity tile grid', () => {
    equal(sphere.count, 81002, 'tiles');
    let pentagons = 0;
    for (let i = 0; i < sphere.count; i++) {
      const n = sphere.neighboursOf(i);
      if (n.length === 5) pentagons++;
      ok(n.every((m) => m >= 0 && sphere.neighboursOf(m).includes(i)), `tile ${i} has a one-way neighbour`);
    }
    equal(pentagons, 12, 'pentagons');
    // Unity's four hand-picked start tiles only land in Germany if the numbering is identical.
    for (const [divisions, tile] of [[50, 1085], [75, 2417], [90, 3328], [120, 5679]]) {
      const [lat, lon] = (divisions === 90 ? sphere : new Hexasphere(divisions)).latLon(tile);
      ok(lat > 47 && lat < 55 && lon > 6 && lon < 15, `start tile ${tile} is at ${lat.toFixed(1)}, ${lon.toFixed(1)}`);
    }
    equal(sphere.within(3328, 1).length, 6);
    equal(sphere.within(3328, 3).length, 36);
  }],

  ['Land use is proportional to the data', () => {
    const count = (...kinds) => world.kind.filter((kind) => kinds.includes(kind)).length, { count: tiles } = sphere;
    const farms = count(KIND.FARM, KIND.HUB), habitable = farms + count(KIND.NATURE, KIND.CROPS);
    const land = tiles - count(KIND.WATER);
    near((100 * land) / tiles, 29, 0.6, 'land share of the planet (%)');
    near((100 * habitable) / land, 76, 1, 'habitable share of land (%)');
    near((100 * farms) / habitable, 35.2, 1, 'animal farming share of habitable land (%)');
    near((100 * count(KIND.CROPS)) / habitable, 7.2, 0.5, 'crops share of habitable land (%)');
    near((100 * count(KIND.HUB)) / farms, 14, 1, 'hub share of farms (%)');
    equal(world.farms, farms, 'what the game says');
    near((farms * 510) / tiles, 38, 2, 'farmed area if tiles were life-size (million km2)');
    near(LIVESTOCK.co2e / 1e9, 7.207, 0.001, 'derived emissions (billion tonnes)');
    const again = generateWorld(sphere, 4, UNITY_ECONOMY.world);
    ok(again.kind.every((k, i) => k === world.kind[i]), 'the same seed must give the same planet');
  }],

  ['The whole planet is open: guardians and cities in every region, on every size', () => {
    equal(Object.keys(CITIES).sort(), LAND_REGIONS, 'regions with a city');
    for (const id of LAND_REGIONS) ok(CITIES[id].filter((c) => c.start).length >= 3, `three starts or more in ${id}`);
    equal([...new Set(GUARDIANS.map((g) => g.region))].sort(), LAND_REGIONS, 'regions with a guardian');
    equal(GUARDIANS.map((g) => g.vehicle).sort(), Object.keys(VEHICLES).sort(), 'every guardian has its own vehicle');
    const names = Object.values(CITIES).flat().map((c) => c.name);
    equal(new Set(names).size, names.length, 'every city once');
    for (const { divisions } of PLANET_SIZES) {
      const s = new Hexasphere(divisions);
      const g = new Game({ sphere: s, world: generateWorld(s, 4, UNITY_ECONOMY.world), econ: econ() });
      const region = (t) => g.wildlife.regionOf(t).region.id;
      for (const x of g.guardians.list) {
        ok(x.left >= 4, `${x.name} watches ${x.left} farms on ${divisions}`);
        equal([region(x.tile), g.isLand(x.tile)], [x.region, true], `${x.name} on ${divisions}`);
      }
      const { atlas } = g;
      equal(
        new Set([...atlas.cities, ...g.guardians.list, { tile: g.tutorial.home }].map((c) => c.tile)).size,
        names.length + GUARDIANS.length + 1,
        'nobody shares a tile',
      );
      for (const c of atlas.cities) {
        equal(
          [region(c.tile), g.state[c.tile], g.isLand(c.tile), g.isOpen(c.tile)],
          [c.region, STATE.NONE, true, false],
          `${c.name} on ${divisions}`,
        );
        ok(atlas.distance(c.tile, s.tileAtLatLon(c.lat, c.lon)) < 900, `${c.name} is too far away on ${divisions}`);
        equal(atlas.where(c.tile), c.name, 'the name of the place');
      }
      equal(atlas.region(s.tileAtLatLon(30, -40)) in CITIES, true, 'also at sea you are in some region');
    }
  }],

  ['You begin where you like: in your own region, and the tutorial works everywhere', () => {
    for (const { divisions } of PLANET_SIZES) {
      const s = new Hexasphere(divisions);
      const w = generateWorld(s, 4, UNITY_ECONOMY.world);
      for (const [id, list] of Object.entries(CITIES)) for (const { name, lat, lon } of list) {
        const g = new Game({ sphere: s, world: w, econ: econ(), random: mulberry32(5), start: { lat, lon } });
        const here = `${name} on ${divisions}`;
        equal(g.wildlife.regionOf(g.tutorial.home).region.id, id, `region of ${here}`);
        equal(g.talks.next().region, id, `the first person you meet in ${here}`);
        for (const f of g.talks.farmers) {
          equal(
            [g.wildlife.regionOf(f.tile).region.id, f.tile === g.tutorial.home],
            [f.region, false],
            `${f.name}, when you begin in ${here}`,
          );
        }
        for (const c of g.atlas.cities) {
          equal(
            [g.wildlife.regionOf(c.tile).region.id, c.tile === g.tutorial.home],
            [c.region, false],
            `${c.name}, when you begin in ${here}`,
          );
        }
        const bot = new Bot(g, 90);
        bot.playTutorial();
        ok(g.tutorial.done && bot.time < 60, `the tutorial in ${here} took ${bot.time.toFixed(0)} s`);
      }
    }
    const start = { lat: -1.29, lon: 36.82 };
    const g = begin({ start }), save = saved(g);
    equal(save.start, start);
    equal(opened(save, { start: save.start }).tutorial.home, g.tutorial.home, 'after loading');
    const { home } = begin().tutorial;
    for (const broken of [undefined, null, {}, { lat: 'x', lon: 2 }, { lat: NaN, lon: 1 }]) {
      equal(begin({ start: broken }).tutorial.home, home, 'without a good place it is the old start');
    }
    for (const [lat, lon] of [[0, -150], [90, 0], [-90, 0], [30, -40]]) {
      const lost = begin({ start: { lat, lon } });
      ok(lost.isOpen(lost.tutorial.home), `a start in the middle of nowhere: ${lat}, ${lon}`);
    }
  }],

  ['A good start: Vienna, or another city with a lot of red land close by', () => {
    const vienna = CITIES.europe.find((c) => c.name === 'Vienna');
    equal(begin().tutorial.home, begin({ start: vienna }).tutorial.home, 'when you do not choose');
    const worlds = [4, 1000].map((seed) => generateWorld(sphere, seed, UNITY_ECONOMY.world));
    for (const start of Object.values(CITIES).flat().filter((city) => city.start)) {
      const around = worlds.map((other) => {
        const g = begin({ start, world: other }), { home } = g.tutorial;
        const farms = [1, 2, 3].map((steps) => farmsAround(g, home, steps));
        ok(farms[1] >= 3 && farms[2] >= 4, `${start.name} has ${farms} farms within 1, 2 and 3 steps`);
        const city = sphere.tileAtLatLon(start.lat, start.lon);
        ok(sphere.steps(home, city) <= 6, `the first Partner is close to ${start.name}`);
        return farmsAround(g, home, 12);
      });
      ok(around[0] + around[1] > 80, `${start.name} has ${around} farms within 12 steps`);
    }
    const g = begin({ start: vienna }), other = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && t !== g.tutorial.home);
    const again = begin({ start: vienna, home: other });
    equal([again.tutorial.home, again.atlas.at(other)], [other, undefined], 'a game from before keeps its first tile');
    equal(begin({ home: 'x' }).tutorial.home, g.tutorial.home, 'a damaged one');
  }],

  ['What freed tiles stand for on the real Earth', () => {
    const { km2, animals, co2e, share } = impact(6185, 6185);
    equal(
      [share, km2, animals, co2e],
      [1, LIVESTOCK.km2, LIVESTOCK.animals, LIVESTOCK.co2e],
      'all red tiles are all livestock farming',
    );
    equal(impact(0, 6185).animals, 0, 'nothing freed, nothing changed');
    near(impact(12, 6185).km2, 73727, 1, 'twelve tiles');
    equal(largerThan(73727), 'Ireland', 'the largest country that fits');
    equal(largerThan(1000), undefined, 'none is that small');
    ok(COUNTRIES.every(([, size], i) => !i || size > COUNTRIES[i - 1][1]), 'countries go from small to large');
  }],
];
