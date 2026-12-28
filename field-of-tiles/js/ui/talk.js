/** Talking with farmers: the talk itself, a farmer in a list, and what their region teaches. */
import { h, button, amount, plural } from './dom.js';
import { icon } from './icons.js';
import { sourceLine } from './source.js';
import { portrait, closeStudio } from '../view/portraits.js';
import { LESSONS } from '../config/content.js';

const face = (who) => h('img', { src: portrait('person', who.look), alt: '' });

/** What a region teaches, and in a soft line how that stands. */
export function lessonRow({ lessons }, region, note) {
  const known = lessons.known.has(region);
  return h(`div.item.lesson${known ? '.known' : ''}`, {}, h('span.spot', {}, icon(known ? 'check' : 'globe')),
    h('div', {}, h('b', {}, LESSONS[region].title), h('p.effect', {}, lessons.text(region)), h('p.small.soft', {}, note)));
}

/** Someone with a story, in a list. `from` is the menu to come back to. */
export function farmerRow(app, who, from) {
  const { id, name, place, region, tile, done } = who;
  const { lessons } = app.game;
  const teaches = from !== 'travel' && !lessons.known.has(region) && lessons.text(region); // that menu shows it above
  return h('div.item', {}, face(who), h('div', {}, h('b', {}, name), h('p.small.soft', {}, place), teaches && h('p.small', {}, `Teaches you: ${teaches[0].toLowerCase()}${teaches.slice(1)}`)),
    button(done ? 'Again' : 'Visit', { tone: done ? '' : 'go', 'aria-label': done ? `Read again what ${name} told you` : `Visit ${name}`, onclick: () => (done ? app.panels.open('talk', { id, from }) : app.visit(tile)) }));
}

/** What a talk changed, in one line. */
function outcome({ name }, { partner, tiles }) {
  if (partner) return `${name} is a Partner now`;
  return tiles ? `${plural(tiles, 'farm')} can be freed at once` : null;
}

/** The talk, or what somebody told you when you read it again. */
export function talk(app, { id, from }) {
  const { talks, lessons } = app.game;
  const who = talks.who(id);
  const { name, place, region, open, answers, change, fact, source, tile } = who;
  const body = h('div.talk');
  const meet = (text) => h('div.meet', {}, face(who), h('p.says', { tabindex: '-1' }, text));

  function choose(i) {
    const result = talks.say(who, i);
    if (!result) return;
    body.replaceChildren(...(who.done ? after(result) : during()).filter(Boolean));
    [...body.querySelectorAll('.says')].at(-1).focus({ preventScroll: true }); // the button you pressed is gone
    if (who.done) body.closest('.scroll').scrollTop = 0;
    else body.lastChild.scrollIntoView({ block: 'nearest' });
  }

  function during() {
    const last = answers[who.said.at(-1)];
    return [
      meet(open),
      last && h('p.you', {}, last.say),
      last && h('p.says', { tabindex: '-1' }, last.reply),
      h('div.answers.column', {}, answers.map(({ say }, i) => !who.said.includes(i) && h('button.btn', { type: 'button', onclick: () => choose(i) }, say))),
    ];
  }

  function after(result) {
    const next = who.worry || from ? null : talks.next(who);
    const lesson = result ? result.lesson : lessons.known.has(region) && region;
    return [
      meet(answers.find((a) => a.helps).reply),
      result && h('div.row', {}, amount('PITY', result.pity, { sign: true }), h('b', {}, outcome(who, result))),
      lesson && lessonRow(app.game, lesson, result ? `${name} taught you this. Now it works everywhere.` : 'Works everywhere'),
      change && h('p', {}, change),
      fact && h('div.box', {}, h('b', {}, 'In real life'), h('p', {}, fact), sourceLine(source)),
      next && h('section', {}, h('h3', {}, 'Who else wants to talk?'), farmerRow(app, next)),
      from && h('div.row.between', {}, button('Back', { icon: 'back', onclick: () => app.panels.open(from, region) }), button('Go there', { onclick: () => app.visit(tile) })),
    ];
  }

  body.append(...(who.done ? after() : during()).filter(Boolean));
  return { title: name, about: place, brief: true, body, closed: closeStudio };
}
