/** What you can build on the tile you stand on. */
import { h, enable, setText } from '../dom.js';
import { duration, short } from '../format.js';
import { icon } from '../icons.js';
import { amount, item } from '../parts.js';
import { picture } from '../pictures.js';
import { BUILDINGS, BUILD_ORDER, RESOURCES, WILD } from '../../config/content.js';

const percent = (part) => Math.round(100 * part);
const order = ({ type }) => BUILD_ORDER.indexOf(type);

/** What a building gives you. */
function effects(game, type) {
  if (type === 'PARTNER') return 'Levels up with signups';
  if (type === 'ADVISOR') return 'Levels up with votes';
  const { interval, [type]: income } = game.econ.income;
  const chance = h(
    'span.amount',
    { title: 'Chance that wildlife shows up' },
    icon('photo'),
    `${percent(game.wildlife.chance(type))}%`,
  );
  if (!income) return ['Cheap, no income', chance];
  const n = Math.floor(game.perSecond(type) * interval + 1e-9);
  return [amount(income.resource, n, { sign: true }), `per ${interval} s`, chance];
}

export function build(app) {
  const { game, panels, walker } = app;
  const { tile } = walker;
  const { wild } = game;
  const options = game.buildOptions(tile).sort((a, b) => order(a) - order(b));
  const wilds = options.filter((o) => o.type in WILD), others = options.filter((o) => !(o.type in WILD));
  const outside = !game.reach[tile] && !game.tutorial.current;
  const discount = Math.min(...options.map((o) => o.discount)); // on everything. One building can have more
  const prices = [], growing = h('span');

  function priceButton({ type, resource, price }, ...lines) {
    const note = h('small');
    const { name } = BUILDINGS[type];
    const el = h(
      'button.btn.price',
      {
        type: 'button',
        'aria-label': `Build ${name} for ${price} ${RESOURCES[resource].name}`,
        onclick: () => game.build(tile, type, resource) && panels.close(),
      },
      lines,
      amount(resource, price),
      note,
    );
    prices.push({ el, note, type, resource });
    return el;
  }

  function card(type, action, own = discount) {
    const { name, about } = BUILDINGS[type];
    const extra = percent(1 - (1 - own) / (1 - discount));
    return item(picture('building', type), name, [
      h('p', {}, about),
      h('p.effect', {}, effects(game, type), extra > 0 && h('span.tag', {}, `${extra}% off`)),
    ], { kind: 'building', action });
  }

  /** One card for all wild places: you choose how much time nature gets. */
  const wildCard = () => h(
    'div.item.building',
    {},
    picture('building', 'WOODLAND'),
    h(
      'div',
      {},
      h('b', {}, 'Wild place'),
      h('p', {}, 'Nature takes over, also while you are away. Then an animal moves in.'),
      h('p.effect', {}, growing),
    ),
    h('div.choices', {}, wilds.map((o) => priceButton(
      o,
      h('b', {}, BUILDINGS[o.type].name),
      h('span.effect', {}, icon('clock'), duration(wild.total({ type: o.type, quick: wild.isQuick(o.type) }))),
      h('span.soft', {}, WILD[o.type]),
    ))),
  );

  function wildNote() {
    const { places, limit, room } = wild;
    const count = `${places.size} of ${limit} growing`;
    if (room) return count;
    const next = Math.min(...[...places.values()].map((p) => wild.left(p)));
    return `${count}. ${next > 0 ? `Room in ${duration(next)}` : 'Take a photo first'}`;
  }

  function refresh() {
    const now = game.buildOptions(tile);
    if (now.length !== options.length) return panels.close(); // your influence reached this tile
    for (const { el, note, type, resource } of prices) {
      const { affordable, price, room } = now.find((o) => o.type === type && o.resource === resource);
      enable(el, affordable);
      setText(note, affordable ? 'Build' : room ? `${short(price - game.resources[resource])} more` : 'No room');
    }
    if (wilds.length) setText(growing, wildNote());
  }

  const about = outside
    ? 'Your influence does not reach this land yet.'
    : discount > 0
      ? `${percent(discount)}% off, because you freed this tile.`
      : 'For the tile you stand on.';
  const body = outside
    ? [card('PARTNER'), h('h3', {}, 'Found it with'), h('div.choices', {}, options.map((o) => priceButton(o)))]
    : [wilds.length > 0 && wildCard(), others.map((o) => card(o.type, priceButton(o), o.discount))];
  refresh();
  return {
    title: 'Let’s build',
    about,
    body,
    update() {
      if (walker.tile === tile && game.isSite(tile)) refresh();
      else panels.close();
    },
  };
}
