/** What you collect, what you can trade it for, and your vehicles. Before the shop opens only the first part. */
import { h } from '../dom.js';
import { amounts, card, link, priceButton, section, soft, why } from '../parts.js';
import { picture } from '../pictures.js';
import { guardianCard } from './cards.js';
import { purse } from './purse.js';
import { DONATE_URL, TRADES, VEHICLES, VEHICLE_KINDS } from '../../config/content.js';

/** @param {{chosen?:string}} o what to explain first, a key of RESOURCES */
export function shop(app, { chosen = 'SIGNUPS' }) {
  const { game } = app;
  const { atlas, econ, guardians, levels } = game, open = levels.has('shop');
  const { body: collected, choose } = purse(app, chosen);

  const trades = Object.keys(econ.trades).filter((id) => econ.trades[id].on).map((id) => {
    const deal = h('span.deal');
    const { el, set } = priceButton(TRADES[id], () => game.trade(id), { tone: econ.trades[id].daily ? 'go' : '' });
    return { id, set, deal, el: card(picture('thing', id), deal, el) };
  });
  let bonus; // what the offers were drawn for
  function drawOffers() {
    bonus = game.bonus;
    for (const { id, deal } of trades) deal.replaceChildren(...amounts(game.offer(id).get, { sign: true }));
  }

  // ── Vehicles ──────────────────────────────────────────────────────────

  const garage = h('div.cards');
  /** The ones you have, and who has the next one for you. */
  function vehicles(kind) {
    const far = (g) => atlas.distance(app.walker.tile, g.tile);
    const [next] = guardians.list.filter((g) => g.kind === kind && !g.claimed).sort((a, b) => far(a) - far(b));
    const look = guardians.look(kind);
    const mine = guardians.mine.filter((id) => VEHICLES[id].kind === kind).map((id) => {
      const { name } = VEHICLES[id];
      if (id === look) return card(picture('vehicle', id), name, null, { sign: 'check', tone: 'go' });
      return card(picture('vehicle', id), name, null, { title: `Take the ${name}`, onclick() {
        guardians.choose(id);
        drawGarage();
      } });
    });
    return [...mine, next && guardianCard(app, next)];
  }
  function drawGarage() {
    garage.replaceChildren(...Object.keys(VEHICLE_KINDS).flatMap(vehicles).filter(Boolean));
  }
  drawGarage();
  const [ask, about] = why(Object.values(VEHICLE_KINDS).map(({ name, about: text }) => `<b>${name}</b> ${text}`)
    .join('\n'), 'What vehicles do');

  function update() {
    if (bonus !== game.bonus) drawOffers();
    for (const { id, set } of trades) set(game.offer(id).give, game.resources, game.canTrade(id), game.isTaken(id));
  }
  update();
  return {
    title: open ? 'Shop' : 'What you collect',
    body: [
      ...collected,
      open && h('div.cards', {}, trades.map((t) => t.el)),
      levels.has('guardians') && section('Vehicles', ask, about, garage),
      open && section('Help for real', '', soft('Nothing here costs real money. ', link(DONATE_URL, 'FarmKind'),
        ' helps you give to charities that work for farmed animals.')),
    ],
    choose,
    update,
  };
}
