// Profile → Me: your level and what comes with the next one, your last photos on one strip of film, and three numbers, each a way to the
// page that's about it.

import { frameNumbers, lastPhotos } from '../../core/field-guide.js';
import { levelGift, xpForLevel } from '../../core/progress.js';
import { svgIcon } from '../../data/icons.js';
import { HUE_OF } from '../../data/theme.js';
import { WORDS } from '../../data/words.js';
import { edgePrint } from '../film.js';
import { day, esc, say } from '../format.js';
import { drawPage } from '../page.js';
import { bar, gifts } from '../pieces.js';

const W = WORDS.me;

/** Your last photos, to look back on. How they were taken is on their own pages. */
function photoStrip({ cfg, collection, byId }) {
  const numbers = frameNumbers(collection);
  const photos = lastPhotos(collection, cfg.FILM.LAST_PHOTOS).filter(({ id }) => byId.has(id));
  const one = ({ id, look, photo }) => {
    const e = byId.get(id);
    return `<li><button type="button" data-species="${esc(id)}" data-look="${look}" aria-label="${esc(`${e.name}, ${day(photo.at)}`)}" style="--own:${e.tint}">
      <span class="film-edge">${edgePrint(e, photo, numbers[id], cfg).top}</span>
      <span class="side-photo" data-picture="${esc(id)}/${look}" data-size="print">${svgIcon(`art:${e.art}`, { size: 72, stroke: 1.8 })}</span>
      <span class="film-edge"></span>
    </button></li>`;
  };
  return photos.length ? `<div class="photo-strip"><ul class="side-film">${photos.map(one).join('')}</ul></div>` : '';
}

/**
 * @param {{cfg, progress, collection, byId:Map<string, object>, picture:Function}} d
 * @param {{go:(menu:string, tab:string)=>void, open:(id:string, look:string)=>void}} on
 */
export function renderMe(el, d, on) {
  const { cfg, progress, collection } = d;
  const L = progress.level;
  const from = xpForLevel(L);
  const need = xpForLevel(L + 1) - from;
  const got = progress.total - from;
  const { photos, atEase } = collection.totals;
  const number = (value, words, go) => `<button type="button" class="toy tile hue-${HUE_OF.page[go.split('/')[1]]}" data-go="${go}"><b class="big">${value}</b>${Array.isArray(words) ? words[value === 1 ? 0 : 1] : words}</button>`;
  const toGo = say(W.toGo, (need - got).toLocaleString(), L + 1);
  const along = el.querySelector('.photo-strip')?.scrollLeft; // where you were on the strip
  const page = drawPage(el, `
    <div class="card">
      <p class="lead">${W.level}<b class="huge">${L}</b></p>
      ${bar(got / need, toGo)}
      <div class="lead-line">${toGo}${gifts(cfg, levelGift(L + 1, cfg.LEVEL_GIFTS))}</div>
    </div>
    ${photoStrip(d)}
    <div class="columns">${number(photos, W.photos, 'bag/collection')}${number(atEase, W.atEase, 'bag/collection')}${number(progress.stats.released || 0, W.free, 'bag/care')}</div>`, d.picture);
  if (!page) return;
  if (along) page.querySelector('.photo-strip')?.scrollTo({ left: along });
  page.addEventListener('click', (e) => {
    const { go, species, look } = e.target.closest('button')?.dataset || {};
    if (go) on.go(...go.split('/'));
    if (species) on.open(species, look);
  });
}
