/** The economy lab: change any number while you play, see what it does to the pace, and share the result. */
import { h, button, setText, show } from '../../kit/dom.js';
import { copy } from '../../device/browser.js';
import { plural } from '../../kit/format.js';
import { fold, soft } from '../../kit/parts.js';
import { makeLink, readChanges } from './share.js';
import { Forecast } from './forecast.js';
import { testTools } from './testing.js';
import {
  UNITY_ECONOMY, applyChanges, differences, economy, getChanges, getPath, setPath, standardEconomy,
} from '../../../config/economy.js';
import { PRESETS, TUNABLES } from '../../../config/tunables.js';

const print = (value) => (typeof value === 'boolean'
  ? value ? 'on' : 'off'
  : value.toLocaleString(undefined, { maximumFractionDigits: 4 }));

/**
 * One number, with a slider and a way back.
 * @param {() => void} changed
 * @returns {{el:HTMLElement, path:string, read:() => void}}
 */
function tuner([path, label, min, max, step, about], changed) {
  const original = getPath(standardEconomy, path), unity = getPath(UNITY_ECONOMY, path);
  const id = `tune-${path.replaceAll('.', '-')}`;
  const isSwitch = typeof original === 'boolean';
  const field = isSwitch ? 'checked' : 'value';
  const set = (value, from) => {
    setPath(economy, path, value);
    read(from);
    changed();
  };
  const typed = ({ target }) => {
    const value = target.valueAsNumber;
    if (Number.isFinite(value) && value >= 0) set(value, target);
  };
  const number = isSwitch
    ? h('input', { type: 'checkbox', id, onchange: (e) => set(e.target.checked) })
    : h('input', {
      type: 'number', id, min: '0', step: 'any', inputmode: 'decimal',
      oninput: typed, onblur: () => read(),
    });
  const slider = !isSwitch && h('input', {
    type: 'range', min: String(min), max: String(max), step: String(step),
    'aria-label': label, tabindex: '-1', oninput: typed,
  });
  const undo = h(
    'div.was',
    {},
    h('span', {}, `Standard: ${print(original)}`),
    button('Undo', { onclick: () => set(original) }),
  );
  const note = [about, unity !== original && `Unity: ${print(unity)}.`].filter(Boolean).join(' ');
  const el = h('div.tune', {}, h('label', { for: id }, label, h('small', {}, note)), number, slider, undo);

  /** Show the number that is used now. @param {Element} [from] the control you are using, which has it already */
  function read(from) {
    const value = getPath(economy, path);
    for (const control of [number, slider]) if (control && control !== from) control[field] = value;
    show(undo, value !== original);
  }
  return { el, path, read };
}

/** @param {(changes:object) => string[]} load uses these numbers, and returns the names it does not know */
function sharing({ embedded, sphere, world }, load) {
  const paste = h('textarea', { rows: 3, placeholder: 'Paste a link or JSON', 'aria-label': 'Economy to load' });
  const result = h('p.small', { role: 'status' });
  const setup = () => ({ changes: getChanges(), seed: world.seed, divisions: sphere.divisions });
  const use = () => {
    const changes = readChanges(paste.value.trim());
    if (!changes) return setText(result, 'That is not a link or JSON from this game.');
    const unknown = load(changes);
    setText(result, unknown.length ? `Loaded. Skipped unknown entries: ${unknown.join(', ')}.` : 'Loaded.');
  };
  return fold('Share or load numbers', [
    soft('The link opens the game with your numbers and this same planet. To make them the standard for everyone, ' +
      'paste the JSON into js/config/economy.js.'),
    h(
      'div.row',
      {},
      !embedded && button('Copy link', { icon: 'link', onclick: (e) => copy(makeLink(setup()), e.currentTarget) }),
      button('Copy JSON', {
        icon: 'copy',
        onclick: (e) => copy(JSON.stringify(getChanges(), null, 2), e.currentTarget),
      }),
    ),
    paste,
    button('Load these numbers', { onclick: use }),
    result,
  ]);
}

export function lab(app) {
  const forecast = new Forecast(app);
  const summary = soft('');
  const about = soft('Pick a starting point, then change what you like.');

  const groups = TUNABLES.map(({ title, about: text, items }, i) => {
    const badge = h('span.count');
    const rows = items.map((one) => tuner(one, () => changed()));
    return { badge, rows, el: fold([title, badge], [text && soft(text), rows.map((r) => r.el)], { open: i === 0 }) };
  });

  function changed() {
    const count = differences(getChanges());
    for (const { badge, rows } of groups) {
      const n = rows.filter(({ path }) => getPath(economy, path) !== getPath(standardEconomy, path)).length;
      show(badge, n > 0);
      setText(badge, `${n} changed`);
    }
    setText(summary, count
      ? `${plural(count, 'number differs', 'numbers differ')} from the standard.`
      : 'These are the standard numbers.');
    app.keepEconomy();
    forecast.later();
  }
  function load(changes) {
    const unknown = applyChanges(changes);
    for (const { rows } of groups) for (const row of rows) row.read();
    changed();
    return unknown;
  }

  const presets = PRESETS.map((p) => button(p.name, { onclick() {
    load(p.changes);
    setText(about, p.about);
  } }));
  load(getChanges());
  return {
    title: 'Economy lab',
    from: { menu: 'settings' },
    about: 'Changes work at once, also in your game.',
    wide: true,
    body: [
      ...forecast.els,
      h('div.box', {}, h('div.row', {}, presets), about, summary),
      ...groups.map((g) => g.el),
      sharing(app, load),
      testTools(app),
    ],
    closed: () => forecast.stop(),
  };
}
