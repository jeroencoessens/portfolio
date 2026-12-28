/**
 * Checks that the web version follows the numbers of the shipped Unity project.
 * Runs in Node (tools/node.sh tests/run.mjs) and in the browser (tests/index.html).
 */
import { NetRandom, mulberry32, seedFromText } from '../js/sim/rng.js';
import { Hexasphere } from '../js/sim/hexasphere.js';
import { generateWorld, KIND } from '../js/sim/worldgen.js';
import { STATE } from '../js/sim/states.js';
import { Game } from '../js/sim/game.js';
import { Bot, forecast } from '../js/sim/bot.js';
import { packSave, parseSave, SaveStore, knownSources } from '../js/sim/save.js';
import { Walker } from '../js/sim/walker.js';
import { OUR_CHANGES, STANDARD, UNITY_ECONOMY, applyChanges, differences, fill, getChanges, getPath } from '../js/config/economy.js';
import { BUILDINGS, BUILD_ORDER, HINTS, REGIONS, SOLID, TUTORIAL } from '../js/config/content.js';
import { PRESETS, TUNABLES } from '../js/config/tunables.js';
import { Pace } from '../js/view/pace.js';
import { makeLink, readChanges, readLink } from '../js/ui/share.js';
import { FACTS, TOTAL_FARM_CO2E } from '../js/config/facts.js';

