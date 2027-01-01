/** A new level: what it opens, which buildings come with it, and a gift. */
import { h, button } from '../dom.js';
import { icon } from '../icons.js';
import { amounts, rich, sign } from '../parts.js';
import { picture } from '../pictures.js';
import { BUILDINGS } from '../../config/content.js';
import { fill } from '../../config/economy.js';
import { UNLOCKS } from '../../config/levels.js';

const LOOK = 0.5; // seconds before the button works. A tap that was meant for the planet does nothing
const PIECES = 16; // of confetti

const confetti = () => h('div.confetti', {}, Array.from({ length: PIECES }, (_, i) =>
  h('i', { style: { '--turn': `${(360 * i) / PIECES}deg`, '--far': `${90 + 45 * (i % 3)}px` } })));

/** @param {{level:number, gift:object, opens:string[]}} o see js/sim/levels.js */
export function levelup({ game: { guide }, panels, reveal }, { level, gift, opens: [id] }) {
  const news = UNLOCKS.find((o) => o.id === id), { also = [] } = news ?? {};
  const shows = id === 'planet' || (!guide.goal && guide.can(id)); // after the lesson you are in
  let time = 0;
  function go() {
    if (time < LOOK) return;
    panels.close();
    if (id === 'planet') reveal.show();
  }
  return {
    title: `Level ${level}`,
    crown: h('div.medal', { 'aria-hidden': 'true' }, h('i.rays'), confetti(),
      h('b.badge', {}, h('small', {}, 'Level'), String(level))),
    pauses: true,
    body: [
      news && h('div.news', {}, sign(news.icon), h('h2', {}, news.name), h('p', {}, rich(fill(news.text)))),
      also.length > 0 && h('div.also', {}, also.map((type) =>
        h('span', {}, picture('building', type), h('b', {}, BUILDINGS[type].name), icon('build')))),
      h('div.row.gains', {}, amounts(gift, { sign: true })),
    ],
    foot: h('div', {}, button(shows ? 'Show me' : 'Continue', { tone: 'go', onclick: go })),
    update(dt) {
      time += dt;
    },
  };
}
