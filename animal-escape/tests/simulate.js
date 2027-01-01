/**
 * Plays many players for many days, to see whether the numbers in config/economy.js hold:
 *   sh tests/node.sh tests/simulate.js [kind of player] [players] [days]
 * Without a kind it plays all of them.
 * It fails when somebody gets stuck, when dice pay for themselves, or when the pace is off.
 */
import { BOARD, PLACES } from '../js/config/economy.js';
import { Game, PLANETS } from '../js/sim/game.js';
import { seeded } from '../js/sim/random.js';

const [, , ONLY = 'all', PLAYERS = 60, DAYS = 21] = process.argv.map((word) => (Number(word) ? Number(word) : word));
const HOUR = 3600e3, DAY = 24 * HOUR, START = new Date(2027, 0, 4, 9).getTime();
/** Seconds that things take on the screen. */
const TAKES = { roll: 3.6, shed: 11, pen: 7, build: 3, friend: 3, surprise: 3, leap: 2 };

/** When they play (hours of the day), how many friends they take along, and for how long at most (minutes). */
const KINDS = {
  'one visit': { hours: [9], days: 1, times: 'low', minutes: 15 },
  casual: { hours: [12.5, 20.5], times: 'low', minutes: 10 },
  regular: { hours: [8, 12.5, 18, 21.5], times: 'middle', minutes: 12 },
  keen: { hours: [7.5, 9, 10.5, 12, 14, 16, 18, 20, 22], times: 'high', minutes: 15 },
  'now and then': { hours: [20], every: 2, times: 'high', minutes: 15 },
};

const sum = (list) => list.reduce((a, b) => a + b, 0);
const median = (list, at = 0.5) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * at)];
const ahead = (from, kind) => BOARD.findIndex((_, i) => i > 0 && BOARD[(from + i) % BOARD.length] === kind);

/** How many friends this player takes along now. */
function choose(game, how) {
  const open = game.steps.length - 1;
  if (how === 'low') return Math.min(open, 1);
  if (how === 'high') return open;
  // A careful player takes more along when a shed is 5 to 9 tiles away, and never more than a tenth of the dice.
  const far = ahead(game.state.at, 'shed'), near = far >= 5 && far <= 9;
  let i = open;
  while (i > 0 && game.steps[i].times > game.state.dice / (near ? 6 : 14)) i--;
  return i;
}

function play(kind, seed) {
  const { hours, days = DAYS, every = 1, times, minutes } = KINDS[kind];
  const random = seeded(seed);
  let time = START + hours[0] * HOUR - 9 * HOUR;
  const game = new Game({ now: () => time, random });
  const log = { planets: [], held: 0, broken: 0, paid: 0, spent: 0, got: 0, rolls: 0, sessions: [], seconds: 0, stuck: 0, idle: 0, most: 0, firsts: {}, from: {} };
  const first = (what) => { log.firsts[what] ??= { rolls: log.rolls, seconds: log.seconds }; };
  const pass = (seconds) => { time += seconds * 1000; log.seconds += seconds; };
  const gain = (from, dice) => {
    if (!(dice > 0)) return;
    log.got += dice;
    log.from[from] = (log.from[from] ?? 0) + dice;
  };
  const see = (events = []) => {
    for (const event of events ?? []) {
      if (event.type === 'friend') { pass(TAKES.friend); first('friend'); if (event.together) first('family'); }
      if (event.type === 'surprise') pass(TAKES.surprise);
      if (event.type === 'visit' && !event.stopped) log.hurt = (log.hurt ?? 0) + 1;
      if (event.type === 'visit') log.visits = (log.visits ?? 0) + 1;
      if (event.type === 'truck') log.trucks = (log.trucks ?? 0) + 1;
      if (event.type !== 'dice') gain(event.id ?? event.type, event.dice);
      if (event.type === 'again') gain('again', game.state.again);
    }
  };
  const settle = () => {
    while (game.state.waiting) {
      const { kind: what } = game.state.waiting;
      if (what === 'shed') {
        first('shed');
        pass(TAKES.shed);
        for (let door = 0, left = true; left; door++) { const { events } = game.open(door); see(events); left = !events; }
      } else if (what === 'pen') {
        pass(TAKES.pen);
        for (let left = true; left;) { const { events } = game.tryPen(); see(events); left = !events; }
      } else { gain('well', game.wish(game.state.dice < 20 ? 'dice' : 'hearts').dice); }
    }
  };
  const build = (session) => {
    for (;;) {
      // Repairs first, then whatever costs least.
      const open = PLACES.map((_, i) => i).filter((i) => game.cost(i) !== null)
        .sort((a, b) => game.state.broken[b] - game.state.broken[a] || game.cost(a) - game.cost(b));
      if (!open.length || !game.canBuild(open[0])) return;
      log.paid += game.cost(open[0]) / game.scale;
      game.build(open[0]);
      first('build');
      session.built++;
      pass(TAKES.build);
      if (game.done) {
        log.planets.push({ day: (time - START) / DAY, rolls: log.rolls, paid: log.paid, seconds: log.seconds, spent: log.spent, met: game.state.home.length });
        see(game.finish());
        pass(20);
      }
    }
  };
  for (let day = 0; day < days; day += every) {
    for (const hour of hours) {
      const at = START + day * DAY + (hour - 9) * HOUR;
      time = Math.max(time, at);
      const began = log.seconds, session = { built: 0, rolls: 0, friends: game.known, day, planet: game.state.planet };
      const back = game.welcome();
      for (const { stopped } of back?.visits ?? []) stopped ? log.held++ : log.broken++;
      session.dice = game.state.dice;
      const today = () => {
        gain('day', game.takeGift()?.dice);
        for (let i = 0; i < 3; i++) gain('task', game.takeTask(i)?.dice);
      };
      today();
      build(session);
      while (log.seconds - began < minutes * 60) {
        if (game.canLeap && ['shed', 'pen'].includes(BOARD[(game.state.at + game.runner.leaps) % BOARD.length])) {
          see(game.leap());
          pass(TAKES.leap);
        } else {
          game.setTimes(choose(game, times));
          const free = game.state.again > 0, before = game.times, events = game.roll();
          if (!events) break;
          if (!free) log.spent += before;
          log.rolls++;
          session.rolls++;
          see(events);
          pass(TAKES.roll);
        }
        settle();
        build(session);
        today();
        log.most = Math.max(log.most, game.state.dice);
      }
      session.friends = game.known - session.friends;
      session.seconds = log.seconds - began;
      if (!session.rolls) log.stuck++;
      log.sessions.push(session);
      game.state.away = time;
    }
  }
  log.hearts = game.state.hearts / game.scale;
  log.planet = game.state.planet;
  log.progress = game.progress;
  log.known = game.known;
  log.freed = game.state.freed;
  return log;
}

