/** Checks the rules, also against the numbers of the shipped Unity project. Run it with run.mjs or index.html. */
import { NetRandom, mulberry32, seedFromText } from '../js/sim/rng.js';
import { Hexasphere } from '../js/sim/hexasphere.js';
import { generateWorld, KIND } from '../js/sim/worldgen.js';
import { STATE } from '../js/sim/states.js';
import { Game } from '../js/sim/game.js';
import { Bot, forecast } from '../js/sim/bot.js';
import { packSave, parseSave, SaveStore } from '../js/sim/save.js';
import { Walker } from '../js/sim/walker.js';
import { Clock, HOUR } from '../js/sim/clock.js';
import { ways } from '../js/sim/ways.js';
import { STEPS } from '../js/sim/guide.js';
import {
  OUR_CHANGES, STANDARD, UNITY_ECONOMY, applyChanges, differences, fill, getChanges, getPath, standardEconomy,
} from '../js/config/economy.js';
import {
  ACTIONS, BUILDINGS, BUILD_ORDER, CITIES, FILLER_SPECIES, GUARDIANS, HINTS, KINDS, LESSONS, PLANET_SIZES, REGIONS,
  RESCUED,
  RESOURCES, SOLID, STYLES, TUTORIAL, VEHICLES, WAYS, WILD,
} from '../js/config/content.js';
import { FRIENDS, GOALS, QUESTIONS } from '../js/config/daily.js';
import { CLIMATES, DAY, HOURS } from '../js/config/look.js';
import { FARMERS, LOCALS, WORRIES } from '../js/config/farmers.js';
import { LAWS } from '../js/config/laws.js';
import { FRAMES, HELLO, MOMENTS, SETS } from '../js/config/photos.js';
import { COMPLETE, STARS } from '../js/config/stars.js';
import { EARNS, LAST, PURSE, UNLOCKS, levelOf } from '../js/config/levels.js';
import { REQUESTS } from '../js/config/requests.js';
import { PRESETS, TUNABLES } from '../js/config/tunables.js';
import { Pace } from '../js/view/pace.js';
import { ICONS } from '../js/ui/icons.js';
import { makeLink, readChanges, readLink } from '../js/ui/share.js';
import { COUNTRIES, FACTS, LIVESTOCK, SOURCES, TOPICS } from '../js/config/facts.js';
import { WHAT_IFS } from '../js/config/whatif.js';
import { impact, largerThan } from '../js/sim/impact.js';

function equal(actual, expected, what = 'value') {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}
function near(actual, expected, tolerance, what) {
  if (Math.abs(actual - expected) > tolerance) {
    throw new Error(`${what}: expected ${expected} ±${tolerance}, got ${actual}`);
  }
}
function ok(condition, what) {
  if (!condition) throw new Error(what);
}

const econ = () => structuredClone(UNITY_ECONOMY);
let sphere, world;
/** A fresh game on the standard planet. `skip` starts after the tutorial. */
function newGame({ e = econ(), skip = true, seed = 7 } = {}) {
  const g = new Game({ sphere, world, econ: e, random: mulberry32(seed) });
  if (skip) g.tutorial.skip();
  return g;
}
/** A game with its own clock. `later(hours)` closes it and opens it again after that time. */
function dailyGame(e = econ()) {
  let time = new Date(2026, 5, 1, 9).getTime();
  const clock = new Clock(() => time);
  const g = new Game({ sphere, world, econ: e, random: mulberry32(7), clock });
  g.tutorial.skip();
  g.resources.SIGNUPS = 10000;
  const later = (hours) => {
    time += hours * HOUR;
    for (let i = 0; i < 3; i++) g.update(0.5, { tile: g.tutorial.home, touching: [] });
  };
  later(0);
  return { g, clock, later };
}
/** What the browser keeps of a game, or of a walker. */
const saved = (g) => JSON.parse(JSON.stringify(g.toSave()));
/** The same game after closing the page. */
const reopened = (g) => new Game({ sphere, world, econ: g.econ, clock: g.clock }).load(saved(g));

/** Stand on a tile until `until` is true. Returns the seconds it took. */
function stand(g, tile, until, limit = 600) {
  let t = 0;
  while (!until() && t < limit) {
    g.update(0.05, { tile });
    t += 0.05;
  }
  return t;
}
const farmInReach = (g, hub = false) => {
  for (const p of g.partners.values()) {
    const t = g.sphere.within(p.tile, 12).find((m) =>
      g.state[m] === STATE.FARMED && (g.world.kind[m] === KIND.HUB) === hub && !g.hits.has(m));
    if (t !== undefined) {
      g.reach[t] = Math.max(1, g.reach[t]);
      if (hub) g.advisorReach[t] = 1;
      return t;
    }
  }
  throw new Error('no farm found');
};

/** A freed tile in reach, where something can be built. */
const freeSite = (g) => {
  const t = farmInReach(g);
  g.state[t] = STATE.FREED;
  return t;
};

