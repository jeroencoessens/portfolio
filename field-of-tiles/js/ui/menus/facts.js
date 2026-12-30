/** Questions with short answers, by topic, and all sources: a part of the Planet menu. */
import { h } from '../dom.js';
import { fold, link, soft, sourceLine } from '../parts.js';
import { FACTS, SOURCES, TOPICS } from '../../config/facts.js';

/** What the sources are about. */
const LISTS = {
  all: 'Land, animals and climate',
  animals: 'Studies behind the animal stories',
  farmers: 'Behind the stories of the farmers',
  laws: 'Laws and programmes',
};

/** @param {string} [opened] the question to unfold */
export function facts(app, opened) {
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
  const first = FACTS.find((f) => f.id === opened)?.topic ?? Object.keys(TOPICS)[0];
  return [
    ...Object.entries(TOPICS).map(([topic, name]) => fold(
      name,
      FACTS.filter((f) => f.topic === topic).map(question),
      { name: 'topic', open: topic === first }, // unfolding one folds the others
    )),
    fold('All sources', [
      Object.entries(LISTS).map(([about, name]) => fold(name, sources(about))),
      soft('Our World in Data publishes under the CC BY licence. Figures checked in December 2026.'),
    ]),
  ];
}
