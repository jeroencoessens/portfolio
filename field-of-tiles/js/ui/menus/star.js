/** A star you just earned, and what it opens. */
import { h, button } from '../dom.js';
import { full } from '../format.js';
import { amounts } from '../parts.js';
import { fromSpace, picture } from '../pictures.js';
import { BUILDINGS, REGIONS } from '../../config/content.js';

/** @param {{region:string, star:object, opens:string|null}} o see js/sim/stars.js */
export function star({ game, panels, view }, { region, star: { id, done, target }, opens }) {
  const { name } = REGIONS.find((r) => r.id === region);
  const show = game.regions.view(region);
  const pair = id === 'all' && h('div.pair', {}, fromSpace(view, { ...show, first: true }), fromSpace(view, show));
  return {
    title: name,
    brief: true,
    body: h(
      'div.party',
      {},
      pair || picture('thing', 'STAR'),
      h('p', {}, h('b', {}, done.replace('{n}', full(target)))),
      h('div.row.gains', {}, amounts({ CREDITS: game.econ.stars.credits }, { sign: true }), opens && h(
        'span.opens',
        {},
        picture('building', opens),
        h('span', {}, 'You can build a ', h('b', {}, BUILDINGS[opens].name)),
      )),
    ),
    foot: h('div', {}, button('Continue', { tone: 'go', onclick: () => panels.close() })),
  };
}
