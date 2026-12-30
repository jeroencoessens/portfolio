/** The pause menu: the way to everything you do not need while you walk. */
import { h, button } from '../dom.js';
import { clock, moment } from '../format.js';
import { entry } from '../parts.js';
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
  const to = (name) => () => panels.open(name, { from: { menu: 'menu' } });
  return {
    title: 'Menu',
    note: `Paused. You played ${clock(game.playTime)}.`,
    brief: true,
    pauses: true,
    body: [
      game.tutorial.done && entry('shop', 'Shop', to('shop')),
      entry('help', 'Help', to('help'), settings.unread.length),
      entry('settings', 'Settings', to('settings')),
      game.tutorial.done && h('div.box', {}, h('b', {}, 'Before you go'), h('p', {}, before(game))),
    ],
    foot: h(
      'div',
      {},
      button('Main menu', { icon: 'home', onclick: () => app.toMenu() }),
      button('Continue', { tone: 'go', icon: 'play', onclick: () => panels.close() }),
    ),
  };
}
