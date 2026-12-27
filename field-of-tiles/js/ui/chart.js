/** A small line chart with a crosshair, a tooltip and keyboard support. */
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const SURFACE = '#31352a'; // the box behind the chart, --raised in style.css
const M = { left: 44, right: 14, top: 14, bottom: 26 };
const s = (tag, attrs, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};

/** Round axis steps: 1, 2, 5, 10, 20, 50 ... */
function ticks(max, count = 4) {
  const raw = max / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * base).find((v) => v >= raw);
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => i * step);
}

/**
 * @param {{label:string, x:(v:number)=>string, y:(v:number)=>string}} o texts
 * @returns {{el:HTMLElement, draw:(series:{name:string,color:string,points:{x:number,y:number}[]}[])=>void}}
 */
export function lineChart({ label, x: formatX, y: formatY }) {
  const svg = s('svg', { role: 'img', tabindex: '0', 'aria-label': label });
  const tip = h('div.tooltip', { hidden: true });
  const el = h('div.chart', {}, svg, tip);
  let series = [], scale = null, at = -1;

  function draw(next = series) {
    series = next;
    const width = el.clientWidth || 380, height = 210;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.replaceChildren();
    if (!series.length) return;
    const all = series.flatMap((l) => l.points);
    const maxX = Math.max(...all.map((p) => p.x)), rows = ticks(Math.max(1, ...all.map((p) => p.y)) * 1.04);
    const maxY = Math.max(rows.at(-1), ...all.map((p) => p.y)) * 1.02;
    const px = (v) => M.left + (v / maxX) * (width - M.left - M.right), py = (v) => height - M.bottom - (v / maxY) * (height - M.top - M.bottom);
    scale = { px, py, maxX, width, height };
    for (const v of rows) svg.append(s('line', { x1: M.left, x2: width - M.right, y1: py(v), y2: py(v), stroke: v ? '#3d4234' : '#5d6350', 'stroke-width': 1 }), s('text', { x: M.left - 8, y: py(v) + 4, 'text-anchor': 'end' }, formatY(v)));
    for (const v of ticks(maxX / 60, width < 360 ? 2 : 5)) svg.append(s('text', { x: px(v * 60), y: height - 6, 'text-anchor': v === 0 ? 'start' : v * 60 > maxX * 0.95 ? 'end' : 'middle' }, formatX(v * 60)));
    scale.cross = s('line', { y1: M.top, y2: height - M.bottom, stroke: '#bfc3ae', 'stroke-width': 1, visibility: 'hidden' });
    svg.append(scale.cross);
    for (const { points, color } of series) {
      svg.append(s('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(''), fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
      const last = points.at(-1);
      svg.append(s('circle', { cx: px(last.x), cy: py(last.y), r: 4.5, fill: color, stroke: SURFACE, 'stroke-width': 2 }));
    }
    scale.dots = series.map(({ color }) => s('circle', { r: 4.5, fill: color, stroke: SURFACE, 'stroke-width': 2, visibility: 'hidden' }));
    svg.append(...scale.dots);
    // Name the end values when they do not collide.
    const ends = series.map((l) => l.points.at(-1));
    if (series.length === 1 || Math.abs(py(ends[0].y) - py(ends[1].y)) > 20) ends.forEach((p) => svg.append(s('text', { class: 'end', x: px(p.x) - 9, y: py(p.y) - 8, 'text-anchor': 'end' }, formatY(p.y))));
  }

  function point(index) {
    const n = series[0]?.points.length ?? 0;
    if (!n) return;
    at = Math.max(0, Math.min(n - 1, index));
    const { px, py, cross, dots, width } = scale;
    const x = px(series[0].points[at].x);
    cross.setAttribute('x1', x);
    cross.setAttribute('x2', x);
    cross.setAttribute('visibility', 'visible');
    series.forEach((l, i) => {
      const p = l.points[Math.min(at, l.points.length - 1)];
      dots[i].setAttribute('cx', px(p.x));
      dots[i].setAttribute('cy', py(p.y));
      dots[i].setAttribute('visibility', 'visible');
    });
    tip.replaceChildren(h('div.soft', {}, `After ${formatX(series[0].points[at].x)}`), ...series.map((l) => h('div', {}, h('i', { style: { background: l.color } }), h('b', {}, formatY(l.points[Math.min(at, l.points.length - 1)].y)), h('span.soft', {}, l.name))));
    tip.hidden = false;
    tip.style.transform = `translate(${x + 12 + tip.offsetWidth > width ? x - tip.offsetWidth - 12 : x + 12}px, 8px)`;
  }
  const leave = () => {
    tip.hidden = true;
    scale?.cross.setAttribute('visibility', 'hidden');
    scale?.dots.forEach((d) => d.setAttribute('visibility', 'hidden'));
    at = -1;
  };
  svg.addEventListener('pointermove', (e) => {
    if (!scale) return;
    const x = ((e.clientX - svg.getBoundingClientRect().left - M.left) / (scale.width - M.left - M.right)) * scale.maxX;
    const { points } = series[0];
    point(points.reduce((best, p, i) => (Math.abs(p.x - x) < Math.abs(points[best].x - x) ? i : best), 0));
  });
  svg.addEventListener('pointerleave', leave);
  svg.addEventListener('blur', leave);
  svg.addEventListener('focus', () => svg.matches(':focus-visible') && point(at < 0 ? Infinity : at));
  svg.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    point(at + move);
  });
  return { el, draw };
}
