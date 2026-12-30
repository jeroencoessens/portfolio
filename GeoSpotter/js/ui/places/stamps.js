// Bag → Stamps: a stamp for every real place you visited or freed animals at, by area, and one for each area where you only took photos.

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../render/base/icon.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { day, esc } from '../base/format.js';
import { amount, fold, nothingYet } from '../base/pieces.js';
import { nearestList } from './nearest.js';

const W = WORDS.stamps;

export function stampsPage({ passport, unstampedNearby }) {
  const { places, areas } = passport.data;
  const nearby = unstampedNearby();
  const stamp = (icon, hue, name, at) => `<li class="stamp hue-${hue || HUE_OF.page.stamps}"><span>${svgIcon(icon, { size: 44 })}</span><b class="two-lines">${esc(name)}</b>${day(at)}</li>`;
  const ofPlace = ({ kind, name, firstAt }) => stamp(CONFIG.POI_KINDS[kind]?.icon || 'ui:map-pin', HUE_OF.kind[kind], name, firstAt); // the pin: an old save may have a kind that's gone
  // Stamps grouped by area, the newest area first; stamps without an area at the end.
  const byArea = new Map();
  for (const [, s] of Object.entries(places).sort((a, b) => b[1].lastAt - a[1].lastAt)) {
    const key = s.area && areas[s.area] ? s.area : '';
    if (!byArea.has(key)) byArea.set(key, []);
    byArea.get(key).push(s);
  }
  const groups = [...byArea.entries()].sort(([a], [b]) => (!a ? 1 : !b ? -1 : areas[b].lastAt - areas[a].lastAt));
  const photographed = Object.entries(areas).filter(([id]) => !byArea.has(id)).map(([, area]) => area).sort((a, b) => b.firstAt - a.firstAt);

  return `
    ${groups.length ? `<div class="gifts title">${amount('ui:stamp', passport.placeCount, { size: 28, title: W.places })}${amount('ui:map-pin', passport.areaCount, { size: 28, title: W.areas })}</div>` : ''}
    ${groups.map(([key, list]) => `<h3>${esc(key ? areas[key].name : W.elsewhere)}</h3><ul class="stamps">${list.map(ofPlace).join('')}</ul>`).join('')}
    ${groups.length ? '' : nothingYet('ui:stamp', W.empty)}
    ${photographed.length ? `<h3>${W.photos}</h3><ul class="stamps">${photographed.map((a) => stamp('ui:camera', null, a.name, a.firstAt)).join('')}</ul>` : ''}
    ${nearby.length ? fold('near', 'ui:map-pin', W.near, nearestList(nearby)) : ''}`;
}
