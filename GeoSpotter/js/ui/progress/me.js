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
import { amount, bar, gifts, leadsTo, pebble, soundButton } from '../base/pieces.js';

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
  const { ease, hand } = CONFIG.SNAP.BONUSES;
  const number = (icon, value, what, go) =>
    `<button type="button" class="toy tile tall hue-${HUE_OF.page[go.split('/')[1]]}" data-go="${go}" title="${what}" aria-label="${what}: ${value}">${pebble(icon, { size: 20, cls: 'low' })}<b class="big">${value}</b></button>`;
  const toGo = (need - got).toLocaleString();
  const words = say(W.toGo, toGo, L + 1);
  return `
    <div class="card">
      <div class="lead">${W.level}<b class="huge">${L}</b></div>
      <span class="corner">${soundButton('data-act="sound"', sound.on)}</span>
      ${bar(got / need, words)}
      ${leadsTo(amount('ui:star', toGo), gifts(levelGift(L + 1, CONFIG.LEVEL_GIFTS)), words)}
    </div>
    ${finest(collection, byId)}
    <div class="columns">
      ${number('ui:photos', species, W.species, 'bag/collection/mine')}
      ${number('ui:pair', Object.keys(pairs.made).length, W.pairs, 'bag/collection/pairs')}
      ${number('ui:stamp', passport.placeCount, W.places, 'bag/stamps')}
    </div>
    <div class="columns">
      ${number(ease.icon, atEase, W.atEase, `bag/collection/mine/${wordOf(FILTERS, 'shot', 'ease')}`)}
      ${number(hand.icon, bestCircle ? `${bestCircle}%` : '–', W.circle, 'bag/collection/mine')}
      ${number('ui:free', released, W.free, 'bag/care')}
    </div>`;
}
