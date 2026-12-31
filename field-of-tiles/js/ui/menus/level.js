/** Your level: how far the next one is, what it brings, what comes after it, and how you get there. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { amounts, badge, cards, meter, section, sign } from '../parts.js';
import { picture } from '../pictures.js';
import { BUILDINGS } from '../../config/content.js';
import { EARNS, UNLOCKS } from '../../config/levels.js';

const AHEAD = 3; // levels that you see

/** What a level opens, with the buildings that come along. */
const ahead = ({ also = [], icon: name, name: title }, level) => h(
  'div.tile.closed',
  {},
  h('span.pic', {}, sign(name), badge(level)),
  h('b', {}, title),
  also.length > 0 && h('span.likes', {}, also.map((type) => picture('building', type, BUILDINGS[type].name))),
);

export function level({ game: { econ, levels } }) {
  const { level: now, need, xp } = levels, next = now + 1;
  const coming = UNLOCKS.slice(now - 1, now - 1 + AHEAD);
  const sources = EARNS.filter(([, , , needs]) => levels.has(needs));
  return {
    title: `Level ${now}`,
    body: [
      h('div.box.climb', {}, meter(Math.min(1, xp / need)), badge(next),
        h('b', {}, `${Math.min(xp, need)} / ${need} XP`),
        h('span.row', {}, icon('gift'), amounts(levels.gift(next), { sign: true }))),
      coming.length > 0 && section('Next', '', cards(coming.map((o, i) => ahead(o, next + i)))),
      section('What brings XP', '', h('ul.earns', {}, sources.map(([id, name, what]) =>
        h('li', {}, icon(name), h('span', {}, what), h('b', {}, `+${econ.xp[id]}`))))),
    ],
  };
}
