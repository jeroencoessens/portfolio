/** The laws of a region: a part of its page. */
import { h, show } from '../dom.js';
import { icon } from '../icons.js';
import { choice, rich, soft, sourceLine } from '../parts.js';
import { picture } from '../pictures.js';
import { fill } from '../../config/economy.js';
import { LAWS } from '../../config/laws.js';

/** Where a law like this exists already, close by if possible. */
function example({ real }, region) {
  const { text, source } = real.find((r) => r.region === region) ?? real[0];
  return [h('p.small', {}, text), sourceLine(source)];
}

/**
 * @param {string} region
 * @param {string|null} first the one that is chosen to begin with
 * @param {(id:string) => void} pick you chose another one
 */
export function laws({ game: { laws } }, region, first, pick) {
  const box = h('div.box.chosen', { hidden: true });
  const tally = h('span.tally');
  const image = ({ id, name, image: [kind, what] }) => ({
    id, name: [picture(kind, what, name), laws.in(region).includes(id) && h('span.passed', {}, icon('check'))],
  });
  const grid = h('div');

  /** @param {string|null} id the chosen one */
  function draw(id) {
    const law = LAWS.find((l) => l.id === id), passed = laws.in(region);
    tally.textContent = `${passed.length} / ${LAWS.length}`;
    grid.replaceChildren(choice('Laws', LAWS.map(image), id, (chosen) => {
      tell(chosen);
      pick(chosen);
    }, 'pictures.offers'));
    show(box, Boolean(law));
    if (law) tell(id);
  }
  function tell(id) {
    const law = LAWS.find((l) => l.id === id);
    box.classList.toggle('fact', laws.in(region).includes(id));
    show(box, true);
    box.replaceChildren(h('b', {}, law.name), h('p', {}, rich(fill(law.text))), ...example(law, region));
  }
  draw(first);
  return { tally, body: [grid, box, !laws.regions.includes(region) && soft('It takes a Partner here.')], draw };
}
