/** How the numbers in the economy lab play out: the average of a few automatic games, next to the standard. */
import { h, setText } from '../../kit/dom.js';
import { clock, full } from '../../kit/format.js';
import { choice, fold, soft } from '../../kit/parts.js';
import { lineChart } from './chart.js';
import { forecast } from '../../../sim/bot.js';
import { differences, economy, getChanges, standardEconomy } from '../../../config/economy.js';

const YOURS = '#d28e05', STANDARD = '#338ced'; // checked for colour blindness on this background
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]; // of the games
const NOISE = 5; // percent that the average still differs by chance
const WAIT = 250; // milliseconds after the last change
const METRICS = [
  { id: 'freed', name: 'Tiles freed' },
  { id: 'earned', name: 'Signups earned' },
  { id: 'partners', name: 'Partners' },
  { id: 'reach', name: 'Highest level' },
];
const MINUTES = [10, 20, 40, 60].map((n) => ({ id: n, name: `${n} min` }));
const MILESTONES = [
  'First Advisor', 'First hub freed', '10 tiles freed', '25 tiles freed', '50 tiles freed', '100 tiles freed',
  '200 tiles freed', 'First Partner at level 3', 'First Partner at level 5',
];
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

const standardRuns = new Map(); // of every planet and length: it never changes
const chosen = { minutes: 20, metric: 'freed' }; // also the next time you open the lab

export class Forecast {
  constructor({ sphere, world }) {
    Object.assign(this, { sphere, world });
    this.job = 0; // a newer one makes the older ones stop
    this.result = null;
    this.chart = lineChart({
      label: 'Forecast: progress over time with your numbers and with the standard numbers. ' +
        'Use the arrow keys to read values.',
      x: (v) => `${Math.round(v / 60)} min`,
      y: full,
    });
    this.verdict = h('p.verdict', { role: 'status' });
    this.legend = h('ul.legend');
    this.table = h('table');
    this.els = [
      this.verdict, // stays in view while you move the sliders
      h(
        'div.box',
        {},
        choice('What to compare', METRICS, chosen.metric, (id) => this.#choose({ metric: id })),
        this.chart.el,
        this.legend,
        choice('How long', MINUTES, chosen.minutes, (id) => this.#choose({ minutes: id })),
        soft(`The average of ${SEEDS.length} automatic games. Good for comparing, not for predicting real players.`),
      ),
      fold('Milestones and values', this.table),
    ];
  }

  #choose(what) {
    Object.assign(chosen, what);
    if (what.minutes) this.#run();
    else this.#draw();
  }

  /** After a change, once you stop moving the slider. */
  later() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.#run(), WAIT);
  }
  stop() {
    this.job++;
    clearTimeout(this.timer);
  }

  async #run() {
    const { sphere, world, chart } = this;
    const job = ++this.job;
    chart.el.classList.add('busy');
    const key = [chosen.minutes, sphere.divisions, world.seed].join();
    const standard = standardRuns.get(key) ?? await this.#average(standardEconomy, job);
    if (!standard) return;
    standardRuns.set(key, standard);
    const yours = differences(getChanges()) ? await this.#average(structuredClone(economy), job) : standard;
    if (!yours) return;
    this.result = { yours, standard };
    chart.el.classList.remove('busy');
    this.#draw();
  }

  /**
 * One game at a time, so yours keeps moving.
 * @returns {Promise<{samples:object[], milestones:object}|null>} null when it was stopped
 */
  async #average(econ, job) {
    const { sphere, world } = this;
    const { minutes } = chosen;
    const runs = [];
    for (const seed of SEEDS) {
      await new Promise((done) => setTimeout(done, 0));
      if (job !== this.job) return null;
      runs.push(forecast({ sphere, world, econ, minutes, seed }));
    }
    const samples = runs[0].samples.map((first, i) => Object.fromEntries(Object.keys(first).map((key) =>
      [key, mean(runs.map((r) => (r.samples[i] ?? r.samples.at(-1))[key]))])));
    const reached = MILESTONES.filter((name) => runs.every((r) => name in r.milestones));
    return {
      samples,
      milestones: Object.fromEntries(reached.map((name) => [name, mean(runs.map((r) => r.milestones[name]))])),
    };
  }

  #draw() {
    if (!this.result) return;
    const { yours, standard } = this.result;
    const lines = [
      yours !== standard && { run: yours, name: 'Your numbers', color: YOURS },
      { run: standard, name: 'Standard', color: STANDARD },
    ].filter(Boolean);
    this.chart.draw(lines.map(({ run, name, color }) => ({
      name, color, points: run.samples.map((p) => ({ x: p.time, y: p[chosen.metric] })),
    })));
    this.legend.replaceChildren(...lines.map(({ name, color }) =>
      h('li', {}, h('i.line', { style: { background: color } }), name)));
    setText(this.verdict, this.#compare());
    this.table.replaceChildren(...this.#rows());
  }

  #compare() {
    const { yours, standard } = this.result;
    const { minutes } = chosen;
    const [mine, usual] = [yours, standard].map((run) => run.samples.at(-1).freed);
    if (yours === standard) return `The standard: ${full(usual)} tiles freed in ${minutes} minutes`;
    const percent = Math.round((100 * mine) / Math.max(1, usual)) - 100;
    const pace = Math.abs(percent) < NOISE
      ? 'About the same pace'
      : `${Math.abs(percent)}% ${percent > 0 ? 'faster' : 'slower'}`;
    return `Yours: ${full(mine)} tiles in ${minutes} minutes, standard: ${full(usual)}. ${pace}`;
  }

  #rows() {
    const { yours, standard } = this.result;
    const row = (tag, ...cells) => h('tr', {}, cells.map((cell) => h(tag, {}, cell)));
    const when = ({ milestones }, name) => (name in milestones ? clock(milestones[name]) : '–');
    const end = ({ samples }, id) => full(samples.at(-1)[id]);
    return [
      row('th', 'Reached after', 'Yours', 'Standard'),
      ...MILESTONES.filter((name) => name in yours.milestones || name in standard.milestones)
        .map((name) => row('td', name, when(yours, name), when(standard, name))),
      row('th', `After ${chosen.minutes} min`, '', ''),
      ...METRICS.map(({ id, name }) => row('td', name, end(yours, id), end(standard, id))),
    ];
  }
}
