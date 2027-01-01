/** What a region teaches, its laws and its stars. */
import { fill, UNITY_ECONOMY } from '../../js/config/economy.js';
import { SOURCES } from '../../js/config/facts.js';
import { FARMERS } from '../../js/config/farmers.js';
import { LAWS } from '../../js/config/laws.js';
import { HELLO } from '../../js/config/photos.js';
import { LESSONS } from '../../js/config/regions.js';
import { COMPLETE, STARS } from '../../js/config/stars.js';
import { Clock } from '../../js/sim/clock.js';
import { STATE } from '../../js/sim/planet/states.js';
import { KIND } from '../../js/sim/planet/worldgen.js';
import {
  equal, near, ok, sphere, world, WATER, LAND_REGIONS, econ, newGame, dailyGame, saved, opened, reopened, release,
  freeSite,
} from '../kit.js';

export const tests = [
  ['Every region teaches something, and each lesson works as its text says', () => {
    for (const all of [LESSONS, UNITY_ECONOMY.lessons]) equal(Object.keys(all).sort(), LAND_REGIONS, 'one for each');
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
    ok(g.buildings.build(site, 'WOODLAND', 'SIGNUPS'), 'a woodland');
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
    const prices = (tile = land) => Object.fromEntries(g.buildings.options(tile).map((o) => [o.type, o.price]));
    const [first, cheaper] = change('southamerica', prices);
    equal(cheaper, { ...first, FOREST: Math.floor(first.FOREST * 0.75) }, 'only Forests are cheaper');
    const far = g.nearest(home, (t) => g.isOpen(t) && !g.reach[t], 40);
    const outside = prices(far);
    const [, all] = change('northamerica', prices);
    for (const [type, price] of Object.entries(first)) {
      equal(all[type], Math.floor(price * 0.9 * (type === 'FOREST' ? 0.75 : 1) + 1e-9), `${type} on freed land`);
    }
    equal(prices(far), outside, 'a Partner far away costs the same');

    const earns = (type) => () => Math.floor(g.income.of(type, home).perSecond * g.econ.income.interval + 1e-9);
    equal(change('centralamerica', earns('FOREST')), [4, 6], 'signups from a Forest');
    equal(change('oceania', earns('RESERVE')), [4, 6], 'votes from a Reserve');
    equal(change('mena', earns('TOWNSHIP')), [2, 3], 'insight from a Township');
    equal([earns('SANCTUARY')(), earns('CROPS')()], [20, 0], 'the others stay the same');
    g.buildings.clear();
    for (const type of ['FOREST', 'RESERVE', 'TOWNSHIP']) g.buildings.set(1e6 + g.buildings.size, type);
    equal(
      g.income.payout(),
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
      g.touch.time.clear();
      for (let i = 0; i < 20; i++) g.update(0.1, { tile, touching: [{ tile, distance: 0 }] });
      return learned;
    });
    equal(change('eastasia', insight), [[4, 4], [8, 4]], 'insight from two seconds on crops, and in a Forest');

    equal(
      change('siberia', () => ['CROPS', 'FOREST'].map((t) => Math.round(g.wildlife.chance(t) * 1000) / 1000)),
      [[0.3, 0.8], [0.375, 1]],
      'chance of an animal, at most 1',
    );
    for (let i = 0; i < 4; i++) g.partners.grow([...g.partners.values()][0], true);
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
    const open = (more) => opened({ ...data, ...more }, { clock: new Clock(clock.real) });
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

  ['A law works in its own region and does what its text says', () => {
    const g = newGame();
    const { atlas, laws, wildlife } = g;
    const { home } = g.tutorial;
    const here = atlas.region(home);
    const far = g.nearest(home, (t) => g.isLand(t) && atlas.region(t) !== here, 200);
    g.partners.powers.SIGNUPS = 0;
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
      const farm = g.nearest(home, (t) => g.state[t] === STATE.FARMED && !g.isHub(t) && !g.farms.hits.has(t) &&
        g.farms.animal(t) === animal && atlas.region(t) === here, 40);
      g.reach[farm] = 1;
      g.farms.work(farm);
      return paid;
    };
    equal(change('cages', stepFor('chicken')), [1, 2], 'signups for a step on a chicken farm');
    equal(stepFor('pig')(), 1, 'nothing for pigs yet');
    equal(change('stalls', stepFor('pig')), [1, 2]);
    equal(change('ships', stepFor('cow')), [1, 2]);
    const byCrops = (near) => () => {
      const farm = g.nearest(home, (t) => g.state[t] === STATE.FARMED && !g.isHub(t) && !g.farms.hits.has(t) &&
        atlas.region(t) === here && sphere.neighboursOf(t).some((m) => g.buildings.typeAt(m) === 'CROPS') === near, 40);
      g.reach[farm] = 1;
      g.farms.work(farm);
      return 7 - g.farms.hitsLeft(farm);
    };
    equal(change('schools', byCrops(true)), [1, 3], 'steps on a farm next to crops');
    equal(byCrops(false)(), 1, 'and on another one');
    const earns = (tile) => () => Math.round(100 * g.income.of('FOREST', tile).perSecond);
    equal(change('nature', earns(home)), [20, 30], 'signups from a Forest');
    equal(earns(far)(), 20, 'not in another region');
    const [p] = g.partners.values();
    p.left = 20;
    equal(
      change('change', () => [g.partners.levelCost(5, home), g.partners.levelCost(5, far), p.left]),
      [[200, 200, 20], [150, 200, 15]],
      'also for the level it is saving for',
    );
    const hub = g.nearest(home, (t) => g.isHub(t) && atlas.region(t) === here, 60);
    g.reach[hub] = 1;
    g.advisorReach[hub] = 0;
    equal(change('hubs', () => g.farms.canChange(hub)), [false, true], 'no Advisor needed');
    equal(change('rivers', () => wildlife.chance('CROPS', home)), [0.3, 0.6], 'animals for a photo');
    equal([laws.in(here).length, laws.in(atlas.region(far)).length, laws.count], [LAWS.length, 0, LAWS.length]);
    equal(laws.ready(here), false, 'there are no more');
  }],

  ['Every law has examples from the real world', () => {
    const places = new Set();
    for (const { id, real } of LAWS) {
      ok(real.length > 1, id);
      for (const { region, text, source } of real) {
        ok(LAND_REGIONS.includes(region) && SOURCES[source]?.about === 'laws', `${id}: ${region}, ${source}`);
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
    equal(LAND_REGIONS.reduce((sum, id) => sum + g.regions.farms(id), 0), g.totalFarms, 'every farm is in a region');
    const price = laws.price(here);
    near(price, g.regions.farms(here) * g.econ.laws.perFarm, price * 0.05, 'the larger the region, the more it takes');
    const other = LAND_REGIONS.find((id) => id !== here);
    resources.VOTES = price - 1;
    equal([laws.regions, laws.ready(here), laws.pass(here, 'cages')], [[here], false, false], 'too few votes');
    equal(laws.waiting(g.tutorial.home), false);
    resources.VOTES = 1e6;
    equal(laws.waiting(g.tutorial.home), true, 'now there is one for you');
    equal(laws.waiting(WATER), false, 'not at sea');
    equal([laws.ready(other), laws.pass(other, 'cages'), laws.pass(here, 'nothing')], [false, false, false]);
    equal([laws.pass(here, 'cages'), laws.pass(here, 'cages')], [true, false], 'only once');
    equal(resources.VOTES, 1e6 - price);
    near(laws.price(here) / price, 1 + g.econ.laws.growth, 0.05, 'the next one costs more');
    const data = saved(g);
    const open = (laws) => opened({ ...data, laws }).toSave().laws;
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
    const free = (region, n) =>
      release(g, ...regions.tiles[region].filter((t) => g.state[t] < STATE.FREED).slice(0, n));
    const meet = (region) => wildlife.regions.get(region).species.slice(0, e.stars.species).forEach((species, i) => {
      wildlife.subject = { tile: regions.tiles[region][i], region, species, left: 1, moment: HELLO };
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

    const again = (stars) => reopened(g, { stars }).stars;
    equal(again(saved(g).stars).toSave(), stars.toSave(), 'after loading');
    equal(again(undefined).count, 4, 'an older planet has what it earned, except for wild places without a clock');
    const broken = [{}, [1], { europe: 'farms', nowhere: ['farms'], africa: ['law', 'gone'] }];
    for (const data of broken) equal(again(data).count, 0);
  }],
];
