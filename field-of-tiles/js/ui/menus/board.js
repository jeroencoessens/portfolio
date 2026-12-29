/** Things to do in real life. */
import { h, button, enable } from '../dom.js';
import { copy } from '../browser.js';
import { amount, soft } from '../parts.js';
import { ACTIONS, LETTER } from '../../config/content.js';

export function board(app) {
  const { game } = app;
  const { activismVotes, activismCredits } = game.econ.liberation;
  const act = () => {
    game.liberate(game.readyNear(), 'action');
    app.panels.close();
  };
  const done = ACTIONS.map(() => button('I did this', { tone: 'go', onclick: act }));
  const cards = ACTIONS.map(({ title, how, letter }, i) => {
    const text = letter && h('textarea', { rows: 9, 'aria-label': 'Letter' });
    if (text) text.value = LETTER;
    const copyIt = text && button('Copy letter', { icon: 'copy', onclick: (e) => copy(text.value, e.currentTarget) });
    return h('article.box', {}, h('h3', {}, title), soft(how), text, h('div.row', {}, copyIt, done[i]));
  });
  const gain = (type, n) => amount(type, n, { sign: true });
  return {
    title: 'Take action',
    about: 'Do something in real life and earn more.',
    body: [
      h('div.row', {}, gain('VOTES', activismVotes), gain('CREDITS', activismCredits), soft('per tile')),
      ...cards,
      soft('Nobody checks this. It is up to you.'),
    ],
    update() {
      const ready = game.readyNear().length > 0;
      for (const b of done) enable(b, ready);
    },
  };
}
