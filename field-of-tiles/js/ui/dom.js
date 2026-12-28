/** Small helpers for building the interface. No framework needed. */
import { icon } from './icons.js';

/**
 * Create an element: h('button.big', { onclick: fn }, 'Text', child).
 * Texts are always inserted as text, never as HTML.
 */
export function h(name, props = {}, ...children) {
  const [tag, ...classes] = name.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/** Game texts may contain <b>…</b>. Everything else is shown as is. */
export function rich(text) {
  return text.split(/(<b>.*?<\/b>)/).filter(Boolean).map((part) => (part.startsWith('<b>') ? h('b', {}, part.slice(3, -4)) : part));
}

export function button(label, { icon: name, tone = '', onclick, ...props } = {}) {
  return h(`button.btn${tone ? `.${tone}` : ''}`, { type: 'button', onclick, ...props }, name && icon(name), label && h('span', {}, label));
}

/**
 * Parts of a menu behind tabs, of which you see one at a time. A part is made when you open it.
 * @param {{id:string, name:string, make:() => any[]}[]} parts @param {string} shown
 */
export function tabs(parts, shown) {
  const inside = h('div.part');
  const open = (id) => {
    parts.forEach((p, i) => bar.children[i].setAttribute('aria-selected', String(p.id === id)));
    inside.replaceChildren(...parts.find((p) => p.id === id).make().flat().filter(Boolean));
    inside.closest('.scroll')?.scrollTo(0, 0);
  };
  const bar = h('div.seg.tabs', { role: 'tablist' }, parts.map(({ id, name }) => h('button', { type: 'button', role: 'tab', onclick: () => open(id) }, name)));
  open(shown);
  return [bar, inside];
}

/** 950 → "950", 1234 → "1.2k", as in the Unity HUD. */
export function short(n) {
  const a = Math.abs(n);
  if (a < 1000) return String(Math.round(n));
  const [value, unit] = a < 1e6 ? [n / 1e3, 'k'] : a < 1e9 ? [n / 1e6, 'M'] : [n / 1e9, 'B'];
  return `${Math.abs(value) < 100 ? (Math.trunc(value * 10) / 10).toString() : Math.trunc(value)}${unit}`;
}
export const full = (n) => Math.round(n).toLocaleString('en-US');
/** An estimate, in two digits: 73729 → "74,000", 1168000 → "1.2 million" */
export function approx(n) {
  const [size, name] = n >= 1e9 ? [1e9, ' billion'] : n >= 1e6 ? [1e6, ' million'] : [1, ''];
  return `${Number((n / size).toPrecision(2)).toLocaleString('en-US')}${name}`;
}
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** "40 s", "12 min", "3 h 5 min", "20 h", "3 days" */
export function duration(seconds) {
  if (seconds < 60) return `${Math.ceil(seconds)} s`;
  const minutes = Math.ceil(seconds / 60);
  const hours = Math.floor(minutes / 60), rest = hours < 10 && minutes % 60;
  if (hours >= 48) return `${Math.floor(hours / 24)} days`;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}
/** "today at 18:40" */
export function moment(time, now) {
  const day = (t) => new Date(t).toDateString();
  const date = new Date(time);
  const name = day(time) === day(now) ? 'today' : day(time) === day(now + 864e5) ? 'tomorrow' : `on ${date.toLocaleDateString('en', { weekday: 'long' })}`;
  return `${name} at ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}
export const plural = (n, one, many = `${one}s`) => `${full(n)} ${n === 1 ? one : many}`;

/** Icon with an amount, used for prices and rewards. */
export function amount(type, n, { sign = false } = {}) {
  return h(`span.amount.${type.toLowerCase()}`, {}, h('i', {}, icon(type)), h('b', {}, `${sign && n > 0 ? '+' : ''}${n < 0 ? '−' : ''}${short(Math.abs(n))}`));
}

/** Change text only when needed, so the browser has nothing to do on quiet frames. */
export function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
export function show(el, visible) {
  if (el.hidden === visible) el.hidden = !visible;
}
export function enable(el, on) {
  if (el.disabled === on) el.disabled = !on;
}

/** On an iPhone or iPad, but not started from the home screen. Browsers there delete a save after a week without a visit. */
export const forgets = () => globalThis.navigator?.standalone === false;

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
/** Play a short movement. It can start again at once, without the browser having to lay out the page in between. */
export function animate(el, frames, duration, then) {
  if (calm?.matches) then?.();
  else el.animate(frames, { duration }).onfinish = then;
}
