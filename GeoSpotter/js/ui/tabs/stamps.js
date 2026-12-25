// Bag → Stamps (the field passport): a stamp for every real place you visited or freed animals at, and a postmark for every
// neighbourhood, village or town where you stamped a place or photographed wildlife. Then the nearest places without a stamp.
// Rules: core/passport.js; glue: js/app/stamps.js.

import { svgIcon } from '../../data/icons.js';
import { day, esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { headCard } from './parts.js';

/**
 * @param {{cfg, passport, nearby:{name:string, kind:string, distanceM:number}[]}} d  nearby: the nearest places that have no stamp yet
 */
export function renderStamps(el, { cfg, passport, nearby }) {
  const { places, areas } = passport.data;
  const stamp = ([id, s]) => {
    const K = cfg.POI_KINDS[s.kind] || {}; // a kind that was in the game once
    return `<li class="stamp" style="--c:${K.color || '#5ccf6e'}" title="${esc(K.label || '')}">
      <span class="stamp-art">${svgIcon(K.icon || 'ui:map-pin', { size: 34, color: '#fff', stroke: 1.8 })}</span>
      <b>${esc(s.name)}</b>
      <span>${day(s.firstAt)}</span>
    </li>`;
  };
  // Stamps grouped by area, the newest area first; stamps without an area at the end.
  const byArea = new Map();
  for (const entry of Object.entries(places).sort((a, b) => b[1].lastAt - a[1].lastAt)) {
    const key = entry[1].area && areas[entry[1].area] ? entry[1].area : '';
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(entry);
  }
  const groups = [...byArea.entries()].sort(([a], [b]) => (!a ? 1 : !b ? -1 : areas[b].lastAt - areas[a].lastAt));
  const postmarks = Object.entries(areas).sort((a, b) => b[1].firstAt - a[1].firstAt);

  drawPage(el, `
    ${headCard({
      color: '#c0392b',
      mark: svgIcon('ui:stamp', { size: 30 }),
      title: `${passport.placeCount} ${passport.placeCount === 1 ? 'place' : 'places'} stamped`,
      sub: `in ${passport.areaCount} ${passport.areaCount === 1 ? 'area' : 'areas'}`,
    })}
    ${
      postmarks.length
        ? `<div class="postmarks">${postmarks.map(([, a]) => `<div class="postmark"><b>${esc(a.name)}</b><span>${day(a.firstAt)}</span></div>`).join('')}</div>`
        : ''
    }
    ${
      groups.length
        ? groups
            .map(([key, list]) => `<h3>${esc(key ? areas[key].name : 'Elsewhere')}</h3><ul class="stamps">${list.map(stamp).join('')}</ul>`)
            .join('')
        : `<div class="empty-card">${svgIcon('ui:stamp', { size: 40 })}<p>Every real place you visit gives a stamp, and every new area a postmark.</p></div>`
    }
    ${
      nearby.length
        ? `<h3>Near you</h3><ul class="stamps">${nearby
            .map((n) => {
              const { icon } = cfg.POI_KINDS[n.kind];
              return `<li class="stamp blank"><span class="stamp-art">${svgIcon(icon, { size: 34, color: '#9aa8a0', stroke: 1.8 })}</span><b>${esc(n.name)}</b><span>${km(n.distanceM)}</span></li>`;
            })
            .join('')}</ul>`
        : ''
    }`);
}
