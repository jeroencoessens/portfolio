// Bag → Items: what you carry and how much of it, and the one thing you can do with it here: open a lost roll. Everything has one use; a tap
// on a row says which.

import { CONFIG } from '../../config.js';
import { metresToRoll } from '../../core/walking/movement.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, km, say } from '../base/format.js';
import { bar, foldOf, pebble, rollButton } from '../base/pieces.js';

const W = WORDS.items;

export function itemsPage({ inventory, progress, movement }) {
  const row = ([id, it]) => {
    const n = inventory.count(id);
    const locked = (it.minLevel || 0) > progress.level;
    const more = {
      pollen: () => bar(n / CONFIG.CORNER.POLLEN, say(W.of, n, CONFIG.CORNER.POLLEN), 'gold'),
      roll: () => `<p>${say(W.nextRoll, km(metresToRoll(movement.data, CONFIG.MOVEMENT)))}</p>`,
    }[id];
    const line = `${pebble(locked ? 'ui:lock' : it.icon, { size: 28, hue: HUE_OF.film[id] })}<span>${esc(it.label)}</span>${locked ? `<span class="small">${say(W.level, it.minLevel)}</span>` : `<b class="big">${n}</b>`}`;
    return `<li class="item${n ? '' : ' none'}">${foldOf(`data-fold="item-${id}"`, line, `<p>${esc(it.about)}</p>${more?.() || ''}`)}</li>`;
  };
  return `${rollButton(inventory.count('roll'))}<ul class="stack">${Object.entries(CONFIG.ITEMS).map(row).join('')}</ul>`;
}
