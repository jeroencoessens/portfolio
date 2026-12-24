// Bag → Items: pollen (the currency), lost rolls of film, and every other item with its count, cap and what it does.

import { svgIcon } from '../../data/icons.js';
import { esc } from '../format.js';
import { drawPage } from '../page.js';
import { headCard, rollCard } from './parts.js';

/**
 * @param {{cfg, inventory, progress, movement}} d
 * @param {{openRolls:()=>void}} on
 */
export function renderItems(el, { cfg, inventory, progress, movement }, on) {
  const currencies = Object.entries(cfg.ITEMS).filter(([, it]) => it.currency);
  const items = Object.entries(cfg.ITEMS).filter(([id, it]) => !it.currency && id !== 'roll'); // rolls have a card of their own
  const level = progress.level;
  const html = `${currencies
    .map(([id, it]) => headCard({ color: it.color, mark: svgIcon(it.icon, { size: 30 }), title: `${inventory.count(id).toLocaleString()} ${esc(it.label.toLowerCase())}`, sub: esc(it.about) }))
    .join('')}
    ${rollCard({ cfg, inventory, movement })}
    <ul class="items">${items
      .map(([id, it]) => {
        const n = inventory.count(id);
        const locked = (it.minLevel || 0) > level;
        return `<li class="item${n ? '' : ' empty'}" style="--c:${it.color}">
          <span class="item-art">${svgIcon(it.icon, { size: 30, color: it.color })}</span>
          <b>${n}<small>/${it.max}</small></b>
          <span class="item-name">${esc(it.label)}</span>
          <span class="item-about">${esc(locked ? `From level ${it.minLevel}. ${it.about}` : it.about)}</span>
        </li>`;
      })
      .join('')}</ul>`;
  drawPage(el, html)?.querySelector('[data-act="rolls"]').addEventListener('click', () => on.openRolls());
}
