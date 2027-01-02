/**
 * Checks what always has to be true, by playing many games with moves at random:
 *   sh tests/node.sh tests/rules.js
 */
import assert from 'node:assert/strict';
import { BOARD, DICE, FLOWERS, FRIENDS, LEAPS, PARADE, PLACES, SHED, STEPS, TREATS, TRUCK } from '../js/config/economy.js';
import { Game, HOMES, PLANETS } from '../js/sim/game.js';
import { Parade } from '../js/sim/parade.js';
import { seeded } from '../js/sim/random.js';

const GAMES = 120, MOVES = 700, HOUR = 3600e3, START = new Date(2027, 0, 4, 9).getTime();
const count = (kind) => BOARD.filter((one) => one === kind).length;
const checks = {
  'the board': () => {
    assert.equal(BOARD.length, 40);
    assert.equal(BOARD[0], 'home');
    assert.equal(count('shed'), 4);
    assert.equal(count('pen'), 1);
    assert.ok(BOARD.some((kind, i) => kind === 'shed' && BOARD.length - i >= TRUCK.toHome), 'a truck has somewhere to start');
  },
  'a new player gets a shed, another roll and neighbours first': () => {
    const game = new Game({ now: () => START, random: seeded(1) });
    game.roll();
    assert.equal(game.state.waiting.kind, 'shed');
    for (let door = 0; game.state.waiting; door++) game.open(door);
    assert.ok(game.state.home.length > 0, 'somebody with a name is free');
    assert.ok(game.roll().some(({ type }) => type === 'again'));
    assert.ok(game.roll().some(({ type }) => type === 'watch'));
  },
  'dice come back until the cap, and a clock that goes back gives nothing': () => {
    let now = START;
    const game = new Game({ now: () => now, random: seeded(2) });
    game.state.dice = 0;
    now += DICE.seconds * 1000 * 3.5;
    assert.equal(game.refill(), 3);
    now -= 5 * HOUR;
    assert.equal(game.refill(), 0);
    now += 100 * HOUR;
    game.refill();
    assert.equal(game.state.dice, game.cap);
  },
  'whoever is behind an open hatch is free, also when you have to run': () => {
    const game = new Game({ now: () => START, random: seeded(3) });
    game.roll();
    let out = 0, left = null;
    for (let door = 0; !left; door++) {
      const one = game.open(door);
      out += one.found === 'animal' ? 1 : 0;
      left = one.events;
    }
    assert.equal(game.state.freed, out);
    assert.ok(out >= 1 && out <= SHED.doors - SHED.lamps);
  },
  'a move that went wrong never blocks the game': () => {
    const game = new Game({ now: () => START, random: seeded(3) });
    game.roll();
    assert.ok(game.state.waiting && !game.canRoll);
    game.drop();
    assert.ok(game.canRoll && game.roll().length);
  },
  'the sanctuary opens with the first planet, and nobody there ever loses anything': () => {
    let now = START;
    const game = new Game({ now: () => now, random: seeded(4) });
    assert.ok(!game.sanctuary && !game.state.fruit.length);
    assert.equal(game.feed(0, 0), null, 'who is still on the planet does not live there yet');
    game.demoFinish();
    game.finish();
    assert.ok(game.sanctuary && game.state.fruit.length === TREATS.found);
    assert.deepEqual(game.arrive(), { from: 0, to: 1, treats: TREATS.basket });
    assert.deepEqual(game.arrive(), { from: 1, to: 1, treats: 0 }, 'the basket comes once');
    game.state.treats = 1000;
    for (let i = 1; i <= FLOWERS; i++) assert.equal(game.feed(0, 0).flowers, i);
    const snack = game.feed(0, 0);
    assert.ok(snack.cost === TREATS.snack && !snack.grown && snack.hearts > 0);
    now += 400 * HOUR;
    game.welcome();
    assert.equal(game.flowers(0, 0), FLOWERS);
    assert.equal(game.feed(1, 0), null);
    // A whole family, and then somebody who leaps twice in a lap.
    for (let n = 1; n < FRIENDS.family; n++) for (let i = 1; i <= FLOWERS; i++) assert.equal(game.feed(0, n).full, n === FRIENDS.family - 1 && i === FLOWERS);
    assert.equal(game.fullHomes, 1);
    assert.equal(game.leaps, LEAPS.one);
    game.lead([0, 0]);
    assert.equal(game.leaps, LEAPS.best);
  },
  'every home gets somebody, and later families come after the first is happy': () => {
    const game = new Game({ now: () => START, random: seeded(5) });
    for (let planet = 0; planet < PLANETS + 1; planet++) {
      assert.equal(Array.from({ length: HOMES }, (_, home) => game.family(home)).filter(Boolean).length, Math.min(HOMES, (planet * FRIENDS.planet) / FRIENDS.family));
      game.demoFinish();
      game.finish();
    }
    game.state.treats = 1e6;
    assert.deepEqual(game.families(0).map(({ planet }) => planet), [0, PLANETS]);
    assert.equal(game.family(0).planet, 0);
    let all = 0;
    for (let planet = 0; planet < PLANETS; planet++) for (let n = 0; n < FRIENDS.planet; n++) for (let i = 0; i < FLOWERS; i++) all += game.feed(planet, n).all ? 1 : 0;
    assert.equal(all, 1, 'the sanctuary is complete once');
    assert.equal(game.family(0).planet, PLANETS);
  },
  'a game saved before there was a sanctuary goes on': () => {
    const game = new Game({ now: () => START, random: seeded(6) });
    for (let i = 0; i < 3; i++) { game.demoFinish(); game.finish(); }
    const saved = JSON.parse(JSON.stringify(game.state));
    for (const key of ['treats', 'fruit', 'flowers', 'settled']) delete saved[key];
    saved.leap = true; // it was a yes or a no
    const next = new Game({ saved, now: () => START, random: seeded(6) });
    assert.equal(next.state.fruit.length, TREATS.found);
    assert.deepEqual(next.arrive(), { from: 0, to: 3, treats: TREATS.basket + 2 * TREATS.more });
    next.state.rolls = 9;
    assert.ok(next.canLeap && next.leap() && !next.canLeap);
  },
  'a parade: every step counts for everybody, and a star brings something once': () => {
    const walk = new Parade({ random: seeded(5) });
    let steps = 0, along = 0;
    while (!walk.over) {
      const { options, dice, double } = walk.throw();
      assert.equal(walk.throw(), null);
      assert.equal(options.length, double ? 2 : 3);
      assert.equal(options.at(-1).steps, dice[0] + dice[1]);
      const i = options.length - 1, { friend: who } = options[i], { run } = walk.go(i);
      assert.equal(walk.steps, steps += run.length * (1 + along));
      if (who !== undefined) along++;
      assert.equal(walk.size, 1 + along);
    }
    assert.equal(walk.throw(), null);
    const game = new Game({ now: () => START, random: seeded(3) }), [one, , three] = PARADE.stars;
    game.demoFinish();
    game.finish();
    const { dice, treats } = game.state, flowers = TREATS.flowers[0], all = (list) => list.reduce((a, b) => a + b, 0);
    assert.equal(game.paraded(0, one - 1).fresh, 0);
    assert.deepEqual(game.paraded(0, one), { best: one, better: true, stars: 1, fresh: 1, treats: flowers[0], dice: PARADE.dice[0] });
    assert.deepEqual(game.paraded(0, one), { best: one, better: false, stars: 1, fresh: 0, treats: 0, dice: 0 });
    game.paraded(0, three + 9);
    assert.deepEqual([game.state.treats - treats, game.state.dice - dice, game.stars(0), game.best(0)], [all(flowers), all(PARADE.dice), 3, three + 9]);
  },
  'random games': () => {
    for (let seed = 1; seed <= GAMES; seed++) randomGame(seed);
  },
};

