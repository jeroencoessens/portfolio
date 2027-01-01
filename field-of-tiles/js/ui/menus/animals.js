/** The farmed animals you freed, and the wildlife that comes back. */
import { h, button } from '../dom.js';
import { frame, pouch, themeOf } from '../film/pieces.js';
import { full, plural } from '../format.js';
import { icon } from '../icons.js';
import {
  card, cards, figure, fold, hero, iconButton, marked, marks, meter, rarity, section, setMarks, soft, sourceLine, tabs,
  why,
} from '../parts.js';
import { picture } from '../pictures.js';
import { friendCard, later } from './cards.js';
import { BUILDINGS, REGIONS, RESCUED, RESCUED_NAMES } from '../../config/content.js';
import { FACTS } from '../../config/facts.js';
import { FRAMES } from '../../config/photos.js';

/** @param {{tab?:'rescued'|'photos', at?:string}} o at = the animal that you looked at */
export const animals = (app, { tab = 'rescued', at }) => ({
  title: 'Animals',
  body: tabs([
    { id: 'rescued', name: 'Rescued', make: () => rescued(app) },
    { id: 'photos', name: 'Photos', make: () => photos(app, at) },
  ], tab),
  opened: (el) => at && el.querySelector(`#photo-${at}`)?.scrollIntoView({ block: 'center' }),
});

function rescued(app) {
  const { game } = app, { days } = game;
  const { animals: perFarm, hubAnimals } = game.econ.liberation;
  const fact = FACTS.find((f) => f.when === 'animals');
  const from = { menu: 'animals', tab: 'rescued' };
  const [ask, answer] = why(`A farm frees ${plural(perFarm, 'animal')}, an industrial hub ${hubAnimals}.`,
    'How is this counted?');
  return [
    days.count > 0 && section('Your friends', '', cards(
      days.friends.map((id) => friendCard(app, id, from)),
      days.nextFriend > 0 && later(days.count + days.nextFriend),
    )),
    h(
      'section',
      {},
      hero(full(game.animalsFreed), 'free', { icon: 'animals' }, ask),
      answer,
      h('div.cards.numbers', {}, RESCUED.map((id) =>
        figure(picture('animal', id), full(game.rescued[id]), RESCUED_NAMES[id]))),
    ),
    fold(fact.title, [h('p', {}, fact.text), sourceLine(fact.source)]),
  ];
}

/** Region by region. The one you are in is unfolded, or the one of the animal that you looked at. */
function photos(app, at) {
  const { levels, rolls, wildlife } = app.game;
  const { all, photos: taken, spotted } = wildlife.totals();
  const lives = (area) => area.species.some(({ id }) => id === at);
  const here = [...wildlife.regions.values()].find(lives) ?? wildlife.regionOf(app.walker.tile);
  const areas = [...wildlife.regions.values()].filter((a) => a.region.land).sort((a, b) => (b === here) - (a === here));
  const wild = levels.has('wild') ? ', or let a tile grow wild' : '';
  const alone = rolls.on ? ' Who is on your film roll also comes by on its own.' : '';
  const [ask, answer] = why(`Build what they like${wild}. Then they come out for a photo.${alone}`,
    'How to get a photo');
  return [
    rolls.on && strip(app),
    h(
      'section',
      {},
      hero(String(taken), `/ ${all}`, { icon: 'photo' },
        h('span.soft', { title: 'Animals you spotted' }, marked('eye', String(spotted))), ask),
      meter(taken / all),
      answer,
    ),
    ...areas.map((area) => {
      const have = wildlife.totals([area]), count = h('span.tally', {}, `${have.photos} / ${have.all}`);
      const grid = () => h('div.cards.species', {}, area.species.map((s) => shot(app, area, s)));
      const open = area === here;
      const el = fold([area.region.name, count], open && grid(), {
        name: 'photos', // unfolding one folds the others
        open,
        ontoggle() {
          if (!el.open || el.lastChild.firstChild) return;
          el.lastChild.append(grid());
        },
      });
      return el;
    }),
  ];
}

/** Your film roll: how far the next one is, one to open, or the one in your camera. */
function strip({ film, game: { econ, guide, levels, rolls }, panels }) {
  const { bag, current, full: ready, left, taken, where } = rolls, calls = guide.active === 'rolls' ? '.calls' : '';
  if (current) {
    const { name } = REGIONS.find((r) => r.id === current.region);
    return h(
      `${ready ? 'div' : 'button'}.box.strip`,
      ready ? {} : { type: 'button', onclick: () => film.look() },
      h('div', {}, h('b', {}, themeOf(current)), soft(name)),
      h('span.tally', {}, `${taken} / ${FRAMES}`),
      h('span.frames', {}, current.frames.map((f) => frame({ ...f, region: current.region }, rolls.took(f)))),
      ready && button('Develop', { icon: 'film', tone: 'go', onclick: () => film.develop() }),
    );
  }
  if (rolls.canOpen) {
    return h(
      'div.box.strip.bag',
      {},
      pouch(),
      h('b', {}, plural(bag, 'film roll')),
      button('Open', { tone: `go${calls}`, onclick: () => film.tear() }),
    );
  }
  if (!where) return null;
  if (where === 'elsewhere') {
    return h(
      `div.box.strip.bag${bag ? '' : '.empty'}`,
      {},
      pouch(),
      h('div', {}, h('b', {}, 'Nearly all taken here'), soft('Find a Partner in another region')),
      levels.has('travel') && iconButton('travel', 'Travel', { tone: 'go', onclick: () => panels.open('travel') }),
    );
  }
  return h(
    'div.box.strip.bag.empty',
    { title: `Free ${plural(left, 'tile')} to find a film roll` },
    pouch(),
    meter(1 - left / econ.rolls.every),
    marked('liberate', String(left)),
  );
}

/** An animal: its photos, what it likes once you have seen it, or only its shadow. */
function shot({ game: { rolls, wildlife }, panels }, area, { id, name, rarity: rare, likes: [first] }) {
  const image = picture('animal', id), taken = area.photographed.get(id)?.size ?? 0;
  if (taken && !rolls.on) return card(image, name, rarity(rare), { sign: 'check', tone: 'go' });
  if (taken) {
    const all = wildlife.momentsIn(area).length, have = marks(), done = taken >= all;
    setMarks(have, all, taken);
    return card(image, name, have, {
      id: `photo-${id}`, sign: done ? 'check' : 'photo', tone: done && 'go',
      onclick: () => panels.open('animal', { region: area.region.id, id }),
    });
  }
  if (!area.spotted.has(id)) return card(image, '?', rarity(rare), { kind: 'unknown' });
  const { name: place } = BUILDINGS[first];
  const home = h('span.likes', { title: `Likes: ${place}` }, icon('heart'), picture('building', first, place));
  return card(image, name, home, { kind: 'spotted' });
}
