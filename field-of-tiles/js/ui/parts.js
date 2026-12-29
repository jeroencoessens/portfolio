/** The pieces that menus and messages are made of. */
import { h } from './dom.js';
import { short } from './format.js';
import { icon } from './icons.js';
import { RESOURCES } from '../config/content.js';
import { SOURCES } from '../config/facts.js';

// ── Texts ─────────────────────────────────────────────────────────────────

export const soft = (...text) => h('p.small.soft', {}, text);

export const link = (url, text) => h('a', { href: url, target: '_blank', rel: 'noopener' }, text);

/** Where a figure comes from. @param {string|string[]} ids keys of SOURCES */
export const sourceLine = (ids) => soft(
  Array.isArray(ids) ? 'Sources: ' : 'Source: ',
  [ids].flat().map((id, i) => [i > 0 && ' and ', link(SOURCES[id].url, SOURCES[id].by)]),
);

/** An amount of a resource, for prices and rewards. @param {{sign?:boolean}} o sign = with a plus */
export const amount = (type, n, { sign = false } = {}) => h(
  'span.amount',
  { style: { '--tint': RESOURCES[type].color } },
  icon(type),
  h('b', {}, `${n < 0 ? '−' : sign && n > 0 ? '+' : ''}${short(Math.abs(n))}`),
);

/** @param {Record<string, number>} list resource -> how much */
export const amounts = (list, options) => Object.entries(list).map(([type, n]) => amount(type, n, options));

// ── Blocks ────────────────────────────────────────────────────────────────

/** A part of a menu. @param {any} note at the right of the title */
export const section = (title, note, ...children) => h(
  'section',
  {},
  h('div.row.between', {}, h('h3', {}, title), note && h('span.small.soft', {}, note)),
  children,
);

/** Something you can unfold. */
export const fold = (title, inside, props = {}) =>
  h('details', props, h('summary', {}, title), h('div.inside', {}, inside));

/** A sign where other rows have a picture. */
export const sign = (name, kind) => h(`span.sign${kind ? `.${kind}` : ''}`, {}, icon(name));

/**
 * A row in a list.
 * @param {Element} image a picture or a sign
 * @param {{kind?:string, action?:Element, id?:string}} o action = the button at the end
 */
export const item = (image, title, lines, { kind, action, ...props } = {}) => h(
  `div.item${kind ? `.${kind}` : ''}`,
  props,
  image,
  h('div', {}, h('b', {}, title), lines),
  action,
);

/** A bar that fills. @param {number} part 0 to 1 */
export function meter(part = 0, props = {}) {
  const el = h('div.meter', props, h('i'));
  setMeter(el, part);
  return el;
}
export function setMeter(el, part) {
  const width = `${(100 * part).toFixed(1)}%`;
  const { style } = el.firstChild;
  if (style.width !== width) style.width = width;
}

/** A mark for each of a few steps, of which some are done. */
export const marks = () => h('div.steps', { 'aria-hidden': 'true' });
export function setMarks(el, total, done) {
  if (el.children.length !== total) el.replaceChildren(...Array.from({ length: total }, () => h('i')));
  [...el.children].forEach((mark, i) => mark.classList.toggle('on', i < done));
}

/** A button of a group along the edge of the screen: an icon above its name. */
export const tool = (name, label, props) =>
  h('button.tool', { type: 'button', ...props }, icon(name), h('span', {}, label));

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
 * @param {{id:any, name:any}[]} options the name can also be a picture
 * @param {(id:any) => void} pick
 * @param {'seg'|'pictures'} kind
 */
export const choice = (label, options, chosen, pick, kind = 'seg') => h(
  `div.${kind}`,
  { role: 'group', 'aria-label': label },
  options.map(({ id, name }) => h('button', {
    type: 'button',
    'aria-pressed': String(id === chosen),
    onclick: (e) => {
      press(e.currentTarget);
      pick(id);
    },
  }, name)),
);

/**
 * Parts of a menu behind tabs, of which you see one at a time. A part is made when you open it.
 * @param {{id:string, name:string, make:() => any[]}[]} parts
 */
export function tabs(parts, shown) {
  const inside = h('div.part');
  const open = (id) => {
    parts.forEach((p, i) => bar.children[i].setAttribute('aria-selected', String(p.id === id)));
    inside.replaceChildren(...parts.find((p) => p.id === id).make().flat().filter(Boolean));
    inside.closest('.scroll')?.scrollTo(0, 0);
  };
  const bar = h(
    'div.seg.tabs',
    { role: 'tablist' },
    parts.map(({ id, name }) => h('button', { type: 'button', role: 'tab', onclick: () => open(id) }, name)),
  );
  open(shown);
  return [bar, inside];
}
