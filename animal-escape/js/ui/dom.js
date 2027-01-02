/** Small helpers to make elements. */
import { FACES, ICONS } from '../config/icons.js';

/**
 * @param {string} tag with classes, like 'button.round.gold'
 * @param {object} [props] `on` holds listeners, `style` variables; everything else is an attribute
 * @param {...(Node | string | null)} children
 * @returns {HTMLElement}
 */
export function el(tag, props = {}, ...children) {
  const [name, ...classes] = tag.split('.'), node = document.createElement(name || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'on') for (const [type, listen] of Object.entries(value)) node.addEventListener(type, listen);
    else if (key === 'style') for (const [property, v] of Object.entries(value)) node.style.setProperty(property, v);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

/** A pictogram. @param {string} name of config/icons.js, or a number from 1 to 6 for the side of a die */
export function icon(name, className = '') {
  const paths = typeof name === 'number' ? FACES[name - 1] : ICONS[name];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon ${className}`);
  for (const d of [paths].flat()) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** A button that only is a picture still says what it is. */
export function button(classes, { label, ...props } = {}, ...children) {
  return el(`button.${classes}`, { type: 'button', ...(label ? { 'aria-label': label, title: label } : {}), ...props }, ...children);
}

const HOLD = 420; // milliseconds until a press is a hold: also in css/hud.css
/**
 * A button you can also hold.
 * @param {HTMLElement} node @param {{tap:() => void, hold:() => void, release?:() => void}} on hold: after a moment; release: after that, when you let go
 */
export function press(node, { tap, hold, release = () => {} }) {
  let timer = 0, held = false;
  const end = () => {
    clearTimeout(timer);
    node.classList.remove('down');
    if (held) release();
  };
  node.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    held = false;
    node.classList.add('down');
    timer = setTimeout(() => {
      held = true;
      hold();
    }, HOLD);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(type, end);
  node.addEventListener('contextmenu', (event) => event.preventDefault());
  node.addEventListener('click', () => {
    if (!held) tap();
    held = false;
  });
}

/** 950, 12.4K, 3.1M: always short. */
export function short(n) {
  const units = ['', 'K', 'M', 'B', 'T'];
  let i = 0, value = n;
  while (value >= 1000 && i < units.length - 1 && !(i === 0 && value < 10000)) {
    value /= 1000;
    i++;
  }
  if (i === 0) return String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ' ');
  return `${value >= 100 ? Math.floor(value) : Math.floor(value * 10) / 10}${units[i]}`;
}
/** Seconds as 1:05, or 2:05:00. */
export function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, rest = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`;
}

/** Play an animation of the style sheet again. */
export function again(node, name) {
  node.classList.remove(name);
  void node.offsetWidth;
  node.classList.add(name);
}
