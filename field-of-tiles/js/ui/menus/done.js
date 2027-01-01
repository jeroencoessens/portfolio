/** All goals of today are done: what you did, and how much that is on the real Earth. */
import { h, button, setText } from '../kit/dom.js';
import { approx, full } from '../kit/format.js';
import { amounts, figure, sign, soft } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { impact, largerThan } from '../../sim/impact.js';

const APART = 0.35, COUNT = 0.6; // seconds between two results, and to count one

export function done(app) {
  const { game, panels } = app;
  const { count, tally } = game.days;
  const { km2 } = impact(tally.FREE ?? 0, game.totalFarms);
  const size = largerThan(km2);
  const results = [
    ['liberate', tally.FREE, 'tiles freed'],
    ['animals', tally.ANIMALS, 'animals free'],
    ['build', tally.BUILD, 'built'],
  ].filter(([, n]) => n > 0).map(([name, n, what], i) => {
    const value = h('span');
    return { n, i, value, el: figure(sign(name), value, what, { style: { '--turn': i } }) };
  });
  let time = 0;
  return {
    title: `Day ${count} is done!`,
    brief: true,
    body: [
      h('div.party', {}, picture('player', 'happy'), h('div.cards.numbers.turns', {}, results.map((r) => r.el)),
        game.levels.has('CREDITS') &&
          h('div.row.gains', {}, amounts({ CREDITS: game.econ.daily.goalCredits }, { sign: true }))),
      km2 > 0 && soft(`${approx(km2)} km² on the real Earth${size ? `, more than ${size}` : ''}`),
      h('p.soft', {}, 'You can stop here. Nature goes on without you.'),
    ],
    foot: h('div', {}, button('Continue', { tone: 'go', onclick: () => panels.close() })),
    update(dt) {
      time += dt;
      for (const { n, i, value } of results) {
        setText(value, full(n * Math.min(1, Math.max(0, (time - i * APART) / COUNT))));
      }
    },
  };
}
