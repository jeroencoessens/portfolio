/** Partners, and the missions they give you. */
import { STATE } from '../../js/sim/planet/states.js';
import { KIND } from '../../js/sim/planet/worldgen.js';
import { equal, near, ok, sphere, world, WATER, econ, newGame, stand, farmInReach, freeSite } from '../kit.js';

export const tests = [
  ['Partner levels cost 25, 25, 50, 100 ... up to 6400', () => {
    const g = newGame();
    equal(Array.from({ length: 12 }, (_, i) => g.partners.levelCost(i + 1, g.tutorial.home)), [
      25, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, 6400, 6400,
    ]);
    for (const [have, left, portion] of [
      [5000, 6400, 1000], [300, 6400, 250], [300, 200, 100], [100, 100, 10], [5, 50, 1],
    ]) equal(g.partners.portion(have, left), portion, `handover with ${have} for ${left}`);
    const p = [...g.partners.values()][0];
    equal([p.reach, p.left, g.partners.powers.SIGNUPS], [2, 25, 1], 'after the tutorial');
    g.resources.SIGNUPS = 25;
    g.resources.VOTES = 0;
    const seconds = stand(g, p.tile, () => p.reach === 3, 30);
    equal(g.resources.SIGNUPS, 0, 'signups left');
    equal([p.left, g.partners.powers.SIGNUPS, g.resources.VOTES], [50, 2, 2], 'next cost, power, votes reward');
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
      g.missions.add('LIBERATE', 5, 25);
      for (let i = 0; i < 30; i++) g.update(0.05, { tile: WATER });
      equal([g.resources.VOTES - VOTES, g.resources.PITY - PITY], [25, 10], 'reward');
      ok(p.advisor && p.resource === 'SIGNUPS', 'promoted, and still fed with signups');
      ok(g.sphere.within(p.tile, p.reach).every((t) => !g.isLand(t) || g.advisorReach[t]), 'hubs in reach unlocked');
      near(1.5 + stand(g, WATER, () => g.missions.active), 3, 0.1, 'seconds between finishing one and the next');
    }
  }],

  ['What you do counts for every mission at once, and what is done goes first', () => {
    const e = econ();
    Object.assign(e.missions, { together: true, startDelay: 0, rewardDelay: 1, nextDelay: 1 });
    const g = newGame({ e }), { missions } = g, { VOTES } = g.resources;
    for (const kind of ['BUILD', 'LIBERATE', 'BUILD']) missions.add(kind, 2, 10);
    const seen = () => [missions.active?.kind ?? '-', missions.all.map((m) => m.progress).join()];
    equal(seen(), ['BUILD', '0,0,0']);
    for (let i = 0; i < 2; i++) missions.progress('LIBERATE');
    equal(seen(), ['LIBERATE', '2,0,0'], 'the second one is done');
    missions.update(1);
    missions.update(0.1);
    equal([...seen(), g.resources.VOTES - VOTES], ['BUILD', '0,0', 10], 'the first one again');
    missions.progress('BUILD');
    missions.progress('BUILD');
    for (let i = 0; i < 6; i++) missions.update(0.6);
    equal([missions.all.length, g.resources.VOTES - VOTES], [0, 30], 'two with the same buildings');
    e.missions.together = false;
    for (const kind of ['BUILD', 'BUILD']) missions.add(kind, 2, 10);
    missions.progress('BUILD');
    equal(seen(), ['BUILD', '1,0'], 'or one at a time');
  }],

  ['Where nobody helps you, you can only find a Partner, and it brings what was promised', () => {
    for (const onlyFreed of [false, true]) {
      const e = econ();
      Object.assign(e.build, { onlyFreed });
      const g = newGame({ e });
      const farmed = (t) => g.state[t] === STATE.FARMED && !g.isHub(t);
      const near = (t) => g.sphere.neighboursOf(t);
      const lonely = (t) => g.buildings.isSite(t) && [t, ...near(t)].every((n) => !g.reach[n]);
      const mixed = (t) => near(t).some(farmed) && near(t).some((n) => g.buildings.isSite(n));
      const tile = g.nearest(g.tutorial.home, (t) => lonely(t) && mixed(t), 40);
      equal([...new Set(g.buildings.options(tile).map((o) => o.type))], ['PARTNER'], 'all you can build');
      const { farms, sites } = g.buildings.prospects(tile);
      ok(farms > 0 && sites > 0 === !onlyFreed, 'something to free, and to build on unless only freed land counts');
      g.resources.PITY = 1000;
      ok(g.buildings.build(tile, 'PARTNER', 'PITY'), 'a Partner far from the others');
      const opened = g.sphere.within(tile, e.partner.startReach);
      const count = (test) => opened.filter(test).length;
      equal(farms, count((t) => g.farms.canChange(t)), 'farms');
      equal(sites, count((t) => g.buildings.isSite(t)), 'sites');
    }
  }],

  ['A Partner grows in stages, each for its own land', () => {
    const e = econ();
    e.stages.on = true;
    Object.assign(e.partner, { votes: 5, levelDelay: 0 });
    const g = newGame({ e }), [p] = g.partners.values();
    const levels = [1, 2, 3, 5, 6, 9, 12, 15, 40];
    equal(levels.map((n) => g.partners.stageOf(n)), [1, 1, 2, 2, 3, 4, 5, 6, 6], 'stages');
    equal(levels.map((n) => g.farms.perStep(n)), [2, 2, 4, 4, 7, 10, 15, 21, 21], 'signups per step');
    equal(levels.filter((n) => g.partners.isStage(n)), [3, 6, 9, 12, 15], 'a new flag');

    const farm = farmInReach(g), far = (t) => g.isOpen(t) && sphere.steps(p.tile, t) > 20;
    const other = g.partners.found(g.nearest(p.tile, far, 40));
    while (other.reach < 9) g.partners.grow(other);
    const { SIGNUPS } = g.resources;
    g.farms.work(farm);
    equal(g.resources.SIGNUPS - SIGNUPS, g.farms.perStep(p.reach), 'somebody else far away does not help here');
    equal([g.income.worth(10), g.shop.bonus], [100, 1], 'rewards follow the strongest');
    let { VOTES } = g.resources;
    while (p.reach < 3) g.partners.grow(p);
    equal(g.resources.VOTES - VOTES, 5 * 3, 'votes for a level');
    VOTES = g.resources.VOTES;
    g.reach[farm] = 9;
    g.state[farm] = STATE.READY;
    g.farms.liberate([farm]);
    equal(g.resources.VOTES - VOTES, 1 + 3, 'votes for a freed tile');

    e.stages.on = false;
    equal(levels.map((n) => g.partners.stageOf(n)), levels.map(() => 1), 'no stages with the numbers of Unity');
    equal(g.income.worth(1), 1 + g.partners.powers.SIGNUPS, 'there all levels count everywhere');
  }],

  ['A stronger Partner is heard further away, and one press frees everything that agreed', () => {
    const e = econ();
    e.stages.on = true;
    e.farm.maxFirstHitBonus = 0;
    e.liberation.allowDebt = false;
    const g = newGame({ e });
    const farms = (t, steps) => sphere.within(t, steps).filter((m) => world.kind[m] === KIND.FARM);
    const farm = g.nearest(g.tutorial.home, (t) => world.kind[t] === KIND.FARM && g.state[t] === STATE.FARMED &&
      farms(t, 1).length > 1 && farms(t, 2).length > 5, 40);
    const level = (n) => { for (const t of [farm, ...sphere.within(farm, 4)]) g.reach[t] = n; };
    const heard = [5, 6, 9, 12, 40].map((n) => {
      level(n);
      return g.farms.wave(farm).length;
    });
    equal(heard, [0, 6, 18, 36, 36], 'tiles that hear along');
    e.stages.on = false;
    equal(g.farms.wave(farm), [], 'not with the numbers of Unity');
    e.stages.on = true;

    level(10);
    const [beside] = farms(farm, 1);
    const around = sphere.within(farm, 2).filter((t) => g.farms.canChange(t) && t !== beside);
    const left = () => [farm, ...around].map((t) => g.farms.hitsLeft(t));
    const paid = [];
    g.on('resource', ({ type, amount }) => { if (type === 'SIGNUPS') paid.push(amount); });
    g.farms.work(farm);
    equal([...new Set(left().slice(1))], [7], 'a tap is only for this farm');
    g.farms.work(farm, true);
    equal([left()[0], ...new Set(left().slice(1))], [5, 6], 'standing there is for all of them');
    equal(paid, [1, 2 + around.length].map((n) => n * g.farms.perStep(10)), 'paid at once, also for the one beside it');
    const from = new Set();
    g.on('ready', (r) => from.add(r.from));
    g.update(0, { tile: farm, touching: [{ tile: farm, distance: 0 }, { tile: beside, distance: 1.1 }] });
    for (let i = 0; i < 6; i++) g.farms.work(farm, true);
    equal([...from], [farm], 'it starts where you stand');
    const ready = g.farms.readyNear();
    ok(ready[0] === farm && around.every((t) => g.state[t] !== STATE.READY || ready.includes(t)), 'all within reach');
    g.resources.PITY = 2 * e.liberation.pityCost;
    equal(g.farms.payable(), ready.slice(0, 2), 'as many as your insight pays for');
    g.resources.PITY = 1000;
    const freed = [];
    g.on('freed', (f) => freed.push(f.from));
    equal([g.farms.liberate(g.farms.payable()), new Set(freed).size, freed[0]], [ready.length, 1, farm], 'in one wave');
  }],

  ['A level paid with votes can bring a single credit', () => {
    const g = newGame(), { resources } = g;
    g.partners.powers.VOTES = 30;
    const p = g.partners.found(freeSite(g), true);
    const credits = () => {
      const before = resources.CREDITS;
      g.partners.grow(p);
      return resources.CREDITS - before;
    };
    equal(credits(), 31, 'as in Unity: your vote power');
    g.econ.partner.creditsGrow = false;
    equal(credits(), 1);
  }],
];
