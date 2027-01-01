/** Winning over a farm, and freeing the land. */
import { ACTIONS } from '../../js/config/activism.js';
import { STATE } from '../../js/sim/planet/states.js';
import { Walker } from '../../js/sim/player/walker.js';
import { ICONS } from '../../js/ui/kit/icons.js';
import {
  equal, near, ok, sphere, WATER, econ, standard, newGame, dailyGame, saved, opened, reopened, stand, farmInReach,
  freeSite, gap,
} from '../kit.js';

export const tests = [
  ['Winning over a farm: hits, signups and time', () => {
    // [signup power, signups for the whole tile, steps]
    for (const [power, total, steps] of [[0, 11, 7], [1, 16, 6], [2, 19, 5], [5, 34, 5]]) {
      const g = newGame();
      const t = farmInReach(g);
      g.partners.powers.SIGNUPS = power;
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
      g.partners.powers.SIGNUPS = power;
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
        g.touch.tiles = w.touching();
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
    near(range(plain, () => g.touch.find((t) => t === plain).length), 2.85, 0.1, 'farm');
    const roomy = (t) => g.isOpen(t) && sphere.neighboursOf(t).every((n) => g.isLand(n) && !g.isHub(n));
    const p = g.partners.found(g.nearest(plain, roomy, 60));
    near(range(p.tile, () => g.partners.near() === p), 3.33, 0.1, 'partner');

    g = newGame();
    const [a, b] = sphere.neighboursOf(plain);
    for (const t of [plain, a, b]) {
      g.state[t] = STATE.FARMED;
      g.farms.hits.delete(t);
      g.reach[t] = 1;
    }
    const at = [0, 1, 2].map((i) => sphere.vertices[plain * 18 + i]); // where these three meet
    const touching = sphere.around(...at, plain);
    const before = g.resources.SIGNUPS;
    g.partners.powers.SIGNUPS = 0;
    for (let i = 0; i < 66; i++) g.update(0.05, { tile: plain, touching });
    equal(g.farms.readyNear().sort(), [plain, a, b].sort(), 'three farms in the time of one');
    equal(g.resources.SIGNUPS - before, 3 * 11, 'signups for all three');
    equal(g.farms.liberate(g.farms.readyNear()), 3, 'and one button frees them');
  }],

  ['The clock of a tile stops while you are away', () => {
    const g = newGame();
    const farm = farmInReach(g);
    const steps = (tile, seconds) => {
      for (let i = 0; i < seconds * 20; i++) g.update(0.05, { tile });
    };
    const { hits } = g.econ.farm;
    steps(farm, 0.2);
    equal(g.farms.hitsLeft(farm), hits, 'too short for a first step');
    steps(WATER, 3);
    steps(farm, 0.1);
    ok(g.farms.hitsLeft(farm) < hits, 'it goes on where it was');
    const forest = freeSite(g);
    g.resources.SIGNUPS = 50;
    ok(g.buildings.build(forest, 'FOREST', 'SIGNUPS'), 'build');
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
    ok(!g.farms.canChange(hub), 'a hub must stay locked without an Advisor');
    g.advisorReach[hub] = 1;
    ok(g.farms.canChange(hub), 'an Advisor must unlock the hub');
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
    for (let i = 0; i < 9; i++) g.farms.work(far);
    equal(g.resources.PITY, PITY, 'tapping a farm that does not listen');
  }],

  ['Liberating pays votes and costs insight, and what you did in real life pays for every tile', () => {
    const g = newGame();
    const ready = (hub) => {
      const t = farmInReach(g, hub);
      g.state[t] = STATE.READY;
      return t;
    };
    Object.assign(g.resources, { PITY: 20, VOTES: 0, CREDITS: 0 });
    g.partners.powers.VOTES = 2;
    const count = () => g.rescued.chicken + g.rescued.pig + g.rescued.cow;
    const animals = count();
    equal(g.farms.liberate([ready(false)]), 1);
    equal([g.resources.PITY, g.resources.VOTES, count() - animals], [15, 3, 2], 'normal farm');
    g.farms.liberate([ready(true)]);
    equal([g.resources.PITY, g.resources.VOTES, count() - animals], [10, 10, 8], 'hub');
    g.update(0, { tile: ready(false) });
    equal(g.activism.act(['talk', 'meal']), 1, 'activism');
    equal([g.resources.PITY, g.resources.VOTES, g.resources.CREDITS], [10, 63, 1], 'as in Unity');
    equal([g.activism.act(['talk']), g.resources.VOTES], [0, 63], 'nothing to free, nothing earned');
    equal(g.freed, 3, 'freed');
    equal(g.farms.liberate([g.tutorial.home]), 0, 'nothing to liberate on a partner');
    g.resources.PITY = 0;
    g.econ.liberation.allowDebt = false;
    equal(g.farms.liberate([ready(false)]), 0, 'without debt you need the insight');
  }],

  ['Without debt you free what your insight pays for, and an older planet starts without its debt', () => {
    const g = newGame();
    const { reach } = [...g.partners.values()][0];
    const farms = sphere.within(g.tutorial.home, reach).filter((t) => g.farms.canChange(t)).slice(0, 3);
    equal(farms.length, 3, 'farms');
    for (const t of farms) g.state[t] = STATE.READY;
    g.touch.tiles = farms.map((tile) => ({ tile, distance: 1 }));
    g.resources.PITY = 12;
    equal(g.farms.payable().length, 3, 'with debt you can free everything');
    g.econ.liberation.allowDebt = false;
    equal(g.farms.payable().length, 2, 'two of three');
    equal([g.farms.liberate(g.farms.payable()), g.resources.PITY], [2, 2], 'freed, and what is left');
    let short = 0;
    g.on('short', () => short++);
    equal(
      [g.farms.payable().length, g.farms.liberate(g.farms.payable()), g.resources.PITY, short],
      [1, 0, 2, 1],
      'not enough for the last one',
    );
    const data = { ...g.toSave(), resources: { ...g.resources, PITY: -40 } };
    const open = (allowDebt) => {
      const e = econ();
      e.liberation.allowDebt = allowDebt;
      return opened(data, { e }).resources.PITY;
    };
    equal([open(true), open(false)], [-40, 0], 'after loading');
  }],

  ['What you did in real life frees land, brings something, and counts once a day', () => {
    const { g, later } = dailyGame(standard());
    const { activism, resources } = g, quick = ACTIONS.filter((a) => !a.long), long = ACTIONS.filter((a) => a.long);
    ok(quick.length >= 5 && long.length >= 3, 'something for everybody');
    ok(ACTIONS.every((a) => a.icon in ICONS && a.how), 'with a sign and an example');
    equal(g.levels.level, 1, 'from the start');
    const gain = (ids) => {
      const before = { ...resources }, { freed } = g;
      const tiles = activism.act(ids);
      equal(g.freed - freed, tiles);
      return [tiles, ...['PITY', 'CREDITS'].map((type) => resources[type] - before[type])];
    };
    const farm = farmInReach(g);
    g.state[farm] = STATE.READY;
    g.update(0, { tile: farm });
    resources.PITY = 0;
    equal(activism.reward([quick[0].id]), { CREDITS: 1, VOTES: 50, PITY: 25 }, 'what it brings');
    equal(gain([quick[0].id]), [1, 25, 1], 'the purple tile here, without insight');
    equal(g.state[farm], STATE.FREED);
    equal(gain([quick[0].id]), [0, 0, 0], 'the same one only once');
    equal(gain([quick[1].id, long[0].id]), [4, 100, 0], 'otherwise the closest farms, and more for what takes longer');
    equal([activism.count, activism.tiles], [3, 5], 'so far');
    const again = reopened(g).activism;
    equal([again.can(quick[0].id), again.can(quick[2].id)], [false, true], 'after loading');
    equal([again.count, again.tiles], [3, 5]);
    later(24);
    ok(activism.can(quick[0].id), 'and again tomorrow');
    equal(activism.reward([quick[0].id]).CREDITS, 1, 'with a credit for the first one of the day');
    const [p] = g.partners.values();
    while (p.reach < 9) g.partners.grow(p);
    equal(activism.reward([quick[0].id]).VOTES, 200, 'it grows with your Partners');
    const old = { ...saved(g), activism: undefined, days: { meals: 4 } };
    equal(newGame().load(old).activism.count, 4, 'an older planet');
  }],
];
