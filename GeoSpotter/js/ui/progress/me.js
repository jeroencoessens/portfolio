// Profile → Me: your level and what comes with the next one, your last photos on one strip of film, and three numbers, each a way to the
// page that's about it. In the corner the sound, on or off.

import { CONFIG } from '../../config.js';
import { frameNumbers, lastPhotos } from '../../core/collection/field-guide.js';
import { levelGift, xpForLevel } from '../../core/progress/progress.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { WORDS } from '../../data/screens/words.js';
import { sideFilm } from '../film/film.js';
import { day, esc, say } from '../base/format.js';
import { bar, gifts, soundButton } from '../base/pieces.js';

const W = WORDS.me;

/** Your last photos, to look back on. How they were taken is on their own pages. */
function photoStrip(collection, byId) {
  const numbers = frameNumbers(collection);
  const photos = lastPhotos(collection, CONFIG.FILM.LAST_PHOTOS).filter(({ id }) => byId.has(id));
  const one = ({ id, look, photo }) => {
    const e = byId.get(id);
    return `<li><button type="button" data-species="${esc(id)}" data-look="${look}" aria-label="${esc(`${e.name}, ${day(photo.at)}`)}" style="--own:${e.tint}">${sideFilm(e, photo, numbers[id], { look, size: 72, short: true })}</button></li>`;
  };
  return photos.length ? `<div class="photo-strip swipe"><ul class="side-film">${photos.map(one).join('')}</ul></div>` : '';
}

export function mePage({ progress, collection, byId, sound }) {
  const L = progress.level;
  const from = xpForLevel(L);
  const need = xpForLevel(L + 1) - from;
  const got = progress.total - from;
  const { photos, atEase } = collection.totals;
  const number = (value, words, go) => `<button type="button" class="toy tile hue-${HUE_OF.page[go.split('/')[1]]}" data-go="${go}"><b class="big">${value}</b>${Array.isArray(words) ? words[value === 1 ? 0 : 1] : words}</button>`;
  const toGo = say(W.toGo, (need - got).toLocaleString(), L + 1);
  return `
    <div class="card">
      <div class="lead">${W.level}<b class="huge">${L}</b>${soundButton('data-act="sound"', sound.on)}</div>
      ${bar(got / need, toGo)}
      <div class="lead-line">${toGo}${gifts(levelGift(L + 1, CONFIG.LEVEL_GIFTS))}</div>
    </div>
    ${photoStrip(collection, byId)}
    <div class="columns">${number(photos, W.photos, 'bag/collection')}${number(atEase, W.atEase, 'bag/collection')}${number(progress.stats.released || 0, W.free, 'bag/care')}</div>`;
}
