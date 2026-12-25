// The words on a frame, drawn once on a canvas each: the front (its name, what it does for the rest of nature, how big it gets, when
// you can meet it, and the print on the edge of the film) and the back (the field notes: a fact, its two types, where to look, and
// where your own photo goes).

import { DISPLAY, FRAME } from './layout.js';

const { W, H, PX } = FRAME;
const TEXT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = '"SF Mono", Menlo, ui-monospace, monospace';

function sheet(draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: W * PX, height: H * PX });
  const g = canvas.getContext('2d');
  g.scale(PX, PX);
  g.textBaseline = 'alphabetic';
  draw(g);
  return canvas;
}

/** Words in lines that fit; at most `most` of them. In the font that's set now. */
function lines(g, text, width, most = 9) {
  const out = [''];
  for (const word of text.split(' ')) {
    const longer = `${out.at(-1)} ${word}`.trim();
    if (g.measureText(longer).width <= width || !out.at(-1)) out[out.length - 1] = longer;
    else out.push(word);
  }
  return out.slice(0, most);
}

/**
 * Big words, as big as fits on two lines: sets the font too.
 * @param {{width:number, size:number, least:number, step:number, one?:number, tight?:number}} o
 *   size, least, step: from this size down to that one; one: above this size they have to fit on one line; tight: how much closer
 *   the letters stand, as a share of the size
 * @returns {{size:number, rows:string[]}}
 */
export function fitted(g, text, { width, size, least, step, one = Infinity, tight = 0 }) {
  for (; ; size -= step) {
    g.font = `800 ${size}px ${DISPLAY}`;
    g.letterSpacing = `${-size * tight}px`;
    const rows = lines(g, text, width);
    if (size <= least || (rows.length <= (size > one ? 1 : 2) && rows.every((r) => g.measureText(r).width <= width))) return { size, rows };
  }
}

/** An icon of the game (its paths, on a grid of 24) as line art. */
function icon(g, svg, x, y, size, colour) {
  g.save();
  g.translate(x, y);
  g.scale(size / 24, size / 24);
  g.strokeStyle = colour;
  g.lineWidth = 2.2;
  g.lineCap = g.lineJoin = 'round';
  const holder = document.createElement('div');
  holder.innerHTML = svg;
  for (const n of holder.querySelectorAll('path, circle, rect, line, ellipse, polyline, polygon')) {
    const v = (k) => Number(n.getAttribute(k) || 0);
    const p = n.tagName === 'path' ? new Path2D(n.getAttribute('d')) : new Path2D();
    if (n.tagName === 'circle') p.arc(v('cx'), v('cy'), v('r'), 0, 7);
    if (n.tagName === 'rect') p.roundRect(v('x'), v('y'), v('width'), v('height'), v('rx'));
    if (n.tagName === 'line') p.moveTo(v('x1'), v('y1')), p.lineTo(v('x2'), v('y2'));
    if (n.tagName === 'ellipse') p.ellipse(v('cx'), v('cy'), v('rx'), v('ry'), 0, 0, 7);
    if (n.tagName === 'polyline' || n.tagName === 'polygon') n.getAttribute('points').trim().split(/[\s,]+/).map(Number).forEach((_, i, a) => i % 2 || (i ? p.lineTo(a[i], a[i + 1]) : p.moveTo(a[i], a[i + 1])));
    g.stroke(p);
  }
  g.restore();
}

/** What a species does (data/types.js): its icon on a disc in its own colour, where the pages have it too (ui/film.js). */
function role(g, { svg, color }, x, y, r) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
  icon(g, svg, x - r * 0.64, y - r * 0.64, r * 1.28, '#ffffff');
}

const diamonds = (g, x, y, r, filled, colour) => {
  for (let i = 0; i < 4; i++) {
    const cx = x + i * r * 2.5;
    g.beginPath();
    g.moveTo(cx, y - r);
    g.lineTo(cx + r * 0.8, y);
    g.lineTo(cx, y + r);
    g.lineTo(cx - r * 0.8, y);
    g.closePath();
    g.lineWidth = r * 0.28;
    g.strokeStyle = g.fillStyle = colour;
    g.globalAlpha = i < filled ? 1 : 0.55;
    i < filled ? g.fill() : g.stroke();
  }
  g.globalAlpha = 1;
};

/**
 * @param {{name:string, sci:string, look?:string, rarity:number, role:{svg:string, color:string}, number:string, finish:{name:string},
 *          plain:boolean, facts:{svg:string, text:string}[]}} o   look: Golden, Shiny…; plain: the usual film, so it doesn't say so
 */
