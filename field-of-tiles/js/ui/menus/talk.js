/** A talk. It always shows everything that was said, so you can stop halfway, go on later and read it again. */
import { h, button } from '../kit/dom.js';
import { plural } from '../kit/format.js';
import { amount, card, cards, fold, section, sign, sourceLine } from '../kit/parts.js';
import { picture } from '../kit/pictures.js';
import { going, lessonRow, personCard, wish } from './cards.js';

/** What a talk changed, in one line. */
function outcome({ name }, { partner, tiles }) {
  if (partner) return `${name} is a Partner now`;
  return tiles ? `${plural(tiles, 'farm')} can be freed at once` : null;
}

/** @param {{id:string, from?:{menu:string}}} o with a menu to go back to you only came to read */
export function talk(app, { id, from }) {
  const { game: { lessons, levels, requests, talks }, panels, trip } = app;
  const who = talks.who(id), asked = requests.asks(id);
  const { name, place, region, open, answers, change, fact, source, look, tile } = who;
  const body = h('div.talk'), foot = h('div');
  const travels = levels.has('travel'); // what a region teaches and where to go next is for later

  function say(i) {
    const result = talks.say(who, i);
    if (!result) return;
    draw(who.done ? result : null);
    const question = [...body.querySelectorAll('.you')].at(-1);
    question.nextSibling.focus({ preventScroll: true }); // the button you pressed is gone
    question.scrollIntoView({ block: 'start' });
  }

  /** @param {object|null} result what the talk changed just now */
  function draw(result = null) {
    const said = who.said.map((i) => [
      h('p.you', {}, answers[i].say),
      h('p.says', { tabindex: '-1' }, answers[i].reply),
    ]);
    const meet = (text) => h('div.meet', {}, picture('person', look), h('p.says', {}, text));
    const before = [said, who.done ? ending(result) : questions()].flat(2).filter(Boolean);
    const old = () => fold('You talked before', [h('p.says', {}, open), ...before]);
    body.replaceChildren(...(asked && !result
      ? [meet(requests.about(id).ask), wish(app.game, asked), old()]
      : [meet(open), ...before]));
    if (who.done && !from && !travels) {
      foot.replaceChildren(button('Continue', { tone: 'go', onclick: () => panels.close() }));
    }
  }

  const questions = () => h('div.answers.column', {}, answers.map(({ say: text }, i) =>
    !who.said.includes(i) && h('button.btn', { onclick: () => say(i) }, text)));

  function ending(result) {
    const lesson = result ? result.lesson : lessons.known.has(region) && region;
    return [
      result && h('div.row.result', {}, amount('PITY', result.pity, { sign: true }), h('b', {}, outcome(who, result))),
      travels && lesson && lessonRow(app.game, lesson, result && 'Now it works everywhere'),
      change && h('p', {}, change),
      fact && h('div.box', {}, h('b', {}, 'In real life'), h('p', {}, fact), sourceLine(source)),
      from ? back() : travels && next(),
    ];
  }

  function back() {
    if (!region || app.canTalk(who)) return null;
    const { onclick, sign: icon, title } = going(app, tile, name);
    return h('div.row', {}, button(title, { icon, onclick }));
  }

  function next() {
    const other = talks.next();
    return section('Where to now?', '', cards(
      other && personCard(app, other),
      trip.last >= 0 && card(sign('back'), 'Fly back', null, { sign: 'plane', onclick: () => trip.goTo(trip.last) }),
      card(sign('globe'), 'Travel', null, { sign: 'next', onclick: () => panels.open('travel') }),
    ));
  }

  draw();
  return { title: name, place, brief: true, body, foot };
}
