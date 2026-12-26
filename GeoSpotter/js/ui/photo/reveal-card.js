// The page after a photo, like the species' own: the frame of film you just took, still on its strip, with the camera's settings printed on its
// edge as on a real one; how rare it is, who it is, what it pays, and one thing you're getting further with: of a new species the pair it's half of, or
// how much you've met of what lives around you; after that its shot list. Folded up, for who's curious: something about the animal, and how you took it.

import { CONFIG } from '../../config.js';
import { cameraOf, exposureText } from '../../core/photo/exposure.js';
import { svgIcon } from '../../data/screens/icons.js';
import { HUE_OF } from '../../data/screens/theme.js';
import { APPROACHES } from '../../data/wildlife/types.js';
import { WORDS } from '../../data/screens/words.js';
import { REGIONS } from '../../data/world/regions.js';
import { canister, rarityTag, shotSigns, shotWords, sideFilm, sticker } from '../film/film.js';
import { esc, say } from '../base/format.js';
import { reduceMotion } from '../base/motion.js';
import { foldOf, gains, howFarLine, pebble, tag } from '../base/pieces.js';

const W = WORDS.after;
const MOVE = { duration: 520, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' };

export class RevealCard {
  /** @param {HTMLElement} el  @param {(toPair:boolean) => void} onDone  toPair: to its pair, instead of back to the map */
  constructor(el, onDone) {
    this.el = el;
    el.addEventListener('click', (e) => {
      const button = e.target.closest('#reveal-done, #reveal-pair');
      if (button) onDone(button.id === 'reveal-pair');
    });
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
   * @param {boolean} o.sought  you were looking out for it
   * @param {{title:string, ready:boolean}|null|false} o.pair  a new species that is half of a pair; ready: you have the other half
   * @param {{list:string[], have:string[], fresh:string[]}} o.shots  its shot list (ui/film/film.js shotSigns)
   * @param {{id:string, met:number, total:number}|false} o.region  a new species: so many you've met of what lives here
   * @param {{icon:string, count:number|string}[]} o.rewards
   * @param {HTMLElement} strip  the strip it's on now, over the scene: that becomes the one on the page, and moves to its place there
   * @returns {Promise}  it lies there
   */
  async show({ entry, shot, news, number, look, sought, pair, shots, region, rewards }, strip) {
    const isNew = news.first || news.newLook;
    const which = isNew && (look.shiny ? W.shiny : look.name || (news.first ? '' : W.newLook));
    const camera = cameraOf(entry, shot, CONFIG);
    const toPair = pair && `<button type="button" class="toy tile row" id="reveal-pair">${pebble('ui:pair', { hue: pair.ready ? 'gold' : '' })}<span class="row-words">${esc(pair.title)}<small>${pair.ready ? W.pairReady : W.pair}</small></span>${svgIcon('ui:chevron-right')}</button>`;
    this.el.style.setProperty('--own', entry.tint);
    this.el.className = `reveal hue-${HUE_OF.role[entry.role]}`;
    this.el.innerHTML = `
      <div class="reveal-film"><figure class="side-film">${sideFilm(entry, shot, number)}${canister(shot.film)}${isNew ? sticker(W.isNew) : ''}</figure></div>
      <div class="reveal-text">
        <div class="tags">${rarityTag(entry.rarity)}${which ? tag(esc(which), 'gold') : ''}${sought ? tag(W.sought, 'river', 'ui:binoculars') : ''}</div>
        <h2 class="big">${esc(entry.name)}</h2>
        ${gains(rewards)}
        ${toPair || (region ? howFarLine(esc(REGIONS[region.id].name), region.met, region.total, say(WORDS.collection.met, region.met, region.total)) : shotSigns(shots))}
        ${news.kept ? '' : `<p class="quiet">${W.best}</p>`}
        ${foldOf('', `<span>${WORDS.species.notes}</span>`, `<p>${esc(entry.fact)}</p><p>${shotWords(shot)}.${camera ? ` ${exposureText(camera)}` : ''}</p><p>${APPROACHES[entry.approach].why}</p>`)}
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
