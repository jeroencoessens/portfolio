/** What you can build on the tile you stand on. */
import { h, setText, show } from '../dom.js';
import { duration } from '../format.js';
import { icon } from '../icons.js';
import { amount, choice, item, priceButton, rich } from '../parts.js';
import { picture } from '../pictures.js';
import { asker } from './rows.js';
import { BUILDINGS, BUILD_ORDER, STYLES, WILD } from '../../config/content.js';

const percent = (part) => Math.round(100 * part);
const less = (n) => h('span.tag', { title: 'Cheaper here' }, `−${n}%`);
const order = ({ type }) => BUILD_ORDER.indexOf(type);

/** What a building brings, every time it pays. */
function gain(game, type, tile) {
  const { resource, perSecond } = game.earns(type, tile);
  return resource && amount(resource, Math.floor(perSecond * game.econ.income.interval + 1e-9), { sign: true });
}

/** Who likes it like this. */
function faces({ wildlife }, style, tile) {
  const { photographed, spotted } = wildlife.regionOf(tile);
  return wildlife.fans(style, tile).map(({ id, name }) => {
    if (!spotted.has(id)) return h('span', { title: 'You have not seen this one yet' }, '?');
    const img = picture('animal', id, `${name} likes this`);
    img.title = img.alt;
    img.classList.toggle('spotted', !photographed.has(id));
    return img;
  });
}

export function build(app) {
  const { game, panels, walker } = app;
  const { tile } = walker;
  const { wild } = game;
  const options = game.buildOptions(tile).sort((a, b) => order(a) - order(b));
  const wilds = options.filter((o) => o.type in WILD), others = options.filter((o) => !(o.type in WILD));
  const outside = !game.reach[tile] && !game.tutorial.current;
  const discount = Math.min(...options.map((o) => o.discount)); // on everything. One building can have more
  const buttons = [];
  const growing = h('span'), nextRoom = h('span.effect', {}, icon('clock'), h('span'));
  /** building -> who asked for it here */
  const wishes = new Map(game.requests.at(tile).map(({ who }) => [game.requests.about(who).build, who]));
  const firstStyle = (type) => STYLES[type]?.find((id) => wishes.has(id)) ?? game.nextStyle(type);
  const style = Object.fromEntries(options.map(({ type }) => [type, firstStyle(type)]));

  function buy({ type, resource }, ...lines) {
    const place = () => game.build(tile, type, resource, style[type]) && panels.close();
    const button = priceButton(`Build ${BUILDINGS[type].name}`, place, ...lines);
    buttons.push({ ...button, type, resource });
    return button.el;
  }

  /** The picture of a style, with the face of whoever asked for it. */
  function styled(id) {
    const who = wishes.has(id) && asker(game, wishes.get(id));
    return [picture('building', id, BUILDINGS[id].name), who && h('span.asker', { title: who.name }, who.image)];
  }

  function card(type, action, own = discount) {
    const styles = STYLES[type];
    const extra = percent(1 - (1 - own) / (1 - discount));
    const income = gain(game, type, tile), fans = h('span.faces'), about = h('p.about');
    /** Words only where no number says it, about what you choose, and about what somebody asked for. */
    const pick = (id, chosen) => {
      style[type] = id;
      fans.replaceChildren(...faces(game, id, tile));
      const wanted = wishes.has(id) && game.requests.about(wishes.get(id)).ask;
      const text = `${id === type ? '' : `<b>${BUILDINGS[id].name}.</b> `}${wanted || BUILDINGS[id].about}`;
      about.replaceChildren(...(chosen || wanted || !income ? rich(text) : []));
    };
    pick(style[type]);
    return item(
      styles
        ? choice(BUILDINGS[type].name, styles.map((id) => ({ id, name: styled(id) })), style[type],
          (id) => pick(id, true), 'pictures')
        : picture('building', type),
      h('span.effect', {}, BUILDINGS[type].name, income, extra > 0 && less(extra), fans),
      about,
      { kind: styles ? 'building.styled' : 'building', action },
    );
  }

  /** One card for all wild places: you choose how much time nature gets. */
  const wildCard = () => h(
    'div.item.building',
    {},
    picture('building', 'WOODLAND'),
    h(
      'div',
      {},
      h('b.effect', {}, 'Wild place', h('span.soft', {}, growing), nextRoom),
      h('p', {}, 'An animal moves in, also while you are away.'),
    ),
    h('div.choices', {}, wilds.map((o) => buy(
      o,
      h('b', {}, BUILDINGS[o.type].name),
      h('span.effect', {}, icon('clock'), duration(wild.total({ type: o.type, quick: wild.isQuick(o.type) }))),
    ))),
  );
  function showRoom() {
    const { places, limit, room } = wild;
    setText(growing, `${places.size} / ${limit}`);
    show(nextRoom, !room);
    if (room) return;
    const next = Math.min(...[...places.values()].map((p) => wild.left(p)));
    setText(nextRoom.lastChild, next > 0 ? duration(next) : 'Take a photo first');
  }

  function refresh() {
    const now = game.buildOptions(tile);
    if (now.length !== options.length) return panels.close(); // your influence reached this tile
    for (const { set, type, resource } of buttons) {
      const { affordable, price, room } = now.find((o) => o.type === type && o.resource === resource);
      set({ [resource]: price }, room ? game.resources : {}, affordable);
    }
    if (wilds.length) showRoom();
  }

  const body = outside
    ? [card('PARTNER'), h('h3', {}, 'Found it with'), h('div.choices', {}, options.map((o) => buy(o)))]
    : [wilds.length > 0 && wildCard(), others.map((o) => card(o.type, buy(o), o.discount))];
  refresh();
  return {
    title: 'Build',
    place: discount > 0 && less(percent(discount)),
    about: outside && 'Your influence does not reach this land yet.',
    body,
    update() {
      if (walker.tile === tile && game.isSite(tile)) refresh();
      else panels.close();
    },
  };
}
