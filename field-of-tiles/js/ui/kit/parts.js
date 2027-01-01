/** The pieces that menus and messages are made of. */
import { h, button, enable, put, show } from './dom.js';
import { short } from './format.js';
import { icon } from './icons.js';
import { RARITIES } from '../../config/regions.js';
import { RESOURCES } from '../../config/resources.js';
import { SOURCES } from '../../config/facts.js';
import { calm } from '../../view/motion.js';

const PIECES = 16; // of confetti

// ── Texts ─────────────────────────────────────────────────────────────────

export const soft = (...text) => h('p.small.soft', {}, text);

export const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener' }, text);

/** Where a figure comes from. @param {string|string[]} ids keys of SOURCES */
export const sourceLine = (ids) => h(
  'p.source.soft',
  { 'aria-label': 'Source' },
  icon('book'),
  h('span', {}, [ids].flat().map((id, i) => [i > 0 && ' and ', link(SOURCES[id].url, SOURCES[id].by)])),
);

/** An icon with a number. A resource has its own colour. */
export const marked = (name, text) => h(
  'span.amount',
  { style: { '--tint': RESOURCES[name]?.color ?? 'currentColor' } },
  icon(name),
  h('b', {}, text),
);

/** Game texts may contain <b>…</b>, and an icon with a number: :SIGNUPS:+50%. Everything else is shown as is. */
export const rich = (text) => text.split(/(<b>.*?<\/b>|:[A-Za-z]+:\S*)/)
  .filter(Boolean)
  .map((part) => {
    if (part.startsWith('<b>')) return h('b', {}, part.slice(3, -4));
    const [, name, number] = part.match(/^:([A-Za-z]+):(.*)$/) ?? [];
    return name ? marked(name, number) : part;
  });

/** An amount of a resource, for prices and rewards. @param {{sign?:boolean}} o sign = with a plus */
export const amount = (type, n, { sign = false } = {}) =>
  marked(type, `${n < 0 ? '−' : sign && n > 0 ? '+' : ''}${short(Math.abs(n))}`);

/** @param {Record<string, number>} list resource -> how much */
export const amounts = (list, options) => Object.entries(list).map(([type, n]) => amount(type, n, options));
/** Show these amounts, and change something only when they are different. */
export function setAmounts(el, list, options) {
  const key = JSON.stringify(list);
  if (el.dataset.shown === key) return;
  el.dataset.shown = key;
  put(el, amounts(list, options));
}

/** A level of the player, in the shape of a tile. */
export const badge = (level) => h('b.badge', { title: `Level ${level}` }, String(level));

/** How rare an animal is: one to three gems. */
export const rarity = (name) => {
  const n = 1 + RARITIES.indexOf(name);
  return h('span.gems', { role: 'img', 'aria-label': name }, Array.from({ length: n }, () => icon('gem')));
};

// ── Buttons ───────────────────────────────────────────────────────────────

/** Only an icon. The label shows under the mouse. */
export const iconButton = (name, label, { tone, ...props } = {}) =>
  button('', { icon: name, tone: `${tone ? `${tone}.` : ''}square`, 'aria-label': label, title: label, ...props });

/** Show on a button how much of its price you have. @param {number} part 0 to 1 */
export function fill(el, part) {
  const width = `${Math.floor(100 * Math.min(1, part))}%`;
  if (el.style.getPropertyValue('--part') !== width) el.style.setProperty('--part', width);
}

/**
 * A button that shows what it costs, and fills up until you can pay it.
 * @param {string} label what you get, for screen readers
 * @param {{tone?:string, lines?:any[]}} o `lines` come before the price
 */
export function priceButton(label, onclick, { tone = 'go', lines } = {}) {
  const price = h('span.row');
  const el = h(`button.btn.price${tone ? `.${tone}` : ''}`, { onclick }, lines, price);
  let shown = '';
  /**
   * @param {Record<string, number>} cost resource -> amount
   * @param {Record<string, number>} stock what you have
   * @param {boolean} [done] you had it, so a tick replaces the price
   */
  function set(cost, stock, can, done = false) {
    const entries = Object.entries(cost), key = done ? 'done' : JSON.stringify(cost);
    if (key !== shown) {
      shown = key;
      put(price, done ? icon('check') : entries.length ? amounts(cost) : icon('gift'));
      const names = entries.map(([type, n]) => `${n} ${RESOURCES[type].name.toLowerCase()}`);
      el.setAttribute('aria-label', `${label}, ${done ? 'done' : names.join(' and ') || 'free'}`);
      el.classList.toggle('did', done);
    }
    fill(el, Math.min(...entries.map(([type, n]) => (stock[type] ?? 0) / n)));
    enable(el, can);
  }
  return { el, set };
}

// ── Blocks ────────────────────────────────────────────────────────────────

/** A part of a menu. @param {any} note at the right of the title */
export const section = (title, note, ...children) => h(
  'section',
  {},
  h('div.row.between', {}, h('h3', {}, title), note && h('span.small.soft', {}, note)),
  children,
);

/**
 * Something you can unfold. What is in it comes into view.
 * @param {any} title or [title, what stands at the end of the row]
 */
export function fold(title, inside, props = {}) {
  const [name, end] = [title].flat();
  let tapped = false; // otherwise it was open from the start
  const onclick = () => { tapped = true; };
  const el = h(
    'details',
    props,
    h('summary', { onclick }, h('span', {}, name), end, icon('next')),
    h('div.inside', {}, inside),
  );
  el.addEventListener('toggle', () => {
    if (!tapped || !el.open) return;
    el.firstChild.scrollIntoView({ block: 'nearest' }); // another one that folded can have moved it
    el.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  });
  return el;
}

