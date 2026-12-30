/** What your freed tiles would mean on the real Earth, laws, how we use the land, and the questions people ask. */
import { h } from '../dom.js';
import { approx, full, plural } from '../format.js';
import { fold, item, link, meter, section, sign, soft, sourceLine, tabs, toggle } from '../parts.js';
import { landBar } from './landbar.js';
import { laws } from './laws.js';
import { impact, largerThan } from '../../sim/impact.js';
import { CAR_CO2E, FACTS, LIVESTOCK, SOURCES, TOPICS } from '../../config/facts.js';

/** What the sources are about. */
const LISTS = {
  all: 'Land, animals and climate',
  animals: 'Studies behind the animal stories',
  farmers: 'Behind the stories of the farmers',
  laws: 'Laws and programmes',
};

/** @param {{fact?:string, part?:'mine'|'laws'}} o the question to unfold, or what to begin with */
export function data(app, { fact, part = 'mine' }) {
  const { game, globe } = app;
  const live = []; // what has to be called again and again
  const tab = (id, name, make) => ({ id, name, make() {
    live.length = 0;
    return make();
  } });
  return {
    title: 'Planet',
    body: tabs([
      tab('mine', 'Impact', () => mine(game)),
      ...(game.tutorial.done ? [tab('laws', 'Laws', () => laws(app, live))] : []),
      tab('land', 'Land', () => land(globe)),
      tab('questions', 'Questions', () => questions(app, fact)),
    ], fact ? 'questions' : part),
    opened(el) {
      if (fact) el.querySelector(`[data-fact="${fact}"]`)?.scrollIntoView({ block: 'center' });
      else globe.look();
    },
    update: () => live.forEach((run) => run()),
    closed: () => globe.comparing && globe.compare(false),
  };
}

function mine({ freed, totalFarms }) {
  const one = impact(1, totalFarms);
  const { km2, animals, co2e, cars } = impact(freed || 1, totalFarms);
  const size = largerThan(km2), sizeOfOne = largerThan(one.km2);
  const figure = (icon, value, what, like) =>
    item(sign(icon), value, [h('p', {}, what), soft(like)], { kind: 'figure' });
  return [
    h(
      'section',
      {},
      h(
        'p.hero',
        {},
        h('strong', {}, full(freed)),
        ` ${freed === 1 ? 'tile' : 'tiles'} freed`,
        h('span.soft', {}, `of ${full(totalFarms)}`),
      ),
      meter(freed / totalFarms),
    ),
    h('p', {}, 'All red tiles together stand for all livestock farming on Earth. One tile is about ' +
      `${approx(one.km2)} km²${sizeOfOne ? `, larger than ${sizeOfOne}` : ''}.`),
    section(
      freed ? `Your ${plural(freed, 'tile')} on the real Earth` : 'One tile on the real Earth',
      '',
      figure('leaf', `${approx(km2)} km²`, 'of farmland given back', size && `Larger than ${size}`),
      figure(
        'animals',
        `${approx(animals)} animals`,
        'a year not killed for meat',
        `${approx(animals / 365)} every day`,
      ),
      figure('cloud', `${approx(co2e)} tonnes`, 'less greenhouse gas a year', `As much as ${approx(cars)} cars emit`),
    ),
    fold('How we worked this out', [
      h('p', {}, `Every red tile gets an equal share of all livestock farming: ${approx(LIVESTOCK.km2)} km² of land, ` +
        `${approx(LIVESTOCK.animals)} land animals and ${approx(LIVESTOCK.co2e)} tonnes of CO₂e a year. ` +
        'Real farms differ a lot: cows need far more land than chickens.'),
      h('p', {}, 'Fish are not counted, and neither are the male chicks of the egg industry.'),
      h('p', {}, `The ${approx(LIVESTOCK.co2e)} tonnes are our own sum. Food causes 26% of all emissions, and ` +
        `livestock, its feed and its land about half of that. A car stands for ${CAR_CO2E} tonnes a year.`),
      soft('Sources: ', Object.entries({
        land: 'land', meat: 'animals', emissions: 'emissions', car: 'cars', countries: 'countries',
      }).map(([id, name], i) => [i > 0 && ', ', link(SOURCES[id].url, name)])),
    ]),
  ];
}

function land(globe) {
  const share = (name, part) => h('div.share', {}, h('span', {}, name), h('b', {}, `${part}%`), meter(part / 100));
  const together = (on) => {
    globe.look();
    globe.compare(on);
  };
  return [
    h('p', {}, 'All the land people can use, without ice and deserts. The tiles show it in true proportion.'),
    h('section', {}, landBar()),
    h(
      'div.box',
      {},
      h('p', {}, `Livestock takes ${approx(LIVESTOCK.km2)} km². ` +
        'That is about as large as North and South America together.'),
      toggle('Show it as one block', globe.comparing, together),
    ),
    section('What farmed animals take', '', share('Of all farmland', 80)),
    section('What we get back', '', share('Of our protein', 38), share('Of our calories', 17)),
    sourceLine('land'),
  ];
}

function questions(app, opened) {
  const { settings } = app;
  const read = (id) => {
    if (settings.facts.includes(id)) return;
    settings.facts.push(id);
    app.saveSettings();
  };
  const question = ({ id, title, text, source }) => fold(title, [h('p', {}, text), sourceLine(source)], {
    open: id === opened,
    'data-fact': id,
    ontoggle: (e) => e.target.open && read(id),
  });
  const sources = (about) => h('ul.sources', {}, Object.values(SOURCES)
    .filter((s) => (s.about ?? 'all') === about)
    .map(({ url, title, by, note }) => h('li', {}, link(url, title), soft(`${by}. ${note}`))));
  return [
    ...Object.entries(TOPICS).map(([id, name]) => section(name, '', FACTS.filter((f) => f.topic === id).map(question))),
    section(
      'All sources',
      '',
      Object.entries(LISTS).map(([about, name]) => fold(name, sources(about))),
      soft('Our World in Data publishes under the CC BY licence. Figures checked in December 2026.'),
    ),
  ];
}
