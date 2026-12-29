/**
 * Pictures of people, animals, vehicles and buildings in menus and on the globe. Making one takes a moment,
 * so a menu opens at once and they appear one by one. Every picture is made only once.
 */
import { h } from './dom.js';
import { portrait, drawn, closeStudio } from '../view/portraits.js';

const LINGER = 60; // frames without a new picture until the graphics memory is freed
const SPEND = 5; // milliseconds per frame, at least one picture
const waiting = [];
let quiet = 0;

/**
 * @param {'person'|'player'|'animal'|'vehicle'|'building'} kind
 * @param {string|object} id see portraits.js
 * @param {string} [alt]
 */
export function picture(kind, id, alt = '') {
  const img = h('img', { alt });
  if (drawn(kind, id)) img.src = portrait(kind, id);
  else waiting.push({ img, kind, id });
  return img;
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
    const { img, kind, id } = waiting.shift();
    if (img.isConnected) img.src = portrait(kind, id); // otherwise its menu is closed already
  }
}