/** A row that leads to another menu. @param {number} [count] of what waits there */
export const entry = (name, title, onclick, count = 0) => h(
  'button.item.entry',
  { onclick },
  sign(name),
  h('b', {}, title),
  count > 0 && h('span.count', {}, String(count)),
  icon('next'),
);

/** A question mark, and the explanation that it unfolds. @returns {Element[]} place them where they fit */
export function why(text, label = 'What is this?') {
  const answer = h('p.small.soft.answer', { hidden: true }, rich(text));
  const ask = button('', { icon: 'help', tone: 'plain.why', 'aria-label': label, 'aria-expanded': 'false', onclick() {
    show(answer, answer.hidden);
    ask.setAttribute('aria-expanded', String(!answer.hidden));
  } });
  return [ask, answer];
}

/** A sign where other rows have a picture. */
export const sign = (name) => h('span.sign', {}, icon(name));

/**
 * A card in a grid of them: a picture with a name.
 * @param {{onclick?:() => void, sign?:string, tone?:string, kind?:string}} o
 *   With `onclick` the whole card is a button, and `sign` in the corner says what it does
 */
export const card = (image, title, lines, { onclick, sign: does, tone, kind, ...props } = {}) => h(
  `${onclick ? 'button' : 'div'}.tile${kind ? `.${kind}` : ''}`,
  { onclick, ...props },
  h('span.pic', {}, image, does && h(`span.does${tone ? `.${tone}` : ''}`, {}, icon(does))),
  h('b', {}, title),
  lines,
);
export const cards = (...list) => h('div.cards', {}, list);

/** A card for a number. @param {any} value also something that changes later */
export const figure = (image, value, lines, props) => card(image, value, lines, { kind: 'figure', ...props });

/** The number that counts most in a menu, with what it is about. @param {any[]} more at the end of the line */
export const hero = (value, text, { icon: name, ...props } = {}, ...more) => h(
  'p.hero', props, name && icon(name), h('strong', {}, value), h('span', {}, text),
  more.length > 0 && h('span.end', {}, more),
);

/** A bar that fills. @param {number} part 0 to 1 */
export const meter = (part = 0, props = {}) => setMeter(h('div.meter', props, h('i')), part);
export function setMeter(el, part) {
  const { style } = el.firstChild, width = `${(100 * part).toFixed(1)}%`;
  if (style.width !== width) style.width = width;
  return el;
}

/** It bursts out of one point. */
export const confetti = () => h('div.confetti', {}, Array.from({ length: PIECES }, (_, i) =>
  h('i', { style: { '--turn': `${(360 * i) / PIECES}deg`, '--far': `${90 + 45 * (i % 3)}px` } })));

/** A mark for each of a few steps, of which some are done. */
export const marks = (total = 0, done = 0) => setMarks(h('div.steps', { 'aria-hidden': 'true' }), total, done);
export function setMarks(el, total, done) {
  if (el.children.length !== total) put(el, Array.from({ length: total }, () => h('i')));
  [...el.children].forEach((mark, i) => mark.classList.toggle('on', i < done));
  return el;
}

/** A button of a group along the edge of the screen: only an icon. The title shows under the mouse. */
export const tool = (name, label, { title = label, ...props } = {}) =>
  h('button.tool', { 'aria-label': label, title, ...props }, icon(name));

// ── Choices ───────────────────────────────────────────────────────────────

/** A switch. @param {(on:boolean) => void} change */
export const toggle = (label, checked, change) => h(
  'label.check',
  {},
  h('span', {}, label),
  h('input', { type: 'checkbox', checked, onchange: (e) => change(e.target.checked) }),
);

/** Mark one button of a group as the chosen one. */
export function press(button) {
  for (const b of button.parentElement.children) b.setAttribute('aria-pressed', String(b === button));
}

/**
 * Buttons of which one is chosen.
 * @param {{id:any, name:any, tone?:string}[]} options the name can also be a picture
 * @param {(id:any) => void} pick
 * @param {'seg'|'pictures'} kind
 */
export const choice = (label, options, chosen, pick, kind = 'seg') => h(
  `div.${kind}`,
  { role: 'group', 'aria-label': label },
  options.map(({ id, name, tone }) => h(tone ? `button.${tone}` : 'button', {
    'aria-pressed': String(id === chosen),
    onclick: (e) => {
      press(e.currentTarget);
      pick(id);
    },
  }, name)),
);

/**
 * Parts of a menu behind tabs, of which you see one at a time. A part is made when you open it.
 * A single one has no tab.
 * @param {{id:string, name:string, make:() => any[]}[]} parts
 */
export function tabs(parts, shown) {
  const inside = h('div.part');
  const open = (id) => {
    parts.forEach((p, i) => bar.children[i].setAttribute('aria-selected', String(p.id === id)));
    put(inside, parts.find((p) => p.id === id).make());
    inside.closest('.scroll')?.scrollTo(0, 0);
  };
  const bar = h(
    'div.seg.tabs',
    { role: 'tablist' },
    parts.map(({ id, name }) => h('button', { role: 'tab', onclick: () => open(id) }, name)),
  );
  open(shown);
  return parts.length > 1 ? [bar, inside] : inside;
}
