/** A new level: what it opens, which buildings come with it, and a gift. */
import { h, button } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { amounts, confetti, rich, sign } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { BUILDINGS } from '../../config/buildings.js';
import { fill } from '../../config/economy.js';
import { UNLOCKS } from '../../config/levels.js';

const LOOK = 0.5; // seconds before the button works. A tap that was meant for the planet does nothing
/** What opens at once. The others have a lesson, see guide.js. */
const SHOWS = { planet: ({ reveal }) => reveal.show(), rolls: ({ film }) => film.tear() };

/** @param {{level:number, gift:object, opens:string[]}} o see sim/player/levels.js */
export function levelup(app, { level, gift, opens: [id] }) {
  const { game: { guide }, panels } = app;
  const news = UNLOCKS.find((o) => o.id === id), { also = [] } = news ?? {};
  const shows = id in SHOWS || (!guide.goal && guide.can(id)); // after the lesson you are in
  let time = 0;
  function go() {
    if (time < LOOK) return;
    panels.close();
    SHOWS[id]?.(app);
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