/** What is true after every move. */
function look(game, before) {
  const { state } = game;
  assert.ok(Number.isInteger(state.dice) && state.dice >= 0, `dice: ${state.dice}`);
  assert.ok(Number.isFinite(state.hearts) && state.hearts >= 0, `hearts: ${state.hearts}`);
  assert.ok(state.at >= 0 && state.at < BOARD.length);
  assert.ok(state.watch >= 0 && state.watch <= Math.max(before.watch, game.mostWatch));
  assert.ok(state.places.every((steps) => steps >= 0 && steps <= STEPS.length));
  assert.ok(Number.isInteger(state.treats) && state.treats >= 0, `treats: ${state.treats}`);
  assert.ok(state.fruit.every((tile) => tile > 0 && !state.found.includes(tile)), 'one thing on a tile');
  for (let p = 0; p <= state.planet; p++) {
    for (let n = 0; n < FRIENDS.planet; n++) {
      const have = game.flowers(p, n);
      assert.ok(have >= (before.flowers[p]?.[n] ?? 0) && have <= (p < state.planet ? FLOWERS : 0), 'flowers stay');
    }
  }
  assert.equal(new Set(state.home).size, state.home.length, 'nobody comes twice');
  // Nobody is ever taken back.
  assert.ok(state.freed >= before.freed, 'everybody stays free');
  if (state.planet === before.planet) assert.ok(before.home.every((n) => state.home.includes(n)), 'friends stay');
  // There is always something to do: a choice, a roll, something to build, or dice that are on their way.
  assert.ok(state.waiting || game.canRoll || game.done || PLACES.some((_, i) => game.canBuild(i)) || game.nextDie > 0, 'stuck');
}

