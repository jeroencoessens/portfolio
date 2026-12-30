/** What you can build on the tile you stand on: a picture for every kind, how it can look, and one button. */
import { h, setText, show } from '../dom.js';
import { duration } from '../format.js';
import { icon } from '../icons.js';
import { amount, choice, marked, priceButton, rich } from '../parts.js';
import { picture } from '../pictures.js';
import { asker } from './cards.js';
import { BUILDINGS, KINDS, STYLES, WILD } from '../../config/content.js';

const percent = (part) => Math.round(100 * part);
const less = (n) => h('span.tag', { title: 'Cheaper here' }, `−${n}%`);

/** The kind you built last, so the same again takes one tap. */
let last = 'FOREST';

/** What a building brings, every time it pays. */
function gain(game, type, tile) {
  const { resource, perSecond } = game.earns(type, tile);
  return resource && amount(resource, Math.floor(perSecond * game.econ.income.interval + 1e-9), { sign: true });
}

/** Who likes it like this. */
function faces({ wildlife }, look, tile) {
  const { photographed, spotted } = wildlife.regionOf(tile);
  return wildlife.fans(look, tile).map(({ id, name }) => {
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
  const { requests, wild } = game;
  let offers = game.buildOptions(tile); // every building, for each resource you can pay with
  const discount = Math.min(...offers.map((o) => o.discount)); // on everything. One building can have more
  /** building or look -> who asked for it here */
  const wishes = new Map(requests.at(tile).map(({ who }) => [requests.about(who).build, who]));

  /** Buildings that share a picture are the looks of one kind, just like the styles of one building. */
  const kinds = KINDS.map((all) => all.filter((type) => offers.some((o) => o.type === type))).filter((types) =>
    types.length > 0).map((types) => {
    const [first] = types;
    const looks = types.length > 1 ? types : STYLES[first] ?? types;
    const usual = types.length > 1 ? [...wild.places.values()].at(-1)?.type : game.nextStyle(first);
    const look = [...wishes.keys(), usual].find((id) => looks.includes(id)) ?? first;
    return { id: first, types, looks, look };
  });
  const typeOf = ({ types, look }) => (types.includes(look) ? look : types[0]);
  const offersOf = (kind) => offers.filter((o) => o.type === typeOf(kind));
  const can = (kind) => offersOf(kind).some((o) => o.affordable);
  let kind = kinds.find((k) => wishes.has(k.look)) ?? kinds.find((k) => k.id === last && can(k)) ??
    kinds.find(can) ?? kinds[0];

  /** A picture, with the face of whoever asked for it. */
  function seen(id, ...below) {
    const who = wishes.has(id) && asker(game, wishes.get(id));
    return [picture('building', id, BUILDINGS[id].name), who && h('span.asker', { title: who.name }, who.image), below];
  }

  // ── The parts of the menu ─────────────────────────────────────────────

  const costs = new Map(kinds.map((k) => [k, h('span')]));
  const all = choice('Kinds', kinds.map((k) => ({ id: k, name: seen(k.look, costs.get(k)) })), kind, (k) => {
    kind = k;
    showKind();
  }, 'pictures.offers');
  // the next star opens one of these. A tap shows what it takes
  if (offers.length > 1 && !game.tutorial.current) {
    const region = game.atlas.region(tile);
    all.append(...KINDS.flat().filter((type) => !game.stars.opened(type)).map((type) => h('button.closed', {
      type: 'button', title: `Opens with star ${game.stars.needed(type)}`,
      onclick: () => panels.open('region', { region, from: { menu: 'build' } }),
    }, picture('building', type, BUILDINGS[type].name), marked('star', String(game.stars.needed(type))))));
  }
  const name = h('b'), brings = h('span.effect'), fans = h('span.faces'), about = h('p.small.soft');
  const growing = h('span.soft'), nextRoom = h('span.effect', {}, icon('clock'), h('span'));
  const looks = h('div'), foot = h('div');
  let buttons = [];

  const takes = (type) => duration(wild.total({ type, quick: wild.isQuick(type) }));

  function showKind() {
    const pictures = kind.looks.map((id) => ({
      id, name: seen(id, id in WILD && h('span.effect', {}, icon('clock'), takes(id))),
    }));
    looks.replaceChildren(...(pictures.length > 1 ? [choice('Looks', pictures, kind.look, (id) => {
      kind.look = id;
      all.children[kinds.indexOf(kind)].replaceChildren(...seen(id, costs.get(kind)).flat().filter(Boolean));
      showLook();
    }, 'pictures.looks')] : []));
    showLook();
  }
  function showLook() {
    const { look } = kind, type = typeOf(kind), nature = type in WILD;
    const extra = percent(1 - (1 - offersOf(kind)[0].discount) / (1 - discount));
    const asked = wishes.has(look) && requests.about(wishes.get(look)).ask;
    setText(name, BUILDINGS[look].name);
    brings.replaceChildren(...[
      gain(game, type, tile), extra > 0 && less(extra), nature && growing, nature && nextRoom,
    ].filter(Boolean));
    fans.replaceChildren(...faces(game, look, tile));
    about.replaceChildren(...rich(asked || BUILDINGS[look].about));
    buttons = offersOf(kind).map(({ resource }) => {
      const place = () => {
        last = kind.id;
        if (game.build(tile, type, resource, look)) panels.close();
      };
      return { resource, ...priceButton(`Build ${BUILDINGS[look].name}`, place, { lines: icon('build') }) };
    });
    foot.replaceChildren(...buttons.map((b) => b.el));
    refresh();
  }

  /** Prices, what you can pay, and how much room nature has. */
  function refresh() {
    const now = game.buildOptions(tile);
    if (now.length !== offers.length) return panels.close(); // your influence reached this tile
    offers = now;
    for (const [k, el] of costs) {
      const [{ resource, price }] = offersOf(k), key = `${resource}${price}`;
      if (el.dataset.key !== key) el.replaceChildren(amount(resource, price));
      el.dataset.key = key;
      el.classList.toggle('short', !can(k));
    }
    for (const { set, resource } of buttons) {
      const { affordable, price, room } = offersOf(kind).find((o) => o.resource === resource);
      set({ [resource]: price }, room ? game.resources : {}, affordable);
    }
    const { places, limit, room } = wild;
    setText(growing, `${places.size} / ${limit}`);
    show(nextRoom, !room);
    if (room) return;
    const next = Math.min(...[...places.values()].map((p) => wild.left(p)));
    setText(nextRoom.lastChild, next > 0 ? duration(next) : 'Take a photo first');
  }

  showKind();
  return {
    title: 'Build',
    place: discount > 0 && less(percent(discount)),
    body: [
      kinds.length > 1 && all,
      h('div.box.chosen', {}, h('div.effect', {}, name, brings, fans), looks, about),
    ],
    foot,
    update() {
      if (walker.tile === tile && game.isSite(tile)) refresh();
      else panels.close();
    },
  };
}
