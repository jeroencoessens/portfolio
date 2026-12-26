// What's said while you open a lost roll of film (roll-view.js), where it takes more than a word from data/screens/words.js.

import { CONFIG } from '../../config.js';
import { WORDS } from '../../data/screens/words.js';
import { esc, say, sayMany } from '../base/format.js';

const { ROLLS, RARITY } = CONFIG;
const W = WORDS.rolls;

/** A whole roll in a few words: "2 new species, 1 new look, 2 you had". A number stays on one line with what it counts. */
export function summary(frames) {
  const n = (news) => frames.filter((f) => f.news === news).length;
  if (n('species') === frames.length) return W.allNew;
  return Object.entries(W.sum).filter(([news]) => n(news)).map(([news, words]) => sayMany(words, n(news)).replaceAll(' ', '\u00a0')).join(', ');
}

/**
 * What can be on a roll.
 * @param {{name:string}} place
 * @param {number[]} odds  share of each finish (core/film/rolls.js rollOdds)
 */
export function oddsHtml(place, odds) {
  const share = (v) => `${v && v < 0.095 ? (v * 100).toFixed(1) : Math.round(v * 100)} %`;
  const by = Object.fromEntries(Object.entries(ROLLS.FINISH_OF).map(([rarity, finish]) => [finish, say(W.oddsOf, RARITY[rarity])]));
  const rows = ROLLS.FINISHES.map((f, i) => `<li class="row"><span class="row-words"><b>${esc(f.name)}</b><br><span class="small quiet">${esc(by[i] || W.oddsShiny)}</span></span><b class="title">${share(odds[i])}</b></li>`);
  return `<div>
    <h2 class="big" tabindex="-1" autofocus>${esc(place.name)}</h2>
    <p>${say(W.oddsText, ROLLS.FRAMES)}</p>
    <ul>${rows.join('')}</ul>
    <p>${say(W.oddsMore, Math.round(1 / ROLLS.STEP_UP), Math.round(1 / ROLLS.SHINY_CHANCE), ROLLS.FAR_AWAY)}</p>
    <p>${W.oddsFind}</p>
    <form method="dialog"><button type="submit" class="toy btn wide">${W.ok}</button></form>
  </div>`;
}