export const front = (o) =>
  sheet((g) => {
    // The print on the edge of the film.
    g.save();
    g.rotate(-Math.PI / 2);
    g.fillStyle = '#ff9f3d';
    g.font = `700 2.5px ${MONO}`;
    g.letterSpacing = '0.35px';
    g.fillText(`${o.number}   ▸   FIELD FILM   ▸   ${o.number}A`, -118, 10.15);
    g.fillText(`${o.number}   ▸   FIELD FILM`, -118, 91.9);
    g.restore();

    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 1.2 * PX;
    diamonds(g, 17, 9.6, 1.9, o.rarity, '#ffffff');
    role(g, o.role, 82.2, 9.9, 4.2);
    if (!o.plain) {
      g.font = `800 3.5px ${DISPLAY}`;
      g.letterSpacing = '0.45px';
      g.textAlign = 'right';
      g.fillStyle = '#ffffff';
      g.fillText(o.finish.name.toUpperCase(), 75.8, 11.1);
      g.textAlign = 'left';
    }

    g.fillStyle = '#ffffff';
    const { size, rows } = fitted(g, o.name.toUpperCase(), { width: 69, size: 12, least: 6.5, step: 0.5, one: 10, tight: 0.012 });
    const top = 108.4 - (rows.length - 1) * size * 0.88;
    rows.forEach((row, i) => g.fillText(row, 15.4, top + i * size * 0.88));
    if (o.look) {
      g.font = `800 3.9px ${DISPLAY}`;
      g.letterSpacing = '0.6px';
      g.fillText(o.look.toUpperCase(), 15.7, top - size * 0.86);
    }
    g.letterSpacing = '0px';
    g.font = `italic 500 3.6px ${TEXT}`;
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.fillText(o.sci, 15.7, 112.7);
    g.shadowBlur = 0;

    let x = 15.6;
    for (const { svg, text } of o.facts) {
      icon(g, svg, x, 115.1, 4.3, '#ffffff');
      g.font = `700 3.7px ${TEXT}`;
      g.fillStyle = '#ffffff';
      g.fillText(text, x + 5.4, 118.6);
      x += 5.4 + g.measureText(text).width + 4;
    }
  });

/**
 * @param {{name:string, notes:{title:string, text?:string, color?:string}[], finish:{name:string, about:string}, number:string, tint:string,
 *          photo?:CanvasImageSource}} o   notes: the first ones matter most; photo: the one you took; without it there's a place for it
 */
export const back = (o) =>
  sheet((g) => {
    g.fillStyle = '#171310';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#f4eee0';
    g.beginPath();
    g.roundRect(11, 3, 78, 120, 2.4);
    g.fill();
    g.fillStyle = o.tint;
    g.fillRect(16, 9, 9, 1.6);
    g.fillStyle = '#2a241d';
    let y = 17.4;
    const { size, rows } = fitted(g, o.name.toUpperCase(), { width: 38, size: 7.4, least: 4, step: 0.5 });
    for (const row of rows) {
      g.fillText(row, 16, y);
      y += size * 0.9;
    }
    g.font = `700 2.6px ${MONO}`;
    g.fillStyle = '#8b7c66';
    g.fillText(`FIELD NOTES · ${o.number}`, 16, y - 1.6);

    // Your own photo, or the place for it.
    g.save();
    g.translate(71, 24);
    g.rotate(0.05);
    if (o.photo) {
      g.shadowColor = 'rgba(0,0,0,0.3)';
      g.shadowBlur = 1.4 * PX;
      g.fillStyle = '#ffffff';
      g.fillRect(-14, -14, 28, 28);
      g.shadowBlur = 0;
      g.drawImage(o.photo, -12.6, -12.6, 25.2, 25.2);
    } else {
      g.strokeStyle = '#b8a88d';
      g.lineWidth = 0.45;
      g.setLineDash([1.8, 1.4]);
      g.strokeRect(-14, -14, 28, 28);
      g.fillStyle = '#9b8a6e';
      g.font = `600 3px ${TEXT}`;
      g.textAlign = 'center';
      ['Your own photo', 'goes here'].forEach((t, i) => g.fillText(t, 0, i * 4.2 - 0.6));
      g.textAlign = 'left';
    }
    g.restore();

    // As many notes as fit.
    g.font = `500 3.55px ${TEXT}`;
    const notes = o.notes.filter(({ text }) => text).map((note) => ({ ...note, rows: lines(g, note.text, 68) }));
    const tall = () => notes.reduce((sum, n) => sum + n.rows.length * 4.9 + 6.6, -6.6);
    while (tall() > 57 && notes.length > 1) notes.pop();
    y = 46;
    for (const { title, color, rows: text } of notes) {
      g.font = `800 3.1px ${DISPLAY}`;
      g.letterSpacing = '0.4px';
      g.fillStyle = color || '#b0502c';
      g.fillText(title.toUpperCase(), 16, y);
      g.letterSpacing = '0px';
      g.font = `500 3.55px ${TEXT}`;
      g.fillStyle = '#332c23';
      for (const row of text) g.fillText(row, 16, (y += 4.9));
      y += 6.6;
    }

    g.fillStyle = '#e6dcc6';
    g.fillRect(16, 106.5, 68, 0.4);
    g.font = `800 3.1px ${DISPLAY}`;
    g.letterSpacing = '0.4px';
    g.fillStyle = '#6d5f49';
    g.fillText(o.finish.name.toUpperCase(), 16, 110.6);
    g.letterSpacing = '0px';
    g.font = `500 2.75px ${TEXT}`;
    lines(g, o.finish.about, 68, 3).forEach((row, i) => g.fillText(row, 16, 114 + i * 3.5));
  });
