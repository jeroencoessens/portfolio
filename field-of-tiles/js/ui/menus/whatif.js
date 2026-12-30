/** Guess how much farmland we would need in another world. The globe shows it: a part of the Planet menu. */
import { h, button, setText, show } from '../dom.js';
import { icon } from '../icons.js';
import { amount, fold, marks, meter, section, setMarks, sourceLine, toggle, why } from '../parts.js';
import { landBar } from './landbar.js';
import { LAND } from '../../config/facts.js';
import { WHAT_IFS } from '../../config/whatif.js';

const NOW = 100; // percent of today's farmland
const within = (n) => Math.min(1, Math.max(0, n));

/** Which part of the red land, and of all other land that people can use, would be farmed. */
function onGlobe(percent) {
  const today = LAND.livestock + LAND.crops, needed = (percent / 100) * today;
  return [within((needed - LAND.crops) / LAND.livestock), within((needed - today) / (LAND.forest + LAND.shrub))];
}

/** How we use the land today. */
function today({ globe }) {
  const share = (name, part) => h('div.share', {}, h('span', {}, name), h('b', {}, `${part}%`), meter(part / 100));
  return fold('How we use the land today', [
    landBar(),
    toggle('Show all livestock land as one block', globe.comparing, (on) => globe.compare(on)),
    section('Farmed animals take', '', share('Of all farmland', 80)),
    section('And give back', '', share('Of our protein', 38), share('Of our calories', 17)),
    sourceLine('land'),
  ]);
}

/** @param {HTMLElement} foot for the button at the bottom */
export function whatIf(app, foot) {
  const { game: { days, econ }, globe, view } = app;
  const done = marks(), box = h('div.box.guess'), land = today(app);
  const fresh = WHAT_IFS.findIndex(({ id }) => !days.guessed.has(id));
  globe.look();

  function ask(i) {
    const { id, ask: question, answer, most = 100, source, text, but } = WHAT_IFS[i];
    const value = h('strong'), track = h('div.track');
    const range = h('input', {
      type: 'range', min: 0, max: most, step: 1, value: NOW, 'aria-label': 'How much of today’s farmland we would need',
      oninput: () => tell(Number(range.value)),
    });
    track.append(range);
    function tell(percent) {
      setText(value, `${percent}%`);
      range.setAttribute('aria-valuetext', `${percent}% of today’s farmland`);
      view.farmland = onGlobe(percent);
    }
    function check() {
      const isNew = days.guess(id), [open, more] = why(but, 'How sure is this?');
      range.disabled = true;
      track.append(h('span.mark', { style: { left: `${(100 * answer) / most}%` } }, icon('check')));
      tell(answer);
      setMarks(done, WHAT_IFS.length, days.guessed.size);
      box.classList.add('told');
      if (isNew) value.parentElement.append(amount('PITY', econ.daily.questionPity, { sign: true }));
      box.append(h('p', {}, text), h('div.row.between', {}, sourceLine(source), open), more);
      show(land, false);
      foot.replaceChildren(button('Next', { tone: 'go', icon: 'next', onclick: () => ask((i + 1) % WHAT_IFS.length) }));
      foot.firstChild.focus({ preventScroll: true });
    }
    box.classList.remove('told');
    show(land, true);
    box.replaceChildren(
      h('h3', {}, question),
      track,
      h('p.hero', { role: 'status' }, value, h('span', {}, 'of today’s farmland')),
    );
    foot.replaceChildren(button('Check', { tone: 'go', icon: 'check', onclick: check }));
    tell(NOW);
  }
  setMarks(done, WHAT_IFS.length, days.guessed.size);
  ask(Math.max(0, fresh));
  return [done, box, land];
}
