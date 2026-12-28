/**
 * The Economy Lab: change any number while playing, see at once what it does
 * to the pace of the game, and share the result.
 */
import { h, button, amount, clock, full, setText } from './dom.js';
import { lineChart } from './chart.js';
import { makeLink, readChanges } from './share.js';
import { forecast } from '../sim/bot.js';
import { UNITY_ECONOMY, applyChanges, differences, economy, getChanges, getPath, setPath, standardEconomy } from '../config/economy.js';
import { PRESETS, TUNABLES } from '../config/tunables.js';
import { LESSONS, REGIONS, RESOURCES } from '../config/content.js';

const YOURS = '#d28e05', STANDARD = '#338ced'; // checked for colour blindness on this background
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]; // every forecast is the average of eight playthroughs ...
const NOISE = 5; // ... which still differ by a few percent by chance
const METRICS = [
  { id: 'freed', name: 'Tiles freed' }, { id: 'earned', name: 'Signups earned' }, { id: 'partners', name: 'Partners' }, { id: 'reach', name: 'Highest level' },
];
const MILESTONES = ['First Advisor', 'First hub freed', '10 tiles freed', '25 tiles freed', '50 tiles freed', '100 tiles freed', '200 tiles freed', 'First Partner at level 3', 'First Partner at level 5'];

let minutes = 20;
let metric = 'freed';
const standardRuns = new Map(); // minutes + planet -> forecast, it never changes

