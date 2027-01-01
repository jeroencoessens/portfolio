/** What you did in real life: choose it, and it frees land here. */
import { h, button, enable, put, show } from '../kit/dom.js';
import { copy } from '../device/browser.js';
import { icon } from '../kit/icons.js';
import { amounts, card, fold, marked, section, sign } from '../kit/parts.js';
import { ACTIONS, LETTER } from '../../config/activism.js';
import { fill } from '../../config/economy.js';

const ABOUT = {
  daily: 'Nobody checks this, it is up to you. Each one counts once a day. It frees the purple tiles near you, or ' +
    'else the closest farm. What takes an hour or more counts {activism.long} times.',
  perTile: 'It frees the purple tiles near you, as often as you like.',
};

/** The letter to copy, which you can change first. */
function letter() {
  const text = h('textarea', { rows: 9, 'aria-label': 'Letter' });
  text.value = LETTER;
  const take = button('Copy', { icon: 'copy', onclick: (e) => copy(text.value, e.currentTarget) });
  return fold('A letter you can send', [text, take]);
}

export function activism(app) {
  const { game: { activism: mine, econ, levels }, panels } = app, chosen = new Set();
  const gains = h('span.row');
  const go = h('button.btn.ready', { onclick() {
    panels.close();
    mine.act([...chosen]);
  } }, icon('liberate'), 'Liberate', gains);

  function choose(id, el) {
    const on = !chosen.delete(id);
    if (on) chosen.add(id);
    el.setAttribute('aria-pressed', String(on));
    el.querySelector('.does').replaceChildren(icon(on ? 'check' : 'plus'));
    refresh();
  }
  function refresh() {
    enable(go, chosen.size > 0);
    show(gains, chosen.size > 0);
    put(gains, chosen.size > 0 && amounts(levels.known(mine.reward([...chosen])), { sign: true }));
  }
  function one({ id, icon: name, title, how }) {
    if (mine.done(id) && !mine.can(id)) return card(sign(name), title, null, { sign: 'check', tone: 'go', title: how });
    const el = card(sign(name), title, null, {
      sign: 'plus', title: how, 'aria-pressed': 'false', onclick: () => choose(id, el),
    });
    return el;
  }
  /** With what each of them brings. A credit comes only with the first of the day. */
  function group(title, list) {
    const { CREDITS, ...each } = mine.reward([list[0].id]);
    const gain = h('span.row', {}, amounts(levels.known(each), { sign: true }));
    return section(title, gain, h('div.cards.picks', {}, list.map(one)));
  }
  refresh();
  return {
    title: 'Activism',
    place: mine.count > 0 && h('span.row', { title: 'What you did so far, and the tiles it freed' },
      marked('act', String(mine.count)), marked('liberate', String(mine.tiles))),
    note: 'What did you do today? We trust you.',
    about: fill(econ.activism.perTile ? ABOUT.perTile : ABOUT.daily),
    body: [
      group('A few minutes', ACTIONS.filter((action) => !action.long)),
      group('An hour or more', ACTIONS.filter((action) => action.long)),
      letter(),
    ],
    foot: h('div', {}, go),
  };
}