function equal(actual, expected, what = 'value') {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${what}: expected ${b}, got ${a}`);
}
function near(actual, expected, tolerance, what) {
  if (Math.abs(actual - expected) > tolerance) throw new Error(`${what}: expected ${expected} ±${tolerance}, got ${actual}`);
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
    const t = g.sphere.within(p.tile, 12).find((m) => g.state[m] === STATE.FARMED && (g.world.kind[m] === KIND.HUB) === hub && !g.hits.has(m));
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

/** Let a walker and its game run together, as js/main.js does. */
function walk(g, w, seconds, input = { x: 0, y: 0 }) {
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
    w.update(1 / 60, input);
    g.update(1 / 60, { tile: w.tile, touching: w.touching(), autoWalking: w.auto && w.moving });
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
    near(TOTAL_FARM_CO2E / 1e9, 7.207, 0.001, 'derived emissions (billion tonnes)');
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
    const plain = g.nearest(g.tutorial.home, (t) => g.state[t] === STATE.FARMED && !g.isHub(t) && sphere.neighboursOf(t).every((n) => g.isLand(n) && !g.isHub(n) && !g.partners.has(n)), 60);
    near(range(plain, () => g.touched((t) => t === plain).length), 2.85, 0.1, 'farm');
    const p = g.foundPartner(g.nearest(plain, (t) => g.isOpen(t) && sphere.neighboursOf(t).every((n) => g.isLand(n) && !g.isHub(n)), 60), 'SIGNUPS', false);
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

  ['Outside your reach a farm only gives pity, and hubs need an Advisor', () => {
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

  ['Partner levels cost 25, 25, 50, 100 ... up to 6400', () => {
    const g = newGame();
    equal(Array.from({ length: 12 }, (_, i) => g.levelCost(i + 1)), [25, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, 6400, 6400]);
    equal([g.handover(5000, 6400), g.handover(300, 6400), g.handover(300, 200), g.handover(100, 100), g.handover(5, 50)], [1000, 250, 100, 10, 1], 'handover sizes');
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

  ['Missions reward votes and pity, and turn the Partner into an Advisor', () => {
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
    equal(price(g.buildOptions(outside)), { 'PARTNER:PITY': 30, 'PARTNER:SIGNUPS': 500, 'PARTNER:VOTES': 250, 'PARTNER:CREDITS': 1 });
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
    g.econ.build.onlyFreed = false;
    ok(g.build(wild, 'FOREST', 'SIGNUPS'), 'unless you switch that off');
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

  ['Liberating pays votes, costs pity, or rewards real-world action', () => {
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
    equal(g.liberate([ready(false)]), 0, 'without debt you need the pity');
  }],

  ['Shop trades', () => {
    const g = newGame();
    Object.assign(g.resources, { SIGNUPS: 400, VOTES: 0, CREDITS: 25, PITY: 0 });
    ok(g.trade('SAMPLE', 'monday') && !g.trade('SAMPLE', 'monday') && g.trade('SAMPLE', 'tuesday'), 'the sample is free once a day');
    ok(g.trade('CONVERT') && g.trade('BOX') && g.trade('CRATE') && !g.trade('BOX'), 'trades');
    equal(g.resources, { SIGNUPS: 800 - 400 + 4000 + 20000, VOTES: 100 + 1000 + 5000, CREDITS: 0, PITY: 0 });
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
      equal([g.freed, g.partners.size, g.powers.SIGNUPS, [...g.buildings.values()].includes('FOREST')], [1, 1, 1, true]);
      ok(Object.values(g.resources).every((v) => v >= 0), 'no debts after the tutorial');
    }
  }],

  ['Guardians hand over a vehicle once their area is free', () => {
    const g = newGame();
    equal(g.guardians.list.map((x) => x.reward), ['boat', 'bus', 'plane']);
    const guard = g.guardians.list[0];
    ok(guard.left > 5, 'a guardian should have farms to watch');
    ok(!g.guardians.claim(guard), 'no vehicle before the area is free');
    for (const t of g.guardians.farmsLeft(guard)) {
      g.state[t] = STATE.READY;
      g.liberate([t], 'action');
    }
    ok(g.guardians.readyAt(guard.tile) === guard && g.guardians.claim(guard), 'claim');
    ok(g.vehicles.has('boat') && !g.guardians.claim(guard), 'only once');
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
    for (const r of REGIONS.filter((x) => x.land)) ok(g.wildlife.regions.get(r.id).species.length >= 6, `${r.name} has too few species`);
  }],

  ['Saving and loading brings back the same game', () => {
    const a = newGame();
    const bot = new Bot(a, 600);
    bot.play();
    const text = packSave(a);
    const save = parseSave(text);
    ok(save, 'the save must be readable');
    const b = new Game({ sphere, world: generateWorld(sphere, save.data.seed, save.data.thresholds), econ: econ() }).load(save.data);
    const { ...x } = a.toSave(), { ...y } = b.toSave();
    equal(y, x, 'state after loading');
    ok(a.reach.every((v, i) => v === b.reach[i]) && a.advisorReach.every((v, i) => v === b.advisorReach[i]), 'reach after loading');
    equal(b.incomeRates(), a.incomeRates(), 'income after loading');
    for (const bad of ['', '{}', 'null', '{"app":"field-of-tiles","version":99,"data":{}}', text.slice(0, 200)]) ok(!parseSave(bad), 'broken saves are refused');
    const memory = new Map();
    const store = new SaveStore({ getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) });
    ok(store.read(1) === null && store.write(1, a) && store.read(1).data.freed === a.freed, 'slots');
    ok(!store.importText(2, 'nonsense') && store.importText(2, store.exportText(1)), 'import');
    ok(text.length < 40000, `a save after ten minutes is ${text.length} bytes`);
  }],

  ['Economy changes can be exported, imported and rejected', () => {
    const e = econ();
    equal(getChanges(e), {}, 'no changes at first');
    const ignored = applyChanges({ 'farm.hits': 4, 'build.inside.FOREST.cost': 10, 'liberation.allowDebt': false, 'farm.nope': 1, farm: 3, 'farm.hitInterval': 'x' }, e);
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
    const easy = econ();
    easy.farm.hitInterval = 0.25;
    ok(forecast({ sphere, world, econ: easy, minutes: 20 }).freed > r.freed, 'faster farms must mean faster progress');
  }],

  ['Every building and fact is complete', () => {
    for (const type of Object.keys(UNITY_ECONOMY.build.inside)) ok(BUILDINGS[type] && BUILD_ORDER.includes(type), `${type} is missing in content.js`);
    for (const f of FACTS) ok(knownSources.includes(f.source), `fact ${f.id} has no source`);
    const ids = REGIONS.flatMap((r) => r.species.map((s) => s.id));
    equal(ids.length, new Set(ids).size, 'species ids must be unique');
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
    const plain = g.nearest(g.tutorial.home, (t) => sphere.within(t, 6).every((n) => g.isLand(n) && !SOLID[g.isHub(n) ? 'hub' : g.typeAt(n)]), 90);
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
      const free = (t) => !SOLID[g.isHub(t) ? 'hub' : g.typeAt(t)];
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

  ['Auto-walk wins farms on its own and stops without pity', () => {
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

  ['A walker returns to the exact spot', () => {
    const g = newGame();
    const w = new Walker(g, g.tutorial.home);
    walk(g, w, 2.3, { x: 0.6, y: 0.8 });
    const other = new Walker(g, 0);
    other.load(JSON.parse(JSON.stringify(w.toSave())));
    equal(other.tile, w.tile, 'tile');
    near(Math.hypot(...other.up.map((v, i) => v - w.up[i])) * sphere.radius, 0, 0.01, 'distance');
    other.load({ up: [null], north: 3 });
    equal(other.tile, w.tile, 'broken data is ignored');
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

  ['Texts show the current numbers', () => {
    const e = econ();
    e.income.interval = 45;
    ok(fill(TUTORIAL.grow.done, e).includes('every 45 seconds'), 'tutorial text');
    const texts = [HINTS, TUTORIAL].flatMap((group) => Object.values(group).flatMap((t) => Object.values(t)));
    for (const t of texts) equal(fill(t, e).match(/\{(?!n\})[^}]*\}/g), null, t);
  }],

  ['Hints and tutorial steps are short on screen and explained in the help menu', () => {
    for (const [id, { title, text }] of Object.entries(HINTS)) ok(title.length <= 26 && text, `hint ${id} fits on one line of a phone and has a text`);
    for (const [id, step] of Object.entries(TUTORIAL)) {
      ok(step.title && step.text, `step ${id} is in the help menu`);
      for (const part of ['go', 'act', 'need', 'done']) ok(fill(step[part] ?? '').replace(/<.*?>/g, '').length <= 36, `${id}.${part} is one line`);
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
      ...save, buildings: [[1e9, 'FOREST'], [save.partners[0].tile + 1, 'CASTLE'], ['x', 'FOREST']],
      partners: [...save.partners, { tile: 5 }, { tile: save.partners[0].tile, reach: 2, resource: 'GOLD' }], missions: null, wildlife: { atlantis: { s: ['x'] } },
    });
    stand(g, save.partners[0].tile, () => false, 5);
    equal(g.partners.size, 1, 'partners');
    equal([...g.buildings.values()], ['PARTNER'], 'buildings');
  }],

  ['Automatic graphics: a step that does not help is undone', () => {
    const log = [];
    const pace = new Pace(['pixels', 'shadows'].map((name) => ({ apply: () => log.push(name), undo: () => log.push(`undo ${name}`) })));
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

  ['Without debt the forecast bot earns its pity first', () => {
    const e = econ();
    e.liberation.allowDebt = false;
    const { samples, freed } = forecast({ sphere, world, econ: e, minutes: 12 });
    ok(samples.every((p) => p.PITY >= 0), 'pity went below zero');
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
