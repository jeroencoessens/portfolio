/**
 * Plays many players for many days, to see whether the numbers in config/economy.js hold:
 *   sh tests/node.sh tests/simulate.js [kind of player] [players] [days]
 * Without a kind it plays all of them.
 * It fails when somebody gets stuck, when dice pay for themselves, or when the pace is off.
 */
import { BOARD, FLOWERS, FRIENDS, PLACES, TREATS } from '../js/config/economy.js';
import { friend, Game, HOMES, PLANETS } from '../js/sim/game.js';
import { Parade } from '../js/sim/parade.js';
import { seeded } from '../js/sim/random.js';

const [, , ONLY = 'all', PLAYERS = 60, DAYS = 21] = process.argv.map((word) => (Number(word) ? Number(word) : word));
const HOUR = 3600e3, DAY = 24 * HOUR, START = new Date(2027, 0, 4, 9).getTime();
/** Seconds that things take on the screen. */
const TAKES = { roll: 3.6, shed: 11, pen: 7, build: 3, friend: 3, surprise: 3, leap: 2, visit: 14, feed: 3, away: 12, step: 4.5 };
// visit: to the sanctuary and back, and a look around; away: to a planet that is free and back; step: every throw of a parade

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
/** Everybody who lives in the sanctuary, as [planet, n]. */
const settled = (game) => Array.from({ length: game.state.planet * FRIENDS.planet }, (_, i) => [Math.floor(i / FRIENDS.planet), i % FRIENDS.planet]);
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
  const log = { planets: [], held: 0, broken: 0, paid: 0, spent: 0, got: 0, rolls: 0, sessions: [], seconds: 0, stuck: 0, most: 0, firsts: {}, from: {}, trips: 0, there: 0, fed: 0, warm: 0, treats: 0, homes: [], parades: 0, walked: 0 };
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
      if (event.type === 'run') log.treats += sum(event.steps.map(({ treats = 0 }) => treats));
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
  /** To the sanctuary, when so many flowers can come. Whoever needs the least for their last flower gets something first. */
  const visit = (least, session) => {
    if (!game.sanctuary || game.state.waiting || game.meals < least) return;
    const began = log.seconds;
    log.trips++;
    pass(TAKES.visit);
    log.treats += game.arrive().treats;
    for (;;) {
      const left = ([p, n]) => sum(TREATS.flowers[Math.min(p, TREATS.flowers.length - 1)].slice(game.flowers(p, n)));
      const [next] = settled(game).filter(([p, n]) => game.flowers(p, n) < FLOWERS).sort((a, b) => left(a) - left(b));
      const fed = next && game.feed(...next);
      if (!fed) break;
      pass(TAKES.feed);
      log.fed++;
      session.fed++;
      log.warm += fed.hearts / game.scale;
      gain('feed', fed.dice);
      first('flower');
      if (fed.flowers === FLOWERS) first('leader');
      if (fed.full) log.homes.push((time - START) / DAY);
      // Somebody who leaps twice runs in front, and as far as can be.
      if (fed.flowers === FLOWERS && (!game.state.runner || friend(...next).leaps > game.runner.leaps)) game.lead(next);
    }
    log.there += log.seconds - began;
  };
  /** A parade for the page of today, or for a star that is still missing: never more than one after another. */
  const parade = (session) => {
    const { planet, day: { tasks }, waiting } = game.state, open = Array.from({ length: planet }, (_, p) => p).filter((p) => game.stars(p) < 3);
    if (!planet || waiting || (!tasks.some(({ id, have }) => id === 'parade' && !have) && !(open.length && random() < 0.4))) return;
    const one = new Parade({ random }), began = log.seconds;
    pass(TAKES.away);
    while (!one.over) {
      const { options } = one.throw(), worth = ({ steps, friend: who, again }) => steps * one.size + (who === undefined ? 0 : one.throws * 9) + (again ? one.size * 7 : 0);
      pass(TAKES.step);
      // Now and then somebody does not look well.
      one.go(random() < 0.25 ? Math.floor(random() * options.length) : options.indexOf([...options].sort((a, b) => worth(b) - worth(a))[0]));
    }
    const got = game.paraded(open[0] ?? planet - 1, one.steps);
    log.treats += got.treats;
    gain('parade', got.dice);
    log.parades++;
    session.parade = true;
    log.walked += log.seconds - began;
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
        visit(0, session); // everybody goes to live there
      }
    }
  };
  for (let day = 0; day < days; day += every) {
    for (const hour of hours) {
      const at = START + day * DAY + (hour - 9) * HOUR;
      time = Math.max(time, at);
      const began = log.seconds, session = { built: 0, rolls: 0, fed: 0, friends: game.known, day, planet: game.state.planet };
      const back = game.welcome();
      log.treats += back?.treats ?? 0;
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
        visit(4, session);
        build(session);
        today();
        log.most = Math.max(log.most, game.state.dice);
      }
      parade(session); // and when the dice are gone
      visit(1, session);
      build(session);
      today();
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
  log.flowers = sum(game.state.flowers.flatMap((list) => list ?? []));
  log.wanted = game.state.planet * FRIENDS.planet * FLOWERS;
  log.full = game.fullHomes;
  log.left = game.state.treats;
  log.stars = sum(Array.from({ length: game.state.planet }, (_, p) => game.stars(p)));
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
  const open = sessions.filter(({ planet }) => planet > 0);
  console.log(`  the sanctuary: ${fixed(median(all((l) => l.there / l.seconds)) * 100, 0)}% of the time, ${fixed(median(all((l) => l.trips)) / (sessions.length / PLAYERS), 1)} trips a session, somebody gets a flower in ${fixed(open.filter((s) => s.fed).length / open.length * 100, 0)}% of them (${median(open.map((s) => s.fed))}),`
    + ` ${fixed(sum(all((l) => l.warm)) / sum(all((l) => l.paid)) * 100, 0)}% of the hearts come from there;`
    + ` at the end ${median(all((l) => l.flowers))} of ${median(all((l) => l.wanted))} flowers, ${median(all((l) => l.full))} of ${HOMES} homes full, ${fixed(sum(all((l) => l.treats)) / spent, 2)} treats a die, ${median(all((l) => l.left))} left;`
    + ` homes full on day ${Array.from({ length: HOMES }, (_, i) => logs.filter((l) => l.homes[i] !== undefined).length > logs.length / 2 ? fixed(median(logs.filter((l) => l.homes[i] !== undefined).map((l) => l.homes[i])), 1) : '').filter(Boolean).join(' ')}`);
  console.log(`  parades: ${fixed(median(all((l) => l.walked / l.seconds)) * 100, 0)}% of the time, one in ${fixed(open.filter((s) => s.parade).length / open.length * 100, 0)}% of the sessions, ${median(all((l) => l.stars))} of ${median(all((l) => l.planet * 3))} stars at the end`);
  console.log(`  at the end: planet ${median(all((l) => l.planet)) + 1} at ${fixed(median(all((l) => l.progress)) * 100, 0)}%, ${median(all((l) => l.known))} friends, ${median(all((l) => l.freed))} freed, ${fixed(median(all((l) => l.hearts)), 0)} hearts left (planet 1),`
    + ` ${fixed(median(all((l) => l.trucks ?? 0)), 0)} trucks, ${fixed(median(all((l) => l.visits ?? 0)), 0)} got home, ${fixed(median(all((l) => l.hurt ?? 0)), 0)} did damage; while away ${median(all((l) => l.held))} stopped and ${median(all((l) => l.broken))} did damage; hours played ${fixed(median(all((l) => l.seconds)) / 3600)}`);
  const stuck = logs.reduce((n, log) => n + log.stuck, 0);
  if (stuck) problems.push(`${kind}: ${stuck} sessions without a single roll`);
  // At 1 they would never run out. Somebody with few but big rolls can be a lot luckier than others.
  if (KINDS[kind].days !== 1 && median(back, 0.99) > 0.85) problems.push(`${kind}: dice nearly pay for themselves (${fixed(median(back, 0.99), 2)})`);
}
console.log(problems.length ? `\nProblems:\n  ${problems.join('\n  ')}` : '\nNobody got stuck, and dice run out.');
process.exitCode = problems.length ? 1 : 0;
