/** Talking with farmers: the talk itself, somebody in a list, and what their region teaches. */
import { h, button, amount, plural } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { sourceLine } from './source.js';
import { LESSONS } from '../config/content.js';

/** What a region teaches, and in a soft line how that stands. */
export function lessonRow({ lessons }, region, note) {
  const known = lessons.known.has(region);
  return h(`div.item.lesson${known ? '.known' : ''}`, {}, h('span.spot', {}, icon(known ? 'check' : 'globe')),
    h('div', {}, h('b', {}, LESSONS[region].title), h('p.effect', {}, lessons.text(region)), h('p.small.soft', {}, note)));
}

/**
 * Somebody in a list. The button does what is possible from here: talk, show the way, fly there or read again.
 * @param {{from?:{menu:string}, teaches?:boolean}} o the menu to come back to after reading, and whether to say what you can learn
 */
export function personRow(app, who, { from, teaches = true } = {}) {
  const { id, name, place, region, tile, done } = who;
  const { lessons } = app.game;
  const lesson = teaches && !done && region && !lessons.known.has(region) && lessons.text(region);
  const [label, tone, hint, go] = done ? ['Read again', '', `Read again what ${name} told you`, () => app.panels.open('talk', { id, from })]
    : app.canTalk(who) ? ['Talk', 'go', `Talk with ${name}`, () => app.talk(who)]
    : app.trip.isClose(tile) ? ['Show me', 'go', `Show me the way to ${name}`, () => app.guideTo(tile)]
    : ['Fly there', 'go', `Fly to ${name}`, () => app.goTo(tile)];
  return h(`div.item.person${done ? '.done' : ''}`, { id: `who-${id}` }, picture('person', who.look),
    h('div', {}, h('b', {}, name), h('p.small.soft', {}, place), lesson && h('p.small', {}, `Teaches you: ${lesson[0].toLowerCase()}${lesson.slice(1)}`)),
    button(label, { tone, 'aria-label': hint, onclick: go }));
}

/** What a talk changed, in one line. */
function outcome({ name }, { partner, tiles }) {
  if (partner) return `${name} is a Partner now`;
  return tiles ? `${plural(tiles, 'farm')} can be freed at once` : null;
}

/** The talk. It always shows everything that was said, so you can stop halfway, go on later, and read it again. */
export function talk(app, { id, from }) {
  const { talks, lessons } = app.game;
  const who = talks.who(id);
  const { name, place, region, open, answers, change, fact, source, tile } = who;
  const body = h('div.talk');

  function choose(i) {
    const result = talks.say(who, i);
    if (!result) return;
    draw(who.done && result);
    const question = [...body.querySelectorAll('.you')].at(-1);
    question.nextSibling.focus({ preventScroll: true }); // the button you pressed is gone
    question.scrollIntoView({ block: 'start' });
  }

  /** @param {object} [result] what the talk changed just now */
  function draw(result) {
    body.replaceChildren(
      h('div.meet', {}, picture('person', who.look), h('p.says', {}, open)),
      ...who.said.flatMap((i) => [h('p.you', {}, answers[i].say), h('p.says', { tabindex: '-1' }, answers[i].reply)]),
      ...(who.done ? ending(result) : [h('div.answers.column', {}, answers.map(({ say }, i) => !who.said.includes(i) && h('button.btn', { type: 'button', onclick: () => choose(i) }, say)))]).filter(Boolean));
  }

  function ending(result) {
    const next = !from && talks.next(who.worry ? undefined : who);
    const lesson = result ? result.lesson : lessons.known.has(region) && region;
    return [
      result && h('div.row.result', {}, amount('PITY', result.pity, { sign: true }), h('b', {}, outcome(who, result))),
      lesson && lessonRow(app.game, lesson, result ? `${name} taught you this. Now it works everywhere.` : 'Works everywhere'),
      change && h('p', {}, change),
      fact && h('div.box', {}, h('b', {}, 'In real life'), h('p', {}, fact), sourceLine(source)),
      from ? !app.canTalk(who) && who.region && h('div.row', {}, button(`Fly to ${name}`, { icon: 'plane', onclick: () => app.goTo(tile) }))
        : h('section', {}, h('h3', {}, 'Where to now?'), next && personRow(app, next),
          h('div.row', {}, button('People and places', { icon: 'travel', onclick: () => app.panels.open('travel') }), app.last >= 0 && button('Fly back', { icon: 'back', onclick: () => app.goTo(app.last) }))),
    ];
  }

  draw();
  return { title: name, place, brief: true, body, back: from && (() => app.panels.open(from.menu, { ...from, at: id })) };
}
