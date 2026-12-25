// Bag → Stamps (the field passport): a stamp for every real place you visited or freed animals at, by neighbourhood, village or town, and
// one for each of those where you only took photos. Folded in: the nearest places without a stamp. Rules: core/passport.js; glue: js/app/stamps.js.

import { svgIcon } from '../../data/icons.js';
import { HUE_OF } from '../../data/theme.js';
import { WORDS } from '../../data/words.js';
import { day, esc, km, sayMany } from '../format.js';
import { drawPage } from '../page.js';
import { fold, unfold } from '../pieces.js';

const W = WORDS.stamps;

/**
 * @param {{cfg, passport, nearby:{name:string, kind:string, distanceM:number}[]}} d  nearby: the nearest places that have no stamp yet
 */
export function renderStamps(el, { cfg, passport, nearby }) {
  const { places, areas } = passport.data;
  const stamp = (icon, hue, name, under, cls = '') => `<li class="stamp hue-${hue || HUE_OF.page.stamps} ${cls}"><span>${svgIcon(icon, { size: 44 })}</span><b>${esc(name)}</b>${under}</li>`;
  const ofPlace = ({ kind, name }, ...rest) => stamp(cfg.POI_KINDS[kind]?.icon || 'ui:map-pin', HUE_OF.kind[kind], name, ...rest); // the pin: a kind that was in the game once
  // Stamps grouped by area, the newest area first; stamps without an area at the end.
  const byArea = new Map();
  for (const [, s] of Object.entries(places).sort((a, b) => b[1].lastAt - a[1].lastAt)) {
    const key = s.area && areas[s.area] ? s.area : '';
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(s);
  }
  const groups = [...byArea.entries()].sort(([a], [b]) => (!a ? 1 : !b ? -1 : areas[b].lastAt - areas[a].lastAt));
  const photographed = Object.entries(areas).filter(([id]) => !byArea.has(id)).map(([, area]) => area).sort((a, b) => b.firstAt - a.firstAt);

  const page = drawPage(el, `
    ${groups.length ? `<p class="lead"><b class="big">${sayMany(W.places, passport.placeCount)}</b>${sayMany(W.areas, passport.areaCount)}</p>` : ''}
    ${groups.map(([key, list]) => `<h3>${esc(key ? areas[key].name : W.elsewhere)}</h3><ul class="stamps">${list.map((s) => ofPlace(s, day(s.firstAt))).join('')}</ul>`).join('')}
    ${groups.length ? '' : `<p class="empty-line">${W.empty}</p>`}
    ${photographed.length ? `<h3>${W.photos}</h3><ul class="stamps">${photographed.map((a) => stamp('ui:camera', null, a.name, day(a.firstAt))).join('')}</ul>` : ''}
    ${nearby.length ? fold('near', W.near, `<ul class="stamps">${nearby.map((n) => ofPlace(n, km(n.distanceM), 'blank')).join('')}</ul>`) : ''}`);
  if (page) unfold(page);
}
