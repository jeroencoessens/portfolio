/** What you have, trading, and your vehicles. */
import { h, button, enable, setText } from '../dom.js';
import { full } from '../format.js';
import { icon } from '../icons.js';
import { amounts, press, section, soft } from '../parts.js';
import { picture } from '../pictures.js';
import { guardianRow } from './rows.js';
import { DONATE_URL, RESOURCES, TRADES, VEHICLES, VEHICLE_KINDS } from '../../config/content.js';

export function shop(app) {
  const { game } = app;
  const { atlas, econ, guardians } = game;

  const stock = Object.entries(RESOURCES).map(([type, { name, color }]) => {
    const value = h('b');
    return { type, value, el: h('li', { style: { '--tint': color } }, icon(type), h('span', {}, name), value) };
  });

  const trades = Object.entries(econ.trades).map(([id, { give, get, daily }]) => {
    const control = button('Trade', { tone: 'go', onclick: () => game.trade(id) });
    const el = h(
      'div.item',
      {},
      h(
        'div',
        {},
        h('b', {}, TRADES[id].name),
        soft(TRADES[id].note),
        h('p.effect', {}, amounts(give), Object.keys(give).length > 0 && 'for', amounts(get)),
      ),
      control,
    );
    return { id, daily, control, el };
  });

  /** The ones you have, and who has the next one for you. */
  function garage([kind, { name, about }]) {
    const far = (g) => atlas.distance(app.walker.tile, g.tile);
    const mine = guardians.mine.filter((id) => VEHICLES[id].kind === kind);
    const [next] = guardians.list.filter((g) => g.kind === kind && !g.claimed).sort((a, b) => far(a) - far(b));
    const pick = (id) => ({ currentTarget }) => {
      guardians.choose(id);
      press(currentTarget);
    };
    return h(
      'div.box',
      {},
      h('div.row', {}, icon(kind), h('b', {}, name)),
      soft(about),
      mine.length > 0 && h('div.garage', { role: 'group', 'aria-label': name }, mine.map((id) => h(
        'button',
        { type: 'button', 'aria-pressed': String(guardians.look(kind) === id), onclick: pick(id) },
        picture('vehicle', id),
        VEHICLES[id].name,
      ))),
      next && guardianRow(app, next),
    );
  }

  function update() {
    for (const { type, value } of stock) setText(value, full(game.resources[type]));
    for (const { id, daily, control } of trades) {
      const can = game.canTrade(id);
      enable(control, can);
      setText(control.lastChild, can ? 'Trade' : daily ? 'Tomorrow' : 'Not enough');
    }
  }
  update();
  return {
    title: 'Shop',
    about: 'Nothing here costs real money.',
    body: [
      h('ul.stock', {}, stock.map((s) => s.el)),
      section('Trade', '', trades.map((t) => t.el)),
      section(
        'Vehicles',
        '',
        soft('Every region has its own. They all go equally fast.'),
        Object.entries(VEHICLE_KINDS).map(garage),
      ),
      section('Help for real', '', h(
        'div.box',
        {},
        h('p', {}, 'FarmKind helps you give to charities that work for farmed animals.'),
        h('a.btn', { href: DONATE_URL, target: '_blank', rel: 'noopener' }, 'Visit FarmKind'),
      )),
    ],
    update,
  };
}
