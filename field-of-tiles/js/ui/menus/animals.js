/** The farmed animals you freed, and the wildlife that comes back. */
import { h } from '../dom.js';
import { full, plural } from '../format.js';
import { icon } from '../icons.js';
import { rarity, section, soft, sourceLine, tabs } from '../parts.js';
import { picture } from '../pictures.js';
import { friendRows } from './rows.js';
import { BUILDINGS, RESCUED, RESCUED_NAMES } from '../../config/content.js';
import { FACTS } from '../../config/facts.js';

/** @param {{tab?:'rescued'|'codex'}} o */
export const animals = (app, { tab = 'rescued' }) => ({
  title: 'Animals',
  body: tabs([
    { id: 'rescued', name: 'Rescued', make: () => rescued(app) },
    { id: 'codex', name: 'Codex', make: () => codex(app) },
  ], tab),
});

function rescued(app) {
  const { game } = app;
  const { animals: perFarm, hubAnimals } = game.econ.liberation;
  const fact = FACTS.find((f) => f.when === 'animals');
  return [
    game.days.count > 0 && section('Your friends', '', friendRows(app, { menu: 'animals', tab: 'rescued' })),
    section('Everyone you freed', full(game.animalsFreed), h('div.herd', {}, RESCUED.map((id) => h(
      'figure',
      {},
      picture('animal', id),
      h('strong', {}, full(game.rescued[id])),
      h('figcaption', {}, RESCUED_NAMES[id]),
    ))), soft(`A farm frees ${plural(perFarm, 'animal')}, an industrial hub ${hubAnimals}.`)),
    h('div.box', {}, h('b', {}, fact.title), h('p', {}, fact.text), sourceLine(fact.source)),
  ];
}

/** The region you are in comes first. */
function codex(app) {
  const { wildlife } = app.game;
  const { photographed, species, spotted } = wildlife.totals();
  const here = wildlife.regionOf(app.walker.tile).region.id;
  const areas = [...wildlife.regions.values()]
    .filter((a) => a.region.land)
    .sort((a, b) => (b.region.id === here) - (a.region.id === here));
  return [
    h('p.effect', {}, icon('photo'), `${photographed} / ${species}`, icon('eye'), `${spotted} / ${species}`),
    soft('Build what they like, or let a tile grow wild. Then they come out for a photo.'),
    ...areas.map((area) => section(
      area.region.name,
      `${area.photographed.size} / ${area.species.length}`,
      h('div.species', {}, area.species.map((s) => card(area, s))),
    )),
  ];
}

function card({ photographed, spotted }, { id, name, rarity: rare, likes: [first] }) {
  const state = photographed.has(id) ? 'photographed' : spotted.has(id) ? 'spotted' : 'unknown';
  return h(
    `figure.${state}`,
    {},
    picture('animal', id),
    state === 'photographed' && h('span.done', {}, icon('check')),
    h(
      'figcaption',
      {},
      state !== 'unknown' && name,
      state === 'spotted' ? h('span.effect.soft', {}, icon('heart'), BUILDINGS[first].name) : rarity(rare),
    ),
  );
}
