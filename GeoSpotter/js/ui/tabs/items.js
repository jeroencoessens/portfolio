// Bag → Items: what you carry. Everything has one use, so a few words say what it's for: pollen fills its ring until flowers open,
// a lost roll is opened, film takes photos, and a meal is for the animals in your care.

import { svgIcon } from '../../data/icons.js';
import { esc } from '../format.js';
import { drawPage } from '../page.js';
import { headCard, ring, rollCard } from './parts.js';

const CARDS = ['pollen', 'roll']; // they have a card of their own

/**
 * @param {{cfg, inventory, progress, movement}} d
 * @param {{openRolls:()=>void}} on
 */
export function renderItems(el, { cfg, inventory, progress, movement }, on) {
  const { pollen } = cfg.ITEMS;
  const { POLLEN } = cfg.BLOOM;
  const have = inventory.count('pollen');
  const tile = ([id, it]) => {
    const n = inventory.count(id);
    const locked = (it.minLevel || 0) > progress.level;
    return `<li class="item${n ? '' : ' none'}" style="--c:${it.color}">
      <span class="ring-wrap">${ring(n / it.max, it.color, 76)}<span class="item-art">${svgIcon(locked ? 'ui:lock' : it.icon, { size: 32 })}</span></span>
      <b class="item-count">${n}</b>
      <b>${esc(it.label)}</b>
      <span>${esc(locked ? `From level ${it.minLevel}` : it.about.replace(/\.$/, ''))}</span>
    </li>`;
  };
  const html = `
    ${headCard({
      color: pollen.color,
      share: have / POLLEN,
      mark: svgIcon(pollen.icon, { size: 30, color: pollen.color }),
      title: `${have.toLocaleString()} ${pollen.label.toLowerCase()}`,
      sub: have >= POLLEN ? 'Your next photo makes flowers bloom' : `At ${POLLEN}, flowers bloom around you`,
    })}
    ${rollCard({ cfg, inventory, movement })}
    <ul class="items">${Object.entries(cfg.ITEMS).filter(([id]) => !CARDS.includes(id)).map(tile).join('')}</ul>`;
  drawPage(el, html)?.querySelector('[data-act="rolls"]').addEventListener('click', () => on.openRolls());
}