/** Saved and loaded after every move, next to the same game without: both have to go the same way. */
function randomGame(seed) {
  let now = START;
  const own = seeded(seed), choose = (n) => Math.floor(own() * n);
  let one = new Game({ now: () => now, random: seeded(seed * 7) });
  const other = new Game({ now: () => now, random: seeded(seed * 7) });
  for (let i = 0; i < MOVES; i++) {
    const before = structuredClone(one.state), { waiting } = before, door = choose(SHED.doors), place = choose(PLACES.length), luck = own();
    now += choose(90) * 1000;
    if (luck < 0.02) now += choose(30) * HOUR;
    const move = (game) => {
      if (luck < 0.02) return game.welcome();
      if (game.done) return game.finish();
      if (waiting?.kind === 'shed') return game.open(door);
      if (waiting?.kind === 'pen') return game.tryPen();
      if (waiting?.kind === 'well') return game.wish(luck < 0.5 ? 'dice' : 'hearts');
      if (luck < 0.3 && game.canBuild(place)) return game.build(place);
      if (luck < 0.34) return game.takeGift() ?? game.takeTask(door % 3);
      if (luck < 0.4) return game.setTimes(door);
      if (luck < 0.44) return game.leap();
      if (luck < 0.45) return game.arrive();
      if (luck < 0.46) return game.lead([door % Math.max(1, game.state.planet), place]);
      if (luck < 0.47) return game.state.planet ? game.paraded(door % game.state.planet, place * 130) : null;
      if (luck < 0.52) return game.feed(door % Math.max(1, game.state.planet), (door + place) % FRIENDS.planet);
      return game.roll();
    };
    assert.deepEqual(move(one), move(other));
    for (const game of [one, other]) game.refill(); // the game does this twice a second
    if (one.done && !before.places.every((steps) => steps === STEPS.length)) assert.equal(one.cost(place), null);
    if (one.state.planet > before.planet) assert.equal(one.known, one.state.planet * FRIENDS.planet, 'nobody stays behind');
    look(one, before);
    one = new Game({ saved: JSON.parse(JSON.stringify(one.state)), now: () => now, random: one.random });
    other.morning(); // loading looks what day it is
    assert.deepEqual(one.state, other.state, 'a saved game goes on as it was');
  }
}

let wrong = 0;
for (const [name, check] of Object.entries(checks)) {
  try {
    check();
    console.log(`ok   ${name}`);
  } catch (error) {
    wrong++;
    console.log(`FAIL ${name}\n     ${error.message}`);
  }
}
process.exitCode = wrong ? 1 : 0;
