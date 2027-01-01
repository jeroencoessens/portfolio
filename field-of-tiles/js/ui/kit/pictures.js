/**
 * Pictures of people, animals, vehicles and buildings in menus and on the globe, and of the planet itself.
 * Making one takes a moment, so a menu opens at once and they appear one by one.
 */
import { h } from './dom.js';
import { portrait, drawn, closeStudio } from '../../view/pictures/portraits.js';
import { photograph } from '../../view/pictures/space.js';

const LINGER = 60; // frames without a new picture until the graphics memory is freed
const SPEND = 5; // milliseconds per frame, at least one picture
const waiting = [];
let quiet = 0;

/**
 * Every one is made only once.
 * @param {'person'|'player'|'animal'|'vehicle'|'building'|'thing'|'photo'|'cover'} kind
 * @param {string|object} id see portraits.js
 * @param {string} [alt]
 */
export function picture(kind, id, alt = '') {
  const img = h('img', { alt });
  if (drawn(kind, id)) img.src = portrait(kind, id);
  else waiting.push({ el: img, make: () => { img.src = portrait(kind, id); } });
  return img;
}

/** The planet from space, as it is now. @param {object} show see space.js @param {number} size in pixels */
export function fromSpace(view, show, size = 192) {
  const canvas = h('canvas', { width: size, height: size });
  waiting.push({ el: canvas, make: () => photograph(view, canvas.getContext('2d'), show) });
  return canvas;
}

/** Called every frame: makes the next ones. */
export function drawPictures() {
  if (!waiting.length) {
    if (quiet <= LINGER && quiet++ === LINGER) closeStudio();
    return;
  }
  quiet = 0;
  const end = performance.now() + SPEND;
  while (waiting.length && performance.now() < end) {
    const { el, make } = waiting.shift();
    if (el.isConnected) make(); // otherwise its menu is closed already
  }
}
