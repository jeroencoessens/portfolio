/** A visit to a friend: the next part of the story, and something true about animals like this one. */
import { h } from '../kit/dom.js';
import { amount, fold, soft, sourceLine } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { friendOf, hearts } from './cards.js';

/** @param {{id:string}} o */
export function friend(app, { id }) {
  const { days, econ } = app.game;
  const { name, animal, story } = friendOf(id);
  const first = days.visit(id); // of today
  const known = days.trust[id];
  const { text, fact, source } = story[Math.max(0, known - 1)];
  const before = story.slice(0, Math.max(0, known - 1));
  return {
    title: name,
    brief: true,
    body: [
      h(
        'div.meet',
        {},
        picture('animal', animal),
        h('div', {}, hearts(known, story.length), first && amount('PITY', econ.daily.visitPity, { sign: true })),
      ),
      h('p', {}, text),
      h('div.box', {}, h('b', {}, 'In real life'), h('p', {}, fact), sourceLine(source)),
      before.length > 0 &&
        fold('The story so far', before.map((s) => h('p.small', {}, `${s.text} `, h('span.soft', {}, s.fact)))),
      soft(known < story.length ? 'More tomorrow' : `${name} trusts you`),
    ],
  };
}
