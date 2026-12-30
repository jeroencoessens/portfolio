/** A small line chart with a crosshair, a tooltip and keyboard support. The colours of the frame are in menus.css. */
import { h, show } from '../dom.js';

const NS = 'http://www.w3.org/2000/svg';
const HEIGHT = 210;
const EDGE = { left: 44, right: 14, top: 14, bottom: 26 };
const APART = 20; // pixels between two end values that can both have a label

const svgEl = (tag, attributes, text) => {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  if (text !== undefined) el.textContent = text;
  return el;
};

/** Round steps for an axis: 1, 2, 5, 10, 20, 50 ... */
function ticks(max, count) {
  const raw = max / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * base).find((v) => v >= raw);
  return Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => i * step);
}

/**
 * @typedef {{name:string, color:string, points:{x:number, y:number}[]}} Line
 * @param {{label:string, x:(v:number) => string, y:(v:number) => string}} texts x in seconds
 * @returns {{el:HTMLElement, draw:(lines:Line[]) => void}}
 */
export function lineChart({ label, x: formatX, y: formatY }) {
  const svg = svgEl('svg', { role: 'img', tabindex: '0', 'aria-label': label });
  const tip = h('div.tooltip', { hidden: true });
  const el = h('div.chart', {}, svg, tip);
  let lines = [], at = -1;
  let frame = null; // { px, py, maxX, width, cross, dots }

  function draw(next) {
    lines = next;
    const width = el.clientWidth || 380;
    const points = lines.flatMap((l) => l.points);
    const maxX = Math.max(...points.map((p) => p.x)), highest = Math.max(1, ...points.map((p) => p.y));
    const rows = ticks(highest * 1.04, 4);
    const maxY = Math.max(rows.at(-1), highest) * 1.02;
    const px = (v) => EDGE.left + (v / maxX) * (width - EDGE.left - EDGE.right);
    const py = (v) => HEIGHT - EDGE.bottom - (v / maxY) * (HEIGHT - EDGE.top - EDGE.bottom);
    svg.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`);

    const grid = rows.flatMap((v) => [
      svgEl('line', { class: v ? 'grid' : 'axis', x1: EDGE.left, x2: width - EDGE.right, y1: py(v), y2: py(v) }),
      svgEl('text', { x: EDGE.left - 8, y: py(v) + 4, 'text-anchor': 'end' }, formatY(v)),
    ]);
    const times = ticks(maxX / 60, width < 360 ? 2 : 5).map((minute) => {
      const v = minute * 60;
      const anchor = v === 0 ? 'start' : v > maxX * 0.95 ? 'end' : 'middle';
      return svgEl('text', { x: px(v), y: HEIGHT - 6, 'text-anchor': anchor }, formatX(v));
    });
    const cross = svgEl('line', { class: 'cross', y1: EDGE.top, y2: HEIGHT - EDGE.bottom });
    const paths = lines.map(({ points: list, color }) => svgEl('path', {
      d: list.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(1)} ${py(p.y).toFixed(1)}`).join(''),
      stroke: color,
    }));
    const ends = lines.map((l) => l.points.at(-1));
    const dot = (p, props) => svgEl('circle', { r: 4.5, cx: px(p.x), cy: py(p.y), ...props });
    const last = lines.map(({ color }, i) => dot(ends[i], { fill: color }));
    const dots = lines.map(({ color }, i) => dot(ends[i], { fill: color, class: 'at' }));
    const name = ({ x, y }) =>
      svgEl('text', { class: 'end', x: px(x) - 9, y: py(y) - 8, 'text-anchor': 'end' }, formatY(y));
    const labels = ends.length === 1 || Math.abs(py(ends[0].y) - py(ends[1].y)) > APART ? ends.map(name) : [];
    frame = { px, py, maxX, width, cross, dots };
    svg.replaceChildren(...grid, ...times, cross, ...paths, ...last, ...dots, ...labels);
    leave();
  }

  function point(index) {
    if (!frame) return;
    const { px, py, cross, dots, width } = frame;
    at = Math.max(0, Math.min(lines[0].points.length - 1, index));
    const values = lines.map((l) => l.points[Math.min(at, l.points.length - 1)]);
    const x = px(values[0].x);
    cross.setAttribute('x1', x);
    cross.setAttribute('x2', x);
    values.forEach((p, i) => {
      dots[i].setAttribute('cx', px(p.x));
      dots[i].setAttribute('cy', py(p.y));
    });
    tip.replaceChildren(
      h('div.soft', {}, `After ${formatX(values[0].x)}`),
      ...lines.map(({ name, color }, i) => h(
        'div',
        {},
        h('i', { style: { background: color } }),
        h('b', {}, formatY(values[i].y)),
        h('span.soft', {}, name),
      )),
    );
    svg.classList.add('reading');
    show(tip, true);
    const right = x + 12 + tip.offsetWidth <= width;
    tip.style.transform = `translate(${right ? x + 12 : x - tip.offsetWidth - 12}px, 8px)`;
  }

  function leave() {
    at = -1;
    svg.classList.remove('reading');
    show(tip, false);
  }

  svg.addEventListener('pointermove', (e) => {
    if (!frame) return;
    const inside = frame.width - EDGE.left - EDGE.right;
    const x = ((e.clientX - svg.getBoundingClientRect().left - EDGE.left) / inside) * frame.maxX;
    const off = lines[0].points.map((p) => Math.abs(p.x - x));
    point(off.indexOf(Math.min(...off)));
  });
  svg.addEventListener('pointerleave', leave);
  svg.addEventListener('blur', leave);
  svg.addEventListener('focus', () => svg.matches(':focus-visible') && point(at < 0 ? Infinity : at));
  svg.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    point(at + step);
  });
  return { el, draw };
}
