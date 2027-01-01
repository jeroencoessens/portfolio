/** A small pop-up: the rest of a hint, or the answer to a question. */
import { h, button } from '../kit/dom.js';
import { rich, sourceLine } from '../kit/parts.js';
import { fill } from '../../config/economy.js';

/** @param {{title:string, text:string, source?:string, fact?:string}} o `fact` is the id of a question */
export const info = ({ panels }, { title, text, source, fact }) => ({
  title,
  brief: true,
  body: [
    h('p', {}, rich(fill(text))),
    source && sourceLine(source),
    h('div.row', {}, fact
      ? button('More questions', { onclick: () => panels.open('data', { fact }) })
      : button('All hints', { onclick: () => panels.open('help', { part: 'hints' }) })),
  ],
});
