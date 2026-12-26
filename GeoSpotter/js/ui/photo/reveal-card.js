// The page after a photo, like the species' own: the frame of film you just took, still on its strip, with the camera's settings printed on its
// edge as on a real one, who it is, and what it pays. Folded up: the first time something about the animal; after that how you took it.

import { CONFIG } from '../../config.js';
import { cameraOf, exposureText } from '../../core/photo/exposure.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { APPROACHES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { canister, shotWords, sideFilm, sticker } from '../film/film.js';
import { esc } from '../base/format.js';
import { reduceMotion } from '../base/motion.js';
import { foldOf, gains, tag } from '../base/pieces.js';

const { SNAP } = CONFIG;
const W = WORDS.after;
const MOVE = { duration: 520, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' };

export class RevealCard {
  /** @param {HTMLElement} el  @param {() => void} onDone */
  constructor(el, onDone) {
    this.el = el;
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
   * @param {object} o.shot  the photo as the collection keeps it: {tier, bonuses, film, daylight, weather, view} (core/collection/collection.js)
   * @param {{first:boolean, newLook:boolean, kept:boolean}} o.news  what's new about it (Collection.observe)
   * @param {number} o.number  of its frame
   * @param {{shiny:boolean, name:string}} o.look  its name '' for the usual one
   * @param {{icon:string, count:number|string}[]} o.rewards
   * @param {HTMLElement} strip  the strip it's on now, over the scene: that becomes the one on the page, and moves to its place there
   * @returns {Promise}  it lies there
   */
  async show({ entry, shot, news, number, look, rewards }, strip) {
    const isNew = news.first || news.newLook;
    const which = isNew && (look.shiny ? W.shiny : look.name || (news.first ? '' : W.newLook));
    const camera = cameraOf(entry, shot, CONFIG);
    this.el.style.setProperty('--own', entry.tint);
    this.el.className = `reveal hue-${HUE_OF.role[entry.role]}`;
    this.el.innerHTML = `
      <div class="reveal-film"><figure class="side-film">${sideFilm(entry, shot, number)}${canister(shot.film)}${isNew ? sticker(W.isNew) : ''}</figure></div>
      <div class="reveal-text">
        <div class="reveal-tags">${which ? tag(esc(which), 'gold') : ''}${shot.bonuses.includes('ease') ? tag(SNAP.BONUSES.ease.label, 'leaf', SNAP.BONUSES.ease.icon) : ''}</div>
        <h2 class="big">${esc(entry.name)}</h2>
        ${gains(rewards)}
        ${news.kept ? '' : `<p class="quiet">${W.best}</p>`}
        ${foldOf('', news.first ? WORDS.species.about : W.how, news.first ? `<p>${esc(entry.fact)}</p>` : `<p>${shotWords(shot)}</p>${camera ? `<p>${exposureText(camera)}</p>` : ''}<p>${APPROACHES[entry.approach].why}</p>`)}
      </div>
      <div class="reveal-foot"><button class="toy btn go wide" id="reveal-done" type="button">${W.keep}</button></div>`;
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.el.querySelector('#reveal-done').focus({ preventScroll: true });
    const film = this.el.querySelector('.side-film');
    const [from, to] = [strip, film].map((el) => el.querySelector('.side-photo'));
    const { left, top, width, height } = from.getBoundingClientRect();
    const there = to.getBoundingClientRect();
    const x = left + width / 2 - there.left - there.width / 2;
    const y = top + height / 2 - there.top - there.height / 2;
    to.replaceChildren(...from.childNodes); // the picture itself: a copy would have to load
    strip.hidden = true;
    if (reduceMotion()) return;
    this.el.classList.add('moving');
    await film.animate({ translate: [`${x}px ${y}px`, '0 0'], rotate: ['0deg', getComputedStyle(film).rotate], scale: [width / to.offsetWidth, 1] }, MOVE).finished;
    this.el.classList.remove('moving');
  }
}
