/** What a supporter could get. Only a preview, with a switch to feel how it plays. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { section, soft, toggle } from '../parts.js';
import { picture } from '../pictures.js';
import { effect } from './rows.js';
import { FRIENDS } from '../../config/daily.js';

/** Icon, how many, and of what. */
const MORE = ({ supporter }) => [
  ['leaf', supporter.places, 'wild places'],
  ['photo', 5, 'photos a month'],
  ['star', 1, 'new look a month'],
];
const FOR_ALL = [
  ['globe', 'The whole planet'],
  ['talk', 'Every talk and story'],
  ['book', 'Every answer and source'],
  ['animals', 'Every animal'],
];

export function supporter({ game }) {
  return {
    title: 'Supporter',
    about: 'A preview. Nothing here is for sale.',
    body: [
      h('div.friends', {}, FRIENDS.map(({ animal, name }) => h('figure', {}, picture('animal', animal), name))),
      h('ul.results', {}, MORE(game.econ).map(([sign, n, what], i) =>
        h('li', { style: { '--turn': i } }, icon(sign), h('b', {}, `+${n}`), h('span', {}, what)))),
      section('Free for everyone', '', h('div.box', {}, FOR_ALL.map(([sign, what]) => effect(sign, what)))),
      toggle('Play as a supporter', game.supporter, (on) => { game.supporter = on; }),
      soft('Only the wild places work in this preview.'),
    ],
  };
}
