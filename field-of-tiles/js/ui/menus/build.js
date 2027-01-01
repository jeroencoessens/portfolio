/** What you can build on the tile you stand on: a picture for every kind, how it can look, and one button. */
import { h, bounce, setText, show } from '../dom.js';
import { duration, short } from '../format.js';
import { icon } from '../icons.js';
import { amount, badge, choice, iconButton, priceButton, rich, why } from '../parts.js';
import { picture } from '../pictures.js';
import { asker } from './cards.js';
import { partner } from './partner.js';
import { BUILDINGS, KINDS, PEOPLE, STYLES, WILD } from '../../config/content.js';
import { levelOf } from '../../config/levels.js';

const percent = (part) => Math.round(100 * part);
const less = (n) => h('span.tag', { title: 'Cheaper here' }, `−${n}%`);
/** Nature and people are not like the other buildings, so they have a colour of their own. */
const toneOf = (type) => (type in WILD ? 'nature' : PEOPLE.has(type) ? 'people' : '');
/** Put these inside, and nothing else. */
const fill = (el, ...parts) => el.replaceChildren(...parts.flat(3).filter(Boolean));

/** The kind you built last, so the same again takes one tap. */
let last = 'FOREST';

/** What a building brings every time it pays. @param {number} [level] of its kind, otherwise the one it has */
function gain(game, type, tile, level) {
  const { resource, perSecond } = game.earns(type, tile, level);
  return { resource, n: Math.floor(perSecond * game.econ.income.interval + 1e-9) };
}
const shown = ({ resource, n }) => resource && amount(resource, n, { sign: true });

/** Who likes it like this. */
function faces({ wildlife }, look, tile) {
  const { photographed, spotted } = wildlife.regionOf(tile);
  return wildlife.fans(look, tile).map(({ id, name }) => {
    const known = spotted.has(id) ? 'spotted' : 'unknown';
    const title = known === 'unknown' ? 'You have not seen this one yet' : `${name} likes this`;
    return h(photographed.has(id) ? 'span' : `span.${known}`, { title }, picture('animal', id, title));
  });
}

/** @param {{look?:string}} o what to show first */
export const build = (app, o) => (app.game.reach[app.walker.tile] ? buildings(app, o) : partner(app));