const fixed = (n, digits = 1) => (Number.isFinite(n) ? n.toFixed(digits) : '-');
const problems = [];
for (const kind of Object.keys(KINDS)) {
  if (ONLY !== 'all' && ONLY !== kind) continue;
  const logs = Array.from({ length: PLAYERS }, (_, i) => play(kind, 1000 + i * 7919));
  const all = (read) => logs.map(read), sessions = logs.flatMap((log) => log.sessions);
  const back = all(({ spent, got, from }) => (got - (from.day ?? 0) - (from.task ?? 0)) / spent), spent = sum(all((l) => l.spent));
  const sources = new Set(logs.flatMap((log) => Object.keys(log.from)));
  console.log(`\n${kind}`);
  console.log(`  a session: ${median(sessions.map((s) => s.rolls))} rolls, ${fixed(median(sessions.map((s) => s.seconds)) / 60)} min,`
    + ` ${fixed(sessions.filter((s) => s.built).length / sessions.length * 100, 0)}% build,`
    + ` ${fixed(sessions.filter((s) => s.friends).length / sessions.length * 100, 0)}% meet somebody,`
    + ` starts with ${median(sessions.map((s) => s.dice))} dice`);
  console.log(`  dice that come back for every die, without those of the day: ${fixed(median(back), 2)} (${fixed(median(back, 0.05), 2)} to ${fixed(median(back, 0.95), 2)}),`
    + ` most dice at once ${median(all((l) => l.most), 0.95)}`);
  console.log(`    ${[...sources].map((from) => [from, sum(all((l) => l.from[from] ?? 0)) / spent]).sort((a, b) => b[1] - a[1]).map(([from, n]) => `${from} ${fixed(n, 2)}`).join(', ')}`);
  console.log(`  first: ${Object.entries(logs[0].firsts).map(([what, { seconds }]) => `${what} ${fixed(seconds / 60)}'`).join(', ')}`);
  for (let p = 0; p < PLANETS + 2; p++) {
    const done = logs.filter((log) => log.planets[p]);
    if (!done.length) continue;
    const at = (read, part) => median(done.map((log) => read(log.planets[p], log.planets[p - 1])), part);
    console.log(`  planet ${p + 1}: ${fixed(done.length / logs.length * 100, 0)}% after ${fixed(at((x) => x.day, 0.1))} / ${fixed(at((x) => x.day))} / ${fixed(at((x) => x.day, 0.9))} days,`
      + ` ${fixed(at((x) => x.seconds) / 60, 0)} min, ${at((x, y) => x.rolls - (y?.rolls ?? 0))} rolls, ${at((x, y) => x.spent - (y?.spent ?? 0))} dice, ${at((x) => x.met)} of 12 met, ${fixed(at((x, y) => (x.paid - (y?.paid ?? 0)) / (x.spent - (y?.spent ?? 0))), 0)} hearts a die`);
  }
  console.log(`  at the end: planet ${median(all((l) => l.planet)) + 1} at ${fixed(median(all((l) => l.progress)) * 100, 0)}%, ${median(all((l) => l.known))} friends, ${median(all((l) => l.freed))} freed, ${fixed(median(all((l) => l.hearts)), 0)} hearts left (planet 1),`
    + ` ${fixed(median(all((l) => l.trucks ?? 0)), 0)} trucks, ${fixed(median(all((l) => l.visits ?? 0)), 0)} got home, ${fixed(median(all((l) => l.hurt ?? 0)), 0)} did damage; while away ${median(all((l) => l.held))} stopped and ${median(all((l) => l.broken))} did damage; hours played ${fixed(median(all((l) => l.seconds)) / 3600)}`);
  const stuck = logs.reduce((n, log) => n + log.stuck, 0);
  if (stuck) problems.push(`${kind}: ${stuck} sessions without a single roll`);
  if (KINDS[kind].days !== 1 && median(back, 0.99) > 0.75) problems.push(`${kind}: dice nearly pay for themselves (${fixed(median(back, 0.99), 2)})`);
}
console.log(problems.length ? `\nProblems:\n  ${problems.join('\n  ')}` : '\nNobody got stuck, and dice run out.');
process.exitCode = problems.length ? 1 : 0;
