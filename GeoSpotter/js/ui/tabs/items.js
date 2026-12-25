// Bag → Items: what you carry and how much of it, and the one thing you can do with it here: open a lost roll. Everything has one use; a tap
// on a row says which.

import { metresToRoll } from '../../core/rolls.js';
import { WORDS } from '../../data/words.js';
import { esc, km, say } from '../format.js';
import { drawPage } from '../page.js';
import { bar, foldOf, pebble, rollButton, unfold } from '../pieces.js';

const W = WORDS.items;

/**
 * @param {{cfg, inventory, progress, movement}} d
 * @param {{openRolls:()=>void}} on
 */
export function renderItems(el, { cfg, inventory, progress, movement }, on) {
  const row = ([id, it]) => {
    const n = inventory.count(id);
    const locked = (it.minLevel || 0) > progress.level;
    const more = {
      pollen: () => bar(n / cfg.BLOOM.POLLEN, say(W.of, n, cfg.BLOOM.POLLEN), 'sun'),
      roll: () => `<p>${say(W.nextRoll, km(metresToRoll(movement.data, cfg.MOVEMENT)))}</p>`,
    }[id];
    const line = `${pebble(locked ? 'ui:lock' : it.icon, { size: 28 })}<span>${esc(it.label)}</span>${locked ? `<span class="small">${say(W.level, it.minLevel)}</span>` : `<b class="big">${n}</b>`}`;
    return `<li class="item${n ? '' : ' none'}">${foldOf(`data-fold="item-${id}"`, line, `<p>${esc(it.about)}</p>${more?.() || ''}`)}</li>`;
  };
  const page = drawPage(el, `${rollButton(inventory.count('roll'))}<ul class="stack">${Object.entries(cfg.ITEMS).map(row).join('')}</ul>`);
  if (!page) return;
  unfold(page);
  page.addEventListener('click', (e) => e.target.closest('[data-act="rolls"]') && on.openRolls());
}
