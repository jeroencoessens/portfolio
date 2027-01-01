/** What you build, what it earns, and what you trade. */
import { ACTIONS } from '../../js/config/activism.js';
import { STYLES } from '../../js/config/buildings.js';
import { standardEconomy } from '../../js/config/economy.js';
import { levelOf } from '../../js/config/levels.js';
import { REQUESTS } from '../../js/config/requests.js';
import { RESOURCES, WAYS } from '../../js/config/resources.js';
import { Bot } from '../../js/sim/bot.js';
import { STATE } from '../../js/sim/planet/states.js';
import { ways } from '../../js/sim/ways.js';
import { ICONS } from '../../js/ui/kit/icons.js';
import {
  equal, near, ok, sphere, WATER, econ, standard, newGame, dailyGame, saved, opened, reopened, farmInReach, freeSite,
} from '../kit.js';

export const tests = [
  ['Building: prices, growth and who can build where', () => {
    const g = newGame();
    const inside = freeSite(g);
    const outside = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && !g.reach[t], 20);
    const price = (list) => Object.fromEntries(list.map((o) => [`${o.type}:${o.resource}`, o.price]));
    const prices = price(g.buildings.options(inside)); // may also hold buildings that Unity does not have
    for (const [key, unity] of Object.entries({
      'ADVISOR:SIGNUPS': 1000, 'PARTNER:SIGNUPS': 300, 'NEW_TECH:PITY': 200, 'CROPS:SIGNUPS': 20,
      'FOREST:SIGNUPS': 50, 'RESERVE:SIGNUPS': 200, 'SANCTUARY:SIGNUPS': 200, 'TOWNSHIP:SIGNUPS': 100,
    })) equal(prices[key], unity, key);
    equal(price(
      g.buildings.options(outside),
    ), { 'PARTNER:PITY': 30, 'PARTNER:SIGNUPS': 500, 'PARTNER:VOTES': 250, 'PARTNER:CREDITS': 1 });
    g.resources.SIGNUPS = 1e6;
    const paid = [];
    for (let i = 0; i < 5; i++) {
      const spot = freeSite(g);
      const before = g.resources.SIGNUPS;
      ok(g.buildings.build(spot, 'FOREST', 'SIGNUPS'), 'forest should be built');
      paid.push(before - g.resources.SIGNUPS);
    }
    equal(paid, [50, 55, 60, 66, 73], 'forest prices (+10% each, rounded down)');
    const spot = freeSite(g);
    g.resources.SIGNUPS = 79;
    ok(!g.buildings.build(spot, 'FOREST', 'SIGNUPS'), 'must not build without enough signups');
    equal(g.resources.SIGNUPS, 79, 'a refused build is free');
    const farm = farmInReach(g);
    g.resources.SIGNUPS = 1e6;
    ok(!g.buildings.build(farm, 'FOREST', 'SIGNUPS'), 'must not build on a farm');
    ok(!g.buildings.build(WATER, 'FOREST', 'SIGNUPS'), 'must not build on water');
    const wild = g.nearest(g.tutorial.home, (t) => g.isOpen(t) && g.state[t] === STATE.NONE && g.reach[t] > 0);
    ok(!g.buildings.isSite(wild) && !g.buildings.build(wild, 'FOREST', 'SIGNUPS'), 'wild land in reach stays wild');
  }],

  ['Without onlyFreed you build on every green tile, for less where you freed the land', () => {
    const e = econ();
    Object.assign(e.build, { onlyFreed: false, freedDiscount: 0.25 });
    const g = newGame({ e });
    g.resources.SIGNUPS = 1000;
    const open = (t) => g.buildings.isSite(t) && g.state[t] === STATE.NONE && g.reach[t] > 0;
    const wild = g.nearest(g.tutorial.home, open);
    const price = (tile, type) => g.buildings.options(tile).find((o) => o.type === type).price;
    equal([price(wild, 'RESERVE'), price(freeSite(g), 'RESERVE')], [200, 150], 'a Reserve');
    ok(g.buildings.build(wild, 'FOREST', 'SIGNUPS'), 'a Forest on wild land');
    const { tile } = g.guardians.list[0];
    g.reach[tile] = 1;
    ok(g.isOpen(tile) && !g.buildings.isSite(tile), 'not where a guardian stands');

    const learner = newGame({ e, skip: false });
    const { home } = learner.tutorial;
    learner.partners.found(home);
    const farm = freeSite(learner);
    learner.tutorial.step = 3;
    learner.resources.SIGNUPS = 1000;
    learner.here = learner.nearest(home, (t) => learner.buildings.isSite(t) && learner.state[t] === STATE.NONE);
    const { current } = learner.tutorial;
    equal([current, learner.tutorial.goal().target], ['grow', farm], 'the first Forest is on freed land');
    const [forest, ...others] = learner.buildings.options(farm);
    equal([forest.price, others], [e.tutorial.forestCost, []], 'at the price the tutorial names');
  }],

  ['Income every 20 seconds: floor(rate x 20) + one per Partner', () => {
    const g = newGame();
    for (let i = 0; i < 500; i++) g.update(0.05, { tile: WATER });
    const start = { ...g.resources };
    for (const type of ['FOREST', 'SANCTUARY', 'RESERVE', 'TOWNSHIP']) {
      const spot = g.nearest(g.tutorial.home, (t) => g.isOpen(t));
      g.state[spot] = STATE.BUILT;
      g.buildings.set(spot, type);
    }
    for (let i = 0; i < 401; i++) g.update(0.05, { tile: WATER });
    equal(['SIGNUPS', 'VOTES', 'PITY'].map((r) => g.resources[r] - start[r]), [24 + 1, 4 + 1, 2 + 1]);
  }],

  ['Shop trades', () => {
    const { g, later } = dailyGame(), { resources, shop } = g, { CREDIT } = g.econ.trades;
    const purse = { SIGNUPS: 400, VOTES: 0, CREDITS: 25, PITY: 0 };
    Object.assign(resources, purse);
    equal(['SAMPLE', 'CONVERT', 'BOX', 'CRATE', 'BOX'].map((id) => shop.trade(id)), [true, true, true, true, false]);
    equal(resources, { SIGNUPS: 200 + 4000 + 20000, VOTES: 100 + 1000 + 5000, CREDITS: 0, PITY: 0 });

    ok(!shop.trade('CREDIT') && !shop.isTaken('CREDIT'), 'not in Unity');
    CREDIT.on = true;
    const daily = () => ['SAMPLE', 'CREDIT'].map((id) => shop.trade(id));
    equal(daily(), [false, true], 'not twice a day');
    later(24);
    equal([daily(), daily()], [[true, true], [false, false]], 'once a day');
    equal([resources.VOTES, resources.CREDITS], [6100 - 2 * CREDIT.give.VOTES, 2]);
    equal(['CREDIT', 'CONVERT'].map((id) => shop.isTaken(id)), [true, false], 'taken today');
    const again = (data) => opened(data, { e: g.econ, clock: g.clock }).shop;
    const save = saved(g), { traded: _, ...older } = save;
    equal(['SAMPLE', 'CREDIT'].map((id) => again(save).canTrade(id)), [false, false], 'also after loading');
    equal(again({ ...older, sampleDay: g.today }).canTrade('SAMPLE'), false, 'a save from before');
  }],

  ['What you are given keeps up with what your buildings earn', () => {
    const { g } = dailyGame(standard()), { daily, levels, missions } = g.econ;
    const gifts = () => [
      g.income.worth(daily.goalSteps), g.levels.gift(5).SIGNUPS, g.shop.offer('SAMPLE').get.SIGNUPS,
      g.missions.reward(missions).VOTES,
      g.activism.reward([ACTIONS[0].id]).VOTES,
    ];
    const step = g.farms.perStep(g.partners.top);
    equal(gifts(), [10 * step, levels.steps * step, 220, 20 * step, 50], 'at first: as much as your own steps');
    g.income.rates = () => ({ SIGNUPS: 100, VOTES: 40 });
    equal(gifts(), [1000, 100 * levels.steps, 10000, 800, 800], 'later: what your buildings bring in that time');
    equal(g.shop.offer('CONVERT').give.SIGNUPS, 1000 * g.shop.bonus, 'a trade stays what it was');
  }],

  ['Trades grow with your power, for the same mission credits', () => {
    const e = econ();
    e.rewards.perPower = 0.01;
    const g = newGame({ e });
    const all = () => ['CONVERT', 'BOX'].map((id) => g.shop.offer(id));
    Object.assign(g.partners.powers, { SIGNUPS: 0, VOTES: 0 });
    equal(all(), [
      { give: { SIGNUPS: 400 }, get: { VOTES: 100 } },
      { give: { CREDITS: 5 }, get: { SIGNUPS: 4000, VOTES: 1000 } },
    ], 'at the start');
    Object.assign(g.partners.powers, { SIGNUPS: 60, VOTES: 40 });
    equal(all(), [
      { give: { SIGNUPS: 800 }, get: { VOTES: 200 } },
      { give: { CREDITS: 5 }, get: { SIGNUPS: 8000, VOTES: 2000 } },
    ], 'twice as much');
    Object.assign(g.resources, { SIGNUPS: 799, VOTES: 0 });
    equal(g.shop.trade('CONVERT'), false, 'the price counts too');
    g.give('SIGNUPS', 1);
    equal(g.shop.trade('CONVERT'), true, 'one signup more');
    equal([g.resources.SIGNUPS, g.resources.VOTES], [0, 200]);
  }],

  ['Each Partner looks after a few buildings of a kind, the best ones', () => {
    const g = newGame(), { income } = g.econ;
    const place = (type, n) => {
      for (let i = 0; i < n; i++) g.buildings.build(freeSite(g), type, g.econ.build.inside[type].resource);
    };
    Object.assign(g.resources, { SIGNUPS: 1e9, PITY: 1e9 });
    place('FOREST', 7);
    place('SANCTUARY', 1);
    near(g.income.rates().SIGNUPS, 7 * 0.2 + 1, 1e-9, 'without a limit, as in Unity');
    income.FOREST.care = 5;
    near(g.income.rates().SIGNUPS, 5 * 0.2 + 1, 1e-9, 'five forests, and the other kind as before');
    equal([g.buildings.count('FOREST'), g.income.care('FOREST'), g.income.care('SANCTUARY')], [7, 5, Infinity]);
    g.partners.found(freeSite(g));
    near(g.income.rates().SIGNUPS, 7 * 0.2 + 1, 1e-9, 'a second Partner looks after the rest');
  }],

  ['A better kind of building earns more everywhere, for a steep price', () => {
    const e = econ();
    const g = newGame({ e }), { workshop } = g;
    equal([workshop.price('FOREST'), workshop.improve('FOREST')], [null, false], 'not in Unity');
    Object.assign(e.workshop, { levels: 4, more: 0.5, growth: 3, FOREST: 100 });
    g.resources.SIGNUPS = 1e6;
    for (let i = 0; i < 3; i++) g.buildings.build(freeSite(g), 'FOREST', 'SIGNUPS');
    const events = [];
    g.on('improved', ({ type }) => events.push(type));
    g.resources.PITY = 100 + 300 + 899;
    equal([workshop.improve('FOREST'), workshop.improve('FOREST'), workshop.improve('FOREST')], [true, true, false]);
    equal([workshop.level('FOREST'), g.resources.PITY, workshop.price('FOREST'), events.length], [3, 899, 900, 2]);
    near(g.income.rates().SIGNUPS, 3 * 0.2 * 2, 1e-9, 'twice as much at level 3');
    near(g.income.of('SANCTUARY', g.tutorial.home).perSecond, 1, 1e-9, 'others stay as they are');
    g.resources.PITY = 1e6;
    ok(workshop.improve('FOREST') && !workshop.improve('FOREST'), 'up to the highest level');
    equal([workshop.price('FOREST'), workshop.price('CROPS'), workshop.improve('CROPS')], [null, null, false]);

    const load = (data) => reopened(g, { workshop: data }).workshop;
    equal(load(workshop.toSave()).levels, { FOREST: 4 }, 'after loading');
    const broken = { levels: { FOREST: 'x', PARTNER: 3, more: 2, TOWNSHIP: 1e9 }, looks: 5 };
    equal(load(broken).level('TOWNSHIP'), 4, 'damaged');
    equal(load({ levels: { FOREST: 'x', PARTNER: 3, more: 2 } }).levels, {});
    g.partners.powers.SIGNUPS = 250;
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
    const build = (look) => g.buildings.build(freeSite(g), 'FOREST', 'SIGNUPS', look);
    equal([workshop.unlock(second), build(second)], [false, false], 'too few votes');
    equal(g.buildings.nextStyle('FOREST'), 'FOREST', 'the only look so far');
    resources.VOTES = cost;
    equal([workshop.unlock(second), workshop.unlock(second), resources.VOTES], [true, false, 0], 'you pay once');
    ok(build(second) && build(second) && !build(third), 'then it costs the same as the building');
    build('FOREST');
    for (const look of [second, 'FOREST']) {
      equal(g.buildings.nextStyle('FOREST'), look, 'they take turns');
      build(look);
    }

    const { who } = REQUESTS.find((ask) => ask.build === third);
    const site = freeSite(g);
    g.requests.fits = () => true;
    g.requests.open = [{ who, progress: 0 }];
    ok(workshop.offer(third) && workshop.open(third, site), 'asked for');
    ok(g.buildings.build(site, 'FOREST', 'SIGNUPS', third), 'and built');
    ok(!workshop.open(third, freeSite(g)), 'only there');

    const load = (data) => reopened(g, { workshop: data }).workshop;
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
      g.partners.powers.SIGNUPS = 30;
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

  ['A building in another style is the same building', () => {
    const g = newGame(), count = STYLES.FOREST.length + 1;
    const spots = sphere.within(g.tutorial.home, 9).filter((t) => g.isOpen(t)).slice(0, count);
    g.resources.SIGNUPS = 1e5;
    for (const t of spots) {
      g.reach[t] = 1;
      g.state[t] = STATE.FREED;
    }
    const styles = spots.map((t) => {
      const style = g.buildings.nextStyle('FOREST');
      ok(g.buildings.build(t, 'FOREST', 'SIGNUPS', style), `built as ${style}`);
      return style;
    });
    equal(styles, [...STYLES.FOREST, 'FOREST'], 'a new one every time');
    equal(spots.map((t) => g.buildings.typeAt(t)), Array(count).fill('FOREST'), 'one type');
    equal(g.buildings.bought['FOREST:SIGNUPS'], count, 'one price');
    equal(g.buildings.nextStyle('PARTNER'), 'PARTNER', 'some have only one');

    const save = saved(g);
    const load = (data) => opened(data).buildings;
    equal(spots.map((t) => load(save).styleAt(t)), styles, 'saved');
    const { styles: _, ...older } = save;
    equal(spots.map((t) => load(older).styleAt(t)), Array(count).fill('FOREST'), 'a save from before the styles');
    equal(load({ ...save, styles: [[spots[0], 'RICE'], [spots[1], 'x']] }).styles.size, 0, 'only styles of this type');
  }],
];