export function lab(app) {
  const chart = lineChart({ label: 'Forecast: progress over time with your numbers and with the standard numbers. Use the arrow keys to read values.', x: (v) => `${Math.round(v / 60)} min`, y: (v) => full(v) });
  const legend = h('ul.legend');
  const table = h('table');
  const verdict = h('p.verdict', { role: 'status' });
  const plot = h('div', {}, chart.el);
  let result = null, job = 0;

  // ── Forecast ────────────────────────────────────────────────────────────

  function draw() {
    if (!result) return;
    const { yours, standard } = result;
    const line = (run, name, color) => ({ name, color, points: run.samples.map((p) => ({ x: p.time, y: p[metric] })) });
    const changed = yours !== standard;
    chart.draw(changed ? [line(yours, 'Your numbers', YOURS), line(standard, 'Standard', STANDARD)] : [line(standard, 'Standard', STANDARD)]);
    legend.replaceChildren(...(changed ? [['Your numbers', YOURS], ['Standard', STANDARD]] : []).map(([name, color]) => h('li', {}, h('i.line', { style: { background: color } }), name)));
    const [a, b] = [yours.samples.at(-1).freed, standard.samples.at(-1).freed];
    const percent = Math.round((100 * a) / Math.max(1, b)) - 100;
    setText(verdict, !changed ? `The standard: ${full(b)} tiles freed in ${minutes} minutes`
      : `Yours: ${full(a)} tiles in ${minutes} minutes, standard: ${full(b)}. ${Math.abs(percent) < NOISE ? 'About the same pace' : `${Math.abs(percent)}% ${percent > 0 ? 'faster' : 'slower'}`}`);
    const when = (run, name) => (run.milestones[name] === undefined ? '–' : clock(run.milestones[name]));
    table.replaceChildren(h('tr', {}, h('th', {}, 'Reached after'), h('th', {}, 'Yours'), h('th', {}, 'Standard')),
      ...MILESTONES.filter((m) => m in yours.milestones || m in standard.milestones).map((m) => h('tr', {}, h('td', {}, m), h('td', {}, when(yours, m)), h('td', {}, when(standard, m)))),
      h('tr', {}, h('th', {}, `After ${minutes} min`), h('th', {}, ''), h('th', {}, '')),
      ...METRICS.map(({ id, name }) => h('tr', {}, h('td', {}, name), h('td', {}, full(yours.samples.at(-1)[id])), h('td', {}, full(standard.samples.at(-1)[id])))));
  }

  /** Average of a few runs, one per turn of the event loop so the game keeps moving. */
  async function run(econ, mine) {
    const runs = [];
    for (const seed of SEEDS) {
      await new Promise((r) => setTimeout(r, 0));
      if (mine !== job) return null;
      runs.push(forecast({ sphere: app.sphere, world: app.world, econ, minutes, seed }));
    }
    const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
    const samples = runs[0].samples.map((first, i) => Object.fromEntries(Object.keys(first).map((k) => [k, mean(runs.map((r) => (r.samples[i] ?? r.samples.at(-1))[k]))])));
    const milestones = {};
    for (const m of MILESTONES) if (runs.every((r) => r.milestones[m] !== undefined)) milestones[m] = mean(runs.map((r) => r.milestones[m]));
    return { samples, milestones };
  }

  async function recompute() {
    const mine = ++job;
    plot.classList.add('busy');
    const key = `${minutes}:${app.sphere.divisions}:${app.world.seed}`;
    if (!standardRuns.has(key)) {
      const base = await run(standardEconomy, mine);
      if (!base) return;
      standardRuns.set(key, base);
    }
    const standard = standardRuns.get(key);
    const yours = differences(getChanges()) ? await run(structuredClone(economy), mine) : standard;
    if (!yours || mine !== job) return;
    result = { yours, standard };
    plot.classList.remove('busy');
    draw();
  }
  let timer;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(recompute, 250);
  };

  const segment = (options, current, pick) => {
    const el = h('div.seg', { role: 'group' }, options.map(({ id, name }) => h('button', { type: 'button', 'aria-pressed': String(id === current), onclick: (e) => {
      for (const b of el.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      pick(id);
    } }, name)));
    return el;
  };

  // ── Numbers ─────────────────────────────────────────────────────────────

  const rows = new Map();
  const badges = new Map();

  function row([path, label, min, max, step, help]) {
    const original = getPath(standardEconomy, path), unity = getPath(UNITY_ECONOMY, path);
    const id = `tune-${path.replaceAll('.', '-')}`;
    const isSwitch = typeof original === 'boolean';
    const print = (value) => (isSwitch ? (value ? 'on' : 'off') : value.toLocaleString(undefined, { maximumFractionDigits: 4 }));
    const was = h('div.was', { hidden: true }, h('span', {}, `Standard: ${print(original)}`), button('Undo', { onclick: () => set(original) }));
    const text = h('label', { for: id }, label, h('small', {}, [help, unity !== original && `Unity: ${print(unity)}.`].filter(Boolean).join(' ')));
    let number, slider;
    const set = (value, from) => {
      setPath(economy, path, value);
      show(from);
      changed();
    };
    const show = (from) => {
      const value = getPath(economy, path);
      if (isSwitch) number.checked = value;
      else {
        if (from !== number) number.value = value;
        if (from !== slider) slider.value = value;
      }
      const differs = value !== original;
      was.hidden = !differs;
      el.classList.toggle('changed', differs);
    };
    if (isSwitch) {
      number = h('input', { type: 'checkbox', id, onchange: (e) => set(e.target.checked) });
      number.style.justifySelf = 'end';
    } else {
      const read = (e) => {
        const value = e.target.valueAsNumber;
        if (Number.isFinite(value) && value >= 0) set(value, e.target);
      };
      number = h('input', { type: 'number', id, min: '0', step: 'any', inputmode: 'decimal', oninput: read, onblur: () => show() });
      slider = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), 'aria-label': label, tabindex: '-1', oninput: read });
    }
    const el = h('div.tune', {}, text, number, slider, was);
    rows.set(path, show);
    show();
    return el;
  }

  const groups = TUNABLES.map((g, i) => {
    const badge = h('span.badge');
    badges.set(g.id, { badge, paths: g.items.map((item) => item[0]) });
    return h('details', { open: i === 0 }, h('summary', {}, g.title, badge), h('div.inside', {}, g.about && h('p.small.soft', {}, g.about), g.items.map(row)));
  });
  const summary = h('p.small.soft', { role: 'status' });
  const presetAbout = h('p.small.soft', {}, 'Pick a starting point, then change what you like.');

  function changed() {
    const count = differences(getChanges());
    for (const { badge, paths } of badges.values()) {
      const n = paths.filter((p) => getPath(economy, p) !== getPath(standardEconomy, p)).length;
      badge.hidden = !n;
      setText(badge, `${n} changed`);
    }
    setText(summary, count ? `${count} ${count === 1 ? 'number differs' : 'numbers differ'} from the standard.` : 'These are the standard numbers.');
    app.keepEconomy();
    later();
  }
  const load = (changes) => {
    const ignored = applyChanges(changes);
    for (const show of rows.values()) show();
    changed();
    return ignored;
  };

  // ── Sharing ─────────────────────────────────────────────────────────────

  const paste = h('textarea', { rows: 3, placeholder: 'Paste a link or JSON', 'aria-label': 'Economy to load' });
  const pasted = h('p.small', { role: 'status' });
  const setup = () => ({ changes: getChanges(), seed: app.world.seed, divisions: app.sphere.divisions });
  const share = h('details', {}, h('summary', {}, 'Share or load numbers'), h('div.inside', {},
    h('p.small.soft', {}, 'The link opens the game with your numbers and this same planet. To make them the standard for everyone, paste the JSON into js/config/economy.js.'),
    h('div.row', {},
      !app.embedded && button('Copy link', { icon: 'link', onclick: (e) => app.copy(makeLink(setup()), e.currentTarget) }),
      button('Copy JSON', { icon: 'copy', onclick: (e) => app.copy(JSON.stringify(getChanges(), null, 2), e.currentTarget) })),
    paste,
    button('Load these numbers', { onclick: () => {
      const changes = readChanges(paste.value.trim());
      if (!changes) return setText(pasted, 'That is not a link or JSON from this game.');
      const ignored = load(changes);
      setText(pasted, ignored.length ? `Loaded. Skipped unknown entries: ${ignored.join(', ')}.` : 'Loaded.');
    } }), pasted));

  // ── Cheats ──────────────────────────────────────────────────────────────

  const give = Object.entries({ SIGNUPS: 1000, VOTES: 500, CREDITS: 5, PITY: 100 }).map(([type, n]) => h('button.btn', { type: 'button', 'aria-label': `Add ${n} ${RESOURCES[type].name}`, onclick: () => app.game.give(type, n, -1, 'trade') }, amount(type, n, { sign: true })));
  const places = h('select', { 'aria-label': 'Travel to', onchange: (e) => {
    if (e.target.value) app.travel(REGIONS.find((r) => r.id === e.target.value));
    e.target.value = '';
  } }, h('option', { value: '' }, 'Travel to…'), REGIONS.filter((r) => r.land).map((r) => h('option', { value: r.id }, r.name)));
  const cheats = h('details', {}, h('summary', {}, 'Test tools'), h('div.inside', {},
    h('div.row', {}, give),
    h('p.small.soft', {}, 'Speed of time'),
    segment([1, 2, 5, 10].map((n) => ({ id: n, name: `${n}×` })), app.speed, (n) => { app.speed = n; }),
    h('p.small.soft', {}, 'Skip time, as if you closed the game'),
    h('div.row', {}, [[1, '1 hour'], [4, '4 hours'], [24, '1 day']].map(([hours, name]) => button(name, { icon: 'clock', onclick: () => app.skip(hours) }))),
    h('div.row', {}, places,
      button('All vehicles', { onclick: () => app.game.guardians.load(app.game.guardians.list.map((g) => g.id), app.game.guardians.looks) }),
      button('All lessons', { onclick: () => Object.keys(LESSONS).forEach((region) => app.game.lessons.learn(region)) }),
      button('Finish farms in reach', { onclick: () => app.finishFarms() }))));

  changed();
  return {
    title: 'Economy lab',
    about: 'Changes work at once, also in your game.',
    wide: true,
    body: [
      verdict, // stays in view while you move sliders
      h('div.box', {}, segment(METRICS, metric, (id) => { metric = id; draw(); }), plot, legend,
        segment([10, 20, 40, 60].map((n) => ({ id: n, name: `${n} min` })), minutes, (n) => { minutes = n; recompute(); }),
        h('p.small.soft', {}, `The average of ${SEEDS.length} automatic games. Good for comparing, not for predicting real players.`)),
      h('details', {}, h('summary', {}, 'Milestones and values'), h('div.inside', {}, table)),
      h('div.box', {}, h('div.row', {}, PRESETS.map((p) => button(p.name, { onclick: () => {
        load(p.changes);
        setText(presetAbout, p.about);
      } }))), presetAbout, summary),
      ...groups, share, cheats,
    ],
    opened: () => draw(),
    closed() {
      job++;
      clearTimeout(timer);
    },
  };
}
