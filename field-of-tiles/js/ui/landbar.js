/** One bar for all habitable land, split by use. */
import { h } from './dom.js';
import { LAND, LAND_ROWS } from '../config/facts.js';

export function landBar() {
  const total = LAND_ROWS.reduce((sum, r) => sum + LAND[r.id], 0);
  const share = (id) => (100 * LAND[id]) / total;
  const tip = h('div.tooltip', { hidden: true, role: 'status' });
  const wrap = h('div.chart');
  const describe = (r) => `${r.name}: ${LAND[r.id]} million km², ${Math.round(share(r.id))}%`;
  const bar = h('div.landbar', {}, LAND_ROWS.map((r) => {
    const show = (e) => {
      tip.replaceChildren(h('b', {}, `${LAND[r.id]} million km²`), h('div', {}, `${r.name}, ${Math.round(share(r.id))}%`), ...(r.note ? [h('div.soft', {}, r.note)] : []));
      tip.hidden = false;
      const left = Math.min(e.currentTarget.offsetLeft, wrap.offsetWidth - tip.offsetWidth);
      tip.style.transform = `translate(${Math.max(0, left)}px, ${bar.offsetHeight + 6}px)`;
    };
    const hide = () => { tip.hidden = true; };
    return h('button', { type: 'button', 'aria-label': describe(r), style: { width: `${share(r.id)}%`, background: r.color }, onpointerenter: show, onfocus: show, onpointerleave: hide, onblur: hide }, h('span', {}, `${Math.round(share(r.id))}%`)); // hidden when it does not fit
  }));
  wrap.append(bar, tip);
  const legend = h('ul.legend', {}, LAND_ROWS.map((r) => h('li', {}, h('i', { style: { background: r.color } }), r.name)));
  const table = h('details', {}, h('summary', {}, 'As a table'), h('div.inside', {}, h('table', {},
    h('tr', {}, h('th', {}, 'Use'), h('th', {}, 'Million km²'), h('th', {}, 'Share')),
    LAND_ROWS.map((r) => h('tr', {}, h('td', {}, r.name), h('td', {}, String(LAND[r.id])), h('td', {}, `${Math.round(share(r.id))}%`))))));
  return [wrap, legend, table];
}
