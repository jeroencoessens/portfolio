/** Small helpers for building the interface. */
import { icon } from './icons.js';
import { calm } from '../../view/motion.js';

/** Children can be in lists, and what is not there is left out. */
const there = (children) => children.flat(3).filter((c) => c !== null && c !== undefined && c !== false);

/**
 * Create an element: h('button.big', { onclick: fn }, 'Text', child).
 * Texts are always inserted as text, never as HTML.
 */
export function h(name, props = {}, ...children) {
  const [tag, ...classes] = name.split('.');
  const el = document.createElement(tag);
  if (classes.length) el.className = classes.join(' ');
  if (tag === 'button') el.type = 'button';
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'style') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else if (key in el && typeof value !== 'string') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...there(children));
  return el;
}
/** Put these inside, and nothing else. */
export const put = (el, ...children) => el.replaceChildren(...there(children));

export const button = (label, { icon: name, tone, ...props } = {}) =>
  h(`button.btn${tone ? `.${tone}` : ''}`, props, name && icon(name), label && h('span', {}, label));
/** Only an icon, without a background. */
export const plainButton = (name, label, onclick) =>
  button('', { icon: name, tone: 'plain', 'aria-label': label, onclick });

/** These change something only when needed, so the browser has nothing to do on quiet frames. */
export function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
export function show(el, visible) {
  if (el.hidden === visible) el.hidden = !visible;
}
export function enable(el, on) {
  if (el.disabled === on) el.disabled = !on;
}
/** For a button that stays pressed. */
export function setPressed(el, on) {
  if (el.getAttribute('aria-pressed') !== String(on)) el.setAttribute('aria-pressed', String(on));
}

/** Larger for a moment, to be noticed. */
export const bounce = (el, size = 1.2) =>
  animate(el, [{ transform: 'none' }, { transform: `scale(${size})`, offset: 0.35 }, { transform: 'none' }], 280);

/** Play a short movement. */
export function animate(el, frames, duration, then) {
  if (calm()) then?.();
  else el.animate(frames, { duration }).onfinish = then;
}