/** Let a walker and its game run together, as js/app.js does. */
function walk(g, w, seconds, input = { x: 0, y: 0 }) {
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
    w.update(1 / 60, input);
    g.update(1 / 60, { tile: w.tile, touching: w.touching(), auto: w.auto, moving: w.moving });
  }
}
/** Distance from the walker to the middle of a tile, in world units. */
const gap = (w, tile) => Math.hypot(...[0, 1, 2].map((i) => w.up[i] - sphere.centers[tile * 3 + i])) * sphere.radius;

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
    sphere = new Hexasphere(90);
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
    world = generateWorld(sphere, 4, UNITY_ECONOMY.world);
    const c = world.counts;
    near((100 * c.land) / c.tiles, 29, 0.6, 'land share of the planet (%)');
    near((100 * c.habitable) / c.land, 76, 1, 'habitable share of land (%)');
    near((100 * c.farms) / c.habitable, 35.2, 1, 'animal farming share of habitable land (%)');
    near((100 * c.crops) / c.habitable, 7.2, 0.5, 'crops share of habitable land (%)');
    near((100 * c.hubs) / c.farms, 14, 1, 'hub share of farms (%)');
    const km2 = 510_000_000 / c.tiles;
    near((c.farms * km2) / 1e6, 38, 2, 'farmed area if tiles were life-size (million km2)');
    near(LIVESTOCK.co2e / 1e9, 7.207, 0.001, 'derived emissions (billion tonnes)');
    const again = generateWorld(sphere, 4, UNITY_ECONOMY.world);
    ok(again.kind.every((k, i) => k === world.kind[i]), 'the same seed must give the same planet');
  }],

  ['Winning over a farm: hits, signups and time', () => {
    // [signup power, signups for the whole tile, steps]
    for (const [power, total, steps] of [[0, 11, 7], [1, 16, 6], [2, 19, 5], [5, 34, 5]]) {
      const g = newGame();
      const t = farmInReach(g);
      g.powers.SIGNUPS = power;
      g.resources.SIGNUPS = 0;
      let hits = 0;
      g.on('worked', () => hits++).on('ready', () => hits++);
      const seconds = stand(g, t, () => g.state[t] === STATE.READY);
      equal(g.resources.SIGNUPS, total, `signups with power ${power}`);
      equal(hits, steps, `steps with power ${power}`);
      near(seconds, 0.25 + (steps - 1) * 0.5, 0.06, `seconds with power ${power}`);
    }
    for (const [power, total] of [[0, 55], [1, 56], [2, 55]]) {
      const g = newGame();
      const t = farmInReach(g, true);
      g.powers.SIGNUPS = power;
      g.resources.SIGNUPS = 0;
      stand(g, t, () => g.state[t] === STATE.READY);
      equal(g.resources.SIGNUPS, total, `hub signups with power ${power}`);
    }
  }],

  ['Touching: how close you must be, and several farms at once', () => {
    let g = newGame();
    const w = new Walker(g, g.tutorial.home);
    /** The longest distance in world units at which a tile still counts, walking away from its middle. */
    const range = (tile, counts) => {
      w.place(tile);
      let far = 0;
      for (let i = 0; i < 120; i++) {
        g.touching = w.touching();
        if (counts()) far = gap(w, tile);
        w.update(1 / 60, { x: 0, y: 1, slow: true });
      }
      return far;
    };
    // From the colliders in the Unity prefabs, see MIGRATION_PLAN.md.
    const plain = g.nearest(
      g.tutorial.home,
      (t) =>
        g.state[t] === STATE.FARMED && !g.isHub(t) &&
          sphere.neighboursOf(t).every((n) => g.isLand(n) && !g.isHub(n) && !g.partners.has(n)),
      60,
    );
    near(range(plain, () => g.touched((t) => t === plain).length), 2.85, 0.1, 'farm');
    const p = g.foundPartner(
      g.nearest(plain, (t) => g.isOpen(t) && sphere.neighboursOf(t).every((n) => g.isLand(n) && !g.isHub(n)), 60),
      'SIGNUPS',
      false,
    );
    near(range(p.tile, () => g.partnerNear() === p), 3.33, 0.1, 'partner');

    g = newGame();
    const [a, b] = sphere.neighboursOf(plain);
    for (const t of [plain, a, b]) {
      g.state[t] = STATE.FARMED;
      g.hits.delete(t);
      g.reach[t] = 1;
    }
    const at = [0, 1, 2].map((i) => sphere.vertices[plain * 18 + i]); // where these three meet
    const touching = sphere.around(...at, plain);
    const before = g.resources.SIGNUPS;
    g.powers.SIGNUPS = 0;
    for (let i = 0; i < 66; i++) g.update(0.05, { tile: plain, touching });
    equal(g.readyNear().sort(), [plain, a, b].sort(), 'three farms in the time of one');
    equal(g.resources.SIGNUPS - before, 3 * 11, 'signups for all three');
    equal(g.liberate(g.readyNear()), 3, 'and one button frees them');
  }],

  ['The clock of a tile stops while you are away', () => {
    const g = newGame();
    const farm = farmInReach(g);
    const water = world.kind.indexOf(KIND.WATER);
    const steps = (tile, seconds) => {
      for (let i = 0; i < seconds * 20; i++) g.update(0.05, { tile });
    };
    const { hits } = g.econ.farm;
    steps(farm, 0.2);
    equal(g.hitsLeft(farm), hits, 'too short for a first step');
    steps(water, 3);
    steps(farm, 0.1);
    ok(g.hitsLeft(farm) < hits, 'it goes on where it was');
    const forest = freeSite(g);
    g.resources.SIGNUPS = 50;
    ok(g.build(forest, 'FOREST', 'SIGNUPS'), 'build');
    const { PITY } = g.resources;
    steps(forest, 0.45);
    equal(g.resources.PITY, PITY, 'peace takes half a second');
    steps(forest, 0.1);
    equal(g.resources.PITY, PITY + 1, 'then it gives pity');
  }],

  ['Outside your reach a farm only gives insight, and hubs need an Advisor', () => {
    const g = newGame();
    const far = g.nearest(g.tutorial.home, (t) => g.state[t] === STATE.FARMED && !g.reach[t], 20);
    const { PITY, SIGNUPS } = g.resources;
    let blocked = 0;
    g.on('blocked', () => blocked++);
    for (let i = 0; i < 200; i++) g.update(0.05, { tile: far });
    equal(g.resources.SIGNUPS, SIGNUPS, 'signups');
    near(g.resources.PITY - PITY, 20, 1, 'pity after 10 seconds');
    ok(blocked >= 19, 'the view should be told that the tile is out of reach');
    const hub = farmInReach(g, true);
    g.advisorReach[hub] = 0;
    ok(!g.canChange(hub), 'a hub must stay locked without an Advisor');
    g.advisorReach[hub] = 1;
    ok(g.canChange(hub), 'an Advisor must unlock the hub');
  }],

  ['Insight has its own pace, and can stop while auto-walk steers', () => {
    const e = econ();
    Object.assign(e.pity, { interval: 2, whileAutoWalking: false });
    const g = newGame({ e });
    const far = g.nearest(g.tutorial.home, (t) => g.state[t] === STATE.FARMED && !g.reach[t], 20);
    const forest = freeSite(g);
    g.state[forest] = STATE.BUILT;
    g.buildings.set(forest, 'FOREST');
    const learned = (tile, auto) => {
      const { PITY } = g.resources;
      for (let i = 0; i < 200; i++) g.update(0.05, { tile, auto });
      return g.resources.PITY - PITY;
    };
    equal([learned(far), learned(forest)], [5, 5], 'after 10 seconds');
    equal([learned(far, true), learned(forest, true)], [0, 0], 'with auto-walk');
    Object.assign(e.pity, { lowSignups: 30, lowInterval: 0.5 });
    g.resources.SIGNUPS = 29;
    equal(learned(far), 20, 'faster with few signups, so a new Partner is close');
    g.resources.SIGNUPS = 30;
    equal(learned(far), 5, 'with enough of them it goes on as before');
    const { PITY } = g.resources;
    for (let i = 0; i < 9; i++) g.work(far);
    equal(g.resources.PITY, PITY, 'tapping a farm that does not listen');
  }],

  ['Partner levels cost 25, 25, 50, 100 ... up to 6400', () => {
    const g = newGame();
    equal(Array.from({ length: 12 }, (_, i) => g.levelCost(i + 1)), [
      25, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, 6400, 6400,
    ]);
    equal(
      [g.handover(5000, 6400), g.handover(300, 6400), g.handover(300, 200), g.handover(100, 100), g.handover(5, 50)],
      [1000, 250, 100, 10, 1],
      'handover sizes',
    );
    const p = [...g.partners.values()][0];
    equal([p.reach, p.left, g.powers.SIGNUPS], [2, 25, 1], 'after the tutorial');
    g.resources.SIGNUPS = 25;
    g.resources.VOTES = 0;
    const seconds = stand(g, p.tile, () => p.reach === 3, 30);
    equal(g.resources.SIGNUPS, 0, 'signups left');
    equal([p.left, g.powers.SIGNUPS, g.resources.VOTES], [50, 2, 2], 'next cost, power, votes reward');
    ok(seconds < 1, `25 signups should change hands within a second, took ${seconds.toFixed(2)}`);
    equal(g.missions.queue[0]?.partner, p.tile, 'the first level-up must bring a mission');
    ok(g.sphere.within(p.tile, 3).every((t) => !g.isLand(t) || g.reach[t] >= 3), 'reach must cover three rings');
  }],

  ['Missions reward votes and insight, and turn the Partner into an Advisor', () => {
    for (const build of [true, false]) {
      const e = econ();
      e.missions.buildChance = build ? 1 : 0;
      const g = newGame({ e });
      const p = [...g.partners.values()][0];
      g.resources.SIGNUPS = 1000;
      stand(g, p.tile, () => p.reach === 3);
      near(stand(g, p.tile, () => g.missions.active), 2, 0.1, 'seconds between the level-up and the mission');
      const m = g.missions.active;
      equal([m.kind, m.target, m.votes], build ? ['BUILD', 3, 25] : ['LIBERATE', 5, 25]);
      const { VOTES, PITY } = g.resources;
      for (let i = 0; i < m.target; i++) g.missions.progress(m.kind);
      equal(g.resources.VOTES, VOTES, 'the reward comes after a short delay');
      ok(p.advisor, 'promoted at once');
      const water = world.kind.indexOf(KIND.WATER);
      g.missions.add('LIBERATE', 5, 25);
      for (let i = 0; i < 30; i++) g.update(0.05, { tile: water });
      equal([g.resources.VOTES - VOTES, g.resources.PITY - PITY], [25, 10], 'reward');
      ok(p.advisor && p.resource === 'SIGNUPS', 'promoted, and still fed with signups');
      ok(g.sphere.within(p.tile, p.reach).every((t) => !g.isLand(t) || g.advisorReach[t]), 'hubs in reach unlocked');
      near(1.5 + stand(g, water, () => g.missions.active), 3, 0.1, 'seconds between finishing one and the next');
    }
  }],

  ['Building: prices, growth and who can build where', () => {
    const g = newGame();
    const inside = freeSite(g);
    const outside = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && !g.reach[t], 20);
    const price = (list) => Object.fromEntries(list.map((o) => [`${o.type}:${o.resource}`, o.price]));
    const prices = price(g.buildOptions(inside)); // may also hold buildings that Unity does not have
    for (const [key, unity] of Object.entries({
      'ADVISOR:SIGNUPS': 1000, 'PARTNER:SIGNUPS': 300, 'NEW_TECH:PITY': 200, 'CROPS:SIGNUPS': 20,
      'FOREST:SIGNUPS': 50, 'RESERVE:SIGNUPS': 200, 'SANCTUARY:SIGNUPS': 200, 'TOWNSHIP:SIGNUPS': 100,
    })) equal(prices[key], unity, key);
    equal(price(
      g.buildOptions(outside),
    ), { 'PARTNER:PITY': 30, 'PARTNER:SIGNUPS': 500, 'PARTNER:VOTES': 250, 'PARTNER:CREDITS': 1 });
    g.resources.SIGNUPS = 1e6;
    const paid = [];
    for (let i = 0; i < 5; i++) {
      const spot = freeSite(g);
      const before = g.resources.SIGNUPS;
      ok(g.build(spot, 'FOREST', 'SIGNUPS'), 'forest should be built');
      paid.push(before - g.resources.SIGNUPS);
    }
    equal(paid, [50, 55, 60, 66, 73], 'forest prices (+10% each, rounded down)');
    const spot = freeSite(g);
    g.resources.SIGNUPS = 79;
    ok(!g.build(spot, 'FOREST', 'SIGNUPS'), 'must not build without enough signups');
    equal(g.resources.SIGNUPS, 79, 'a refused build is free');
    const farm = farmInReach(g);
    g.resources.SIGNUPS = 1e6;
    ok(!g.build(farm, 'FOREST', 'SIGNUPS'), 'must not build on a farm');
    ok(!g.build(world.kind.indexOf(KIND.WATER), 'FOREST', 'SIGNUPS'), 'must not build on water');
    const wild = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && g.state[t] === STATE.NONE && g.reach[t] > 0);
    ok(!g.isSite(wild) && !g.build(wild, 'FOREST', 'SIGNUPS'), 'wild land in reach stays wild');
  }],

  ['Without onlyFreed you build on every green tile, for less where you freed the land', () => {
    const e = econ();
    Object.assign(e.build, { onlyFreed: false, freedDiscount: 0.25 });
    const g = newGame({ e });
    g.resources.SIGNUPS = 1000;
    const wild = g.nearest(g.tutorial.home, (t) => g.isSite(t) && g.state[t] === STATE.NONE && g.reach[t] > 0);
    const price = (tile, type) => g.buildOptions(tile).find((o) => o.type === type).price;
    equal([price(wild, 'RESERVE'), price(freeSite(g), 'RESERVE')], [200, 150], 'a Reserve');
    ok(g.build(wild, 'FOREST', 'SIGNUPS'), 'a Forest on wild land');
    const { tile } = g.guardians.list[0];
    g.reach[tile] = 1;
    ok(g.isOpen(tile) && !g.isSite(tile), 'not where a guardian stands');

    const learner = newGame({ e, skip: false });
    const { home } = learner.tutorial;
    learner.foundPartner(home, 'SIGNUPS', false);
    const farm = freeSite(learner);
    learner.tutorial.step = 3;
    learner.resources.SIGNUPS = 1000;
    learner.here = learner.nearest(home, (t) => learner.isSite(t) && learner.state[t] === STATE.NONE);
    const { current } = learner.tutorial;
    equal([current, learner.tutorial.goal().target], ['grow', farm], 'the first Forest is on freed land');
    equal(learner.buildOptions(farm).map((o) => o.price), [e.tutorial.forestCost], 'at the price the tutorial names');
  }],

  ['Where nobody helps you, you can only find a Partner, and it brings what was promised', () => {
    for (const onlyFreed of [false, true]) {
      const e = econ();
      Object.assign(e.build, { onlyFreed });
      const g = newGame({ e });
      const farmed = (t) => g.state[t] === STATE.FARMED && !g.isHub(t);
      const near = (t) => g.sphere.neighboursOf(t);
      const lonely = (t) => g.isSite(t) && [t, ...near(t)].every((n) => !g.reach[n]);
      const mixed = (t) => near(t).some(farmed) && near(t).some(g.isSite, g);
      const tile = g.nearest(g.tutorial.home, (t) => lonely(t) && mixed(t), 40);
      equal([...new Set(g.buildOptions(tile).map((o) => o.type))], ['PARTNER'], 'all you can build');
      const { farms, sites } = g.prospects(tile);
      ok(farms > 0 && sites > 0 === !onlyFreed, 'something to free, and to build on unless only freed land counts');
      g.resources.PITY = 1000;
      ok(g.build(tile, 'PARTNER', 'PITY'), 'a Partner far from the others');
      const opened = g.sphere.within(tile, e.partner.startReach);
      equal([farms, sites], [g.canChange, g.isSite].map((test) => opened.filter(test, g).length), 'farms and sites');
    }
  }],

  ['The day passes in order, and every hour has all its light', () => {
    const order = (hours) => hours.every((hour, i) => hour >= 0 && hour < 24 && !(hour <= hours[i - 1]));
    ok(order(DAY.map((part) => part.from)) && DAY.every((part) => part.minutes > 0), 'the parts of the day');
    ok(order(HOURS.map((entry) => entry.hour)), 'the hours');
    const parts = Object.keys(HOURS[0]).sort();
    for (const entry of HOURS) equal(Object.keys(entry).sort(), parts, `${entry.hour} o'clock`);
  }],

  ['Income every 20 seconds: floor(rate x 20) + one per Partner', () => {
    const g = newGame();
    const water = world.kind.indexOf(KIND.WATER);
    for (let i = 0; i < 500; i++) g.update(0.05, { tile: water });
    const start = { ...g.resources };
    for (const type of ['FOREST', 'SANCTUARY', 'RESERVE', 'TOWNSHIP']) {
      const spot = g.nearest(g.tutorial.home, (t) => g.isOpen(t));
      g.state[spot] = STATE.BUILT;
      g.buildings.set(spot, type);
    }
    for (let i = 0; i < 401; i++) g.update(0.05, { tile: water });
    equal(['SIGNUPS', 'VOTES', 'PITY'].map((r) => g.resources[r] - start[r]), [24 + 1, 4 + 1, 2 + 1]);
  }],

  ['Liberating pays votes, costs insight, or rewards real-world action', () => {
    const g = newGame();
    const ready = (hub) => {
      const t = farmInReach(g, hub);
      g.state[t] = STATE.READY;
      return t;
    };
    Object.assign(g.resources, { PITY: 20, VOTES: 0, CREDITS: 0 });
    g.powers.VOTES = 2;
    const count = () => g.rescued.chicken + g.rescued.pig + g.rescued.cow;
    const animals = count();
    equal(g.liberate([ready(false)]), 1);
    equal([g.resources.PITY, g.resources.VOTES, count() - animals], [15, 3, 2], 'normal farm');
    g.liberate([ready(true)]);
    equal([g.resources.PITY, g.resources.VOTES, count() - animals], [10, 10, 8], 'hub');
    g.liberate([ready(false)], 'action');
    equal([g.resources.PITY, g.resources.VOTES, g.resources.CREDITS], [10, 63, 1], 'activism');
    equal(g.freed, 3, 'freed');
    equal(g.liberate([g.tutorial.home]), 0, 'nothing to liberate on a partner');
    g.resources.PITY = 0;
    g.econ.liberation.allowDebt = false;
    equal(g.liberate([ready(false)]), 0, 'without debt you need the insight');
  }],

  ['Without debt you free what your insight pays for, and an older planet starts without its debt', () => {
    const g = newGame();
    const { reach } = [...g.partners.values()][0];
    const farms = sphere.within(g.tutorial.home, reach).filter((t) => g.canChange(t)).slice(0, 3);
    equal(farms.length, 3, 'farms');
    for (const t of farms) g.state[t] = STATE.READY;
    g.touching = farms.map((tile) => ({ tile, distance: 1 }));
    g.resources.PITY = 12;
    equal(g.payable().length, 3, 'with debt you can free everything');
    g.econ.liberation.allowDebt = false;
    equal(g.payable().length, 2, 'two of three');
    equal([g.liberate(g.payable()), g.resources.PITY], [2, 2], 'freed, and what is left');
    let short = 0;
    g.on('short', () => short++);
    equal(
      [g.payable().length, g.liberate(g.payable()), g.resources.PITY, short],
      [1, 0, 2, 1],
      'not enough for the last one',
    );
    const data = { ...g.toSave(), resources: { ...g.resources, PITY: -40 } };
    const open = (allowDebt) => {
      const e = econ();
      e.liberation.allowDebt = allowDebt;
      return new Game({ sphere, world, econ: e }).load(data).resources.PITY;
    };
    equal([open(true), open(false)], [-40, 0], 'after loading');
  }],

  ['Shop trades', () => {
    const g = newGame();
    Object.assign(g.resources, { SIGNUPS: 400, VOTES: 0, CREDITS: 25, PITY: 0 });
    ok(
      g.trade('SAMPLE', 'monday') && !g.trade('SAMPLE', 'monday') && g.trade('SAMPLE', 'tuesday'),
      'the sample is free once a day',
    );
    ok(g.trade('CONVERT') && g.trade('BOX') && g.trade('CRATE') && !g.trade('BOX'), 'trades');
    equal(g.resources, { SIGNUPS: 800 - 400 + 4000 + 20000, VOTES: 100 + 1000 + 5000, CREDITS: 0, PITY: 0 });

    const { CREDIT } = g.econ.trades;
    ok(!g.trade('CREDIT', 'monday') && !g.isTaken('CREDIT', 'monday'), 'not in Unity');
    CREDIT.on = true;
    equal(['monday', 'monday', 'tuesday'].map((day) => g.trade('CREDIT', day)), [true, false, true], 'once a day');
    equal([g.resources.VOTES, g.resources.CREDITS], [6100 - 2 * CREDIT.give.VOTES, 2]);
    equal(['CREDIT', 'CONVERT'].map((id) => g.isTaken(id, 'tuesday')), [true, false], 'taken today');
    const again = (data) => new Game({ sphere, world, econ: g.econ }).load(data);
    const save = saved(g), { traded: _, ...older } = save;
    equal(['SAMPLE', 'CREDIT'].map((id) => again(save).canTrade(id, 'tuesday')), [false, false], 'also after loading');
    equal(again({ ...older, sampleDay: 'tuesday' }).canTrade('SAMPLE', 'tuesday'), false, 'a save from before');
  }],

  ['The tutorial can be finished by doing only what it says', () => {
    for (const seed of [4, 1, 99, 2024, -7]) {
      const w = generateWorld(sphere, seed, UNITY_ECONOMY.world);
      const g = new Game({ sphere, world: w, econ: econ(), random: mulberry32(seed) });
      const steps = [];
      g.on('tutorial', (e) => steps.push(e.finished));
      const bot = new Bot(g, 180);
      bot.playTutorial();
      equal(steps, ['partner', 'gather', 'liberate', 'grow', 'invest'], `seed ${seed}`);
      ok(bot.time < 60, `the tutorial should take under a minute, took ${bot.time.toFixed(0)} s`);
      equal(
        [g.freed, g.partners.size, g.powers.SIGNUPS, [...g.buildings.values()].includes('FOREST')],
        [1, 1, 1, true],
      );
      ok(Object.values(g.resources).every((v) => v >= 0), 'no debts after the tutorial');
    }
    const insight = (reward, finish) => {
      const e = econ();
      e.tutorial.insightReward = reward;
      const g = newGame({ e, skip: false });
      finish(g);
      return g.resources.PITY;
    };
    for (const finish of [(g) => new Bot(g, 180).playTutorial(), (g) => g.tutorial.skip()]) {
      equal(insight(60, finish) - insight(0, finish), 60, 'insight for the last step, also when you skip it');
    }
  }],

  ['Guardians hand over a vehicle once their area is free', () => {
    const g = newGame();
    const guard = g.guardians.list[0];
    equal(guard.kind, 'boat');
    ok(!g.guardians.claim(guard), 'no vehicle before the area is free');
    for (const t of g.guardians.farmsLeft(guard)) {
      g.state[t] = STATE.READY;
      g.liberate([t], 'action');
    }
    ok(g.guardians.readyAt(guard.tile) === guard && g.guardians.claim(guard), 'claim');
    ok(g.vehicles.has('boat') && !g.guardians.claim(guard), 'only once');

    const { guardians } = g;
    const other = guardians.list.find((x) => x.kind === 'boat' && x !== guard);
    guardians.choose(other.vehicle);
    equal(guardians.look('boat'), guard.vehicle, 'you cannot use a boat you do not have');
    for (const t of guardians.farmsLeft(other)) {
      g.state[t] = STATE.READY;
      g.liberate([t], 'action');
    }
    ok(guardians.claim(other) && guardians.look('boat') === other.vehicle, 'a new boat is used at once');
    guardians.choose(guard.vehicle);
    const copy = newGame().load(saved(g));
    equal(
      [copy.guardians.mine, copy.guardians.look('boat'), [...copy.vehicles]],
      [[guard.vehicle, other.vehicle], guard.vehicle, ['boat']],
      'after loading',
    );
    const old = newGame().load({ ...g.toSave(), looks: undefined });
    equal(old.guardians.look('boat'), guard.vehicle, 'a save from before there was a choice');
  }],

  ['The whole planet is open: guardians and cities in every region, on every size', () => {
    const regions = REGIONS.filter((r) => r.land).map((r) => r.id);
    equal(Object.keys(CITIES).sort(), [...regions].sort(), 'regions with a city');
    for (const id of regions) ok(CITIES[id].filter((c) => c.start).length >= 3, `${id} needs three starts or more`);
    equal([...new Set(GUARDIANS.map((g) => g.region))].sort(), [...regions].sort(), 'regions with a guardian');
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
    const g = new Game({ sphere, world, econ: econ(), start });
    const save = saved(g);
    equal(save.start, start);
    equal(
      new Game({ sphere, world, econ: econ(), start: save.start }).load(save).tutorial.home,
      g.tutorial.home,
      'after loading',
    );
    const home = newGame().tutorial.home;
    for (const broken of [undefined, null, {}, { lat: 'x', lon: 2 }, { lat: NaN, lon: 1 }]) {
      equal(
        new Game({ sphere, world, econ: econ(), start: broken }).tutorial.home,
        home,
        'without a good place it is the old start',
      );
    }
    for (const [lat, lon] of [[0, -150], [90, 0], [-90, 0], [30, -40]]) {
      const lost = new Game({ sphere, world, econ: econ(), start: { lat, lon } });
      ok(lost.isOpen(lost.tutorial.home), `a start in the middle of nowhere: ${lat}, ${lon}`);
    }
  }],

  ['A good start: Vienna, or another city with a lot of red land close by', () => {
    const game = (start, w = world) => new Game({ sphere, world: w, econ: econ(), start });
    const vienna = CITIES.europe.find((c) => c.name === 'Vienna');
    equal(game().tutorial.home, game(vienna).tutorial.home, 'when you do not choose');
    const worlds = [4, 1000].map((seed) => generateWorld(sphere, seed, UNITY_ECONOMY.world));
    for (const c of Object.values(CITIES).flat().filter((one) => one.start)) {
      const around = worlds.map((w) => {
        const g = game(c, w), { home } = g.tutorial;
        const farms = [1, 2, 3].map((steps) => g.farmsAround(home, steps));
        ok(farms[1] >= 3 && farms[2] >= 4, `${c.name} has ${farms} farms within 1, 2 and 3 steps`);
        ok(sphere.steps(home, sphere.tileAtLatLon(c.lat, c.lon)) <= 6, `the first Partner is close to ${c.name}`);
        return g.farmsAround(home, 12);
      });
      ok(around[0] + around[1] > 80, `${c.name} has ${around} farms within 12 steps`);
    }
    const g = game(vienna), other = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && t !== g.tutorial.home);
    const again = new Game({ sphere, world, econ: econ(), start: vienna, home: other });
    equal([again.tutorial.home, again.atlas.at(other)], [other, undefined], 'a game from before keeps its first tile');
    equal(new Game({ sphere, world, econ: econ(), home: 'x' }).tutorial.home, g.tutorial.home, 'a damaged one');
  }],

  ['Wildlife is spotted by freeing and photographed after building', () => {
    const g = newGame();
    equal(g.wildlife.regionOf(g.tutorial.home).region.id, 'europe', 'start region');
    const area = g.wildlife.regionOf(g.tutorial.home);
    for (let i = 0; i < 400; i++) g.wildlife.onFreed(g.tutorial.home);
    equal(area.spotted.size, area.species.length, 'all species show up in the end');
    g.econ.wildlife.photoChance.FOREST = 1;
    let photos = 0;
    g.on('photo', () => photos++);
    g.wildlife.onBuilt(g.tutorial.home, 'FOREST');
    ok(g.wildlife.subject && g.isOpen(g.wildlife.subject.tile), 'an animal waits on a free tile');
    ok(g.wildlife.photograph() && photos === 1 && area.photographed.size === 1, 'photo');
    g.wildlife.onBuilt(g.tutorial.home, 'FOREST');
    for (let i = 0; i < 26 * 20; i++) g.wildlife.update(0.05);
    equal(photos, 2, 'the photo is taken automatically after 25 seconds');
    for (const r of REGIONS.filter((x) => x.land)) {
      ok(g.wildlife.regions.get(r.id).species.length >= 6, `${r.name} has too few species`);
    }
  }],

  ['Saving and loading brings back the same game', () => {
    const a = newGame();
    const bot = new Bot(a, 600);
    bot.play();
    const text = packSave(a);
    const save = parseSave(text);
    ok(save, 'the save must be readable');
    const b = new Game({
      sphere,
      world: generateWorld(sphere, save.data.seed, save.data.thresholds),
      econ: econ(),
    }).load(
      save.data,
    );
    const { ...x } = a.toSave(), { ...y } = b.toSave();
    equal(y, x, 'state after loading');
    ok(
      a.reach.every((v, i) => v === b.reach[i]) && a.advisorReach.every((v, i) => v === b.advisorReach[i]),
      'reach after loading',
    );
    equal(b.incomeRates(), a.incomeRates(), 'income after loading');
    for (const bad of ['', '{}', 'null', '{"app":"field-of-tiles","version":99,"data":{}}', text.slice(0, 200)]) {
      ok(!parseSave(bad), 'broken saves are refused');
    }
    const memory = new Map();
    const store = new SaveStore({
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k),
    });
    ok(store.read(1) === null && store.write(1, a) && store.read(1).data.freed === a.freed, 'slots');
    ok(!store.importText(2, 'nonsense') && store.importText(2, store.exportText(1)), 'import');
    ok(text.length < 40000, `a save after ten minutes is ${text.length} bytes`);
  }],

  ['Wild places grow in real time, then an animal waits for its photo', () => {
    const { g, later } = dailyGame();
    ok(!newGame().buildOptions(freeSite(newGame())).some((o) => o.type in WILD), 'the forecast plays without them');
    let grown = 0;
    g.on('grown', () => grown++);
    const [a, b, c] = [freeSite(g), freeSite(g), freeSite(g)];
    ok(g.build(a, 'MEADOW', 'SIGNUPS') && g.build(b, 'WOODLAND', 'SIGNUPS'), 'two places');
    equal(g.resources.SIGNUPS, 10000 - 25 - 200, 'the price');
    ok(!g.build(c, 'THICKET', 'SIGNUPS'), 'no room for a third');
    near(g.wild.left(g.wild.places.get(a)), 120, 0.1, 'the first meadow is quick');
    later(1 / 60);
    near(g.wild.progress(a), 0.5, 0.01, 'halfway');
    equal([grown, g.wild.photograph(a)], [0, false], 'nobody there yet');
    later(1 / 60);
    equal(grown, 1, 'grown');
    const { guest } = g.wild.places.get(a);
    equal(guest.rarity, 'common', 'a meadow brings a common animal');
    later(500);
    ok(g.wild.places.get(a).guest === guest, 'it waits');
    equal([grown, g.wild.places.get(b).guest.rarity], [2, 'rare'], 'a woodland brings a rare one');
    const { SIGNUPS, PITY } = g.resources;
    ok(g.wild.photograph(a) && !g.wild.photograph(a), 'one photo');
    equal([g.resources.SIGNUPS - SIGNUPS, g.resources.PITY - PITY], [g.worth(5), 10], 'the reward');
    ok(g.wildlife.regionOf(a).photographed.has(guest.id), 'in the codex');
    equal([g.typeAt(a), g.wild.progress(a), g.wild.room], ['MEADOW', 1, 1], 'the place stays wild and makes room');
  }],
  ['Wild places bring new animals first, and you get room for more', () => {
    const { g, later } = dailyGame();
    const seen = new Set();
    for (let day = 0; day < 6; day++) {
      const t = freeSite(g);
      ok(g.build(t, 'WOODLAND', 'SIGNUPS'), `day ${day + 1}`);
      equal(g.wild.limit, day < 2 ? 2 : 3, `room on day ${day + 1}`);
      later(24);
      seen.add(g.wild.places.get(t).guest.id);
      g.wild.photograph(t);
    }
    equal([seen.size, g.days.count, g.wild.limit], [6, 7, 4], 'different animals, days and room');
    g.supporter = true;
    const again = reopened(g);
    equal([g.wild.limit, again.wild.limit], [6, 6], 'a supporter has more, also after loading');
  }],
  ['Buildings earn a small part while the game is closed', () => {
    const { g, later } = dailyGame();
    for (let i = 0; i < 10; i++) g.build(freeSite(g), 'FOREST', 'SIGNUPS');
    const events = [];
    g.on('today', ({ seconds, gain }) => events.push([Math.round(seconds), gain.SIGNUPS]));
    const each = g.payout().SIGNUPS;
    ok(each > 40, 'ten forests');
    const before = g.resources.SIGNUPS;
    later(4 / 60);
    equal(events, [], 'four minutes is no break');
    later(5);
    later(100);
    const part = (hours) => Math.floor(each * ((hours * 3600 * 0.02) / 20));
    equal(events, [[5 * 3600, part(5)], [100 * 3600, part(8)]], 'five hours, then a few days');
    equal(g.resources.SIGNUPS - before, part(5) + part(8), 'signups');
  }],
  ['A day brings goals, a question and a visit, and skipping days costs nothing', () => {
    const { g, later } = dailyGame();
    const { days } = g;
    equal(
      [days.count, days.goals.map((x) => x.kind), days.friends.length, days.waiting],
      [1, ['FREE', 'BUILD', 'PHOTO'], 1, 2],
      'day 1',
    );
    const [first] = days.friends;
    const pity = g.resources.PITY;
    ok(days.visit(first) && !days.visit(first), 'one visit a day');
    days.answer(2);
    days.answer(0);
    equal(days.question.choice, 2, 'the first answer counts');
    days.eat();
    days.eat();
    equal([g.resources.PITY - pity, g.resources.CREDITS, days.waiting], [75, 1, 0], 'rewards');
    let reached = 0, over = 0;
    g.on('goal', () => reached++);
    g.on('daydone', () => over++);
    for (let i = 0; i < 5; i++) g.build(freeSite(g), 'CROPS', 'SIGNUPS');
    equal([reached, days.tally.BUILD, over], [1, 5, 0], 'a goal counts once, and the day counts everything');
    for (let i = 0; i < 20; i++) {
      const farm = farmInReach(g);
      g.state[farm] = STATE.READY;
      g.liberate([farm], 'gift');
    }
    equal([days.tally.FREE, over], [20, 0], 'one goal is left');
    equal(g.resources.CREDITS, 1, 'only for the meal');
    for (let i = 0; i < 3; i++) g.emit('photo', {});
    equal([reached, over, g.resources.CREDITS], [3, 1, 2], 'all three, and a mission credit');
    const save = saved(g);
    equal(new Game({ sphere, world, econ: econ() }).load(save).days.tally, days.tally, 'after loading');
    later(12);
    equal(days.count, 1, 'a late evening is still today');
    later(24 * 30);
    equal(
      [days.count, days.trust[first], days.friends.length, days.goals[0].progress, days.question.choice],
      [2, 1, 2, 0, null],
      'a month later',
    );
    equal(days.tally, {}, 'a new day begins at zero');
    for (let i = 0; i < 8; i++) {
      days.visit(first);
      later(24);
    }
    equal(
      [days.trust[first], days.friends.length, days.nextFriend],
      [FRIENDS[0].story.length, FRIENDS.length, 0],
      'the whole story',
    );
  }],

  ['“What if”: every answer has a source, and your first guess brings insight', () => {
    const { g } = dailyGame();
    const { PITY } = g.resources;
    for (const { id, answer, most = 100, source } of WHAT_IFS) {
      ok(source in SOURCES && answer > 0 && answer <= most, id);
      ok(g.days.guess(id) && !g.days.guess(id), `${id} counts once`);
    }
    equal(g.resources.PITY - PITY, WHAT_IFS.length * g.econ.daily.questionPity);
    equal([...reopened(g).days.guessed], WHAT_IFS.map((w) => w.id), 'after loading');
  }],
  ['Wild places and days survive a save, a clock that goes back and damaged data', () => {
    const { g, clock, later } = dailyGame();
    const [a, b] = [freeSite(g), freeSite(g)];
    g.build(a, 'MEADOW', 'SIGNUPS');
    later(1);
    g.build(b, 'THICKET', 'SIGNUPS');
    g.freed = 2; // freeSite() does not count
    g.days.visit(g.days.friends[0]);
    clock.skip(3);
    const data = saved(g);
    const open = (changes) => new Game({
      sphere,
      world,
      econ: econ(),
      random: mulberry32(1),
      clock: new Clock(clock.real),
    }).load(
      { ...data, ...changes },
    );
    equal(open().toSave(), g.toSave(), 'state after loading');
    ok(open().wild.places.get(a).guest, 'the animal still waits');
    later(-72);
    near(g.wild.left(g.wild.places.get(b)), 4 * 3600, 1, 'it starts again, and never takes longer');
    for (const bad of [
      { days: 'x', wild: 7, ahead: 'soon' },
      {
        days: { count: 3, goals: [null, {}], question: 5, friends: 'olive', trust: null, visited: 1, away: 1 },
        wild: {
          places: [
            null,
            { tile: 'x', type: 'MEADOW' },
            { tile: a, type: 'FOREST', since: 1 },
            { tile: a, type: 'MEADOW', since: null },
          ],
        },
      },
    ]) {
      const other = open(bad);
      for (let i = 0; i < 5; i++) other.update(0.5, { tile: other.tutorial.home, touching: [] });
      equal(other.wild.places.size, 0, 'places');
      ok(other.days.count > 0 && other.days.question && other.days.goals.length === 3, 'a normal day');
    }
  }],
  ['Friends, questions, goals and wild places are complete', () => {
    for (const { id, name, animal, story } of FRIENDS) {
      ok(name && RESCUED.includes(animal) && story.length === FRIENDS[0].story.length, id);
      for (const s of story) {
        ok(s.text && s.fact && s.source in SOURCES, `${id}: every part needs a text, a fact and a source`);
      }
    }
    for (const q of QUESTIONS) {
      ok(
        q.options.length === 3 && q.options[q.answer] && q.options.every((o) => o.length <= 20) && q.text &&
          q.source in SOURCES,
        `question ${q.id}`,
      );
    }
    equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length, 'question ids must be unique');
    for (const { number } of Object.values(GOALS)) ok(UNITY_ECONOMY.daily[number] > 0, number);
    for (const type of Object.keys(WILD)) {
      ok(UNITY_ECONOMY.build.inside[type] && UNITY_ECONOMY.wild[type] && BUILDINGS[type], type);
    }
  }],

  ['Farmers: a complete talk for everyone, and someone in every part of the world', () => {
    const lands = REGIONS.filter((r) => r.land).map((r) => r.id);
    const count = (id) => FARMERS.filter((f) => f.region === id).length;
    for (const id of lands) ok(count(id) >= 1 && LOCALS[id], `nobody lives in ${id}`);
    ok(lands.every((id) => id === 'europe' || count(id) < count('europe')), 'Europe starts with the most');
    for (const list of [FARMERS, WORRIES]) {
      equal(new Set(list.map((f) => f.id)).size, list.length, 'ids must be unique');
    }
    for (const { id, open, answers } of [...FARMERS, ...WORRIES]) {
      ok(open.length <= 160 && answers.length === 3, `${id}: an opening that fits on a phone, and three answers`);
      for (const [say, reply] of answers) ok(say.length <= 40 && reply && reply.length <= 160, `${id}: “${say}”`);
    }
    for (const { id, name, place, region, animal, change, fact, source, look } of FARMERS) {
      ok(name && place && lands.includes(region) && RESCUED.includes(animal) && look.skin && look.style, id);
      ok(change.length <= 170 && fact.length <= 220, `${id}: keep it short`);
      for (const s of [source].flat()) ok(s in SOURCES, `${id}: ${s} is not in facts.js`);
    }
    for (const { id, animals = RESCUED } of WORRIES) {
      ok(animals.length && animals.every((a) => RESCUED.includes(a)), id);
    }
    for (const [id, l] of Object.entries(LOCALS)) {
      ok([...l.skin, ...l.hair].every(Boolean) && l.women.length && l.men.length, id);
    }
  }],
  ['Farmers live on a farm in their own region, with the animals of their story', () => {
    const { talks, tutorial, wildlife } = newGame();
    equal(new Set(talks.farmers.map((f) => f.tile)).size, FARMERS.length, 'a farm each');
    const g = newGame();
    for (const f of talks.farmers) {
      equal(
        [world.kind[f.tile], wildlife.regionOf(f.tile).region.id, g.farmAnimal(f.tile)],
        [KIND.FARM, f.region, f.animal],
        f.id,
      );
      ok(
        sphere.steps(f.tile, sphere.tileAtLatLon(f.lat, f.lon)) < 9,
        `${f.id} lives close to the place on the map`,
      );
      equal(
        f.answers.filter((a) => a.helps).map((a) => a.say),
        [FARMERS.find((o) => o.id === f.id).answers[0][0]],
        `${f.id}: one answer helps`,
      );
    }
    const away = sphere.steps(talks.farmers[0].tile, tutorial.home);
    ok(away > 3 && away < 12, `the first one lives ${away} steps from the start`);
    equal(
      new Set(talks.farmers.map((f) => f.answers.findIndex((a) => a.helps))).size,
      3,
      'the answer that helps is not always in the same place',
    );
  }],
  ['A talk always ends well: the farm is free, and the farmer becomes a Partner', () => {
    const early = newGame({ skip: false });
    ok(!early.talks.people.length && !early.talks.near(early.talks.farmers[0].tile), 'nobody interrupts the tutorial');
    const { g } = dailyGame();
    const { talks } = g;
    const [a, b, c, d] = talks.farmers;
    const index = (who, helps) => who.answers.findIndex((x, i) => x.helps === helps && !who.said.includes(i));
    g.resources.PITY = 0;
    g.econ.liberation.allowDebt = false;
    const heard = [];
    g.on('talked', ({ who }) => heard.push(who.id));
    equal(talks.near(sphere.neighboursOf(a.tile)[0])?.id, a.id, 'you can talk from the next tile');
    equal(g.reach[a.tile], 0, 'outside your reach');
    const first = talks.say(a, index(a, true));
    equal([first.pity, first.tiles, first.partner, g.resources.PITY], [40, 1, true, 40], 'the right words at once');
    equal(
      [g.state[a.tile], g.typeAt(a.tile), g.freed, a.done],
      [STATE.BUILT, 'PARTNER', 1, true],
      'free, and a Partner',
    );
    ok(
      sphere.neighboursOf(a.tile).filter((t) => g.isLand(t)).every((t) => g.reach[t] >= 1),
      'your influence starts to grow there',
    );
    ok(
      talks.near(a.tile) === a && talks.say(a, 0) === null && talks.who(a.id) === a,
      'one talk each, but you can always hear it again',
    );
    equal(
      [a.said.map((i) => a.answers[i].helps), talks.known.map((p) => p.id)],
      [[true], [a.id]],
      'what was said stays',
    );
    for (let i = 0; i < 2; i++) {
      ok(!talks.say(b, index(b, false)).helps && !b.done, 'not what they needed, but they keep talking');
    }
    equal(talks.say(b, b.said[0]), null, 'the same answer again does nothing');
    equal([talks.say(b, index(b, true)).pity, g.resources.PITY, b.done], [20, 60, true], 'after another try');
    // Freed before the talk: only the Partner. Built on: the neighbours listen.
    g.state[c.tile] = STATE.FREED;
    equal([talks.say(c, index(c, true)).partner, g.typeAt(c.tile), g.freed], [true, 'PARTNER', 2], 'already free');
    g.foundPartner(d.tile, 'SIGNUPS', false);
    const around = sphere.neighboursOf(d.tile).filter((t) => world.kind[t] === KIND.FARM);
    const result = talks.say(d, index(d, true));
    equal(
      [result.partner, result.tiles, around.every((t) => g.state[t] === STATE.READY)],
      [false, around.length, true],
      'you built there already',
    );
    equal([heard, talks.met], [[a.id, b.id, c.id, d.id], 4], 'four talks');
    const { neighbour } = talks, order = [];
    for (const f of talks.farmers) f.done = false;
    for (let f = talks.next(); f; f = talks.next()) {
      order.push(f.id);
      f.done = true;
    }
    equal(order, [neighbour, ...talks.farmers.filter((f) => f !== neighbour)].map((f) => f.id), 'who to visit next');
  }],
  ['Now and then a farmer nearby comes up to you, and the farms around listen along', () => {
    const { g } = dailyGame();
    const { talks } = g;
    const { home } = g.tutorial;
    const second = (tile = home, more = {}) => {
      for (let i = 0; i < 3; i++) g.update(0.5, { tile, touching: [], ...more });
    };
    for (let i = 0; i < 4; i++) g.grow([...g.partners.values()][0], true);
    const met = new Set();
    second();
    equal(talks.visitor, null, 'not before you freed some farms');
    for (let round = 0; round < WORRIES.length; round++) {
      talks.freed = g.econ.talks.every;
      second(home, { flying: true });
      equal(talks.visitor, null, 'not while you fly');
      second();
      const who = talks.visitor;
      if (!who) break; // nobody left who still keeps animals here
      const steps = Math.round(sphere.steps(home, who.tile));
      ok(steps >= 1 && steps <= 6 && g.canChange(who.tile) && talks.near(who.tile) === who, `${steps} steps away`);
      ok(who.name && who.look.skin && !/[{}]/.test(who.open + who.answers.map((a) => a.say + a.reply)), who.open);
      const fresh = WORRIES.some((w) => !met.has(w.id) && (!w.animals || w.animals.includes(who.animal)));
      ok(!fresh || !met.has(who.worry), `${who.worry} came up twice`);
      met.add(who.worry);
      const willing = [who.tile, ...sphere.neighboursOf(who.tile)].filter((t) => g.canChange(t) && !g.isHub(t));
      const signups = g.resources.SIGNUPS;
      const other = newGame();
      Object.assign(other.powers, g.powers);
      const { tiles } = talks.say(who, who.answers.findIndex((a) => a.helps));
      equal(
        [tiles, willing.every((t) => g.state[t] === STATE.READY), talks.freed],
        [willing.length, true, 0],
        'they all agree',
      );
      // As much as the steps would have brought in.
      const t = willing.find((n) => !g.hits.has(n));
      other.reach[t] = 1;
      const before = other.resources.SIGNUPS;
      while (other.canChange(t)) other.work(t);
      equal((g.resources.SIGNUPS - signups) / tiles, other.resources.SIGNUPS - before, 'signups per farm');
      second();
      if (round % 2) continue; // the next one comes, also when you stay
      equal([talks.visitor === who, talks.at(who.tile) === who], [true, true], 'stays where you left them');
      second(sphere.tileAtLatLon(30, -40));
      equal(talks.visitor, null, 'and goes back to work when you are far away');
      ok(
        talks.past[0] === who && talks.who(who.id) === who && talks.known.includes(who),
        'but you can still hear it again',
      );
    }
    ok(met.size >= 4, `only ${met.size} farmers came`);
    ok(newGame().talks.game.clock === null, 'the forecast plays without a clock');
  }],
  ['Talks survive a save and damaged data', () => {
    const { g, clock } = dailyGame();
    const index = (who, helps) => who.answers.findIndex((x, i) => x.helps === helps && !who.said.includes(i));
    const [anke, moussa] = g.talks.farmers;
    g.talks.say(anke, index(anke, false));
    for (const f of [anke, g.talks.farmers[5]]) g.talks.say(f, index(f, true));
    g.talks.say(moussa, index(moussa, false)); // stopped halfway
    const visit = () => {
      g.talks.freed = 100;
      for (let i = 0; i < 3; i++) g.update(0.5, { tile: g.tutorial.home, touching: [] });
      return g.talks.visitor;
    };
    for (let i = 0; i < 4; i++) g.grow([...g.partners.values()][0], true);
    const first = visit();
    g.talks.say(first, index(first, true));
    const second = visit();
    g.talks.say(second, index(second, false));
    Object.assign(g.talks, { freed: 7, heard: ['age', 'soup'] });
    const data = saved(g);
    const open = (talks) => new Game({ sphere, world, econ: econ(), clock: new Clock(clock.real) }).load(
      { ...data, talks },
    );
    equal(open(data.talks).toSave().talks, data.talks, 'after loading');
    const { talks } = open(data.talks);
    const all = (who) => [who.name, who.place, who.open, who.answers, who.said, who.done, who.look];
    equal(
      [talks.met, talks.past.map(all), all(talks.visitor), all(talks.farmers[1])],
      [2, [all(first)], all(second), all(moussa)],
      'the same people, and what was said',
    );
    ok(
      talks.say(talks.visitor, index(talks.visitor, true)).helps && talks.visitor.said.length === 2,
      'you go on where you were',
    );
    const { met, freed, count, heard } = data.talks; // from before all this was kept
    const old = open({ met, freed, count, heard }).talks;
    equal(
      [old.met, old.farmers[0].said.map((i) => old.farmers[0].answers[i].helps), old.farmers[1].said],
      [2, [true], []],
      'an older planet shows what helped',
    );
    const empty = { met: [], said: {}, visitor: null, past: [], freed: 0, count: 0, heard: [] };
    const wrong = [
      undefined, null, 5, { met: 'anke', freed: 'x', heard: [null, 'nobody'], count: -3 },
      {
        said: { anke: [7, 'x', anke.answers.findIndex((a) => a.helps)] },
        visitor: { ...data.talks.visitor, tile: -5 },
        past: [null, { ...data.talks.past[0], worry: 'nothing' }, { ...data.talks.past[0], done: false }],
      },
      { visitor: { ...data.talks.visitor, look: null }, past: { length: 3 } },
    ];
    for (const bad of wrong) equal(open(bad).toSave().talks, empty, JSON.stringify(bad)?.slice(0, 80));
  }],

  ['Every region teaches something, and each lesson works as its text says', () => {
    const lands = REGIONS.filter((r) => r.land).map((r) => r.id).sort();
    equal(
      [Object.keys(LESSONS).sort(), Object.keys(UNITY_ECONOMY.lessons).sort()],
      [lands, lands],
      'one for every region',
    );
    const { g, later } = dailyGame();
    const { lessons, wild, days, missions } = g;
    const { home } = g.tutorial;
    for (const [id, { title, text }] of Object.entries(LESSONS)) {
      ok(title.length <= 28 && text.includes(`{lessons.${id}`) && FARMERS.some((f) => f.region === id), id);
      ok(
        /\d/.test(lessons.text(id)) && !/[{}]/.test(lessons.text(id)) && lessons.text(id).length <= 60,
        lessons.text(id),
      );
      equal(lessons.value(id), 0, `${id}: nothing as long as you do not know it`);
    }
    const before = JSON.stringify(g.econ);
    /** What `read` gives before and after you learn this. */
    const change = (id, read) => {
      const old = read();
      equal([lessons.learn(id), lessons.learn(id)], [id, null], `${id} is new only once`);
      return [old, read()];
    };
    const mission = { kind: 'LIBERATE', target: 1, progress: 0, votes: 25, partner: -1 };
    equal(change('europe', () => missions.reward(mission).VOTES), [25, 35], 'votes for a mission');
    g.resources.VOTES = 0;
    missions.add('LIBERATE', 1, 25);
    for (let i = 0; i < 200 && !g.resources.VOTES; i++) {
      missions.update(0.1);
      missions.progress('LIBERATE');
    }
    equal(g.resources.VOTES, 35, 'and that is what you get');

    const site = freeSite(g);
    wild.grown = 1; // the quick one is over
    ok(g.build(site, 'WOODLAND', 'SIGNUPS'), 'a woodland');
    later(10);
    near(wild.left(wild.places.get(site)) / 3600, 10, 0.01, 'hours left');
    equal(change('africa', () => wild.total({ type: 'WOODLAND' }) / 3600), [20, 16], 'hours for a woodland');
    near(wild.left(wild.places.get(site)) / 3600, 6, 0.01, 'also for one that was growing already');
    equal(change('polar', () => wild.limit), [2, 3], 'wild places');

    equal(change('southasia', () => days.hours), [8, 12], 'hours that earn while you are away');
    for (let i = 0; i < 5; i++) g.buildings.set(1e6 + i, 'SANCTUARY');
    later(10);
    const ten = days.away.gain.SIGNUPS;
    later(30);
    near(days.away.gain.SIGNUPS / ten, 12 / 10, 0.01, 'and they really do');

    const land = freeSite(g);
    const prices = (tile = land) => Object.fromEntries(g.buildOptions(tile).map((o) => [o.type, o.price]));
    const [first, cheaper] = change('southamerica', prices);
    equal(cheaper, { ...first, FOREST: Math.floor(first.FOREST * 0.75) }, 'only Forests are cheaper');
    const far = g.nearest(home, (t) => g.isOpen(t) && !g.reach[t], 40);
    const outside = prices(far);
    const [, all] = change('northamerica', prices);
    for (const [type, price] of Object.entries(first)) {
      equal(all[type], Math.floor(price * 0.9 * (type === 'FOREST' ? 0.75 : 1) + 1e-9), `${type} on freed land`);
    }
    equal(prices(far), outside, 'a Partner far away costs the same');

    const earns = (type) => () => Math.floor(g.earns(type, home).perSecond * g.econ.income.interval + 1e-9);
    equal(change('centralamerica', earns('FOREST')), [4, 6], 'signups from a Forest');
    equal(change('oceania', earns('RESERVE')), [4, 6], 'votes from a Reserve');
    equal(change('mena', earns('TOWNSHIP')), [2, 3], 'insight from a Township');
    equal([earns('SANCTUARY')(), earns('CROPS')()], [20, 0], 'the others stay the same');
    g.buildings.clear();
    for (const type of ['FOREST', 'RESERVE', 'TOWNSHIP']) g.buildings.set(1e6 + g.buildings.size, type);
    equal(
      g.payout(),
      { SIGNUPS: 6 + g.partners.size, VOTES: 6 + g.partners.size, PITY: 3 + g.partners.size },
      'at every payout',
    );

    let learned = 0;
    g.on('resource', ({ type, amount, reason }) => { if (type === 'PITY' && reason === 'learn') learned += amount; });
    const crops = g.nearest(home, (t) => world.kind[t] === KIND.CROPS, 40);
    const forest = freeSite(g);
    g.state[forest] = STATE.BUILT;
    g.buildings.set(forest, 'FOREST');
    const insight = () => [crops, forest].map((tile) => {
      learned = 0;
      g.contact.clear();
      for (let i = 0; i < 20; i++) g.update(0.1, { tile, touching: [{ tile, distance: 0 }] });
      return learned;
    });
    equal(change('eastasia', insight), [[4, 4], [8, 4]], 'insight from two seconds on crops, and in a Forest');

    equal(
      change('siberia', () => ['CROPS', 'FOREST'].map((t) => Math.round(g.wildlife.chance(t) * 1000) / 1000)),
      [[0.3, 0.8], [0.375, 1]],
      'chance of an animal, at most 1',
    );
    for (let i = 0; i < 4; i++) g.grow([...g.partners.values()][0], true);
    const someone = (freed) => {
      g.talks.visitor = null;
      g.talks.freed = freed;
      for (let i = 0; i < 3; i++) g.update(0.5, { tile: home, touching: [] });
      return Boolean(g.talks.visitor);
    };
    equal(
      change('seasia', () => [someone(9), someone(10), someone(15)]),
      [[false, false, true], [false, true, true]],
      'farms until someone comes up to you',
    );
    equal(
      [lessons.known.size, JSON.stringify(g.econ)],
      [12, before],
      'all twelve, and the economy itself did not change',
    );
  }],
  ['You learn from the first talk in a region, and an older planet remembers it', () => {
    const { g, clock } = dailyGame();
    const { talks, lessons } = g;
    const talk = (id) => talks.say(talks.who(id), talks.who(id).answers.findIndex((a) => a.helps)).lesson;
    equal([talk('moussa'), talk('anke'), talk('mikkel')], ['africa', 'europe', null], 'one lesson per region');
    talks.freed = 100;
    for (let i = 0; i < 3; i++) g.update(0.5, { tile: g.tutorial.home, touching: [] });
    ok(talks.visitor, 'someone from nearby');
    equal(talk(talks.visitor.id), null, 'tells you about their worries');
    const data = saved(g);
    const open = (more) => new Game({ sphere, world, econ: econ(), clock: new Clock(clock.real) }).load(
      { ...data, ...more },
    );
    equal(open({}).toSave().lessons, ['africa', 'europe'], 'after loading');
    for (const bad of [undefined, null, 'africa', ['atlantis', 7, null]]) {
      equal(
        [...open({ lessons: bad }).lessons.known],
        ['europe', 'africa'],
        `from the farmers you met, with ${JSON.stringify(bad)}`,
      );
    }
    equal(open({ talks: undefined, lessons: undefined }).lessons.known.size, 0, 'nobody met yet');
    equal(lessons.value('africa'), 0.2);
  }],

  ['A stronger Partner is heard further away, and one press frees everything that agreed', () => {
    const e = econ();
    e.farm.waveEvery = 5;
    e.liberation.allowDebt = false;
    const g = newGame({ e });
    g.powers.SIGNUPS = 0;
    const farms = (t, steps) => sphere.within(t, steps).filter((m) => world.kind[m] === KIND.FARM);
    const farm = g.nearest(g.tutorial.home, (t) => world.kind[t] === KIND.FARM && g.state[t] === STATE.FARMED &&
      farms(t, 1).length > 1 && farms(t, 2).length > 5, 40);
    const level = (n) => { for (const t of [farm, ...sphere.within(farm, 4)]) g.reach[t] = n; };
    const heard = [4, 5, 10, 15, 40].map((n) => {
      level(n);
      return g.wave(farm).length;
    });
    equal(heard, [0, 6, 18, 36, 36], 'tiles that hear along');
    e.farm.waveEvery = 0;
    equal(g.wave(farm), [], 'not with the numbers of Unity');
    e.farm.waveEvery = 5;

    level(10);
    const [beside] = farms(farm, 1);
    const around = sphere.within(farm, 2).filter((t) => g.canChange(t) && t !== beside);
    const left = () => [farm, ...around].map((t) => g.hitsLeft(t));
    const paid = [];
    g.on('resource', ({ type, amount }) => { if (type === 'SIGNUPS') paid.push(amount); });
    g.work(farm);
    equal([...new Set(left().slice(1))], [7], 'a tap is only for this farm');
    g.work(farm, true);
    equal([left()[0], ...new Set(left().slice(1))], [5, 6], 'standing there is for all of them');
    equal(paid, [1, 2 + around.length], 'paid at once, also for the one beside it');
    const from = new Set();
    g.on('ready', (r) => from.add(r.from));
    g.update(0, { tile: farm, touching: [{ tile: farm, distance: 0 }, { tile: beside, distance: 1.1 }] });
    for (let i = 0; i < 6; i++) g.work(farm, true);
    equal([...from], [farm], 'it starts where you stand');
    const ready = g.readyNear();
    ok(ready[0] === farm && around.every((t) => g.state[t] !== STATE.READY || ready.includes(t)), 'all within reach');
    g.resources.PITY = 2 * e.liberation.pityCost;
    equal(g.payable(), ready.slice(0, 2), 'as many as your insight pays for');
    g.resources.PITY = 1000;
    const freed = [];
    g.on('freed', (f) => freed.push(f.from));
    equal([g.liberate(g.payable()), new Set(freed).size, freed[0]], [ready.length, 1, farm], 'in one wave');
  }],

  ['Missions and the shop keep up with your power, and mission credits stay rare', () => {
    const e = econ();
    e.rewards.perPower = 0.01;
    e.missions.credits = 1;
    const g = newGame({ e });
    const all = () => [g.missions.reward({ votes: 25 }), g.offer('CONVERT'), g.offer('BOX')]
      .map(({ daily: _, ...offer }) => offer);
    Object.assign(g.powers, { SIGNUPS: 0, VOTES: 0 });
    equal(all(), [
      { CREDITS: 1, VOTES: 25, PITY: 10 },
      { give: { SIGNUPS: 400 }, get: { VOTES: 100 } },
      { give: { CREDITS: 5 }, get: { SIGNUPS: 4000, VOTES: 1000 } },
    ], 'at the start');
    Object.assign(g.powers, { SIGNUPS: 60, VOTES: 40 });
    equal(all(), [
      { CREDITS: 1, VOTES: 50, PITY: 10 },
      { give: { SIGNUPS: 800 }, get: { VOTES: 200 } },
      { give: { CREDITS: 5 }, get: { SIGNUPS: 8000, VOTES: 2000 } },
    ], 'twice as much, for the same credits');
    Object.assign(g.resources, { SIGNUPS: 799, VOTES: 0 });
    equal([g.trade('CONVERT'), g.give('SIGNUPS', 1), g.trade('CONVERT')], [false, null, true], 'the price counts too');
    equal([g.resources.SIGNUPS, g.resources.VOTES], [0, 200]);
  }],

  ['Each Partner looks after a few buildings of a kind, the best ones', () => {
    const g = newGame(), { income } = g.econ;
    const place = (type, n) => {
      for (let i = 0; i < n; i++) g.build(freeSite(g), type, g.econ.build.inside[type].resource);
    };
    Object.assign(g.resources, { SIGNUPS: 1e9, PITY: 1e9 });
    place('FOREST', 7);
    place('SANCTUARY', 1);
    near(g.incomeRates().SIGNUPS, 7 * 0.2 + 1, 1e-9, 'without a limit, as in Unity');
    income.FOREST.care = 5;
    near(g.incomeRates().SIGNUPS, 5 * 0.2 + 1, 1e-9, 'five forests, and the other kind as before');
    equal([g.count('FOREST'), g.care('FOREST'), g.care('SANCTUARY')], [7, 5, Infinity]);
    g.foundPartner(freeSite(g), 'SIGNUPS', false);
    near(g.incomeRates().SIGNUPS, 7 * 0.2 + 1, 1e-9, 'a second Partner looks after the rest');
  }],

  ['A better kind of building earns more everywhere, for a steep price', () => {
    const e = econ();
    const g = newGame({ e }), { workshop } = g;
    equal([workshop.price('FOREST'), workshop.improve('FOREST')], [null, false], 'not in Unity');
    Object.assign(e.workshop, { levels: 4, more: 0.5, growth: 3, FOREST: 100 });
    g.resources.SIGNUPS = 1e6;
    for (let i = 0; i < 3; i++) g.build(freeSite(g), 'FOREST', 'SIGNUPS');
    const events = [];
    g.on('improved', ({ type }) => events.push(type));
    g.resources.PITY = 100 + 300 + 899;
    equal([workshop.improve('FOREST'), workshop.improve('FOREST'), workshop.improve('FOREST')], [true, true, false]);
    equal([workshop.level('FOREST'), g.resources.PITY, workshop.price('FOREST'), events.length], [3, 899, 900, 2]);
    near(g.incomeRates().SIGNUPS, 3 * 0.2 * 2, 1e-9, 'twice as much at level 3');
    near(g.earns('SANCTUARY', g.tutorial.home).perSecond, 1, 1e-9, 'others stay as they are');
    g.resources.PITY = 1e6;
    ok(workshop.improve('FOREST') && !workshop.improve('FOREST'), 'up to the highest level');
    equal([workshop.price('FOREST'), workshop.price('CROPS'), workshop.improve('CROPS')], [null, null, false]);

    const load = (data) => new Game({ sphere, world, econ: e }).load({ ...saved(g), workshop: data }).workshop;
    equal(load(workshop.toSave()).levels, { FOREST: 4 }, 'after loading');
    const broken = { levels: { FOREST: 'x', PARTNER: 3, more: 2, TOWNSHIP: 1e9 }, looks: 5 };
    equal(load(broken).level('TOWNSHIP'), 4, 'damaged');
    equal(load({ levels: { FOREST: 'x', PARTNER: 3, more: 2 } }).levels, {});
    g.powers.SIGNUPS = 250;
    equal(load(undefined).levels, { FOREST: 3 }, 'a planet from before starts at the level of its power');
  }],

  ['A look is unlocked once, and whoever asks for it brings it along', () => {
    const e = econ();
    const g = newGame({ e }), { resources, workshop } = g, [, second, third] = STYLES.FOREST;
    const looks = Object.values(STYLES).flatMap(([, ...others]) => others);
    equal(looks.filter((look) => !e.looks[look]), [], 'each has a price');
    equal(looks.filter((look) => workshop.offer(look)), [], 'all of them are open in Unity');
    e.looks.on = true;
    equal(looks.filter((look) => !workshop.offer(look)), [], 'and closed here');
    equal(Object.keys(STYLES).filter((type) => workshop.offer(type)), [], 'but never the building itself');
    for (const [, votes, credits] of Object.values(STYLES)) {
      equal([votes, credits].map((look) => e.looks[look].resource), ['VOTES', 'CREDITS'], votes);
    }

    const { cost } = workshop.offer(second);
    Object.assign(resources, { SIGNUPS: 1e6, VOTES: cost - 1, CREDITS: 0 });
    const build = (look) => g.build(freeSite(g), 'FOREST', 'SIGNUPS', look);
    equal([workshop.unlock(second), build(second), g.nextStyle('FOREST')], [false, false, 'FOREST'], 'too few votes');
    resources.VOTES = cost;
    equal([workshop.unlock(second), workshop.unlock(second), resources.VOTES], [true, false, 0], 'you pay once');
    ok(build(second) && build(second) && !build(third), 'then it costs the same as the building');
    build('FOREST');
    equal([0, 1].map(() => { const look = g.nextStyle('FOREST'); build(look); return look; }), [second, 'FOREST']);

    const { who } = REQUESTS.find((ask) => ask.build === third);
    const site = freeSite(g);
    g.requests.fits = () => true;
    g.requests.open = [{ who, progress: 0 }];
    ok(workshop.offer(third) && workshop.open(third, site) && g.build(site, 'FOREST', 'SIGNUPS', third), 'asked for');
    ok(!workshop.open(third, freeSite(g)), 'only there');

    const load = (data) => new Game({ sphere, world, econ: e }).load({ ...saved(g), workshop: data }).workshop;
    equal([...load(workshop.toSave()).looks], [second], 'after loading');
    equal([...load({ looks: ['x', 7, second] }).looks], [second], 'damaged');
    equal([...load(undefined).looks].sort(), [second, third].sort(), 'a planet from before keeps what stands there');
  }],

  ['The shop names every way to earn and to use a resource', () => {
    const types = Object.keys(RESOURCES), used = new Set();
    // What your buildings bring, first steps and small extras are not in the lists.
    const small = ['income', 'away', 'trade', 'tutorial', 'request', 'answer', 'wild', 'mission', 'level'];
    for (const e of [standardEconomy, econ()]) {
      const g = newGame({ e: structuredClone(e), skip: false });
      g.on('resource', ({ type, amount, reason }) => used.add(`${type} ${amount > 0 ? 'from' : 'to'} ${reason}`));
      const bot = new Bot(g, 900);
      bot.playTutorial();
      Object.assign(g.resources, { PITY: 1e4, VOTES: 1e6, CREDITS: 100 });
      bot.play();
      g.powers.SIGNUPS = 30;
      for (const type of types) {
        const { from, to } = ways(g, type);
        ok(from.length && to.length, `${type} needs a source and a use`);
        for (const { name, n } of from) ok(n === undefined || Number.isInteger(n * 100), `${type}, ${name}: ${n}`);
        for (const { icon, name } of [...from, ...to]) ok(!icon || icon in ICONS, `${name}: no icon ${icon}`);
      }
    }
    const named = types.flatMap((type) => ['from', 'to'].flatMap((way) => (
      WAYS[type][way].map(([, , reason]) => `${type} ${way} ${reason}`)
    )));
    equal([...used].filter((way) => !named.includes(way) && !small.includes(way.split(' ')[2])), [], 'not named');
  }],

  ['What opens later costs a lot more than the one before', () => {
    const { build: { inside }, income, looks, workshop } = standardEconomy, insight = 15; // signups that one is worth
    const kinds = Object.keys(STYLES).filter((type) => type !== 'CROPS').sort((a, b) => levelOf(a) - levelOf(b));
    const price = ({ cost, resource }) => cost * (resource === 'PITY' ? insight : 1);
    const steps = (list) => list.slice(1).map((n, i) => n / list[i]);
    const ladders = {
      buildings: kinds.map((type) => price(inside[type])), levels: kinds.map((type) => workshop[type]),
      votes: kinds.map((type) => looks[STYLES[type][1]].cost),
      credits: kinds.map((type) => looks[STYLES[type][2]].cost),
    };
    for (const name of ['buildings', 'levels', 'votes']) {
      ok(steps(ladders[name]).every((step) => step >= 3 && step <= 5), `${name}: ${ladders[name]}`);
    }
    ok(steps(ladders.credits).every((step) => step > 1), `credits: ${ladders.credits}`);
    equal(kinds.map((type) => income[type].care), [3, 2, 2, 1, 1], 'and you need fewer of them');
    equal(kinds.map((type) => inside[type].growth), [0, 0, 0, 0, 0], 'the next one costs the same');
  }],

  ['Real actions count once a day, and a level paid with votes can bring a single credit', () => {
    const { g, later } = dailyGame();
    const { days, resources } = g;
    const [first, second] = ACTIONS.map((a) => a.id);
    const farm = farmInReach(g);
    g.powers.VOTES = 30;
    g.state[farm] = STATE.READY;
    g.update(0, { tile: farm });
    equal([days.act(first), resources.VOTES, resources.CREDITS], [true, 50 + 31, 1], 'as in Unity: per tile');
    equal([days.act(first), resources.CREDITS], [false, 1], 'nothing to free, nothing earned');

    g.econ.liberation.activismPerTile = false;
    const other = farmInReach(g);
    g.state[other] = STATE.READY;
    g.update(0, { tile: other });
    Object.assign(resources, { VOTES: 0, CREDITS: 0, PITY: 0 });
    equal([days.act(first), days.act(first)], [true, false], 'the same one only once');
    equal([resources.VOTES, resources.CREDITS, resources.PITY], [50 + 31, 1, 0], 'and the tile here is free as well');
    equal(g.state[other], STATE.FREED);
    equal([days.act(second), resources.CREDITS], [true, 2], 'another one, also without a tile');
    const again = reopened(g);
    equal(again.days.act(first), false, 'also after loading');
    later(24);
    equal(days.canAct(first), true, 'and again tomorrow');
    Object.assign(g.econ.liberation, { activismVotes: 50, activismSteps: 20 });
    g.powers.SIGNUPS = 9;
    resources.VOTES = 0;
    equal([days.act(first), resources.VOTES], [true, 200], 'it grows with your Partners');

    const p = g.foundPartner(freeSite(g), 'VOTES', true);
    const credits = () => {
      const before = resources.CREDITS;
      g.grow(p);
      return resources.CREDITS - before;
    };
    equal(credits(), 31, 'as in Unity: your vote power');
    g.econ.partner.creditsGrow = false;
    equal(credits(), 1);
  }],

  ['A law works in its own region and does what its text says', () => {
    const g = newGame();
    const { atlas, laws, wildlife } = g;
    const { home } = g.tutorial;
    const here = atlas.region(home);
    const far = g.nearest(home, (t) => g.isLand(t) && atlas.region(t) !== here, 200);
    g.powers.SIGNUPS = 0;
    g.resources.VOTES = 1e12;
    equal(LAWS.map((law) => law.id).filter((id) => !(id in UNITY_ECONOMY.laws)), ['hubs'], 'the others have a number');
    for (const { name, text } of LAWS) {
      ok(name.length <= 26 && fill(text).length <= 60 && !/[{}]/.test(fill(text)), name);
    }
    /** What `read` gives before and after this law. */
    const change = (id, read) => {
      const old = read();
      ok(laws.pass(here, id), id);
      return [old, read()];
    };
    let paid;
    g.on('resource', ({ type, amount }) => { if (type === 'SIGNUPS') paid = amount; });
    const stepFor = (animal) => () => {
      const farm = g.nearest(home, (t) => g.state[t] === STATE.FARMED && !g.isHub(t) && !g.hits.has(t) &&
        g.farmAnimal(t) === animal && atlas.region(t) === here, 40);
      g.reach[farm] = 1;
      g.work(farm);
      return paid;
    };
    equal(change('cages', stepFor('chicken')), [1, 2], 'signups for a step on a chicken farm');
    equal(stepFor('pig')(), 1, 'nothing for pigs yet');
    equal(change('stalls', stepFor('pig')), [1, 2]);
    equal(change('ships', stepFor('cow')), [1, 2]);
    const byCrops = (near) => () => {
      const farm = g.nearest(home, (t) => g.state[t] === STATE.FARMED && !g.isHub(t) && !g.hits.has(t) &&
        atlas.region(t) === here && sphere.neighboursOf(t).some((m) => g.typeAt(m) === 'CROPS') === near, 40);
      g.reach[farm] = 1;
      g.work(farm);
      return 7 - g.hitsLeft(farm);
    };
    equal(change('schools', byCrops(true)), [1, 3], 'steps on a farm next to crops');
    equal(byCrops(false)(), 1, 'and on another one');
    const earns = (tile) => () => Math.round(100 * g.earns('FOREST', tile).perSecond);
    equal(change('nature', earns(home)), [20, 30], 'signups from a Forest');
    equal(earns(far)(), 20, 'not in another region');
    const [p] = g.partners.values();
    p.left = 20;
    equal(
      change('change', () => [g.levelCost(5, home), g.levelCost(5, far), p.left]),
      [[200, 200, 20], [150, 200, 15]],
      'also for the level it is saving for',
    );
    const hub = g.nearest(home, (t) => g.isHub(t) && atlas.region(t) === here, 60);
    g.reach[hub] = 1;
    g.advisorReach[hub] = 0;
    equal(change('hubs', () => g.canChange(hub)), [false, true], 'no Advisor needed');
    equal(change('rivers', () => wildlife.chance('CROPS', home)), [0.3, 0.6], 'animals for a photo');
    equal([laws.in(here).length, laws.in(atlas.region(far)).length, laws.count], [LAWS.length, 0, LAWS.length]);
    equal(laws.ready(here), false, 'there are no more');
  }],

  ['Every law has examples from the real world', () => {
    const lands = REGIONS.filter((r) => r.land).map((r) => r.id);
    const places = new Set();
    for (const { id, real } of LAWS) {
      ok(real.length > 1, id);
      for (const { region, text, source } of real) {
        ok(lands.includes(region) && SOURCES[source]?.about === 'laws', `${id}: ${region}, ${source}`);
        ok(text.length <= 110, `${source} keeps it short`);
        places.add(region);
      }
    }
    const used = LAWS.flatMap(({ real }) => real.map((r) => r.source)).sort();
    equal(Object.keys(SOURCES).filter((id) => SOURCES[id].about === 'laws').sort(), used, 'each source once');
    ok(places.size >= 7, 'from all over the world');
  }],

  ['Laws cost votes and start with a Partner in that region', () => {
    const g = newGame();
    const { laws, resources } = g;
    const here = g.atlas.region(g.tutorial.home);
    const lands = REGIONS.filter((r) => r.land).map((r) => r.id);
    equal(lands.reduce((sum, id) => sum + g.regions.farms(id), 0), g.totalFarms, 'every farm is in a region');
    const price = laws.price(here);
    near(price, g.regions.farms(here) * g.econ.laws.perFarm, price * 0.05, 'the larger the region, the more it takes');
    const other = lands.find((id) => id !== here);
    resources.VOTES = price - 1;
    equal([laws.regions, laws.ready(here), laws.pass(here, 'cages')], [[here], false, false], 'too few votes');
    equal(laws.waiting(g.tutorial.home), false);
    resources.VOTES = 1e6;
    equal(laws.waiting(g.tutorial.home), true, 'now there is one for you');
    equal(laws.waiting(world.kind.indexOf(KIND.WATER)), false, 'not at sea');
    equal([laws.ready(other), laws.pass(other, 'cages'), laws.pass(here, 'nothing')], [false, false, false]);
    equal([laws.pass(here, 'cages'), laws.pass(here, 'cages')], [true, false], 'only once');
    equal(resources.VOTES, 1e6 - price);
    near(laws.price(here) / price, 1 + g.econ.laws.growth, 0.05, 'the next one costs more');
    const data = saved(g);
    const open = (laws) => new Game({ sphere, world, econ: econ() }).load({ ...data, laws }).toSave().laws;
    equal(open(data.laws), { [here]: ['cages'] }, 'after loading');
    equal(open(undefined), {}, 'an older planet');
    for (const bad of [null, 'africa', [1], { africa: 'cages', nowhere: ['cages'] }]) equal(open(bad), {});
    equal(open({ africa: ['cages', 'cages', 'gone', null] }), { africa: ['cages'] });
  }],

  ['Stars come in any order and any region', () => {
    const e = econ();
    e.stars.on = true;
    const g = newGame({ e });
    const { regions, resources, stars, wildlife } = g;
    const here = g.atlas.region(g.tutorial.home), other = 'southamerica';
    equal([here, stars.of(here).length, stars.of(other).length], ['europe', STARS.length, 2]);
    equal(stars.total, STARS.length + 2 * (regions.ids.length - COMPLETE.length));
    const site = freeSite(g);
    const news = [];
    g.on('star', ({ region, star }) => news.push([region, star.id]));
    const free = (region, n) => {
      const left = regions.tiles[region].filter((t) => g.state[t] < STATE.FREED).slice(0, n);
      for (const t of left) g.state[t] = STATE.READY;
      g.liberate(left, 'gift');
    };
    const meet = (region) => wildlife.regions.get(region).species.slice(0, e.stars.species).forEach((species, i) => {
      wildlife.subject = { tile: regions.tiles[region][i], region, species, left: 1 };
      wildlife.photograph();
    });

    const { id, target } = stars.next(here);
    equal(id, 'farms', 'the first one');
    equal(target, Math.min(e.stars.farmsMost, Math.ceil(regions.farms(here) * e.stars.farmShare)));
    free(here, target - regions.freed[here] - 1);
    equal([news.length, stars.next(here).progress], [0, target - 1], 'almost');
    free(here, 1);
    equal([news, resources.CREDITS], [[[here, 'farms']], e.stars.credits]);
    meet(other);
    equal([news.at(-1), stars.count], [[other, 'photos'], 2], 'in any order and any region');
    resources.VOTES = 1e6;
    g.laws.pass(here, 'cages');
    equal(news.at(-1), [here, 'law']);

    const group = [site];
    for (const t of group) {
      if (group.length >= e.stars.wildPlaces) break;
      group.push(...sphere.neighboursOf(t).filter((n) => g.isLand(n) && !group.includes(n)));
    }
    group.slice(0, e.stars.wildPlaces).forEach((tile, i) => {
      g.state[tile] = STATE.BUILT;
      g.buildings.set(tile, 'MEADOW');
      g.emit('grown', { tile, type: 'MEADOW' });
      equal(stars.in(here).includes('wild'), i === e.stars.wildPlaces - 1, `${i + 1} side by side`);
    });
    regions.count();
    free(here, Infinity);
    equal([news.at(-1), stars.next(here).id], [[here, 'all'], 'photos']);

    const again = (stars) => new Game({ sphere, world, econ: e }).load({ ...saved(g), stars }).stars;
    equal(again(saved(g).stars).toSave(), stars.toSave(), 'after loading');
    equal(again(undefined).count, 4, 'an older planet has what it earned, except for wild places without a clock');
    const broken = [{}, [1], { europe: 'farms', nowhere: ['farms'], africa: ['law', 'gone'] }];
    for (const data of broken) equal(again(data).count, 0);
  }],

  ['Every level opens something, and everything has one level', () => {
    const all = UNLOCKS.flatMap(({ id, also = [], opens = [] }) => [id, ...also, ...opens]);
    equal(new Set(all).size, all.length, 'once');
    equal([LAST, levelOf(UNLOCKS[0].id), levelOf(UNLOCKS.at(-1).id)], [UNLOCKS.length + 1, 2, LAST]);
    for (const { id, icon, name, text, lesson = [], also = [] } of UNLOCKS) {
      ok(icon in ICONS && name && text, `${id} needs an icon, a name and a text`);
      equal(lesson.length, STEPS[id]?.steps.length ?? 0, `steps of ${id}`);
      ok(also.every((type) => type in BUILDINGS), `${id}: ${also}`);
    }
    const start = [...KINDS.flat(), ...Object.keys(RESOURCES)].filter((id) => levelOf(id) === 1);
    equal(start, ['FOREST', 'SIGNUPS', 'PITY'], 'from the start');
    ok(levelOf('VOTES') < levelOf('CREDITS'), 'the rarest comes last');
    equal(EARNS.map(([id]) => id).sort(), Object.keys(UNITY_ECONOMY.xp).sort());
    for (const [id, icon, , needs] of EARNS) ok(icon in ICONS && (!needs || all.includes(needs)), id);
  }],

  ['What you do brings XP, and a level waits until somebody looks', () => {
    const e = structuredClone(standardEconomy), g = newGame({ e, skip: false }), { levels, resources } = g;
    const seen = [];
    g.on('level', ({ level, opens }) => seen.push([level, opens[0]]));
    const farm = farmInReach(newGame({ e }));
    g.state[farm] = STATE.READY;
    g.liberate([farm], 'gift');
    equal([levels.due, levels.up(), levels.xp], [false, null, 0], 'not in the tutorial');
    g.tutorial.skip();
    equal([levels.level, levels.due, levels.has('planet')], [1, true, false], 'it waits');
    const before = { ...resources };
    equal([levels.up().opens, levels.up()], [['planet'], null]);
    equal([levels.has('planet'), levels.has('photos')], [true, false]);
    equal([resources.SIGNUPS - before.SIGNUPS, resources.PITY - before.PITY],
      [g.worth(e.levels.steps), e.levels.pity], 'a gift');

    const xp = (act) => {
      const had = levels.xp;
      act();
      return levels.xp - had;
    };
    const spot = freeSite(g);
    g.state[spot] = STATE.READY;
    equal(xp(() => g.liberate([spot], 'gift')), e.xp.free);
    resources.SIGNUPS = 1e6;
    equal(xp(() => g.build(spot, 'FOREST', 'SIGNUPS')), e.xp.build);
    equal(xp(() => g.grow([...g.partners.values()][0])), e.xp.grow);
    equal(xp(() => g.emit('photo', { isNew: false })), 0, 'the same animal again');
    levels.xp = levels.need - 1;
    equal(levels.due, false);
    xp(() => g.emit('photo', { isNew: true }));
    equal([levels.due, levels.up().level, levels.xp], [true, 3, e.xp.photo - 1], 'the rest is kept');
    equal(levels.need, e.levels.first + e.levels.more, 'and the next one takes more');

    const again = reopened(g).levels;
    equal([again.level, again.xp], [levels.level, levels.xp], 'after loading');
    levels.skipTo(LAST);
    equal(seen, UNLOCKS.map(({ id }, i) => [i + 2, id]), 'all of them, in order');
    levels.xp = levels.need;
    const { CREDITS } = resources, { gift, level, opens } = levels.up();
    equal([level, opens, resources.CREDITS - CREDITS], [LAST + 1, [], gift.CREDITS], 'it goes on');
    ok(levels.need > e.levels.first + e.levels.more * (LAST - 2), 'and gets slower');
  }],

  ['Without levels everything is open after the tutorial, and an older planet keeps what it has', () => {
    const ids = UNLOCKS.map(({ id }) => id), open = ({ levels }) => ids.filter((id) => levels.has(id)).length;
    equal([open(newGame({ skip: false })), open(newGame())], [0, ids.length], 'as in Unity');
    const old = saved(newGame({ e: structuredClone(standardEconomy) }));
    const load = (levels) =>
      new Game({ sphere, world, econ: structuredClone(standardEconomy) }).load({ ...old, levels });
    equal([open(load(undefined)), load(undefined).levels.due], [ids.length, false], 'an older planet');
    equal([open(load({ level: 4, xp: 3 })), load({ level: 4, xp: 3 }).levels.xp], [3, 3]);
    for (const bad of [null, 'x', { level: 'x' }, { level: -1 }, [4]]) equal(open(load(bad)), ids.length);
    const fresh = saved(newGame({ e: structuredClone(standardEconomy), skip: false }));
    const { levels } = new Game({ sphere, world, econ: structuredClone(standardEconomy) }).load(fresh);
    equal([levels.level, levels.due], [1, false], 'in the tutorial');
  }],

  ['A planet keeps what was open when the levels change, and hears about what is new', () => {
    const e = structuredClone(standardEconomy), ids = UNLOCKS.map(({ id }) => id), old = saved(newGame({ e }));
    const load = (levels) => new Game({ sphere, world, econ: e }).load({ ...old, levels });
    const g = load({ level: 7, xp: 3 }), { levels } = g; // from when Travel was sixth, and Missions ninth
    equal([levels.level, levels.xp, levels.has('travel'), levels.has('missions')], [7, 3, true, true]);
    equal([levels.soon('travel'), reopened(g).levels.has('travel')], [false, true], 'it stays open');
    const news = [];
    g.on('level', ({ opens }) => news.push(...opens));
    levels.skipTo(LAST);
    equal([news.includes('travel'), news.includes('guardians')], [false, true], 'nothing opens twice');

    const open = ids.filter((id) => id !== 'rolls' && levelOf(id) < 15), before = load({ level: 13, xp: 0, open });
    equal([before.levels.level, before.levels.has('rolls'), before.guide.waiting], [14, true, ['rolls']]);
    const buttons = KINDS.map(([type]) => levelOf(type));
    equal(buttons, [...buttons].sort((a, b) => a - b), 'the build menu only grows at its end');
  }],

  ['For a demo everything opens at once, at any moment, with enough to try it', () => {
    const e = structuredClone(standardEconomy);
    const begin = () => new Game({ sphere, world, econ: e, random: mulberry32(7), clock: new Clock() });
    const wait = (g) => {
      for (let t = 0; t < 3; t += 0.25) g.update(0.25, { tile: g.tutorial.home, touching: [] });
    };
    const moments = {
      'a new planet': () => {},
      'halfway the tutorial': (g) => {
        g.resources.PITY = 100;
        ok(g.build(g.tutorial.home, 'PARTNER', 'PITY'), 'the first Partner');
        g.work(farmInReach(g));
        equal([g.tutorial.done, g.partners.size], [false, 1]);
      },
      'the end of the tutorial': (g) => {
        g.tutorial.skip();
        equal(g.levels.due, true, 'a level waits');
      },
      'in a lesson': (g) => {
        g.tutorial.skip();
        g.levels.skipTo(3);
        wait(g);
        equal(g.guide.active, 'photos');
      },
      'much later': (g) => {
        g.tutorial.skip();
        g.levels.skipTo(LAST - 1);
        Object.assign(g.resources, { SIGNUPS: 1e6, VOTES: 1e5, CREDITS: 300, PITY: 1e4 });
      },
    };
    for (const [when, prepare] of Object.entries(moments)) {
      const g = begin();
      wait(g);
      prepare(g);
      const { days, guide, laws, levels, missions, partners, regions, resources, tutorial, workshop } = g;
      const had = { ...resources };
      levels.openAll();
      equal([tutorial.done, levels.level, levels.xp, levels.due], [true, LAST, 0, false], when);
      const all = UNLOCKS.flatMap(({ id, also = [], opens = [] }) => [id, ...also, ...opens]);
      equal(all.filter((id) => !levels.has(id)), [], `closed, ${when}`);
      for (const type in PURSE) ok(resources[type] >= Math.max(PURSE[type], had[type]), `${type}, ${when}`);

      const options = g.buildOptions(freeSite(g)), sum = (type) =>
        options.filter((o) => o.resource === type).reduce((n, o) => n + o.price, 0);
      equal(options.length, BUILD_ORDER.length, `every building, ${when}`);
      ok(sum('SIGNUPS') <= resources.SIGNUPS && sum('PITY') <= resources.PITY, `one of each, ${when}`);
      ok(regions.ids.every((id) => laws.price(id) <= resources.VOTES) && laws.ready(laws.regions[0]), `a law, ${when}`);
      for (const type of ['VOTES', 'CREDITS']) {
        ok(Object.keys(e.looks).some((look) => e.looks[look].resource === type && workshop.canUnlock(look)), type);
      }
      ok(workshop.canSpare('FOREST'), `better buildings, ${when}`);

      wait(g);
      equal([guide.goal, guide.waiting, partners.size > 0], [null, [], true], `no lesson, ${when}`);
      equal([days.count, days.goals.length], [1, 3], `today, ${when}`);
      ok(days.question && missions.active, `a question and a mission, ${when}`);
      const again = reopened(g);
      equal([again.levels.level, again.guide.waiting, again.resources], [LAST, [], resources], `loaded, ${when}`);
    }
  }],

  ['Nothing shows up before its level', () => {
    const { g } = dailyGame(structuredClone(standardEconomy));
    const { levels } = g, needs = {
      species: 'photos', subject: 'photos', photo: 'photos', visitor: 'people', talked: 'people', today: 'today',
      goal: 'today', grown: 'wild', mission: 'missions', guardian: 'guardians', law: 'laws', star: 'stars',
      request: 'requests', improved: 'better', unlocked: 'looks',
    };
    const early = [], seen = new Set(), offered = {};
    for (const [event, id] of Object.entries(needs)) {
      g.on(event, () => {
        seen.add(event);
        if (!levels.has(id)) early.push(`${event} at level ${levels.level}`);
      });
    }
    const outside = freeSite(newGame());
    g.on('level', ({ level }) => {
      const site = freeSite(g);
      for (const { type } of g.buildOptions(site)) offered[type] ??= level;
      g.reach[outside] = 0;
      const pay = g.buildOptions(outside).map(({ resource }) => resource);
      ok(pay.includes('PITY') && pay.every((type) => levels.has(type)), `a Partner further out: ${pay}`);
      g.reach[outside] = 1;
      equal([g.canTrade('SAMPLE'), g.days.canAct(ACTIONS[0].id)], [levels.has('shop'), levels.has('real')]);
      equal(g.stars.open, levels.has('stars'));
      for (const type of Object.keys(RESOURCES).filter((id) => levels.has(id))) {
        const { from, to } = ways(g, type);
        ok(from.length && to.length, `${type} at level ${level}: nowhere to get or to use it`);
      }
    });
    const bot = new Bot(g, 5400);
    while (!bot.over && levels.level < LAST) bot.act();
    equal(levels.level, LAST, 'everything is open');
    equal(early, [], 'too early');
    ok(['subject', 'today', 'mission', 'law'].every((event) => seen.has(event)), `seen: ${[...seen]}`);
    equal(offered, Object.fromEntries(Object.keys(offered).map((type) => [type, Math.max(2, levelOf(type))])));
    equal(Object.keys(offered).length, BUILD_ORDER.length, 'every building');
  }],

  ['A lesson waits until it is possible, and ends when you did it', () => {
    const { g } = dailyGame(structuredClone(standardEconomy));
    const { guide, levels, resources } = g, news = [];
    const pass = (seconds) => {
      for (let t = 0; t < seconds; t += 0.25) g.update(0.25, { tile: g.here, touching: [] });
    };
    g.on('lesson', ({ id, done }) => news.push([id, done]));
    levels.skipTo(3);
    pass(0.5);
    equal([guide.active, guide.goal.button, guide.goal.target], ['photos', 'photo', g.wildlife.subject.tile]);
    ok(sphere.steps(g.here, guide.goal.target) < 3, 'it comes to you');
    g.wildlife.photograph();
    equal([guide.goal.step, guide.goal.tool, guide.goal.button], [2, 'animals', undefined], 'the next step');
    g.emit('opened', { menu: 'data' });
    equal(guide.goal.step, 2, 'another menu');
    g.emit('opened', { menu: 'animals' });
    equal([guide.goal, guide.active, news], [null, null, [['photos', false], ['photos', true]]]);

    levels.skipTo(4);
    pass(10);
    const who = g.talks.closest(12);
    equal([guide.active, guide.goal.target, guide.goal.button], ['people', who.tile, null], 'walk there first');
    ok(guide.goal.text.includes(who.name), guide.goal.text);
    g.here = who.tile;
    pass(0.5);
    equal([guide.goal.button, reopened(g).guide.waiting], ['talk', ['people']], 'and it is saved');
    guide.skip();
    equal([guide.goal, guide.waiting], [null, []], 'enough');

    guide.waiting = ['looks', 'better'];
    Object.assign(resources, { VOTES: 0, PITY: 0 });
    g.here = freeSite(g);
    pass(10);
    equal([guide.goal, guide.waiting.length], [null, 2], 'not possible yet');
    levels.skipTo(levelOf('better'));
    guide.waiting = ['looks', 'better'];
    g.build(freeSite(g), 'FOREST', 'SIGNUPS');
    resources.PITY = 1e4;
    pass(10);
    equal([guide.active, guide.goal.button], ['better', 'build'], 'the first one that is possible');
    pass(100);
    equal([guide.waiting, guide.active], [['looks'], null], 'and it does not wait forever');
  }],

  ['Somebody you know asks for something small, and it stays open until you did it', () => {
    const { g, later } = dailyGame();
    const { requests, resources, talks, wildlife } = g;
    g.powers.SIGNUPS = 9;
    resources.SIGNUPS = 1e6;
    const thanks = [], reward = {};
    g.on('request', ({ request }) => thanks.push(request.who));
    g.on('resource', ({ type, amount, reason }) => { if (reason === 'request') reward[type] = amount; });
    later(24);
    equal(requests.open, [], 'you know nobody yet');
    const meet = (id) => { talks.who(id).done = true; };
    meet('anke');
    meet('wei');
    wildlife.regions.get('europe').spotted.add('hedgehog');
    later(24);
    equal(requests.open.map((o) => o.who), ['anke'], 'one more every day');
    later(24);
    later(24);
    equal(requests.open.map((o) => o.who), ['anke', 'hedgehog'], 'two at most');

    const { tile } = talks.who('anke');
    equal([requests.region('anke'), requests.place('anke')], ['europe', tile]);
    const away = g.nearest(tile, (t) => sphere.steps(tile, t) > 4, 9);
    equal([requests.fits('anke', tile), requests.fits('anke', away)], [true, false], 'near the farmer');
    const waits = (id) => talks.waits(talks.who(id));
    equal([waits('anke'), waits('wei'), waits('sunita')], [true, false, true], 'something new to hear');
    const site = (from, steps) => {
      const t = g.nearest(from, (m) => g.isOpen(m) && !g.guardians.at(m) && sphere.steps(from, m) >= steps, 30);
      g.state[t] = STATE.FREED;
      g.reach[t] = 1;
      return t;
    };
    const build = (type, look, at) => {
      ok(g.build(at, type, 'SIGNUPS', look), look);
      return requests.open.map((o) => o.who);
    };
    equal(build('TOWNSHIP', 'SCHOOL', site(tile, 1)), ['anke', 'hedgehog'], 'not what was asked');
    equal(build('TOWNSHIP', 'MARKET', site(tile, 6)), ['anke', 'hedgehog'], 'too far away');
    const at = site(tile, 1);
    equal(requests.at(at).map((o) => o.who), ['anke', 'hedgehog'], 'who would like something here');
    equal(build('TOWNSHIP', 'MARKET', at), ['hedgehog'], 'this is it');
    equal(reward, { SIGNUPS: 200, PITY: 30 });

    ok(g.partners.has(requests.place('hedgehog')), 'an animal asks near your largest Partner there');
    equal(build('FOREST', 'AUTUMN', site(g.tutorial.home, 8)), [], 'anywhere in its region');
    equal([wildlife.subject?.species.id, thanks], ['hedgehog', ['anke', 'hedgehog']], 'and it comes to look');

    later(24);
    equal(requests.open, [{ who: 'wei', progress: 0 }]);
    const farms = sphere.within(talks.who('wei').tile, 4).filter((t) => g.state[t] === STATE.FARMED).slice(0, 3);
    const free = (t) => {
      g.state[t] = STATE.READY;
      g.liberate([t], 'gift');
      return requests.open[0]?.progress ?? 'done';
    };
    equal([free(farmInReach(g)), free(farms[0]), free(farms[1])], [0, 1, 2], 'farms near them');

    const data = saved(g);
    const open = (requests) =>
      new Game({ sphere, world, econ: econ(), clock: g.clock }).load({ ...data, requests }).toSave().requests;
    equal(open(data.requests), { open: [{ who: 'wei', progress: 2 }], done: ['anke', 'hedgehog'] }, 'after loading');
    const gone = { open: [null, { who: 'gone' }], done: [3] };
    for (const bad of [undefined, null, 'wei', { open: 'wei', done: {} }, gone]) {
      equal(open(bad), { open: [], done: [] }, `with ${JSON.stringify(bad)}`);
    }
    equal([free(farms[2]), thanks.length], ['done', 3]);
  }],

  ['Every region has its own moments to photograph, and land to do it in', () => {
    const ids = Object.keys(MOMENTS), parts = DAY.map(({ light }) => light);
    for (const { icon, name, roll, light = 'day' } of Object.values(MOMENTS)) {
      ok(icon in ICONS && name && roll && parts.includes(light), name);
    }
    equal(Object.keys(SETS).sort(), REGIONS.filter((r) => r.land).map((r) => r.id).sort());
    for (const [region, { climate, moments }] of Object.entries(SETS)) {
      ok(climate in CLIMATES && moments[0] === HELLO && moments.every((m) => ids.includes(m)), region);
      equal(moments.length, region === 'europe' ? ids.length : 3, region);
    }
  }],

  ['With film rolls animals show you more, something new first', () => {
    const { g } = dailyGame(structuredClone(standardEconomy)), { levels, rolls, wildlife } = g;
    const area = wildlife.regionOf(g.tutorial.home), [fox] = area.species;
    const acts = () => [...new Set(Array.from({ length: 8 }, (_, i) => wildlife.acts(area, fox, i)).flat())].sort();
    const all = ({ region: { id }, species }) => species.length * (SETS[id]?.moments.length ?? 0);
    levels.skipTo(levelOf('rolls') - 1);
    const { photos, all: simple, species } = wildlife.totals();
    equal([rolls.on, acts(), photos, simple], [false, [HELLO], 0, species], 'before');
    levels.skipTo(levelOf('rolls'));
    equal([acts().length, wildlife.acts(area, fox, 6).length], [area.species.length && 8, 3], 'three in one visit');
    equal(wildlife.totals().all, wildlife.areas.reduce((n, one) => n + all(one), 0));
    g.light = 'day';
    ok(!acts().some((m) => MOMENTS[m].light), 'not in the golden hour or at night');
    g.light = 'night';
    ok(acts().includes('NIGHT') && !acts().includes('GOLDEN'), 'now it is');

    const taken = [];
    g.on('photo', ({ moment, isNew, first }) => taken.push([moment, isNew, first]));
    for (const moment of SETS.europe.moments.slice(0, 6)) wildlife.take(area, fox, moment);
    equal(acts(), ['NIGHT'], 'only what you do not have');
    wildlife.invite({ id: fox.id });
    wildlife.photograph();
    equal([taken, acts().length], [[['NIGHT', true, false]], 7], 'and then everything again, in this light');

    const data = saved(g), again = (wild) =>
      new Game({ sphere, world, econ: g.econ }).load({ ...data, wildlife: wild }).wildlife.totals();
    equal([again(data.wildlife).photos, again(data.wildlife).photographed], [7, 1], 'after loading');
    equal(again({ europe: { s: [fox.id, 'wolf'], p: [fox.id] } }).photos, 1, 'one each from before');
    const broken = { europe: { p: [fox.id, 'gone'], m: { [fox.id]: ['FLY', 'YAWN', 3], gone: ['YAWN'] } } };
    equal([again(broken).photos, again({ europe: { p: [fox.id], m: 'x' } }).photos], [1, 1], 'damaged');
  }],

  ['You find film rolls while you play, and each asks for five new photos', () => {
    const { g } = dailyGame(structuredClone(standardEconomy)), { levels, resources, rolls, wildlife } = g, news = [];
    const { every, most } = g.econ.rolls, home = wildlife.regionOf(g.tutorial.home), { weights } = g.econ.wildlife;
    for (const event of ['roll', 'rollopened', 'rollfull', 'developed']) g.on(event, () => news.push(event));
    const free = (n) => {
      for (let i = 0; i < n; i++) {
        const farm = farmInReach(g);
        g.state[farm] = STATE.READY;
        g.liberate([farm], 'gift');
      }
    };
    free(every);
    equal([rolls.bag, rolls.canOpen], [0, false], 'not before its level');
    levels.skipTo(levelOf('rolls'));
    free(every - 1);
    equal([rolls.bag, rolls.left], [0, 1]);
    free(1);
    equal([rolls.bag, rolls.canOpen, news.splice(0)], [1, true, ['roll']]);
    free(every * (most + 1));
    equal(rolls.bag, most, 'your bag has room for a few');

    wildlife.take(home, home.species[0], 'SLEEP');
    const themes = new Set();
    g.light = 'day';
    for (let i = 0; i < 40; i++) {
      ok(!MOMENTS[rolls.open().moment]?.light, 'the first one you can do right away');
      rolls.putBack();
    }
    rolls.developed = 1;
    for (let i = 0; i < 80; i++) {
      const { frames, moment, region } = rolls.open();
      ok(region === 'europe' && frames.length === FRAMES, 'from here');
      ok(frames.every((f) => wildlife.isNew(home, f.id, f.moment)), 'all new');
      equal(rolls.waitsFor, MOMENTS[moment]?.light ?? null, 'another light');
      ok(!moment || frames.every((f) => f.moment === moment), 'one theme');
      equal(new Set(frames.map(({ id }) => id)).size, FRAMES, 'different animals');
      const rare = frames.map(({ id }) => weights[home.species.find((s) => s.id === id).rarity]);
      equal(rare, [...rare].sort((a, b) => b - a), 'the rarest one last');
      themes.add(moment);
      rolls.putBack();
    }
    equal([themes.size, rolls.bag, rolls.current], [8, most, null], 'every theme comes up, and you can put one back');
    g.light = null;

    // Somebody on it comes by, and shows what you need.
    wildlife.photograph(false);
    const roll = rolls.open(), { frames } = roll, on = ({ id, moment }) => id === wildlife.subject?.species.id &&
      wildlife.subject.acts.includes(moment);
    ok(frames.some(on), 'at once');
    wildlife.photograph(false);
    free(g.econ.rolls.visit);
    ok(wildlife.subject, 'and again after a while');
    wildlife.photograph(false);
    g.emit('landed');
    ok(wildlife.subject, 'and when you land');
    for (const frame of frames) {
      wildlife.subject = null;
      wildlife.invite({ id: frame.id });
      ok(rolls.took(frame) || on(frame), frame.moment);
      for (let t = 0; t < 30; t += 0.5) wildlife.update(0.5); // nobody looks: it is taken anyway
    }
    equal([rolls.full, rolls.canOpen, news.filter((event) => event === 'rollfull').length], [true, false, 1]);
    equal(reopened(g).rolls.toSave(), rolls.toSave(), 'after loading');
    const before = { ...resources }, { reward } = rolls.develop();
    for (const [type, n] of Object.entries(reward)) equal(resources[type] - before[type], n, type);
    equal([rolls.current, rolls.developed, rolls.develop(), news.at(-1)], [null, 2, null, 'developed']);

    rolls.current = { region: 'europe', moment: 'NIGHT', frames: home.species.slice(0, FRAMES)
      .map(({ id }) => ({ id, moment: 'NIGHT' })) };
    const comes = ['day', 'golden', 'night'].map((light) => {
      wildlife.subject = null;
      g.update(0, { tile: g.tutorial.home, touching: [], light });
      return wildlife.subject?.acts.includes('NIGHT') ?? false;
    });
    equal([comes, rolls.waitsFor], [[false, false, true], null], 'when the night comes');

    const data = saved(g), load = (bad) => new Game({ sphere, world, econ: g.econ }).load({ ...data, rolls: bad });
    const nothing = { bag: 0, current: null, developed: 0, searched: 0 }, [one] = frames;
    const short = { region: 'europe', frames: [one] }, strange = Array(FRAMES).fill({ id: 'gone', moment: 'YAWN' });
    for (const bad of [undefined, 'x', [3], { bag: -1, current: 7 }, { current: short }, {
      current: { region: 'europe', frames: strange },
    }, { current: { region: 'nowhere', frames } }]) equal(load(bad).rolls.toSave(), nothing, JSON.stringify(bad));
  }],

  ['A film roll waits when you have nearly every photo around you', () => {
    const { g } = dailyGame(structuredClone(standardEconomy)), { levels, rolls, wildlife } = g;
    const fill = (area) => {
      for (const moment of wildlife.momentsIn(area)) for (const one of area.species) wildlife.take(area, one, moment);
    };
    levels.skipTo(levelOf('rolls'));
    rolls.find();
    equal([rolls.where, rolls.canOpen], ['here', true]);
    fill(wildlife.regionOf(g.tutorial.home));
    equal([rolls.where, rolls.canOpen, rolls.open(), rolls.bag], ['elsewhere', false, null, 1]);
    wildlife.areas.forEach(fill);
    equal(rolls.where, null, 'every photo there is');
  }],

  ['Requests and the taste of animals are complete', () => {
    const looks = Object.values(STYLES).flat();
    const animals = REGIONS.flatMap((r) => r.species.map((s) => ({ ...s, region: r.id })));
    for (const { id, likes } of [...animals, ...FILLER_SPECIES]) {
      ok(likes.length === 2 && likes.every((look) => looks.includes(look)), `${id} likes two looks`);
    }
    equal(looks.filter((look) => !animals.some((s) => s.likes.includes(look)) && !look.match(/TECH|FARM|FERMENT/)), []);
    equal(new Set(REQUESTS.map((r) => r.who)).size, REQUESTS.length, 'everybody asks once');
    equal(FARMERS.filter((f) => !REQUESTS.some((r) => r.who === f.id)).map((f) => f.id), [], 'every farmer');
    const asking = new Set();
    for (const { who, build, free, ask, thanks } of REQUESTS) {
      const animal = animals.find((s) => s.id === who);
      ok(ask.length <= 125 && (!thanks || thanks.length <= 90), `${who} keeps it short`);
      ok(build ? build in BUILDINGS && !free : free > 0, `${who} asks for one thing`);
      ok(animal ? animal.likes.includes(build) && !thanks : thanks && FARMERS.some((f) => f.id === who), who);
      if (animal) asking.add(animal.region);
    }
    equal(asking.size, REGIONS.filter((r) => r.land).length, 'an animal in every region');

    // Whoever likes it comes to look.
    const g = newGame();
    const area = g.wildlife.regions.get('europe');
    area.species.forEach((s) => area.spotted.add(s.id));
    g.econ.wildlife.photoChance.FOREST = 1;
    g.econ.build.inside.FOREST.growth = 0;
    g.resources.SIGNUPS = 1e6;
    const visitor = (look) => {
      const site = freeSite(g);
      ok(g.build(site, 'FOREST', 'SIGNUPS', look), look);
      return g.wildlife.subject.species.id;
    };
    const guests = (look, n) => [...new Set(Array.from({ length: n }, () => visitor(look)))].sort();
    equal(guests('AUTUMN', 40), ['boar', 'hedgehog', 'wolf'], 'all three that like autumn');
    g.wildlife.photograph();
    area.spotted.delete('hedgehog');
    equal(guests('AUTUMN', 40), ['boar', 'wolf'], 'only if you spotted them');
    for (const id of ['boar', 'wolf']) area.spotted.delete(id);
    ok(area.spotted.has(visitor('AUTUMN')), 'or else somebody you know');
  }],

  ['Economy changes can be exported, imported and rejected', () => {
    const e = econ();
    equal(getChanges(e), {}, 'no changes at first');
    const ignored = applyChanges(
      {
        'farm.hits': 4, 'build.inside.FOREST.cost': 10, 'liberation.allowDebt': false, 'farm.nope': 1, farm: 3,
        'farm.hitInterval': 'x',
      },
      e,
    );
    equal(getChanges(e), { 'farm.hits': 4, 'liberation.allowDebt': false, 'build.inside.FOREST.cost': 10 });
    equal(ignored.sort(), ['farm', 'farm.hitInterval', 'farm.nope']);
    const g = newGame({ e });
    const t = farmInReach(g);
    equal(g.hitsLeft(t), 4, 'the running game uses the new value');
    g.econ.farm.hits = 9;
    equal(g.hitsLeft(t), 9, 'and follows later changes');
  }],

  ['OUR_CHANGES in economy.js only holds numbers that exist', () => {
    const e = econ();
    equal(applyChanges(OUR_CHANGES, e), [], 'unknown entries');
    equal(differences(getChanges(e)), 0, 'they are the standard numbers');
    equal(differences({ ...STANDARD, 'farm.hits': -1, 'pity.perTick': -1 }), 2, 'two of your own');
  }],

  ['The forecast bot makes steady progress', () => {
    const r = forecast({ sphere, world, econ: econ(), minutes: 20 });
    ok(r.freed > 30, `only ${r.freed} tiles after 20 minutes`);
    ok(Object.values(r.game.resources).every(Number.isFinite), 'resources must stay numbers');
    ok(r.milestones['First Advisor'] < 600, 'an Advisor should be possible within ten minutes');
    const slow = econ();
    slow.farm.hitInterval = 2;
    ok(forecast({ sphere, world, econ: slow, minutes: 20 }).freed < 0.8 * r.freed, 'slow farms mean slow progress');
  }],

  ['A building in another style is the same building', () => {
    const g = newGame(), count = STYLES.FOREST.length + 1;
    const spots = sphere.within(g.tutorial.home, 9).filter((t) => g.isOpen(t)).slice(0, count);
    g.resources.SIGNUPS = 1e5;
    for (const t of spots) {
      g.reach[t] = 1;
      g.state[t] = STATE.FREED;
    }
    const styles = spots.map((t) => {
      const style = g.nextStyle('FOREST');
      ok(g.build(t, 'FOREST', 'SIGNUPS', style), `built as ${style}`);
      return style;
    });
    equal(styles, [...STYLES.FOREST, 'FOREST'], 'a new one every time');
    equal(spots.map((t) => g.typeAt(t)), Array(count).fill('FOREST'), 'one type');
    equal(g.bought['FOREST:SIGNUPS'], count, 'one price');
    equal(g.nextStyle('PARTNER'), 'PARTNER', 'some have only one');

    const save = saved(g);
    const load = (data) => new Game({ sphere, world, econ: econ() }).load(data);
    equal(spots.map((t) => load(save).styleAt(t)), styles, 'saved');
    const { styles: _, ...older } = save;
    equal(spots.map((t) => load(older).styleAt(t)), Array(count).fill('FOREST'), 'a save from before the styles');
    equal(load({ ...save, styles: [[spots[0], 'RICE'], [spots[1], 'x']] }).styles.size, 0, 'only styles of this type');
  }],

  ['Every building and fact is complete', () => {
    for (const type of Object.keys(UNITY_ECONOMY.build.inside)) {
      ok(BUILDINGS[type] && BUILD_ORDER.includes(type), `${type} is missing in content.js`);
    }
    for (const [type, styles] of Object.entries(STYLES)) {
      equal(styles[0], type, 'the building itself is the first style');
      ok(styles.every((style) => BUILDINGS[style]?.about), `a style of ${type} has no text`);
    }
    for (const f of FACTS) {
      ok(f.source in SOURCES && f.topic in TOPICS, `fact ${f.id} has no source or no subject`);
    }
    const ids = REGIONS.flatMap((r) => r.species.map((s) => s.id));
    equal(ids.length, new Set(ids).size, 'species ids must be unique');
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

  ['Walking speeds, vehicles and paddling', () => {
    const g = newGame();
    const m = UNITY_ECONOMY.movement;
    const speed = (w, input, seconds = 3) => {
      walk(g, w, 1, input);
      const before = w.walked;
      walk(g, w, seconds, input);
      return (w.walked - before) / seconds;
    };
    const plain = g.nearest(g.tutorial.home, (t) => sphere.within(t, 7).every((n) => g.isLand(n) && !g.solidAt(n)), 90);
    const w = new Walker(g, plain);
    near(speed(w, { x: 0, y: 1, slow: true }), m.walk, 0.05, 'walk');
    w.place(plain);
    near(speed(w, { x: 0, y: 1 }), m.sprint, 0.05, 'normal pace');
    w.place(plain);
    near(speed(w, { x: 0, y: 1, boost: true }, 1), m.farSprint, 0.1, 'sprint');
    g.vehicles.add('bus');
    w.place(plain);
    near(speed(w, { x: 0, y: 1, boost: true }, 0.5), m.farSprint * m.bus, 0.2, 'bus');
    w.flying = true;
    near(speed(w, { x: 0, y: 1 }), m.farSprint * m.plane, 0.1, 'plane');
    w.flying = false;
    const ocean = sphere.tileAtLatLon(30, -40);
    w.place(ocean);
    near(speed(w, { x: 1, y: 0 }), m.walk, 0.05, 'raft');
    g.vehicles.add('boat');
    near(speed(w, { x: 1, y: 0 }), m.sprint * m.boat, 0.1, 'boat');
  }],

  ['You walk around solid buildings and never get stuck', () => {
    const g = newGame();
    const c = sphere.centers;
    let tried = 0;
    for (const hub of [...g.state.keys()].filter((t) => g.isHub(t)).slice(0, 80)) {
      const free = (t) => t === hub || !g.solidAt(t);
      const sides = sphere.neighboursOf(hub);
      if (!sides.every(free)) continue; // two solid tiles in a row may really block the way
      if (tried++ % 2) g.state[hub] = STATE.FREED; // the halls stay
      const w = new Walker(g, sides[0]);
      const from = w.up;
      const beyond = [0, 1, 2].map((k) => 2 * c[hub * 3 + k] - from[k]);
      let closest = Infinity, left = Infinity;
      for (let i = 0; i < 360 && left > 1; i++) {
        const to = beyond.map((v, k) => (v - w.up[k]) * sphere.radius);
        left = Math.hypot(...to);
        const d = (a) => a[0] * to[0] + a[1] * to[1] + a[2] * to[2];
        w.update(1 / 60, { x: d(w.right), y: d(w.forward) });
        closest = Math.min(closest, gap(w, hub));
      }
      ok(closest > SOLID.hub - 0.35, `walked into hub ${hub}: ${closest.toFixed(2)}`);
      ok(left <= 1, `stuck at hub ${hub}, ${left.toFixed(1)} to go`);
    }
    ok(tried > 20, `only ${tried} hubs tried`);
  }],

  ['Auto-walk wins farms on its own and stops without insight', () => {
    const g = newGame();
    const partner = [...g.partners.values()][0];
    for (let i = 0; i < 3; i++) g.grow(partner);
    g.resources.PITY = 60;
    const w = new Walker(g, partner.tile); // starts inside a solid building
    ok(w.startAuto(), 'auto-walk starts');
    walk(g, w, 0.2);
    equal(g.resources.PITY, 59, 'the first second is paid up front');
    let ready = 0;
    g.on('ready', () => ready++);
    walk(g, w, 45);
    ok(ready >= 5, `won ${ready} farms in 45 seconds`);
    walk(g, w, 200);
    equal(w.auto, false, 'still walking');
    ok(g.resources.PITY >= 0 && g.resources.PITY < 60, `pity ${g.resources.PITY}`);
  }],

  ['North stays at the top of the screen, except when you turn the camera yourself', () => {
    const g = newGame();
    const w = new Walker(g, sphere.tileAtLatLon(62, 40));
    const north = () => [-w.up[0] * w.up[1], 1 - w.up[1] ** 2, -w.up[2] * w.up[1]];
    const off = () => {
      const way = north(), along = (v) => v[0] * way[0] + v[1] * way[1] + v[2] * way[2];
      return Math.abs(Math.atan2(along(w.right), along(w.forward)));
    };
    walk(g, w, 25, { x: 1, y: 0, boost: true });
    ok(off() < 0.03, `${off()} after a walk to the east`);
    w.face(sphere.centerOf(sphere.neighboursOf(w.tile)[2]));
    ok(off() < 0.03, 'you meet somebody');
    w.turn(2);
    walk(g, w, 0.5, { x: 0, y: 0, turning: true });
    near(off(), 2, 0.03, 'you hold the camera');
    walk(g, w, 3);
    near(off(), 0, 0.001, 'you let go');

    let turned = 0;
    w.place(sphere.tileAtLatLon(87, 10));
    for (let i = 0; i < 1500; i++) {
      const before = w.forward;
      walk(g, w, 1 / 60, { x: 0, y: 1 });
      turned += Math.acos(Math.min(1, before[0] * w.forward[0] + before[1] * w.forward[1] + before[2] * w.forward[2]));
    }
    ok(turned < 9, `turned ${turned} around the pole`);

    w.northUp = false;
    w.place(sphere.tileAtLatLon(48, 16));
    w.turn(1);
    walk(g, w, 3);
    near(off(), 1, 0.001, 'a camera that is free');
    w.face(sphere.centerOf(sphere.neighboursOf(w.tile)[1]));
    near(w.facing, 0.5, 0.001, 'and looks over your shoulder at who you meet');
  }],

  ['You land next to somebody, on free land', () => {
    const g = newGame();
    const w = new Walker(g, g.tutorial.home);
    let beside = 0;
    for (const { tile } of g.talks.farmers) {
      const at = sphere.centerOf(tile);
      if (!w.meet(tile, at)) continue; // an island: js/ui/trip.js finds another place
      beside++;
      ok(g.isLand(w.tile) && !g.solidAt(w.tile), `${tile}: no room`);
      near(gap(w, tile), 2.35, 0.1, `${tile}: distance`);
    }
    ok(beside > g.talks.farmers.length / 2, `${beside} of ${g.talks.farmers.length}`);
  }],

  ['A walker returns to the exact spot', () => {
    const g = newGame();
    const w = new Walker(g, g.tutorial.home);
    walk(g, w, 2.3, { x: 0.6, y: 0.8 });
    const other = new Walker(g, 0);
    other.load(saved(w));
    equal(other.tile, w.tile, 'tile');
    near(Math.hypot(...other.up.map((v, i) => v - w.up[i])) * sphere.radius, 0, 0.01, 'distance');
    near(Math.hypot(...other.forward.map((v, i) => v - w.forward[i])), 0, 0.001, 'direction');
    other.load({ up: [null], forward: 3 });
    equal(other.tile, w.tile, 'broken data is ignored');
    other.load({ up: [0, 0, 1], north: [0, 1, 0] });
    equal(other.forward, [0, 1, 0], 'a save from before');
  }],

  ['The Economy Lab shows every number, and every preset is valid', () => {
    const leaves = [];
    const collect = (o, path = '') => {
      for (const [k, v] of Object.entries(o)) {
        const p = path ? `${path}.${k}` : k;
        if (v && typeof v === 'object') collect(v, p);
        else if (typeof v !== 'string' && k !== 'daily') leaves.push(p);
      }
    };
    collect(UNITY_ECONOMY);
    const items = TUNABLES.flatMap((g) => g.items);
    equal(leaves.filter((p) => !items.some((i) => i[0] === p)), [], 'numbers without a slider');
    equal(items.map((i) => i[0]).filter((p) => !leaves.includes(p)), [], 'sliders without a number');
    equal(new Set(items.map((i) => i[0])).size, items.length, 'unique sliders');
    for (const [path, , min, max] of items) {
      const v = Number(getPath(UNITY_ECONOMY, path));
      ok(v >= min && v <= max, `${path} = ${v} does not fit its slider`);
    }
    for (const p of PRESETS) {
      const target = econ();
      equal(applyChanges(p.changes, target), [], `${p.name}: unknown entries`);
      equal(Object.keys(getChanges(target)).sort(), Object.keys(p.changes).sort(), `${p.name}: entries equal to Unity`);
    }
  }],

  ['Icons in texts exist', () => {
    const texts = JSON.stringify([BUILDINGS, LESSONS, LAWS, HINTS, TUTORIAL]);
    const names = texts.match(/:[A-Za-z]+:/g).map((name) => name.slice(1, -1));
    ok(names.length > 10);
    equal(names.filter((name) => !(name in ICONS)), []);
  }],
  ['Texts show the current numbers', () => {
    const e = econ();
    e.income.interval = 45;
    ok(fill(TUTORIAL.grow.done, e).includes('every 45 seconds'), 'tutorial text');
    const texts = [HINTS, TUTORIAL, LESSONS].flatMap((group) => Object.values(group).flatMap((t) => Object.values(t)));
    for (const t of texts) equal(fill(t, e).match(/\{(?!n\})[^}]*\}/g), null, t);
  }],

  ['Hints and tutorial steps are short on screen and explained in the help menu', () => {
    for (const [id, { title, text }] of Object.entries(HINTS)) {
      ok(title.length <= 26 && text, `hint ${id} fits on one line of a phone and has a text`);
    }
    for (const [id, step] of Object.entries(TUTORIAL)) {
      ok(step.title && step.text, `step ${id} is in the help menu`);
      for (const part of ['go', 'act', 'need', 'done']) {
        ok(fill(step[part] ?? '').replace(/<.*?>/g, '').length <= 36, `${id}.${part} is one line`);
      }
    }
  }],

  ['Links carry an economy and a planet', () => {
    const setup = { changes: { 'farm.hits': 3, 'liberation.allowDebt': false }, seed: -12345, divisions: 75 };
    const url = makeLink(setup, 'https://example.org/game/?a=1#old');
    ok(url.startsWith('https://example.org/game/?a=1#play='), url);
    equal(readLink(url), setup, 'link');
    equal(readChanges(url), setup.changes, 'changes from a link');
    equal(readChanges('{"farm.hits": 4}'), { 'farm.hits': 4 }, 'changes from JSON');
    for (const bad of ['', 'hello', '[1]', '#play=%%', '#play=aGVsbG8']) equal(readChanges(bad), null, `"${bad}"`);
    equal(readLink(makeLink({ changes: [1], seed: 1.5, divisions: 9999 }, 'x')), { changes: {} }, 'nonsense values');
  }],

  ['Damaged saves do not break the game', () => {
    const save = newGame().toSave();
    const g = new Game({ sphere, world, econ: econ() });
    g.load({
      ...save,
      buildings: [[1e9, 'FOREST'], [save.partners[0].tile + 1, 'CASTLE'], ['x', 'FOREST']],
      partners: [...save.partners, { tile: 5 }, { tile: save.partners[0].tile, reach: 2, resource: 'GOLD' }],
      missions: null,
      wildlife: { atlantis: { s: ['x'] } },
    });
    stand(g, save.partners[0].tile, () => false, 5);
    equal(g.partners.size, 1, 'partners');
    equal([...g.buildings.values()], ['PARTNER'], 'buildings');
  }],

  ['Automatic graphics: a step that does not help is undone', () => {
    const log = [];
    const pace = new Pace(
      ['pixels', 'shadows'].map((name) => ({ apply: () => log.push(name), undo: () => log.push(`undo ${name}`) })),
    );
    const measure = (ms, times = 1) => {
      for (let i = 0; i < 120 * times; i++) pace.add(ms);
    };
    measure(12, 5);
    equal(log, [], 'fast');
    measure(40);
    measure(20, 3);
    equal(log, ['pixels'], 'the first step helped');
    measure(33);
    measure(33);
    equal(log, ['pixels', 'shadows', 'undo shadows'], 'the second step did not');
    measure(33, 20);
    equal(log.length, 3, 'then it rests');
    measure(33);
    equal(log.at(-1), 'shadows', 'and tries again later');
  }],

  ['Without debt the forecast bot earns its insight first', () => {
    const e = econ();
    e.liberation.allowDebt = false;
    const { samples, freed } = forecast({ sphere, world, econ: e, minutes: 12 });
    ok(samples.every((p) => p.PITY >= 0), 'insight went below zero');
    ok(freed > 40, `freed ${freed}`);
  }],
];

/** @returns {{name:string, error:string|null, ms:number}[]} */
export function runAll() {
  return tests.map(([name, fn]) => {
    const t0 = performance.now();
    let error = null;
    try {
      fn();
    } catch (e) {
      error = e.message + (e.name === 'Error' ? '' : `\n${e.stack}`);
    }
    return { name, error, ms: performance.now() - t0 };
  });
}
