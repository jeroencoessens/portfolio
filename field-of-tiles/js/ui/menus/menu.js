/** The pause menu: the way to everything you do not need while you walk. */
import { h, button } from '../dom.js';
import { clock, moment } from '../format.js';
import { icon } from '../icons.js';
import { sign } from '../parts.js';
import { BUILDINGS } from '../../config/content.js';

/** What grows while you are away. */
function before({ clock: time, wild }) {
  const [next] = [...wild.places.values()].filter((p) => !p.guest).sort((a, b) => wild.left(a) - wild.left(b));
  if (!next) {
    return wild.places.size
      ? 'An animal waits for its photo.'
      : 'Leave a tile to nature. It grows while you are away, and an animal will be waiting.';
  }
  const now = time.now();
  const { name } = BUILDINGS[next.type];
  return `Your ${name.toLowerCase()} has grown ${moment(now + wild.left(next) * 1000, now)}. ` +
    'An animal moves in and waits for you.';
}

export function menu(app) {
  const { game, panels, settings } = app;
  app.save();
  const entry = (name, title, about, count = 0) => h(
    'button.item.entry',
    { type: 'button', onclick: () => panels.open(name, { from: { menu: 'menu' } }) },
    sign(name),
    h('span', {}, h('b', {}, title), h('small', {}, about)),
    count > 0 && h('span.count', {}, String(count)),
    icon('next'),
  );
  return {
    title: 'Menu',
    about: `Paused. You played ${clock(game.playTime)} on this planet.`,
    brief: true,
    pauses: true,
    body: [
      game.tutorial.done && entry('shop', 'Shop', 'Trade, and pick your vehicles'),
      entry('help', 'Help', 'How to play, and your hints', settings.unread.length),
      entry('settings', 'Settings', 'Sound, graphics, saves, economy lab'),
      game.tutorial.done && h('div.box', {}, h('b', {}, 'Before you go'), h('p', {}, before(game))),
      h(
        'div.row',
        {},
        button('Continue', { tone: 'go', icon: 'play', onclick: () => panels.close() }),
        button('Main menu', { icon: 'home', onclick: () => app.toMenu() }),
      ),
    ],
  };
}
