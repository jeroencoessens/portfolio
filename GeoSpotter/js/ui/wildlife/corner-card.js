// The card at the flower button on the map: what a wild corner is, who of those you look out for would come to one here and now, and the button that
// lets it grow. While one is open: how long still, and who came. (app/wildlife/corner.js says what's in it.)

import { CONFIG } from '../../config.js';
import { svgIcon } from '../../data/screens/icons.js';
import { WORDS } from '../../data/screens/words.js';
import { WHEN_ABOUT } from '../../data/world/world-labels.js';
import { esc, listOf, say, sayMany } from '../base/format.js';
import { Overlay } from '../base/overlay.js';
import { bar, closeButton, pebble } from '../base/pieces.js';

const W = WORDS.corner;
const LIKELY = 0.5; // from here on

/** Will it come, or why not: in words. */
function wordFor({ entry, seasons, chance, not, state }) {
  if (state) return W[state];
  if (chance) return chance >= 1 ? W.sure : chance >= LIKELY ? W.likely : W.luck;
  const about = { ground: entry.biomes.map((b) => CONFIG.BIOMES[b].label.toLowerCase()), time: entry.time.map((t) => WHEN_ABOUT[t]), season: seasons }[not];
  return about ? say(W.not[not], listOf(about, W.or)) : W.not[not];
}

export class CornerCard extends Overlay {
  /** Its callbacks: grow(), showOut() → the species you could look out for, openSpecies(id). */
  constructor() {
    super('cornerpop');
    this.el.setAttribute('aria-label', W.title);
    this.el.innerHTML = `<div class="card hanging"></div>${closeButton('corner-close')}`;
    this.el.addEventListener('click', (e) => {
      const { act, species } = e.target.closest('button')?.dataset || {};
      if (e.target.closest('.card') && !act && !species) return;
      this.close();
      if (act) this.handlers[act]();
      if (species) this.handlers.openSpecies(species);
    });
  }

  open(it) {
    this.draw(it);
    this.el.hidden = false;
    this.el.querySelector('#corner-close').focus({ preventScroll: true });
  }

  /**
   * Draw it (again): nothing happens when it says the same, or a finger would lose the button it's on.
   * @param {{minutesLeft:number|null, pollen:number, needs:number, onLand:boolean,
   *   sought:{entry:object, name:string, own:string, seasons:string[], chance?:number, not?:string, state?:'came'|'may'|'missed'}[]}} it
   *   minutesLeft: of the one that's open; onLand: flowers can open where you stand; sought: who you look out for
   *   (core/wildlife/corner.js comesHere), or once it's open whether they came
   */
  draw({ minutesLeft, pollen, needs, onLand, sought }) {
    const open = minutesLeft !== null;
    const row = (s) => `<li><button type="button" class="row" data-species="${s.entry.id}">${pebble(`art:${s.entry.art}`, { own: s.own, size: 28 })}
      <span class="row-words">${esc(s.name)}<small${s.chance || s.state === 'came' ? ' class="yes"' : ''}>${esc(wordFor(s))}</small></span></button></li>`;
    const html = `
      <h2>${W.title}</h2>
      <p>${open ? sayMany(W.open, minutesLeft) : W.what}</p>
      ${sought.length ? `<ul>${sought.map(row).join('')}</ul>` : open ? '' : `<p>${W.nobody}</p><button type="button" class="toy btn wide" data-act="showOut">${svgIcon('ui:binoculars')}${W.who}</button>`}
      ${open ? '' : pollen < needs ? `<div>${bar(pollen / needs, '', 'gold')}<p>${say(W.of, pollen, needs)}</p></div>`
        : `${onLand ? '' : `<p>${W.closed}</p>`}<button type="button" class="toy btn go wide" data-act="grow"${onLand ? '' : ' disabled'}>${svgIcon('art:flower')}${W.grow}</button>`}`;
    if (html !== this.html) this.el.firstElementChild.innerHTML = this.html = html;
  }

  close() {
    this.el.hidden = true;
  }
}
