/** Small helpers for building the interface. */
import { icon } from './icons.js';
import { calm } from '../view/motion.js';

/**
 * Create an element: h('button.big', { onclick: fn }, 'Text', child).
 * Texts are always inserted as text, never as HTML.
 */
export function h(name, props = {}, ...children) {
  const [tag, ...classes] = name.split('.');
  const el = document.createElement(tag);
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
export const rich = (text) => text.split(/(<b>.*?<\/b>)/)
  .filter(Boolean)
  .map((part) => (part.startsWith('<b>') ? h('b', {}, part.slice(3, -4)) : part));

export const button = (label, { icon: name, tone, ...props } = {}) => h(
  `button.btn${tone ? `.${tone}` : ''}`,
  { type: 'button', ...props },
  name && icon(name),
  label && h('span', {}, label),
);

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

/** Play a short movement. */
export function animate(el, frames, duration, then) {
  if (calm()) then?.();
  else el.animate(frames, { duration }).onfinish = then;
}
