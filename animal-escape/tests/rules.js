/**
 * Checks what always has to be true, by playing many games with moves at random:
 *   sh tests/node.sh tests/rules.js
 */
import assert from 'node:assert/strict';
import { BOARD, DICE, FRIENDS, PLACES, SHED, STEPS, TRUCK } from '../js/config/economy.js';
import { Game } from '../js/sim/game.js';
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
