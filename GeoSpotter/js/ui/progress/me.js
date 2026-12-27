// Profile → Me: your level, your finest finds, and six numbers, each a way to the page that's about it.

import { CONFIG } from '../../config.js';
import { finestFinds } from '../../core/collection/field-guide.js';
import { wordOf } from '../../core/collection/search.js';
import { levelGift, xpForLevel } from '../../core/progress/progress.js';
import { FILTERS } from '../../data/collection/search.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { coverFrame, filmFrame } from '../film/film.js';
import { esc, say } from '../base/format.js';
import { bar, gifts, soundButton } from '../base/pieces.js';

const W = WORDS.me;

function finest(collection, byId) {
  const finds = finestFinds(collection, [...byId.values()], CONFIG.ROLLS, CONFIG.FILM.FINEST);
  const one = ({ entry: e, look }) =>
    filmFrame({ data: `data-species="${esc(e.id)}" data-look="${look}"`, icon: `art:${e.art}`, rarity: e.rarity, ...coverFrame(collection, e, look), name: e.name, tint: e.tint });
  return finds.length ? `<div class="finest swipe"><ul class="film">${finds.map(one).join('')}</ul></div>` : '';
}

export function mePage({ progress, collection, pairs, passport, byId, sound }) {
  const L = progress.level;
  const from = xpForLevel(L);
  const need = xpForLevel(L + 1) - from;
  const got = progress.total - from;
  const { species, atEase } = collection.totals;
  const { bestCircle = 0, released = 0 } = progress.stats;
  const number = (value, words, go) => `<button type="button" class="toy tile hue-${HUE_OF.page[go.split('/')[1]]}" data-go="${go}"><b class="big">${value}</b>${words}</button>`;
  const toGo = say(W.toGo, (need - got).toLocaleString(), L + 1);
  return `
    <div class="card">
      <div class="lead">${W.level}<b class="huge">${L}</b>${soundButton('data-act="sound"', sound.on)}</div>
      ${bar(got / need, toGo)}
      <div class="lead-line">${toGo}${gifts(levelGift(L + 1, CONFIG.LEVEL_GIFTS))}</div>
    </div>
    ${finest(collection, byId)}
    <div class="columns">${number(species, W.species, 'bag/collection/mine')}${number(Object.keys(pairs.made).length, W.pairs, 'bag/collection/pairs')}</div>
    <div class="columns">${number(atEase, W.atEase, `bag/collection/mine/${wordOf(FILTERS, 'shot', 'ease')}`)}${number(bestCircle ? `${bestCircle}%` : '–', W.circle, 'bag/collection/mine')}</div>
    <div class="columns">${number(released, W.free, 'bag/care')}${number(passport.placeCount, W.places, 'bag/stamps')}</div>`;
}
