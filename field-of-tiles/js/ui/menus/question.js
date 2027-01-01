/** The question of the day. Every answer earns the same. */
import { h, button } from '../kit/dom.js';
import { amount, sourceLine } from '../kit/parts.js';
import { QUESTIONS } from '../../config/daily.js';

export function question({ game: { days, econ }, panels }) {
  const { id } = days.question;
  const q = QUESTIONS.find((o) => o.id === id);
  const body = h('div.stack'), foot = h('div');

  function draw() {
    const { choice } = days.question, open = choice === null, right = choice === q.answer;
    const tone = (i) => (open ? '' : i === q.answer ? '.right' : i === choice ? '.wrong' : '');
    const pick = (i) => {
      days.answer(i);
      draw();
      foot.firstChild.focus({ preventScroll: true });
    };
    body.replaceChildren(
      h('p', {}, q.ask),
      h('div.answers', {}, q.options.map((text, i) => h(
        `button.btn${tone(i)}`,
        { disabled: !open, onclick: () => pick(i) },
        text,
      ))),
    );
    if (open) return;
    body.append(h(
      `div.box.${right ? 'right' : 'almost'}`,
      {},
      h('div.row', {}, h('b', {}, right ? 'Yes!' : 'Almost!'), amount('PITY', econ.daily.questionPity, { sign: true })),
      h('p', {}, q.text),
      sourceLine(q.source),
    ));
    foot.replaceChildren(button('Continue', { tone: 'go', onclick: () => panels.open('today') }));
  }
  draw();
  return { title: 'What do you think?', brief: true, body, foot };
}
