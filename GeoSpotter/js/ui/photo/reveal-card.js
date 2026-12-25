// The card after a photo: the frame of film you just took, with the camera's settings printed on its edge as on a real one, who it
// is, and what it pays. The first time it also tells something about the animal; after that, why the camera chose this. Everything
// else is on the species' page.

import { svgIcon } from '../../data/icons.js';
import { APPROACHES } from '../../data/types.js';
import { edgePrint } from '../film.js';
import { esc } from '../format.js';
import { approachChip, roleChip } from '../types.js';

const PARTS = ['film', 'photo', 'top', 'bottom', 'tags', 'name', 'types', 'line', 'rewards', 'done'];
const RECORDS = ['tiny', 'giant']; // sizes worth a tag

export class RevealCard {
  /** @param {HTMLElement} el  @param {object} cfg  CONFIG  @param {() => void} onDone */
  constructor(el, cfg, onDone) {
    this.el = el;
    this.cfg = cfg;
    el.innerHTML = `
      <figure class="side-film reveal-film" id="reveal-film">
        <span class="film-edge" id="reveal-top" aria-hidden="true"></span>
        <span class="side-photo" id="reveal-photo"></span>
        <figcaption class="film-edge" id="reveal-bottom"></figcaption>
      </figure>
      <div class="reveal-tags" id="reveal-tags"></div>
      <h2 id="reveal-name"></h2>
      <div class="reveal-types" id="reveal-types"></div>
      <p class="reveal-line" id="reveal-line"></p>
      <ul class="reveal-rewards" id="reveal-rewards"></ul>
      <button class="btn-game" id="reveal-done" type="button"><span>Keep it</span></button>`;
    this.dom = Object.fromEntries(PARTS.map((k) => [k, el.querySelector(`#reveal-${k}`)]));
    this.dom.done.addEventListener('click', onDone);
  }

  hide() {
    this.el.hidden = true;
  }

  /** The photo as it lies on the card, for whoever lets it fly from there: {src, rect}, or null. */
  get print() {
    const img = this.el.hidden ? null : this.dom.photo.querySelector('img');
    return img && { src: img.src, rect: img.getBoundingClientRect() };
  }

  /**
   * @param {object} o
   * @param {object} o.entry
   * @param {object} o.shot  the photo as the collection keeps it: {tier, bonuses, film, daylight, weather, view} (core/collection.js)
   * @param {{print:string}|null} o.photo  the picture
   * @param {{first:boolean, newLook:boolean, kept:boolean}} o.news  what's new about it (Collection.observe)
   * @param {number} o.number  of its frame
   * @param {{shiny:boolean, name:string, tint:string}} o.look  its name '' for the usual one
   * @param {{id:string, label:string}} [o.size]  its class (core/size.js)
   * @param {{icon:string, label:string, value:string, color:string}[]} o.rewards
   */
  show({ entry, shot, photo, news, number, look, size, rewards }) {
    const { dom, cfg } = this;
    const { SNAP } = cfg;
    const tier = SNAP.TIERS[shot.tier];
    const edge = edgePrint(entry, shot, number, cfg);
    const tag = (kind, text, color = '') => `<span class="tag tag-${kind}"${color && ` style="--c:${color}"`}>${text}</span>`;
    this.el.style.setProperty('--tint', entry.tint);
    dom.top.innerHTML = edge.top;
    dom.photo.innerHTML = photo
      ? `<img src="${photo.print}" alt="Your photo of the ${esc(entry.name.toLowerCase())}" />`
      : svgIcon(`art:${entry.art}`, { size: 72, stroke: 1.8 });
    dom.bottom.textContent = edge.bottom;
    dom.tags.innerHTML = [
      tag('shot', esc(tier.label), tier.color),
      ...shot.bonuses.map((b) => `<span class="reveal-bonus" title="${esc(SNAP.BONUSES[b].label)}">${svgIcon(SNAP.BONUSES[b].icon, { size: 16 })}</span>`),
      look.shiny && news.newLook ? tag('shiny', `${svgIcon('ui:sparkles', { size: 14 })}Shiny`, look.tint) : '',
      news.first ? tag('new', 'New') : news.newLook && !look.shiny ? tag('look', esc(look.name || 'New look'), look.tint) : '',
      size && RECORDS.includes(size.id) ? tag('size', esc(size.label)) : '',
    ].join('');
    dom.name.textContent = entry.name;
    dom.types.innerHTML = roleChip(entry) + approachChip(entry);
    dom.line.textContent = news.first ? entry.fact : news.kept ? APPROACHES[entry.approach].why : 'Your best photo of it stays in your collection.';
    dom.rewards.innerHTML = rewards
      .map(({ icon, label, value, color }, i) => `<li style="animation-delay:${0.35 + i * 0.1}s" title="${esc(label)}">${svgIcon(icon, { size: 20, color })}<b>${esc(value)}</b></li>`)
      .join('');
    this.el.hidden = false;
    dom.done.focus({ preventScroll: true });
  }
}
