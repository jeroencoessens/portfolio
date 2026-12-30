/** Where nobody helps you yet, a Partner is all you can build: what that brings here, how you pay, and one button. */
import { h, show } from '../dom.js';
import { plural } from '../format.js';
import { amount, choice, priceButton, rich, soft } from '../parts.js';
import { picture } from '../pictures.js';
import { effect } from './cards.js';

const ACTION = 'Find a Partner';

export function partner({ game, panels, view: { markers }, walker }) {
  const { tile } = walker;
  const { farms, sites } = game.prospects(tile);
  const ways = game.buildOptions(tile);
  let way = ways.find((o) => o.affordable) ?? ways[0];

  const prices = ways.map((o) => ({ id: o, name: amount(o.resource, o.price) }));
  const pay = choice('Pay with', prices, way, (o) => {
    way = o;
    refresh();
  });
  const place = () => game.build(tile, way.type, way.resource) && panels.close();
  const { el, set } = priceButton(ACTION, place, { lines: h('span', {}, ACTION) });
  const wait = h('p.small.soft', {}, rich('Stand on a red tile to earn :PITY:'));

  function refresh() {
    const now = game.buildOptions(tile);
    const affordable = ({ resource }) => now.find((o) => o.resource === resource).affordable;
    ways.forEach((o, i) => pay.children[i].classList.toggle('short', !affordable(o)));
    set({ [way.resource]: way.price }, game.resources, affordable(way));
    show(wait, way.resource === 'PITY' && !affordable(way));
  }

  refresh();
  return {
    title: 'Nobody helps you here yet',
    body: [
      h('div.meet', {}, picture('building', 'PARTNER', 'Partner'), h(
        'div.brings',
        {},
        h('p', {}, 'With a Partner you can'),
        sites > 0 && effect('build', `build on ${plural(sites, 'tile')}`),
        farms > 0 && effect('liberate', `free ${plural(farms, 'farm')}`),
        farms === 0 && soft('No farms close by. Better next to red tiles.'),
      )),
      ways.length > 1 && pay,
      wait,
    ],
    foot: h('div', {}, el),
    opened: () => markers.plan(tile),
    closed: () => markers.plan(-1),
    update() {
      if (walker.tile === tile && game.isSite(tile) && !game.reach[tile]) refresh();
      else panels.close();
    },
  };
}
