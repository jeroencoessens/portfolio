// Bag → Items: pollen (the currency) and every item with its count, cap and what it does.

import { svgIcon } from '../../data/icons.js';
import { esc } from '../format.js';

/** @param {{cfg, inventory, progress}} d */
export function renderItems(el, { cfg, inventory, progress }) {
  const currencies = Object.entries(cfg.ITEMS).filter(([, it]) => it.currency);
  const items = Object.entries(cfg.ITEMS).filter(([, it]) => !it.currency);
  const level = progress.level;
  el.innerHTML = `${currencies
    .map(([id, it]) => `<div class="currency" style="--c:${it.color}">${svgIcon(it.icon, { size: 26, color: it.color })}<b>${inventory.count(id).toLocaleString()}</b><span>${esc(it.label)}</span><small>${esc(it.about)}</small></div>`)
    .join('')}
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
}
