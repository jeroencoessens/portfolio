// The icons of data/screens/icons.js, drawn: one path each, on a grid of 24.

import { ICONS, STROKE } from '../../data/screens/icons.js';

const GRID = 24;
const pathOf = (key) => ICONS[key] ?? ICONS['ui:sparkles'];

/** As HTML. title: for screen readers; without one they pass it by */
export function svgIcon(key, { size = 24, color = 'currentColor', stroke = STROKE, title = '', cls = '' } = {}) {
  return `<svg${cls && ` class="${cls}"`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GRID} ${GRID}" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="${!title}" role="img">${title && `<title>${title}</title>`}<path d="${pathOf(key)}" /></svg>`;
}

/** On a canvas, with its top left at x, y. fill: the colour inside its lines, or null. */
export function drawIcon(g, key, x, y, size, color, stroke = STROKE, fill = null) {
  const path = new Path2D(pathOf(key));
  g.save();
  g.translate(x, y);
  g.scale(size / GRID, size / GRID);
  Object.assign(g, { strokeStyle: color, fillStyle: fill, lineWidth: stroke, lineCap: 'round', lineJoin: 'round' });
  if (fill) g.fill(path);
  g.stroke(path);
  g.restore();
}
