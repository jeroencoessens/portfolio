/** The farmed animals you freed, and the wildlife that comes back. */
import { h } from '../kit/dom.js';
import { photo } from '../film/pieces.js';
import { full, plural } from '../kit/format.js';
import { icon } from '../kit/icons.js';
import {
  card, cards, figure, fold, hero, marked, marks, meter, rarity, section, sourceLine, tabs, why,
} from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { friendCard, later, rollCard } from './cards.js';
import { BUILDINGS } from '../../config/buildings.js';
import { RESCUED, RESCUED_NAMES } from '../../config/regions.js';
import { FACTS } from '../../config/facts.js';

/** @param {{tab?:'rescued'|'photos', at?:string}} o at = the animal that you looked at */
export const animals = (app, { tab = 'rescued', at }) => ({
  title: 'Animals',
  body: tabs([
    { id: 'rescued', name: 'Rescued', make: () => rescued(app) },
    { id: 'photos', name: 'Photobook', make: () => photobook(app, at) },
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
function photobook(app, at) {
  const { levels, rolls, wildlife } = app.game, { all, photos } = wildlife.totals();
  const lives = (area) => area.species.some(({ id }) => id === at);
  const here = wildlife.areas.find(lives) ?? wildlife.regionOf(app.walker.tile);
  const areas = wildlife.areas.filter((a) => a.region.land).sort((a, b) => (b === here) - (a === here));
  const wild = levels.has('wild') ? ', or let a tile grow wild' : '';
  const more = rolls.on ? ' Every time it does something new.' : '';
  const how = `Build what an animal likes${wild}. Then it comes out for a photo.${more}`;
  const [ask, answer] = why(how, 'How to get a photo');
  return [
    rolls.on && rolls.room > 0 && shelf(app),
    h('section', {}, hero(String(photos), `/ ${all}`, { icon: 'photo' }, ask), meter(photos / all), answer),
    ...areas.map((area) => {
      const have = wildlife.totals([area]), count = h('span.tally', {}, `${have.photos} / ${have.all}`);
      const grid = () => h('div.cards.species', {}, area.species.map((s) => page(app, area, s)));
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

/** The film rolls that wait for you, and how far the next one is. */
function shelf(app) {
  const { bag, every, left, room } = app.game.rolls;
  const [ask, answer] = why('A small camera watches the land you freed, and takes photos when nobody is there. Free ' +
    'more land to get the next roll. Every new day one comes from far away.', 'What is a film roll?');
  const next = h('div.tile.roll', { title: `Free ${plural(left, 'tile')} for the next one` },
    h('span.pic', {}, h('i.outline', { style: { '--part': 1 - left / every } })), marked('liberate', String(left)));
  const empty = () => h('div.tile.roll', {}, h('span.pic', {}, h('i.outline')));
  return h('section', {}, h('div.row.between', {}, h('h3', {}, 'Film rolls'), ask), answer, cards(
    bag.map((roll) => rollCard(app, roll)),
    bag.length < room && next,
    Array.from({ length: room - bag.length - 1 }, empty),
  ));
}

/** An animal: your first photo of it and how many there are, and what it likes until you meet it. */
function page({ game: { rolls, wildlife }, panels }, area, { id, name, rarity: rare, likes: [first] }) {
  const { photographed, region: { id: region }, spotted } = area, have = [...photographed.get(id) ?? []];
  const { name: place } = BUILDINGS[first], all = wildlife.moments.length, done = have.length === all;
  const home = h('span.likes', { title: `Likes: ${place}` }, icon('heart'), picture('building', first, place));
  if (!spotted.has(id)) return card(picture('animal', id), rarity(rare), home, { kind: 'unknown' });
  if (!have.length) return card(picture('animal', id), name, home, { kind: 'spotted' });
  const count = marks(all, have.length);
  return card(photo({ region, id, moment: have[0] }), name, [rolls.on && count, !wildlife.met(area, id) && home], {
    id: `photo-${id}`, kind: 'taken', sign: done && 'check', tone: done && 'go',
    onclick: rolls.on ? () => panels.open('animal', { region, id }) : undefined,
  });
}
