/** The chosen kind: how it can look, what it brings, how good yours are, and the button at the bottom. */
import { h, bounce, put, setText, show } from '../../kit/dom.js';
import { duration, short } from '../../kit/format.js';
import { icon } from '../../kit/icons.js';
import { amount, choice, iconButton, priceButton, rich, soft, why } from '../../kit/parts.js';
import { picture } from '../../kit/pictures.js';
import { less, seen, toneOf } from './offers.js';
import { BUILDINGS, WILD } from '../../../config/buildings.js';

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

/** The level of the kinds you have: what each building brings, and the same after the next level. */
function levelPart({ guide, resources, workshop }, site) {
  const level = h('span.level'), brings = h('span.effect');
  const { el: button, set } = priceButton('Make all of them better', () => {
    if (!workshop.improve(site.offer.type)) return;
    draw();
    bounce(level, 1.5);
  }, { tone: '', lines: icon('up') });

  function draw() {
    const { type } = site.offer, now = workshop.level(type), next = workshop.price(type) !== null;
    setText(level, String(now));
    put(brings, shown(site.gain(type)), next && [icon('next'), h('b', {}, `+${short(site.gain(type, now + 1).n)}`)]);
    show(button, next);
  }
  function refresh() {
    const { type } = site.offer;
    if (!button.hidden) set({ PITY: workshop.price(type) }, resources, workshop.canImprove(type));
    button.classList.toggle('calls', guide.active === 'better');
  }
  return { line: [level, brings], button, draw, refresh };
}

/** How many wild places there can be, and when there is room for the next one. */
function roomPart({ wild }) {
  const growing = h('span.soft'), next = h('span'), wait = h('span.effect', {}, icon('clock'), next);
  function refresh() {
    setText(growing, `${wild.places.size} / ${wild.limit}`);
    show(wait, !wild.room);
    if (wild.room) return;
    const seconds = Math.min(...[...wild.places.values()].map((place) => wild.left(place)));
    setText(next, seconds > 0 ? duration(seconds) : 'Take a photo first');
  }
  return { line: [growing, wait], refresh };
}

/** @param {import('./site.js').Site} site @param {() => void} looked you chose another look */
export function chosen({ game, panels }, site, looked) {
  const { income, levels, partners, requests, resources, wild, workshop } = game;
  const level = levelPart(game, site), room = roomPart(game);
  const first = h('div.effect'), second = h('div.effect'), answer = h('div'), looks = h('div'), about = soft();
  const foot = h('div');
  let button;

  /** What stands on the picture of a look: how long it takes to grow, or what it costs to unlock. */
  function note(look) {
    if (look in WILD) {
      const seconds = wild.total({ type: look, quick: wild.isQuick(look) });
      return h('span.effect', {}, icon('clock'), duration(seconds));
    }
    const { resource, cost } = (!site.isOpen(look) && workshop.offer(look)) || {};
    return resource && h('span.locked', {}, icon('lock'), amount(resource, cost));
  }

  function draw() {
    const { kind } = site;
    const pictures = kind.looks.map((id) => ({ id, name: seen(site, id, note(id)), tone: toneOf(kind.id) }));
    put(looks, pictures.length > 1 && choice('Looks', pictures, kind.look, (look) => {
      kind.look = look;
      looked();
      tell();
    }, 'pictures.looks'));
    tell();
  }

  function tell() {
    const { kind: { look }, offer: { discount, type }, wishes } = site, { about: text, name } = BUILDINGS[look];
    const built = site.count(type), care = income.care(type), locked = !site.isOpen(look);
    const known = built > 0 && !locked && (workshop.level(type) > 1 || workshop.price(type) !== null);
    const counted = known && care < Infinity;
    const [ask, more] = counted
      ? why(`Every Partner looks after ${care / partners.size} of these. More are only nice to look at.`) : [];
    const asked = wishes.has(look) && requests.about(wishes.get(look)).ask;
    const fans = h('span.faces', {}, levels.has('photos') && faces(game, look, site.tile));

    put(first, h('b', {}, name), counted && h('span.soft', {}, `${built} / ${care}`), ask,
      !known && !locked && shown(site.gain(type)), less(1 - (1 - discount) / (1 - site.discount)),
      type in WILD && room.line, locked && !workshop.canUnlock(look) && help(look), !known && fans);
    put(second, known && [level.line, fans]);
    put(answer, more);
    put(about, rich(asked || text));
    show(about, Boolean(asked) || locked || !built);
    if (known) level.draw();
    else show(level.button, false);

    button = locked ? priceButton(`Unlock ${name}`, unlock, { lines: icon('unlock') })
      : priceButton(`Build ${name}`, () => site.build() && panels.close(), { lines: icon('build') });
    put(foot, button.el);
    refresh();
  }

  /** Where you get what it takes. */
  const help = (look) => iconButton('help', 'How to get these', { tone: 'plain.why', onclick() {
    panels.open('shop', { chosen: workshop.offer(look).resource, from: { menu: 'build', look } });
  } });
  function unlock() {
    if (!workshop.unlock(site.kind.look)) return;
    draw();
    button.el.focus({ preventScroll: true });
    bounce(looks.querySelector('[aria-pressed="true"] img'), 1.25);
  }

  function refresh() {
    const { kind: { look }, offer: { affordable, price, resource, room: allowed } } = site;
    if (site.isOpen(look)) button.set({ [resource]: price }, allowed ? resources : {}, affordable);
    else {
      const { cost, resource: pay } = workshop.offer(look);
      button.set({ [pay]: cost }, resources, workshop.canUnlock(look));
    }
    level.refresh();
    room.refresh();
  }

  draw();
  const el = h('div.box.chosen', {}, h('div.head', {}, first, second, level.button), answer, looks, about);
  return { el, foot, draw, refresh };
}
