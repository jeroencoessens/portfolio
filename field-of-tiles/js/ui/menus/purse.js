/** What you collect: where it comes from, and what it is for. A part of the shop. */
import { h } from '../kit/dom.js';
import { short } from '../kit/format.js';
import { icon } from '../kit/icons.js';
import { choice, press } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { ways } from '../../sim/ways.js';
import { RESOURCES } from '../../config/resources.js';
import { CLIMATES, TILES } from '../../config/look.js';

/** Tiles have the colour that they have on the planet. */
const COLOURS = { gather: TILES.farm, learn: CLIMATES.meadow.fresh };

const row = ({ name, icon: sign, reason, building, n }) => h(
  'li',
  { style: { '--sign': COLOURS[reason] ?? 'inherit' } },
  building ? picture('building', building) : icon(sign),
  h('span', {}, name),
  n > 0 && h('b', { title: building && 'Again and again' }, building && icon('clock'), `+${short(n)}`),
);

/** @param {string} chosen a key of RESOURCES */
export function purse({ game }, chosen) {
  const box = h('div.box.ways');
  function tell(type) {
    const { name, color } = RESOURCES[type], { from, to } = ways(game, type);
    box.style.setProperty('--tint', color);
    const list = (title, all) => h('div', {}, h('p.soft', {}, title), h('ul', {}, all.map(row)));
    box.replaceChildren(h('h3', {}, name), list('From', from), list('For', to));
  }
  const types = Object.keys(RESOURCES).filter((type) => game.levels.has(type));
  const all = choice('What you collect', types.map((id) => {
    const { name, color } = RESOURCES[id];
    return { id, name: h('span', { role: 'img', 'aria-label': name, style: { '--tint': color } }, icon(id)) };
  }), chosen, tell, 'pictures.purse');
  tell(chosen);
  return {
    body: [all, box],
    choose(type) {
      press(all.children[types.indexOf(type)]);
      tell(type);
    },
  };
}
