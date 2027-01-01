/** What a supporter could get. Only a preview, with a switch to feel how it plays. */
import { h } from '../kit/dom.js';
import { figure, section, sign, soft, toggle } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { effect } from './cards.js';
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
    note: 'A preview. Nothing here is for sale.',
    body: [
      h('div.friends', {}, FRIENDS.map(({ animal, name }) => h('figure', {}, picture('animal', animal), name))),
      h('div.cards.numbers.turns', {}, MORE(game.econ).map(([name, n, what], i) =>
        figure(sign(name), `+${n}`, what, { style: { '--turn': i } }))),
      section('Free for everyone', '', h('div.box', {}, FOR_ALL.map(([name, what]) => effect(name, what)))),
      toggle('Play as a supporter', game.supporter, (on) => { game.supporter = on; }),
      soft('Only the wild places work in this preview.'),
    ],
  };
}
