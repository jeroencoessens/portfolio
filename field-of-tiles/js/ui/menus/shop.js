/** What you collect, what you can trade it for, and your vehicles. Before the shop opens only the first part. */
import { h, put } from '../kit/dom.js';
import { card, cards, link, priceButton, section, setAmounts, soft, why } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { guardianCard } from './cards.js';
import { purse } from './purse.js';
import { DONATE_URL } from '../../config/activism.js';
import { VEHICLES, VEHICLE_KINDS } from '../../config/guardians.js';
import { TRADES } from '../../config/resources.js';

/** @param {{chosen?:string}} o what to explain first, a key of RESOURCES */
export function shop(app, { chosen = 'SIGNUPS' }) {
  const { game } = app;
  const { atlas, econ, guardians, levels } = game, open = levels.has('shop');
  const { body: collected, choose } = purse(app, chosen);

  const trades = Object.keys(econ.trades).filter((id) => econ.trades[id].on).map((id) => {
    const deal = h('span.deal');
    const { el, set } = priceButton(TRADES[id], () => game.shop.trade(id), { tone: econ.trades[id].daily ? 'go' : '' });
    return { el: card(picture('thing', id), deal, el), update() {
      const { get, give } = game.shop.offer(id);
      setAmounts(deal, get, { sign: true });
      set(give, game.resources, game.shop.canTrade(id), game.shop.isTaken(id));
    } };
  });

  // ── Vehicles ──────────────────────────────────────────────────────────

  const garage = cards();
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
    put(garage, Object.keys(VEHICLE_KINDS).map(vehicles));
  }
  drawGarage();
  const [ask, about] = why(Object.values(VEHICLE_KINDS).map(({ name, about: text }) => `<b>${name}</b> ${text}`)
    .join('\n'), 'What vehicles do');

  function update() {
    for (const trade of trades) trade.update();
  }
  update();
  return {
    title: open ? 'Shop' : 'What you collect',
    body: [
      ...collected,
      open && cards(trades.map((t) => t.el)),
      levels.has('guardians') && section('Vehicles', ask, about, garage),
      open && section('Help for real', '', soft('Nothing here costs real money. ', link(DONATE_URL, 'FarmKind'),
        ' helps you give to charities that work for farmed animals.')),
    ],
    choose,
    update,
  };
}
