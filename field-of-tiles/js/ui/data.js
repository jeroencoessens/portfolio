/** The menu "Data": what your freed tiles would mean on the real Earth, how we use the land, and questions people ask. */
import { h, approx, full, plural, tabs } from './dom.js';
import { icon } from './icons.js';
import { landBar } from './landbar.js';
import { link, sourceLine } from './source.js';
import { impact, largerThan } from '../sim/impact.js';
import { CAR_CO2E, FACTS, LIVESTOCK, SOURCES, TOPICS } from '../config/facts.js';

const LISTS = { all: 'Land, animals and climate', animals: 'Studies behind the animal stories', farmers: 'Behind the stories of the farmers' };
const fold = (title, ...inside) => h('details', {}, h('summary', {}, title), h('div.inside', {}, inside));

/** @param {string} [factId] a question to unfold */
export function data(app, factId) {
  const { game, view } = app;
  const { freed, totalFarms } = game;
  const one = impact(1, totalFarms);

  function mine() {
    const { share, km2, animals, co2e, cars } = impact(freed || 1, totalFarms);
    const figure = (sign, value, what, like) => h('li', {}, h('i', {}, icon(sign)), h('div', {}, h('strong', {}, value), h('p', {}, what), h('p.small.soft', {}, like)));
    const like = largerThan(km2), oneLike = largerThan(one.km2);
    return [
      h('section', {},
        h('p.hero', {}, h('strong', {}, full(freed)), ` ${freed === 1 ? 'tile' : 'tiles'} freed`, h('span.soft', {}, `of ${full(totalFarms)}`)),
        h('div.progress', {}, h('i', { style: { width: `${100 * share * (freed > 0)}%` } }))),
      h('p', {}, `All red tiles together stand for all livestock farming on Earth. One tile is about ${approx(one.km2)} km²${oneLike ? `, larger than ${oneLike}` : ''}.`),
      h('section', {}, h('h3', {}, freed ? `Your ${plural(freed, 'tile')} on the real Earth` : 'One tile on the real Earth'),
        h('ul.impact', {},
          figure('leaf', `${approx(km2)} km²`, 'of farmland given back', like && `Larger than ${like}`),
          figure('animals', `${approx(animals)} animals`, 'a year not killed for meat', `${approx(animals / 365)} every day`),
          figure('cloud', `${approx(co2e)} tonnes`, 'less greenhouse gas a year', `As much as ${approx(cars)} cars emit`))),
      fold('How we worked this out',
        h('p', {}, `Every red tile gets an equal share of all livestock farming: ${approx(LIVESTOCK.km2)} km² of land, ${approx(LIVESTOCK.animals)} land animals and ${approx(LIVESTOCK.co2e)} tonnes of CO₂e a year. Real farms differ a lot: cows need far more land than chickens.`),
        h('p', {}, 'Fish are not counted, and neither are the male chicks of the egg industry.'),
        h('p', {}, `The ${approx(LIVESTOCK.co2e)} tonnes are our own sum. Food causes 26% of all emissions, and livestock, its feed and its land about half of that. A car stands for ${CAR_CO2E} tonnes a year.`),
        h('p.small.soft', {}, 'Sources: ', ['land', 'meat', 'emissions', 'car', 'countries'].map((id, i) => [i > 0 && ', ', link(id, { land: 'land', meat: 'animals', emissions: 'emissions', car: 'cars', countries: 'countries' }[id])]))),
    ];
  }

  function land() {
    const together = h('input', { type: 'checkbox', checked: view.compareWanted > 0.5, onchange: (e) => {
      app.globe(true, { quiet: true });
      app.compare(e.target.checked);
    } });
    const share = (name, part) => h('div.share', {}, h('span', {}, name), h('b', {}, `${part}%`), h('div.progress', {}, h('i', { style: { width: `${part}%` } })));
    return [
      h('p', {}, 'All the land people can use, without ice and deserts. The tiles show it in true proportion.'),
      h('section', {}, landBar()),
      h('div.box', {}, h('p', {}, `Livestock takes ${approx(LIVESTOCK.km2)} km². That is about as large as North and South America together.`), h('label.check', {}, h('span', {}, 'Show it as one block'), together)),
      h('section', {}, h('h3', {}, 'What farmed animals take'), share('Of all farmland', 80)),
      h('section', {}, h('h3', {}, 'What we get back'), share('Of our protein', 38), share('Of our calories', 17)),
      sourceLine('land'),
    ];
  }

  const question = (f) => h('details', { open: f.id === factId, 'data-fact': f.id, ontoggle: (e) => {
    if (!e.target.open || app.settings.facts.includes(f.id)) return;
    app.settings.facts.push(f.id);
    app.saveSettings();
  } }, h('summary', {}, f.title), h('div.inside', {}, h('p', {}, f.text), sourceLine(f.source)));
  const sources = (about) => h('ul.sources', {}, Object.values(SOURCES).filter((s) => (s.about ?? 'all') === about).map((s) => h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title), h('p.soft', {}, `${s.by}. ${s.note}`))));
  const questions = () => [
    ...Object.entries(TOPICS).map(([id, name]) => h('section', {}, h('h3', {}, name), FACTS.filter((f) => f.topic === id).map(question))),
    h('section', {}, h('h3', {}, 'All sources'), Object.entries(LISTS).map(([about, name]) => fold(name, sources(about))),
      h('p.small.soft', {}, 'Our World in Data publishes under the CC BY licence. Figures checked in December 2026.')),
  ];

  return {
    title: 'Data',
    body: tabs([{ id: 'mine', name: 'Your impact', make: mine }, { id: 'land', name: 'All land', make: land }, { id: 'questions', name: 'Questions', make: questions }], factId ? 'questions' : 'mine'),
    opened: (el) => factId && el.querySelector(`[data-fact="${factId}"]`)?.scrollIntoView({ block: 'center' }),
    closed: () => app.compare(false),
  };
}
