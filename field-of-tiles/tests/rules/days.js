/** What goes on while the game is closed, and what a day brings. */
import { BUILDINGS, WILD } from '../../js/config/buildings.js';
import { FRIENDS, GOALS, QUESTIONS } from '../../js/config/daily.js';
import { UNITY_ECONOMY } from '../../js/config/economy.js';
import { SOURCES } from '../../js/config/facts.js';
import { DAY, HOURS } from '../../js/config/look.js';
import { RESCUED } from '../../js/config/regions.js';
import { WHAT_IFS } from '../../js/config/whatif.js';
import { Clock } from '../../js/sim/clock.js';
import { mulberry32 } from '../../js/sim/planet/rng.js';
import { equal, near, ok, dailyGame, saved, opened, reopened, release, farmInReach, freeSite } from '../kit.js';

export const tests = [
  ['The day passes in order, and every hour has all its light', () => {
    const order = (hours) => hours.every((hour, i) => hour >= 0 && hour < 24 && !(hour <= hours[i - 1]));
    ok(order(DAY.map((part) => part.from)) && DAY.every((part) => part.minutes > 0), 'the parts of the day');
    ok(order(HOURS.map((entry) => entry.hour)), 'the hours');
    const parts = Object.keys(HOURS[0]).sort();
    for (const entry of HOURS) equal(Object.keys(entry).sort(), parts, `${entry.hour} o'clock`);
  }],

  ['Buildings earn a small part while the game is closed', () => {
    const { g, later } = dailyGame();
    for (let i = 0; i < 10; i++) g.buildings.build(freeSite(g), 'FOREST', 'SIGNUPS');
    const events = [];
    g.on('today', ({ seconds, gain }) => events.push([Math.round(seconds), gain.SIGNUPS]));
    const each = g.income.payout().SIGNUPS;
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
    equal([g.resources.PITY - pity, g.resources.CREDITS, days.waiting], [75, 0, 0], 'rewards');
    let reached = 0, over = 0;
    g.on('goal', () => reached++);
    g.on('daydone', () => over++);
    for (let i = 0; i < 5; i++) g.buildings.build(freeSite(g), 'CROPS', 'SIGNUPS');
    equal([reached, days.tally.BUILD, over], [1, 5, 0], 'a goal counts once, and the day counts everything');
    for (let i = 0; i < 20; i++) release(g, farmInReach(g));
    equal([days.tally.FREE, over], [20, 0], 'one goal is left');
    for (let i = 0; i < 3; i++) g.emit('photo', {});
    equal([reached, over, g.resources.CREDITS], [3, 1, 1], 'all three, and a mission credit');
    equal(opened(saved(g)).days.tally, days.tally, 'after loading');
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
    g.buildings.build(a, 'MEADOW', 'SIGNUPS');
    later(1);
    g.buildings.build(b, 'THICKET', 'SIGNUPS');
    g.freed = 2; // freeSite() does not count
    g.days.visit(g.days.friends[0]);
    clock.skip(3);
    const data = saved(g);
    const open = (changes) =>
      opened({ ...data, ...changes }, { random: mulberry32(1), clock: new Clock(clock.real) });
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
];
