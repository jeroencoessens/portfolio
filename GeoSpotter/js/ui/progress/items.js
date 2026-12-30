// Bag → Items: the shop, and what you carry: how much of it, and what it's for.

import { CONFIG } from '../../config.js';
import { metresToRoll } from '../../core/walking/movement.js';
import { svgIcon } from '../../render/base/icon.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, km, say } from '../base/format.js';
import { amount, bar, foldLine, leadsTo, pebble, rollButton } from '../base/pieces.js';
import { shop } from './shop.js';

const W = WORDS.items;

export function itemsPage({ inventory, progress, movement }) {
  const row = ([id, it]) => {
    const n = inventory.count(id);
    const locked = (it.minLevel || 0) > progress.level;
    const toRoll = km(metresToRoll(movement.data, CONFIG.MOVEMENT));
    const more = {
      pollen: () => bar(n / CONFIG.CORNER.POLLEN, say(W.of, n, CONFIG.CORNER.POLLEN), 'gold'),
      roll: () => leadsTo(amount('ui:footprints', toRoll), svgIcon(it.icon), say(WORDS.walks.roll, toRoll)),
    }[id];
    const line = `${pebble(locked ? 'ui:lock' : it.icon, { size: 28, hue: HUE_OF.film[id] })}<span>${esc(it.label)}</span>${locked ? `<span class="small">${say(W.level, it.minLevel)}</span>` : `<b class="big">${n}</b>`}`;
    return `<li class="item${n ? '' : ' none'}">${foldLine(`data-fold="item-${id}"`, line, `<p>${esc(it.about)}</p><p class="quiet">${esc(it.from)}</p>${more?.() || ''}`)}</li>`;
  };
  return `${rollButton(inventory.count('roll'))}${shop({ inventory, progress })}<ul class="stack">${Object.entries(CONFIG.ITEMS).map(row).join('')}</ul>`;
}
