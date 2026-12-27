// The nearest places of some kind, on a page: tap one, and the map turns there.

import { CONFIG, madeUp } from '../../config.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { esc, km } from '../base/format.js';
import { pebble } from '../base/pieces.js';

/** @param {{id:string, name:string, kind:string, distanceM:number}[]} places  the nearest first */
export function nearestList(places) {
  const row = ({ id, name, kind, distanceM }) => {
    const { icon } = CONFIG.POI_KINDS[kind];
    const note = madeUp({ kind })?.LABEL;
    const words = `<span class="row-words">${esc(name)}${note ? `<small>${note}</small>` : ''}</span>`;
    return `<li><button type="button" class="toy tile row" data-face="${esc(id)}">${pebble(icon, { hue: HUE_OF.kind[kind] })}${words}<b>${km(distanceM)}</b></button></li>`;
  };
  return `<ul class="stack">${places.map(row).join('')}</ul>`;
}
