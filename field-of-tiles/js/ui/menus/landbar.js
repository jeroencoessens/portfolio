/** One bar for all the land we can use, split by what we use it for. */
import { h, show } from '../dom.js';
import { fold } from '../parts.js';
import { LAND, LAND_ROWS } from '../../config/facts.js';

const total = LAND_ROWS.reduce((sum, { id }) => sum + LAND[id], 0);
const share = (id) => (100 * LAND[id]) / total;
const percent = (id) => `${Math.round(share(id))}%`;
const size = (id) => `${LAND[id]} million km²`;

export function landBar() {
  const tip = h('div.tooltip', { hidden: true, role: 'status' });
  const wrap = h('div.chart');
  const hide = () => show(tip, false);
  const point = ({ id, name, note }) => ({ currentTarget }) => {
    const rows = [h('b', {}, size(id)), h('div', {}, `${name}, ${percent(id)}`), note && h('div.soft', {}, note)];
    tip.replaceChildren(...rows.filter(Boolean));
    show(tip, true);
    const left = Math.max(0, Math.min(currentTarget.offsetLeft, wrap.offsetWidth - tip.offsetWidth));
    tip.style.transform = `translate(${left}px, ${bar.offsetHeight + 6}px)`;
  };
  const bar = h('div.landbar', {}, LAND_ROWS.map((row) => h('button', {
    type: 'button',
    'aria-label': `${row.name}: ${size(row.id)}, ${percent(row.id)}`,
    style: { width: `${share(row.id)}%`, background: row.color },
    onpointerenter: point(row),
    onfocus: point(row),
    onpointerleave: hide,
    onblur: hide,
  })));
  wrap.append(bar, tip);
  const cells = (tag, texts) => h('tr', {}, texts.map((text) => h(tag, {}, text)));
  return [
    wrap,
    h('ul.legend', {}, LAND_ROWS.map(({ id, name, color }) =>
      h('li', {}, h('i', { style: { background: color } }), name, h('b', {}, percent(id))))),
    fold('As a table', h(
      'table',
      {},
      cells('th', ['Use', 'Million km²', 'Share']),
      LAND_ROWS.map(({ id, name }) => cells('td', [name, String(LAND[id]), percent(id)])),
    )),
  ];
}
