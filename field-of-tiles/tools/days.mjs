/**
 * Plays a few short sessions a day and shows where the signups come from.
 *
 *   tools/node.sh tools/days.mjs           7 days, 3 sessions of 4 minutes
 *   tools/node.sh tools/days.mjs 14 2 10   14 days, 2 sessions of 10 minutes
 *   tools/node.sh tools/days.mjs 7 3 4 '{"away.share": 0.05}'   with other numbers, as copied from the lab
 */
import { Hexasphere } from '../js/sim/planet/hexasphere.js';
import { generateWorld } from '../js/sim/planet/worldgen.js';
import { Game } from '../js/sim/game.js';
import { Bot } from '../js/sim/bot.js';
import { Clock } from '../js/sim/clock.js';
import { mulberry32 } from '../js/sim/planet/rng.js';
import { applyChanges, economy } from '../js/config/economy.js';

const PLAYERS = [1, 2, 3, 4];
/** Everything else is playing. */
const SOURCES = { income: 'buildings', away: 'away', wild: 'waiting', goal: 'waiting', request: 'waiting' };
const [days = 7, sessions = 3, minutes = 4] = process.argv.slice(2, 5).map(Number);
if (process.argv[5]) applyChanges(JSON.parse(process.argv[5]));
const sphere = new Hexasphere(90);
const world = generateWorld(sphere, 4, economy.world);

/** What a player does first after coming back. */
function arrive(bot) {
  const { game } = bot;
  const { days: today, wild } = game;
  bot.wait(1.5);
  for (const { tile, guest } of [...wild.places.values()]) {
    if (!guest) continue;
    bot.go(tile);
    wild.photograph(tile);
  }
  for (const id of today.friends) if (today.canVisit(id)) today.visit(id);
  if (today.question?.choice === null) today.answer(0);
}

/** One young forest at a time, and something quicker in the other places. */
function plant(bot) {
  const { game } = bot;
  while (game.wild.room) {
    const type = [...game.wild.places.values()].some((p) => p.type === 'WOODLAND') ? 'THICKET' : 'WOODLAND';
    const site = game.nearest(bot.tile, (t) => game.buildings.isSite(t) && game.reach[t] > 0, 12);
    if (site === undefined || game.resources.SIGNUPS < game.econ.build.inside[type].cost) return;
    bot.go(site);
    bot.wait(0.4);
    if (!game.buildings.build(site, type, 'SIGNUPS')) return;
  }
}

function run(seed) {
  let time = new Date(2026, 0, 5, 8).getTime();
  const game = new Game({ sphere, world, econ: economy, random: mulberry32(seed), clock: new Clock(() => time) });
  const bot = new Bot(game, 0);
  const rows = [];
  let row;
  game.on('resource', ({ type, amount, reason }) => {
    if (type === 'SIGNUPS' && amount > 0) row[SOURCES[reason] ?? 'playing'] += amount;
  });
  const { update } = game;
  game.update = (dt, where) => { // the clock runs along while you play
    time += dt * 1000;
    update.call(game, dt, where);
  };
  for (let day = 0; day < days; day++) {
    row = { playing: 0, buildings: 0, away: 0, waiting: 0 };
    for (let s = 0; s < sessions; s++) {
      time = new Date(2026, 0, 5 + day, 8 + (s * 13) / Math.max(1, sessions - 1)).getTime(); // from 8:00 to 21:00
      bot.limit = bot.time + minutes * 60;
      if (!game.tutorial.done) bot.playTutorial();
      arrive(bot);
      plant(bot);
      while (!bot.over) {
        const before = bot.time;
        bot.act();
        if (bot.time === before) bot.wait(0.5);
        if (game.wild.room && bot.limit - bot.time < 30) plant(bot);
      }
    }
    rows.push({
      ...row,
      freed: game.freed, step: game.income.worth(1), laws: game.laws.count, photos: game.wildlife.totals().photos,
      rolls: game.rolls.opened, signups: game.resources.SIGNUPS, votes: game.resources.VOTES,
      credits: game.resources.CREDITS, pity: game.resources.PITY,
    });
  }
  return rows;
}

const runs = PLAYERS.map(run);
const mean = (day, key) => runs.reduce((sum, rows) => sum + rows[day][key], 0) / runs.length;
const show = (n) => Math.round(n).toLocaleString('en-US');
const row = (...cells) => console.log(`| ${cells.join(' | ')} |`);

const SHARES = { playing: 'Playing', buildings: 'Buildings', away: 'Hours away', waiting: 'Waiting for you' };
const COUNTS = {
  freed: 'Tiles freed', step: 'Signups per step', laws: 'Laws', photos: 'Photos', rolls: 'Film rolls',
  signups: 'Signups left', votes: 'Votes left', credits: 'Credits left', pity: 'Insight left',
};
const titles = ['Day', ...Object.values(SHARES), ...Object.values(COUNTS)];
row(...titles);
row(...titles.map(() => '---'));
for (let day = 0; day < days; day++) {
  const parts = Object.keys(SHARES).map((key) => mean(day, key));
  const total = parts.reduce((a, b) => a + b);
  row(
    day + 1,
    ...parts.map((n) => `${show(n)} (${Math.round((100 * n) / total)}%)`),
    ...Object.keys(COUNTS).map((key) => show(mean(day, key))),
  );
}
console.log(`\n${sessions} sessions of ${minutes} minutes a day, the average of ${PLAYERS.length} automatic players.`);
