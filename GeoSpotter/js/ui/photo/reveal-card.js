// The card after a photo: your picture, the animal's name and look, a fact, and what it pays. A species you've met
// before gets a shorter one (no fact or chips), quicker to tap through.

import { groupLabel } from '../../core/groups.js';
import { lengthText, weightText } from '../../core/size.js';
import { svgIcon } from '../../data/icons.js';
import { esc } from '../format.js';

const PARTS = ['photo', 'tags', 'name', 'sci', 'meta', 'size', 'fact', 'chips', 'rewards', 'done'];
const RECORDS = ['tiny', 'giant']; // sizes worth a tag

export class RevealCard {
  /** @param {HTMLElement} el  @param {object} cfg  CONFIG  @param {() => void} onDone */
  constructor(el, cfg, onDone) {
    this.el = el;
    this.cfg = cfg;
    el.innerHTML = `
      <div class="reveal-photo" id="reveal-photo"></div>
      <div class="reveal-tags" id="reveal-tags"></div>
      <h2 id="reveal-name"></h2>
      <p class="reveal-sci" id="reveal-sci"></p>
      <p class="reveal-meta" id="reveal-meta"></p>
      <p class="reveal-size" id="reveal-size"></p>
      <p class="reveal-fact" id="reveal-fact"></p>
      <div class="reveal-chips" id="reveal-chips"></div>
      <ul class="reveal-rewards" id="reveal-rewards"></ul>
      <button class="btn-game" id="reveal-done" type="button"><span>Add to collection</span></button>`;
    this.dom = Object.fromEntries(PARTS.map((k) => [k, el.querySelector(`#reveal-${k}`)]));
    this.dom.done.addEventListener('click', onDone);
  }

  hide() {
    this.el.hidden = true;
  }

  /**
   * @param {{entry:object, count:number, first:boolean, newBest:boolean, tier:string, photo:{print:string}|null,
   *          look:{name:string, tint:string, shiny:boolean, isNew:boolean}, size?:{cm:number, g:number|null, id:string, label:string},
   *          rewards:{icon:string, label:string, value:string, color?:string}[], chips:{icon:string, label:string}[]}} o
   *   count: how often you've met this species; look: how it looked (app/photo.js), its name '' for the usual one;
   *   size: how big this one was (core/size.js)
   */
  show({ entry, count, first, newBest, tier, photo, look, size, rewards, chips }) {
    const { dom, cfg } = this;
    const shot = cfg.SNAP.TIERS[tier];
    const tag = (kind, text, color = '') => `<span class="tag tag-${kind}"${color && ` style="--c:${color}"`}>${text}</span>`;
    this.el.classList.toggle('compact', !first);
    this.el.style.setProperty('--tint', entry.tint);
    dom.photo.innerHTML = photo
      ? `<img src="${photo.print}" alt="Your photo of the ${esc(entry.name.toLowerCase())}" />`
      : `<span class="reveal-art">${svgIcon(`art:${entry.art}`, { size: 72, color: '#ffffff', stroke: 1.8 })}</span>`;
    dom.tags.innerHTML = [
      tag('shot', esc(shot.label), shot.color),
      first ? tag('new', 'New') : newBest ? tag('new', 'Best photo yet') : tag('seen', `Seen ${count}×`),
      look.shiny ? tag('shiny', `${svgIcon('ui:sparkles', { size: 12 })}Shiny!`, look.tint) : look.isNew && !first ? tag('look', 'New look!', look.tint) : '',
      size && RECORDS.includes(size.id) ? tag('size', `${size.label}!`) : '',
    ].join('');
    dom.name.textContent = entry.name;
    dom.sci.textContent = entry.sci || '';
    const rarity = esc(cfg.RARITY[entry.rarity]);
    dom.meta.innerHTML = [
      esc(groupLabel(cfg.GROUPS, entry.group)),
      `<span class="stars" aria-hidden="true">${'★'.repeat(entry.rarity)}${'☆'.repeat(4 - entry.rarity)}</span> ${rarity}`,
      look.name && `<span class="look-name" style="--c:${look.tint}">${esc(look.name)}</span>`,
    ].filter(Boolean).join(' · ');
    dom.size.innerHTML = size
      ? [['ui:ruler', lengthText(size.cm)], size.g !== null && ['ui:weight', weightText(size.g)]].filter(Boolean).map(([icon, text]) => `<span>${svgIcon(icon, { size: 16 })}${text}</span>`).join('')
      : '';
    dom.fact.textContent = entry.fact || '';
    dom.chips.innerHTML = chips.map((c) => `<span class="chip">${svgIcon(c.icon, { size: 14 })}${esc(c.label)}</span>`).join('');
    dom.rewards.innerHTML = rewards
      .map((w, i) => `<li style="animation-delay:${0.35 + i * 0.08}s">${svgIcon(w.icon, { size: 16, color: w.color })}<span>${esc(w.label)}</span><b>${esc(w.value)}</b></li>`)
      .join('');
    this.el.hidden = false;
    dom.done.focus({ preventScroll: true });
  }
}
