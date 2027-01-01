/** The tutorial, and what opens at which level. */
import { BUILD_ORDER, BUILDINGS, KINDS } from '../../js/config/buildings.js';
import { UNITY_ECONOMY } from '../../js/config/economy.js';
import { EARNS, LAST, levelOf, PURSE, UNLOCKS } from '../../js/config/levels.js';
import { RESOURCES } from '../../js/config/resources.js';
import { Bot } from '../../js/sim/bot.js';
import { Clock } from '../../js/sim/clock.js';
import { mulberry32 } from '../../js/sim/planet/rng.js';
import { generateWorld } from '../../js/sim/planet/worldgen.js';
import { STEPS } from '../../js/sim/player/guide.js';
import { ways } from '../../js/sim/ways.js';
import { ICONS } from '../../js/ui/kit/icons.js';
import {
  equal, ok, sphere, econ, standard, begin, newGame, dailyGame, saved, opened, reopened, release, farmInReach, freeSite,
} from '../kit.js';

export const tests = [
  ['The tutorial can be finished by doing only what it says', () => {
    for (const seed of [4, 1, 99, 2024, -7]) {
      const g = begin({ world: generateWorld(sphere, seed, UNITY_ECONOMY.world), random: mulberry32(seed) });
      const steps = [];
      g.on('tutorial', (e) => steps.push(e.finished));
      const bot = new Bot(g, 180);
      bot.playTutorial();
      equal(steps, ['partner', 'gather', 'liberate', 'grow', 'invest'], `seed ${seed}`);
      ok(bot.time < 60, `the tutorial should take under a minute, took ${bot.time.toFixed(0)} s`);
      equal(
        [g.freed, g.partners.size, g.partners.powers.SIGNUPS, [...g.buildings.values()].includes('FOREST')],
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
    const e = standard(), g = newGame({ e, skip: false }), { levels, resources } = g;
    const seen = [];
    g.on('level', ({ level, opens }) => seen.push([level, opens[0]]));
    release(g, farmInReach(newGame({ e })));
    equal([levels.due, levels.up(), levels.xp], [false, null, 0], 'not in the tutorial');
    g.tutorial.skip();
    equal([levels.level, levels.due, levels.has('planet')], [1, true, false], 'it waits');
    const before = { ...resources };
    equal([levels.up().opens, levels.up()], [['planet'], null]);
    equal([levels.has('planet'), levels.has('photos')], [true, false]);
    equal([resources.SIGNUPS - before.SIGNUPS, resources.PITY - before.PITY],
      [g.income.worth(e.levels.steps), e.levels.pity], 'a gift');

    const xp = (act) => {
      const had = levels.xp;
      act();
      return levels.xp - had;
    };
    const spot = freeSite(g);
    equal(xp(() => release(g, spot)), e.xp.free);
    resources.SIGNUPS = 1e6;
    equal(xp(() => g.buildings.build(spot, 'FOREST', 'SIGNUPS')), e.xp.build);
    equal(xp(() => g.partners.grow([...g.partners.values()][0])), e.xp.grow);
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
    const old = saved(newGame({ e: standard() }));
    const load = (levels) => opened({ ...old, levels }, { e: standard() });
    equal([open(load(undefined)), load(undefined).levels.due], [ids.length, false], 'an older planet');
    equal([open(load({ level: 4, xp: 3 })), load({ level: 4, xp: 3 }).levels.xp], [3, 3]);
    for (const bad of [null, 'x', { level: 'x' }, { level: -1 }, [4]]) equal(open(load(bad)), ids.length);
    const { levels } = reopened(newGame({ e: standard(), skip: false }));
    equal([levels.level, levels.due], [1, false], 'in the tutorial');
  }],

  ['A planet keeps what was open when the levels change, and hears about what is new', () => {
    const e = standard(), ids = UNLOCKS.map(({ id }) => id), old = saved(newGame({ e }));
    const load = (levels) => opened({ ...old, levels }, { e });
    const g = load({ level: 7, xp: 3 }), { levels } = g; // from when Travel was sixth, and Missions ninth
    equal([levels.level, levels.xp, levels.has('travel'), levels.has('missions')], [7, 3, true, true]);
    equal([levels.soon('travel'), reopened(g).levels.has('travel')], [false, true], 'it stays open');
    const news = [];
    g.on('level', ({ opens }) => news.push(...opens));
    levels.skipTo(LAST);
    equal([news.includes('travel'), news.includes('guardians')], [false, true], 'nothing opens twice');

    const open = ids.filter((id) => id !== 'better' && levelOf(id) < 15), before = load({ level: 13, xp: 0, open });
    equal([before.levels.level, before.levels.has('better'), before.guide.waiting], [14, true, ['better']]);
    const buttons = KINDS.map(([type]) => levelOf(type));
    equal(buttons, [...buttons].sort((a, b) => a - b), 'the build menu only grows at its end');
  }],

  ['For a demo everything opens at once, at any moment, with enough to try it', () => {
    const e = standard();
    const start = () => newGame({ e, skip: false, clock: new Clock() });
    const wait = (g) => {
      for (let t = 0; t < 3; t += 0.25) g.update(0.25, { tile: g.tutorial.home, touching: [] });
    };
    const moments = {
      'a new planet': () => {},
      'halfway the tutorial': (g) => {
        g.resources.PITY = 100;
        ok(g.buildings.build(g.tutorial.home, 'PARTNER', 'PITY'), 'the first Partner');
        g.farms.work(farmInReach(g));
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
      const g = start();
      wait(g);
      prepare(g);
      const { days, guide, laws, levels, missions, partners, regions, resources, tutorial, workshop } = g;
      const had = { ...resources };
      levels.openAll();
      equal([tutorial.done, levels.level, levels.xp, levels.due], [true, LAST, 0, false], when);
      const all = UNLOCKS.flatMap(({ id, also = [], opens = [] }) => [id, ...also, ...opens]);
      equal(all.filter((id) => !levels.has(id)), [], `closed, ${when}`);
      for (const type in PURSE) ok(resources[type] >= Math.max(PURSE[type], had[type]), `${type}, ${when}`);

      const options = g.buildings.options(freeSite(g)), sum = (type) =>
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
    const { g } = dailyGame(standard());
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
    ok(g.activism.can('meal'), 'what you do in real life counts from the start');
    const outside = freeSite(newGame());
    g.on('level', ({ level }) => {
      const site = freeSite(g);
      for (const { type } of g.buildings.options(site)) offered[type] ??= level;
      g.reach[outside] = 0;
      const pay = g.buildings.options(outside).map(({ resource }) => resource);
      ok(pay.includes('PITY') && pay.every((type) => levels.has(type)), `a Partner further out: ${pay}`);
      g.reach[outside] = 1;
      equal(g.shop.canTrade('SAMPLE'), levels.has('shop'));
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
    const { g } = dailyGame(standard());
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
    g.buildings.build(freeSite(g), 'FOREST', 'SIGNUPS');
    resources.PITY = 1e4;
    pass(10);
    equal([guide.active, guide.goal.button], ['better', 'build'], 'the first one that is possible');
    pass(100);
    equal([guide.waiting, guide.active], [['looks'], null], 'and it does not wait forever');
  }],
];
