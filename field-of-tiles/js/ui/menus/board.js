/** Things to do in real life. */
import { h, button } from '../dom.js';
import { copy } from '../browser.js';
import { amount, fold, iconButton, item, rich, sign, soft } from '../parts.js';
import { ACTIONS, LETTER } from '../../config/content.js';

/** The letter to copy, which you can change first. */
function letter() {
  const text = h('textarea', { rows: 9, 'aria-label': 'Letter' });
  text.value = LETTER;
  return h(
    'div.inside.letter',
    {},
    button('Copy the letter', { icon: 'copy', onclick: (e) => copy(text.value, e.currentTarget) }),
    fold('Read it first', text),
  );
}

export function board(app) {
  const { game } = app, { days } = game;
  const { activismPerTile, activismVotes, activismSteps, activismCredits } = game.econ.liberation;
  const gain = (type, n) => amount(type, n, { sign: true });
  const buttons = ACTIONS.map(({ id, title }) => iconButton('check', `I did this: ${title}`, {
    onclick: () => days.act(id) && app.panels.close(),
  }));
  return {
    title: 'In real life',
    about: activismPerTile
      ? 'Do something real and earn more.'
      : 'Once a day each. Also frees the purple tiles near you. Nobody checks this, it is up to you.',
    body: [
      h(
        'div.row',
        {},
        gain('VOTES', Math.max(activismVotes, game.worth(activismSteps))),
        gain('CREDITS', activismCredits),
        activismPerTile && soft('per tile'),
      ),
      ...ACTIONS.map(({ icon, title, how, letter: hasLetter }, i) => {
        const row = item(sign(icon), title, h('p.soft', {}, rich(how)), { action: buttons[i] });
        if (hasLetter) row.append(letter());
        return row;
      }),
    ],
    update: () => ACTIONS.forEach(({ id }, i) => {
      const done = days.acted.has(id);
      buttons[i].disabled = !days.canAct(id);
      buttons[i].classList.toggle('did', done);
    }),
  };
}