function buildings(app, { look: asked }) {
  const { game, panels, walker } = app;
  const { tile } = walker;
  const { guide, levels, requests, wild, workshop } = game;
  const wanted = asked ?? guide.goal?.what;
  const learning = Boolean(game.tutorial.current);
  let offers = game.buildOptions(tile);
  const discount = Math.min(...offers.map((o) => o.discount)); // on everything. One building can have more
  /** building or look -> who asked for it here */
  const wishes = new Map(requests.at(tile).map(({ who }) => [requests.about(who).build, who]));
  const isOpen = (look) => workshop.open(look, tile);
  const count = (type) => (learning ? 0 : game.count(type));

  /** Buildings that share a picture are the looks of one kind, just like the styles of one building. */
  const kinds = KINDS.map((all) => all.filter((type) => offers.some((o) => o.type === type))).filter((types) =>
    types.length > 0).map((types) => {
    const [first] = types;
    const known = (id) => isOpen(id) || (!learning && workshop.knows(id));
    const looks = types.length > 1 ? types : (STYLES[first] ?? types).filter(known);
    const usual = types.length > 1 ? [...wild.places.values()].at(-1)?.type : game.nextStyle(first);
    const look = [wanted, ...wishes.keys(), usual].find((id) => looks.includes(id)) ?? first;
    return { id: first, types, looks, look, isFull: count(first) >= game.care(first) };
  });
  const offerOf = ({ types, look }) => offers.find((o) => o.type === (types.includes(look) ? look : types[0]));
  const can = (kind) => offerOf(kind).affordable;
  let kind = kinds.find((k) => k.look === wanted || wishes.has(k.look)) ?? kinds.find((k) => k.id === last && can(k)) ??
    kinds.find(can) ?? kinds[0];

  // ── Every kind ────────────────────────────────────────────────────────

  const signs = new Map(kinds.map((k) => [k, {
    price: h('span'),
    better: h('span.better', { title: 'You can make these better' }, icon('up')),
    full: k.isFull && h('span.passed', { title: 'Your Partners look after no more of these' }, icon('check')),
  }]));

  /** A picture, with the face of whoever asked for it. */
  function seen(id, ...more) {
    const who = wishes.has(id) && asker(game, wishes.get(id));
    return [picture('building', id, BUILDINGS[id].name), who && h('span.asker', { title: who.name }, who.image), more];
  }
  const tileOf = (k) => seen(k.look, Object.values(signs.get(k)));

  const all = choice('Kinds', kinds.map((k) => ({ id: k, name: tileOf(k), tone: toneOf(k.id) })), kind, (k) => {
    kind = k;
    showKind();
  }, 'pictures.offers');
  // what comes next. A tap shows how far that is
  const soon = KINDS.map(([first]) => first).filter((type) => levels.soon(type));
  all.append(...soon.map((type) => h(['button.closed', toneOf(type)].filter(Boolean).join('.'), {
    type: 'button', title: `${BUILDINGS[type].name}, level ${levelOf(type)}`,
    onclick: () => panels.open('level', { from: { menu: 'build' } }),
  }, picture('building', type, BUILDINGS[type].name), badge(levelOf(type)))));

  // ── The chosen kind ───────────────────────────────────────────────────

  const name = h('b'), about = h('p.small.soft'), looks = h('div'), foot = h('div');
  const first = h('div.effect'), second = h('div.effect'), answer = h('div'), fans = h('span.faces');
  const growing = h('span.soft'), nextRoom = h('span.effect', {}, icon('clock'), h('span'));
  const level = h('span.level'), brings = h('span.effect');
  const { el: better, set: setBetter } = priceButton('Make all of them better', () => {
    const { type } = offerOf(kind);
    if (!workshop.improve(type)) return;
    showLevel(type);
    bounce(level, 1.5);
  }, { tone: '', lines: icon('up') });
  let button;

  /** The level of a kind, what each of them brings, and the same after the next one. */
  function showLevel(type) {
    const now = workshop.level(type), next = workshop.price(type) !== null;
    setText(level, String(now));
    fill(brings, shown(gain(game, type, tile)), next && [
      icon('next'), h('b', {}, `+${short(gain(game, type, tile, now + 1).n)}`),
    ]);
    show(better, next);
  }

  const takes = (type) => duration(wild.total({ type, quick: wild.isQuick(type) }));
  /** What stands on the picture of a look. */
  function note(id) {
    if (id in WILD) return h('span.effect', {}, icon('clock'), takes(id));
    const { resource, cost } = (!isOpen(id) && workshop.offer(id)) || {};
    return resource && h('span.locked', {}, icon('lock'), amount(resource, cost));
  }

  function showKind() {
    const pictures = kind.looks.map((id) => ({ id, name: seen(id, note(id)), tone: toneOf(kind.id) }));
    fill(looks, pictures.length > 1 && choice('Looks', pictures, kind.look, (id) => {
      kind.look = id;
      fill(all.children[kinds.indexOf(kind)], tileOf(kind));
      showLook();
    }, 'pictures.looks'));
    showLook();
  }
  function showLook() {
    const { look } = kind, { discount: here, resource, type } = offerOf(kind);
    const extra = percent(1 - (1 - here) / (1 - discount)), nature = type in WILD, locked = !isOpen(look);
    const asked = wishes.has(look) && requests.about(wishes.get(look)).ask;
    const built = count(type), care = game.care(type);
    const known = built > 0 && !locked && (workshop.level(type) > 1 || workshop.price(type) !== null);
    const [ask, more] = known && care < Infinity
      ? why(`Every Partner looks after ${care / game.partners.size} of these. More are only nice to look at.`) : [];
    setText(name, BUILDINGS[look].name);
    fill(first, name, known && care < Infinity && h('span.soft', {}, `${built} / ${care}`), ask,
      !known && !locked && shown(gain(game, type, tile)), extra > 0 && less(extra), nature && [growing, nextRoom],
      locked && !workshop.canUnlock(look) && help(look), !known && fans);
    fill(second, known && [level, brings, fans]);
    fill(answer, more);
    fill(fans, levels.has('photos') && faces(game, look, tile));
    if (known) showLevel(type);
    else show(better, false);
    about.replaceChildren(...rich(asked || BUILDINGS[look].about));
    show(about, Boolean(asked) || locked || !built);
    button = locked
      ? priceButton(`Unlock ${BUILDINGS[look].name}`, () => unlock(look), { lines: icon('unlock') })
      : priceButton(`Build ${BUILDINGS[look].name}`, () => {
        last = kind.id;
        if (game.build(tile, type, resource, look)) panels.close();
      }, { lines: icon('build') });
    fill(foot, button.el);
    refresh();
  }
  /** Where you get what it takes. */
  const help = (look) => iconButton('help', 'How to get these', { tone: 'plain.why', onclick() {
    panels.open('shop', { chosen: workshop.offer(look).resource, from: { menu: 'build', look } });
  } });
  function unlock(look) {
    if (!workshop.unlock(look)) return;
    showKind();
    button.el.focus({ preventScroll: true });
    bounce(looks.querySelector('[aria-pressed="true"] img'), 1.25);
  }

  /** Prices, what you can pay, and how much room nature has. */
  function refresh() {
    offers = game.buildOptions(tile);
    const { resources } = game;
    for (const [k, { better: up, price: el }] of signs) {
      const { price, resource, type } = offerOf(k), key = `${resource}${price}`;
      if (el.dataset.key !== key) el.replaceChildren(amount(resource, price));
      el.dataset.key = key;
      el.classList.toggle('short', !can(k));
      show(up, !learning && workshop.canSpare(type) && game.count(type) > 0);
    }
    const { affordable, price, resource, room: allowed, type } = offerOf(kind), { look } = kind;
    if (isOpen(look)) button.set({ [resource]: price }, allowed ? resources : {}, affordable);
    else {
      const { cost, resource: pay } = workshop.offer(look);
      button.set({ [pay]: cost }, resources, workshop.canUnlock(look));
    }
    if (!better.hidden) setBetter({ PITY: workshop.price(type) }, resources, workshop.canImprove(type));
    better.classList.toggle('calls', guide.active === 'better');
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
      kinds.length + soon.length > 1 && all,
      h('div.box.chosen', {}, h('div.head', {}, first, second, better), answer, looks, about),
    ],
    foot,
    update() {
      if (walker.tile === tile && game.isSite(tile)) refresh();
      else panels.close();
    },
  };
}
