/** A star you just earned. */
import { h, button } from '../kit/dom.js';
import { full } from '../kit/format.js';
import { amounts } from '../kit/parts.js';
import { fromSpace, picture } from '../kit/pictures.js';
import { REGIONS } from '../../config/regions.js';

/** @param {{region:string, star:object}} o see sim/player/stars.js */
export function star({ game, panels, view }, { region, star: { id, done, target } }) {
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
      h('div.row.gains', {}, amounts({ CREDITS: game.econ.stars.credits }, { sign: true })),
    ),
    foot: h('div', {}, button('Continue', { tone: 'go', onclick: () => panels.close() })),
  };
}
