/** Things to do in real life. */
import { h, button, enable } from '../dom.js';
import { copy } from '../browser.js';
import { amount, iconButton, soft } from '../parts.js';
import { ACTIONS, LETTER } from '../../config/content.js';

export function board(app) {
  const { game } = app, { days } = game;
  const { activismPerTile, activismVotes, activismSteps, activismCredits } = game.econ.liberation;
  const gain = (type, n) => amount(type, n, { sign: true });
  const buttons = ACTIONS.map(({ id }) =>
    iconButton('check', 'I did this', { tone: 'go', onclick: () => days.act(id) && app.panels.close() }));
  const cards = ACTIONS.map(({ title, how, letter }, i) => {
    const text = letter && h('textarea', { rows: 9, 'aria-label': 'Letter' });
    if (text) text.value = LETTER;
    const copyIt = text && button('Copy letter', { icon: 'copy', onclick: (e) => copy(text.value, e.currentTarget) });
    const head = h('div.row.between.titled', {}, h('h3', {}, title), buttons[i]);
    return h('article.box', {}, head, soft(how), text, copyIt);
  });
  return {
    title: 'In real life',
    about: activismPerTile
      ? 'Do something real and earn more.'
      : 'Once a day each. Also frees the purple tiles near you.',
    body: [
      h(
        'div.row',
        {},
        gain('VOTES', Math.max(activismVotes, game.worth(activismSteps))),
        gain('CREDITS', activismCredits),
        activismPerTile && soft('per tile'),
      ),
      ...cards,
      soft('Nobody checks this. It is up to you.'),
    ],
    update: () => ACTIONS.forEach(({ id }, i) => {
      enable(buttons[i], days.canAct(id));
      buttons[i].classList.toggle('did', days.acted.has(id));
    }),
  };
}
