// Bag → Stamps (the field passport): a stamp for every real place you visited, liberated or bore
// witness at, and a postmark for every neighbourhood, village or town where you stamped a place
// or photographed wildlife. Places nearby without a stamp show greyed out.
// Rules: core/passport.js; glue: js/app/stamps.js.

import { svgIcon } from '../../data/icons.js';
import { day, esc, km } from '../format.js';
import { drawPage } from '../page.js';
import { counted, headCard } from './parts.js';
import { AREA_NAMES } from '../../data/world-labels.js';

/**
 * @param {{cfg, passport, progress, nearby:{name:string, kind:string, distanceM:number}[]}} d
 *   nearby: places loaded around you that have no stamp yet
 */
export function renderStamps(el, { cfg, passport, progress, nearby }) {
  const { places, areas } = passport.data;
  const stamp = ([id, s]) => {
    const K = cfg.POI_KINDS[s.kind] || {}; // a kind that was in the game once
    return `<li class="stamp" style="--c:${K.color || '#5ccf6e'}" title="${esc(K.label || '')}">
      <span class="stamp-art">${svgIcon(K.icon || 'ui:map-pin', { size: 26, color: '#fff', stroke: 1.8 })}</span>
      <b>${esc(s.name)}</b>
      <small>${day(s.firstAt)}${s.count > 1 ? ` · ×${s.count}` : ''}</small>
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
      facts: [
        ['ui:lock-open', `${counted(progress.actedCount, 'liberated', 'liberated')}`],
        ['ui:paw-print', `${counted(progress.recentClearCount(), 'area')} cleared today`],
        ['ui:hourglass', `${counted(progress.coolingDownCount(), 'stop')} cooling down`],
      ],
    })}
    ${
      postmarks.length
        ? `<h3>Areas <span>${postmarks.length}</span></h3><div class="postmarks">${postmarks
            .map(
              ([, a]) => `<div class="postmark" title="${esc(AREA_NAMES[a.kind] || '')}">
                <b>${esc(a.name)}</b>${a.city ? `<span>${esc(a.city)}</span>` : ''}
                <em>${day(a.firstAt)}</em>
                <small>${a.places.length} ${a.places.length === 1 ? 'place' : 'places'} · ${a.species.length} species</small>
              </div>`
            )
            .join('')}</div>`
        : ''
    }
    ${
      groups.length
        ? groups
            .map(([key, list]) => `<h3>${esc(key ? areas[key].name : 'Elsewhere')} <span>${list.length}</span></h3><ul class="stamps">${list.map(stamp).join('')}</ul>`)
            .join('')
        : `<div class="empty-card">${svgIcon('ui:stamp', { size: 34 })}<p>Every real place you visit, free or bear witness at gets a stamp here, and every new neighbourhood, village or town a postmark.</p></div>`
    }
    ${
      nearby.length
        ? `<h3>Not stamped yet nearby <span>${nearby.length}</span></h3><ul class="stamps">${nearby
            .map((n) => {
              const { icon } = cfg.POI_KINDS[n.kind];
              return `<li class="stamp blank"><span class="stamp-art">${svgIcon(icon, { size: 26, color: '#9aa8a0', stroke: 1.8 })}</span><b>${esc(n.name)}</b><small>${km(n.distanceM)} away</small></li>`;
            })
            .join('')}</ul>`
        : ''
    }
    <p class="muted">Visit a stop, then observe every animal and plant near it to clear the area: animals come out and roam there for a while.</p>`);
}
