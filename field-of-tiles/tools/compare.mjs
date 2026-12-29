/**
 * Compares sets of economy numbers with the automatic player. Prints the table from the README.
 *
 *   tools/node.sh tools/compare.mjs        20 minutes of play
 *   tools/node.sh tools/compare.mjs 60     an hour of play
 */
import { Hexasphere } from '../js/sim/hexasphere.js';
import { generateWorld } from '../js/sim/worldgen.js';
import { forecast } from '../js/sim/bot.js';
import { UNITY_ECONOMY, applyChanges } from '../js/config/economy.js';
import { PRESETS } from '../js/config/tunables.js';

const SETS = [
  ['Unity as shipped', {}],
  ['No insight debt', { 'liberation.allowDebt': false }],
  ['No insight debt, and 10 insight per tile', { 'liberation.allowDebt': false, 'liberation.pityCost': 10 }],
  ['10 insight per tile, debt allowed', { 'liberation.pityCost': 10 }],
  ['No signup power from Partner levels', { 'partner.powerPerLevel': 0 }],
  ['Only one farm at a time (touch distance 1.08)', { 'farm.contact': 1.08 }],
  ['10 steps per farm instead of 7', { 'farm.hits': 10 }],
  ['Each Partner level 1.6× as expensive, instead of 2×', { 'partner.growth': 1.6 }],
  ...PRESETS.filter((p) => p.name !== 'Unity').map((p) => [`Preset: ${p.name}`, p.changes]),
];
const PLANETS = [4, 7, 11, 23];
const PLAYERS = [1, 2, 3];

const minutes = Number(process.argv[2] ?? 20);
const sphere = new Hexasphere(90);
const worlds = PLANETS.map((seed) => generateWorld(sphere, seed, UNITY_ECONOMY.world));
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const row = (...cells) => console.log(`| ${cells.join(' | ')} |`);

/** 1.25 → "+25%" */
function change(ratio) {
  const percent = Math.round(100 * (ratio - 1));
  return `${percent > 0 ? '+' : percent < 0 ? '−' : ''}${Math.abs(percent)}%`;
}

let base;
let margin = 0;
row('Change', `Tiles freed after ${minutes} minutes`, 'Compared with Unity');
row('---', '---', '---');
for (const [name, changes] of SETS) {
  const econ = structuredClone(UNITY_ECONOMY);
  const unknown = applyChanges(changes, econ);
  if (unknown.length) throw new Error(`${name}: ${unknown.join(', ')} does not exist`);
  const freed = worlds.flatMap((world) => PLAYERS.map((seed) =>
    forecast({ sphere, world, econ, minutes, seed }).freed));
  const average = mean(freed);
  const spread = Math.sqrt(mean(freed.map((f) => (f - average) ** 2)) / freed.length);
  margin = Math.max(margin, spread / average);
  row(name, Math.round(average), base ? change(average / base) : '');
  base ??= average;
}
const runs = PLANETS.length * PLAYERS.length, chance = Math.ceil(100 * margin);
console.log(`\nEach row is the average of ${runs} runs. Chance alone can move it by about ${chance}%.`);
