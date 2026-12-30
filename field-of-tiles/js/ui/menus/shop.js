/** Trading, and your vehicles. */
import { h } from '../dom.js';
import { amounts, card, cards, link, priceButton, section, why } from '../parts.js';
import { picture } from '../pictures.js';
import { guardianCard } from './cards.js';
import { DONATE_URL, TRADES, VEHICLES, VEHICLE_KINDS } from '../../config/content.js';

export function shop(app) {
  const { game } = app;
  const { atlas, econ, guardians } = game;

  const trades = Object.keys(econ.trades).map((id) => {
    const deal = h('span.deal'), name = TRADES[id];
    const { el, set } = priceButton(name, () => game.trade(id), { tone: econ.trades[id].daily ? 'go' : '' });
    return { id, set, deal, el: card(picture('thing', id), name, [deal, el]) };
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
    for (const { id, set } of trades) set(game.offer(id).give, game.resources, game.canTrade(id));
  }
  update();
  return {
    title: 'Shop',
    note: 'Nothing here costs real money.',
    body: [
      h('div.cards.two', {}, trades.map((t) => t.el)),
      section('Vehicles', ask, about, garage),
      section('Help for real', '', h('p.small.soft', {}, link(DONATE_URL, 'FarmKind'),
        ' helps you give to charities that work for farmed animals.')),
    ],
    update,
  };
}
