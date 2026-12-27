// The shop: buttons that give you something for pollen. The rule: core/progress/inventory.js offer().

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../render/base/icon.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { say } from '../base/format.js';
import { pebble } from '../base/pieces.js';

const { ITEMS } = CONFIG;
const W = WORDS.items;

/** So much pollen. */
const pollenTag = (n) => `<span class="gift">${svgIcon(ITEMS.pollen.icon)}${n}</span>`;

/** Its attributes, what you'd get, and the price or what keeps you from it. */
function offerOf(id, { inventory, progress }) {
  const { count, pollen, not } = inventory.offer(id, progress.level);
  return {
    attributes: `type="button" data-buy="${id}" aria-label="${say(W.offer, count, ITEMS[id].label, pollen)}"${not ? ' disabled' : ''}`,
    count: `+${count}`,
    price: not === 'level' ? say(W.level, ITEMS[id].minLevel) : not === 'room' ? W.noRoom : pollenTag(pollen),
  };
}

/** All there is to buy, and the pollen you have. */
export function shop(saves) {
  const tile = (id) => {
    const { attributes, count, price } = offerOf(id, saves);
    return `<button class="toy tile offer" ${attributes}><span class="gift title">${pebble(ITEMS[id].icon, { size: 20, hue: HUE_OF.film[id], cls: 'low' })}${count}</span><span class="small">${ITEMS[id].label}</span><b>${price}</b></button>`;
  };
  const all = Object.keys(ITEMS).filter((id) => ITEMS[id].price);
  return `<h3>${W.shop}${pollenTag(saves.inventory.count('pollen'))}</h3><div class="columns">${all.map(tile).join('')}</div>`;
}

/** One of them on one line, for where you've run out of it. */
export function offerButton(id, saves) {
  const { attributes, count, price } = offerOf(id, saves);
  return `<button class="toy btn low" ${attributes}><span class="gift">${svgIcon(ITEMS[id].icon)}${count}</span>${price}</button>`;
}
