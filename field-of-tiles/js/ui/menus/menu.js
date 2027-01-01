/** The pause menu: the way to everything you do not need while you walk. */
import { h, button } from '../kit/dom.js';
import { clock, moment } from '../kit/format.js';
import { entry } from '../kit/parts.js';
import { closed } from './cards.js';
import { BUILDINGS } from '../../config/buildings.js';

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
  const { game: { guide, levels }, game, panels, settings } = app;
  const from = { menu: 'menu' }, to = (name) => () => panels.open(name, { from });
  const shop = entry('shop', 'Shop', to('shop'));
  shop.classList.toggle('calls', guide.active === 'shop');
  app.save();
  return {
    title: 'Menu',
    note: `Paused. You played ${clock(game.playTime)}.`,
    brief: true,
    pauses: true,
    body: [
      levels.has('shop') ? shop : levels.soon('shop') && closed(app, 'shop', from),
      entry('help', 'Help', to('help'), settings.unread.length),
      entry('settings', 'Settings', to('settings')),
      levels.has('wild') && h('div.box', {}, h('b', {}, 'Before you go'), h('p', {}, before(game))),
    ],
    foot: h(
      'div',
      {},
      button('Main menu', { icon: 'home', onclick: () => app.toMenu() }),
      button('Continue', { tone: 'go', icon: 'play', onclick: () => panels.close() }),
    ),
  };
}
