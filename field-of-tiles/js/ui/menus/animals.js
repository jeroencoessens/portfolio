/** The farmed animals you freed, and the wildlife that comes back. */
import { h } from '../dom.js';
import { full, plural } from '../format.js';
import { icon } from '../icons.js';
import { card, cards, figure, fold, hero, marked, meter, rarity, section, sourceLine, tabs, why } from '../parts.js';
import { picture } from '../pictures.js';
import { friendCard, later } from './cards.js';
import { BUILDINGS, RESCUED, RESCUED_NAMES } from '../../config/content.js';
import { FACTS } from '../../config/facts.js';

/** @param {{tab?:'rescued'|'photos'}} o */
export const animals = (app, { tab = 'rescued' }) => ({
  title: 'Animals',
  body: tabs([
    { id: 'rescued', name: 'Rescued', make: () => rescued(app) },
    { id: 'photos', name: 'Photos', make: () => photos(app) },
  ], tab),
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

/** Region by region. The one you are in is unfolded. */
function photos(app) {
  const { levels, wildlife } = app.game;
  const { photographed, species, spotted } = wildlife.totals();
  const here = wildlife.regionOf(app.walker.tile).region.id;
  const areas = [...wildlife.regions.values()]
    .filter((a) => a.region.land)
    .sort((a, b) => (b.region.id === here) - (a.region.id === here));
  const wild = levels.has('wild') ? ', or let a tile grow wild' : '';
  const [ask, answer] = why(`Build what they like${wild}. Then they come out for a photo.`, 'How to get a photo');
  return [
    h(
      'section',
      {},
      hero(String(photographed), `/ ${species}`, { icon: 'photo' },
        h('span.soft', { title: 'Spotted' }, marked('eye', String(spotted))), ask),
      meter(photographed / species),
      answer,
    ),
    ...areas.map((area) => {
      const count = h('span.tally', {}, `${area.photographed.size} / ${area.species.length}`);
      const grid = () => h('div.cards.species', {}, area.species.map((s) => shot(area, s)));
      const open = area.region.id === here;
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

/** An animal: its photo, what it likes once you have seen it, or only its shadow. */
function shot({ photographed, spotted }, { id, name, rarity: rare, likes: [first] }) {
  const image = picture('animal', id);
  if (photographed.has(id)) return card(image, name, rarity(rare), { sign: 'check', tone: 'go' });
  if (!spotted.has(id)) return card(image, '?', rarity(rare), { kind: 'unknown' });
  const { name: place } = BUILDINGS[first];
  const home = h('span.likes', { title: `Likes: ${place}` }, icon('heart'), picture('building', first, place));
  return card(image, name, home, { kind: 'spotted' });
}
