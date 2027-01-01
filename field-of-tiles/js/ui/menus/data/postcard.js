/** One picture to share: a planet on its first day and today. */
import { h } from '../../kit/dom.js';
import { GAME_TITLE } from '../../../config/texts.js';

const WIDTH = 1200, HEIGHT = 800;
const GLOBE = 520, TOP = 110; // pixels
const INK = '#f7f4e9', SOFT = '#b9c4dc', NIGHT = '#0b1a36';

/** @param {{first:HTMLCanvasElement, now:HTMLCanvasElement, text:string}} o @returns {HTMLCanvasElement} */
export function postcard({ first, now, text }) {
  const canvas = h('canvas', { width: WIDTH, height: HEIGHT });
  const context = canvas.getContext('2d');
  const write = (words, x, y, size, color = INK) => {
    context.font = `900 ${size}px Lato, sans-serif`;
    context.fillStyle = color;
    context.fillText(words, x, y);
  };
  context.fillStyle = NIGHT;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.textAlign = 'center';
  write(GAME_TITLE.toUpperCase(), WIDTH / 2, 74, 50);
  for (const [globe, name, side] of [[first, 'Day 1', -1], [now, 'Today', 1]]) {
    const x = WIDTH / 2 + (side * WIDTH) / 4;
    context.save();
    context.beginPath();
    context.arc(x, TOP + GLOBE / 2, GLOBE / 2 - 2, 0, 2 * Math.PI);
    context.clip();
    context.drawImage(globe, x - GLOBE / 2, TOP, GLOBE, GLOBE);
    context.restore();
    write(name, x, TOP + GLOBE + 40, 30, SOFT);
  }
  write(text, WIDTH / 2, HEIGHT - 50, 38);
  return canvas;
}
