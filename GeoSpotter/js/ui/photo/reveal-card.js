// The page after a photo, like the species' own: the frame of film you just took, with the camera's settings printed on its edge as on a
// real one, who it is, and what it pays. Folded up: the first time something about the animal; after that how you took it.

import { cameraOf, exposureText } from '../../core/exposure.js';
import { svgIcon } from '../../data/icons.js';
import { HUE_OF } from '../../data/theme.js';
import { APPROACHES } from '../../data/types.js';
import { WORDS } from '../../data/words.js';
import { edgePrint } from '../film.js';
import { esc, say } from '../format.js';
import { foldOf, gains, tag } from '../pieces.js';

const W = WORDS.after;

export class RevealCard {
  /** @param {HTMLElement} el  @param {object} cfg  CONFIG  @param {() => void} onDone */
  constructor(el, cfg, onDone) {
    this.el = el;
    this.cfg = cfg;
    el.addEventListener('click', (e) => e.target.closest('#reveal-done') && onDone());
  }

  hide() {
    this.el.hidden = true;
  }

  /** The photo as it lies here, for whoever lets it fly from there: {src, rect}, or null. */
  get print() {
    const img = this.el.hidden ? null : this.el.querySelector('img');
    return img && { src: img.src, rect: img.getBoundingClientRect() };
  }

  /**
   * @param {object} o
   * @param {object} o.entry
   * @param {object} o.shot  the photo as the collection keeps it: {tier, bonuses, film, daylight, weather, view} (core/collection.js)
   * @param {{print:string}|null} o.photo  the picture
   * @param {{first:boolean, newLook:boolean, kept:boolean}} o.news  what's new about it (Collection.observe)
   * @param {number} o.number  of its frame
   * @param {{shiny:boolean, name:string}} o.look  its name '' for the usual one
   * @param {{icon:string, count:number|string}[]} o.rewards
   */
  show({ entry, shot, photo, news, number, look, rewards }) {
    const { cfg } = this;
    const { SNAP } = cfg;
    const edge = edgePrint(entry, shot, number, cfg);
    const isNew = look.shiny && news.newLook ? W.shiny : news.first ? W.isNew : news.newLook ? look.name || W.newLook : '';
    const camera = cameraOf(entry, shot, cfg);
    const how = [SNAP.TIERS[shot.tier].label, ...shot.bonuses.map((b) => SNAP.BONUSES[b].label)].join(', ');
    this.el.style.setProperty('--own', entry.tint);
    this.el.className = `reveal hue-${HUE_OF.role[entry.role]}`;
    this.el.innerHTML = `
      <div class="reveal-film"><figure class="side-film">
        <span class="film-edge" aria-hidden="true">${edge.top}</span>
        <span class="side-photo">${photo ? `<img src="${photo.print}" alt="${esc(say(W.yours, entry.name))}" />` : svgIcon(`art:${entry.art}`, { size: 110, stroke: 1.4 })}</span>
        <figcaption class="film-edge">${edge.bottom}</figcaption>
      </figure></div>
      <div class="reveal-text">
        <div class="reveal-tags">${isNew && tag(esc(isNew), 'sun')}${shot.bonuses.includes('ease') ? tag(SNAP.BONUSES.ease.label, 'leaf', SNAP.BONUSES.ease.icon) : ''}</div>
        <h2 class="big">${esc(entry.name)}</h2>
        ${gains(rewards)}
        ${news.kept ? '' : `<p class="quiet">${W.best}</p>`}
        ${foldOf('', news.first ? WORDS.species.about : W.how, news.first ? `<p>${esc(entry.fact)}</p>` : `<p>${esc(how)}</p>${camera ? `<p>${exposureText(camera)}</p>` : ''}<p>${APPROACHES[entry.approach].why}</p>`)}
      </div>
      <div class="reveal-foot"><button class="toy btn go wide" id="reveal-done" type="button">${W.keep}</button></div>`;
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.el.querySelector('#reveal-done').focus({ preventScroll: true });
  }
}
