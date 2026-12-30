/** Trading, and your vehicles. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { amounts, choice, item, priceButton, section, sign, soft } from '../parts.js';
import { picture } from '../pictures.js';
import { guardianRow } from './rows.js';
import { DONATE_URL, TRADES, VEHICLES, VEHICLE_KINDS } from '../../config/content.js';

export function shop(app) {
  const { game } = app;
  const { atlas, econ, guardians } = game;

  const trades = Object.keys(econ.trades).map((id) => {
    const deal = h('p.effect'), { name } = TRADES[id];
    const { el, set } = priceButton(name, () => game.trade(id));
    return { id, set, deal, el: item(sign(TRADES[id].icon), name, deal, { action: el }) };
  });
  let bonus; // what the offers were drawn for
  function drawOffers() {
    bonus = game.bonus;
    for (const { id, deal } of trades) deal.replaceChildren(...amounts(game.offer(id).get, { sign: true }));
  }

  /** The ones you have, and who has the next one for you. */
  function garage([kind, { name, about }]) {
    const far = (g) => atlas.distance(app.walker.tile, g.tile);
    const mine = guardians.mine.filter((id) => VEHICLES[id].kind === kind);
    const [next] = guardians.list.filter((g) => g.kind === kind && !g.claimed).sort((a, b) => far(a) - far(b));
    return h(
      'div.box',
      {},
      h('div.row', {}, icon(kind), h('b', {}, name)),
      soft(about),
      mine.length > 0 && choice(
        name,
        mine.map((id) => ({ id, name: [picture('vehicle', id), VEHICLES[id].name] })),
        guardians.look(kind),
        (id) => guardians.choose(id),
        'pictures',
      ),
      next && guardianRow(app, next),
    );
  }

  function update() {
    if (bonus !== game.bonus) drawOffers();
    for (const { id, set } of trades) set(game.offer(id).give, game.resources, game.canTrade(id));
  }
  update();
  return {
    title: 'Shop',
    about: 'Nothing here costs real money.',
    body: [
      section('Trade', '', trades.map((t) => t.el)),
      section('Vehicles', '', Object.entries(VEHICLE_KINDS).map(garage)),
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
