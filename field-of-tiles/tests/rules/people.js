/** Farmers, guardians, and who asks you for something. */
import { BUILDINGS, STYLES } from '../../js/config/buildings.js';
import { SOURCES } from '../../js/config/facts.js';
import { FARMERS, LOCALS, WORRIES } from '../../js/config/farmers.js';
import { REGIONS, RESCUED } from '../../js/config/regions.js';
import { REQUESTS } from '../../js/config/requests.js';
import { Clock } from '../../js/sim/clock.js';
import { STATE } from '../../js/sim/planet/states.js';
import { KIND } from '../../js/sim/planet/worldgen.js';
import {
  equal, ok, sphere, world, LAND_REGIONS, newGame, dailyGame, saved, opened, reopened, release, farmInReach, freeSite,
} from '../kit.js';

export const tests = [
  ['Guardians hand over a vehicle once their area is free', () => {
    const g = newGame();
    const guard = g.guardians.list[0];
    equal(guard.kind, 'boat');
    ok(!g.guardians.claim(guard), 'no vehicle before the area is free');
    release(g, ...g.guardians.farmsLeft(guard));
    ok(g.guardians.readyAt(guard.tile) === guard && g.guardians.claim(guard), 'claim');
    ok(g.vehicles.has('boat') && !g.guardians.claim(guard), 'only once');

    const { guardians } = g;
    const other = guardians.list.find((x) => x.kind === 'boat' && x !== guard);
    guardians.choose(other.vehicle);
    equal(guardians.look('boat'), guard.vehicle, 'you cannot use a boat you do not have');
    release(g, ...guardians.farmsLeft(other));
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

  ['Farmers: a complete talk for everyone, and someone in every part of the world', () => {
    const count = (id) => FARMERS.filter((f) => f.region === id).length;
    for (const id of LAND_REGIONS) ok(count(id) >= 1 && LOCALS[id], `nobody lives in ${id}`);
    ok(LAND_REGIONS.every((id) => id === 'europe' || count(id) < count('europe')), 'Europe starts with the most');
    for (const list of [FARMERS, WORRIES]) {
      equal(new Set(list.map((f) => f.id)).size, list.length, 'ids must be unique');
    }
    for (const { id, open, answers } of [...FARMERS, ...WORRIES]) {
      ok(open.length <= 160 && answers.length === 3, `${id}: an opening that fits on a phone, and three answers`);
      for (const [say, reply] of answers) ok(say.length <= 40 && reply && reply.length <= 160, `${id}: “${say}”`);
    }
    for (const { id, name, place, region, animal, change, fact, source, look } of FARMERS) {
      ok(name && place && LAND_REGIONS.includes(region) && RESCUED.includes(animal) && look.skin && look.style, id);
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
        [world.kind[f.tile], wildlife.regionOf(f.tile).region.id, g.farms.animal(f.tile)],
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
      [g.state[a.tile], g.buildings.typeAt(a.tile), g.freed, a.done],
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
    ok(talks.say(c, index(c, true)).partner, 'already free');
    equal([g.buildings.typeAt(c.tile), g.freed], ['PARTNER', 2], 'so only a Partner');
    g.partners.found(d.tile);
    const around = sphere.neighboursOf(d.tile).filter((t) => world.kind[t] === KIND.FARM);
    const result = talks.say(d, index(d, true));
    equal(
      [result.partner, result.tiles, around.every((t) => g.state[t] === STATE.READY)],
      [false, around.length, true],
      'you built there already',
    );
    equal([heard, talks.known.length], [[a.id, b.id, c.id, d.id], 4], 'four talks');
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
    for (let i = 0; i < 4; i++) g.partners.grow([...g.partners.values()][0], true);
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
      ok(steps >= 1 && steps <= 6, `${steps} steps away`);
      ok(g.farms.canChange(who.tile) && talks.near(who.tile) === who, 'on a farm that can change');
      ok(who.name && who.look.skin && !/[{}]/.test(who.open + who.answers.map((a) => a.say + a.reply)), who.open);
      const fresh = WORRIES.some((w) => !met.has(w.id) && (!w.animals || w.animals.includes(who.animal)));
      ok(!fresh || !met.has(who.worry), `${who.worry} came up twice`);
      met.add(who.worry);
      const willing = [who.tile, ...sphere.neighboursOf(who.tile)].filter((t) => g.farms.canChange(t) && !g.isHub(t));
      const signups = g.resources.SIGNUPS;
      const other = newGame();
      Object.assign(other.partners.powers, g.partners.powers);
      const { tiles } = talks.say(who, who.answers.findIndex((a) => a.helps));
      equal(
        [tiles, willing.every((t) => g.state[t] === STATE.READY), talks.freed],
        [willing.length, true, 0],
        'they all agree',
      );
      // As much as the steps would have brought in.
      const t = willing.find((n) => !g.farms.hits.has(n));
      other.reach[t] = 1;
      const before = other.resources.SIGNUPS;
      while (other.farms.canChange(t)) other.farms.work(t);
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
    for (let i = 0; i < 4; i++) g.partners.grow([...g.partners.values()][0], true);
    const first = visit();
    g.talks.say(first, index(first, true));
    const second = visit();
    g.talks.say(second, index(second, false));
    Object.assign(g.talks, { freed: 7, heard: ['age', 'soup'] });
    const data = saved(g);
    const open = (talks) => opened({ ...data, talks }, { clock: new Clock(clock.real) });
    equal(open(data.talks).toSave().talks, data.talks, 'after loading');
    const { talks } = open(data.talks);
    const all = (who) => [who.name, who.place, who.open, who.answers, who.said, who.done, who.look];
    equal(
      [talks.toSave().met.length, talks.past.map(all), all(talks.visitor), all(talks.farmers[1])],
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
      [old.toSave().met.length, old.farmers[0].said.map((i) => old.farmers[0].answers[i].helps), old.farmers[1].said],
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

  ['Somebody you know asks for something small, and it stays open until you did it', () => {
    const { g, later } = dailyGame();
    const { requests, resources, talks, wildlife } = g;
    g.partners.powers.SIGNUPS = 9;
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
    equal(requests.place('anke'), tile);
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
      ok(g.buildings.build(at, type, 'SIGNUPS', look), look);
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
      release(g, t);
      return requests.open[0]?.progress ?? 'done';
    };
    equal([free(farmInReach(g)), free(farms[0]), free(farms[1])], [0, 1, 2], 'farms near them');

    const open = (data) => reopened(g, { requests: data }).toSave().requests;
    const kept = { open: [{ who: 'wei', progress: 2 }], done: ['anke', 'hedgehog'] };
    equal(open(saved(g).requests), kept, 'after loading');
    const gone = { open: [null, { who: 'gone' }], done: [3] };
    for (const bad of [undefined, null, 'wei', { open: 'wei', done: {} }, gone]) {
      equal(open(bad), { open: [], done: [] }, `with ${JSON.stringify(bad)}`);
    }
    equal([free(farms[2]), thanks.length], ['done', 3]);
  }],

  ['Requests and the taste of animals are complete', () => {
    const looks = Object.values(STYLES).flat();
    const animals = REGIONS.flatMap((r) => r.species.map((s) => ({ ...s, region: r.id })));
    for (const { id, likes } of animals) {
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
    equal(asking.size, LAND_REGIONS.length, 'an animal in every region');

    // Whoever likes it comes to look.
    const g = newGame();
    const area = g.wildlife.regions.get('europe');
    area.species.forEach((s) => area.spotted.add(s.id));
    g.econ.wildlife.photoChance.FOREST = 1;
    g.econ.build.inside.FOREST.growth = 0;
    g.resources.SIGNUPS = 1e6;
    const visitor = (look) => {
      const site = freeSite(g);
      ok(g.buildings.build(site, 'FOREST', 'SIGNUPS', look), look);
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
];
