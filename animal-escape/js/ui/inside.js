/** In the shed: a button over every hatch, and on top how many are out and how many lamps are on. */
import { SHED } from '../config/economy.js';
import { LABELS } from '../config/words.js';
import { again, button, el, icon } from './dom.js';

export class Inside {
  /** @param {HTMLElement} root */
  constructor(root) {
    this.lamps = Array.from({ length: SHED.run }, () => el('i.lamp'));
    this.out = el('b', {}, '0');
    this.times = el('small');
    this.hatches = Array.from({ length: SHED.doors }, (_, i) => button('hatch', { label: `${LABELS.hatch} ${i + 1}`, on: { click: () => this.#choose(i) } }));
    this.node = el('div.inside', { role: 'group', 'aria-label': LABELS.hatch },
      el('div.found', { role: 'status' }, el('span', {}, icon('paw'), this.out, this.times), el('span', {}, this.lamps)), this.hatches);
    this.node.inert = true;
    root.append(this.node);
    window.addEventListener('keydown', (event) => {
      const i = Number(event.key) - 1;
      if (!this.node.inert && i >= 0 && i < SHED.doors && !this.hatches[i].disabled) this.#choose(i);
    });
  }

  /** @param {{left:number, top:number, width:number, height:number}[]} places parts of the screen */
  place(places) {
    places.forEach((place, i) => {
      for (const [side, part] of Object.entries(place)) this.hatches[i].style[side] = `${part * 100}%`;
    });
  }
  show(there) {
    this.node.classList.toggle('there', there);
    this.node.inert = !there;
  }
  /** @param {{opened:{door:number, found:string}[], times:number}} o */
  start({ opened, times }) {
    this.chosen = this.early = null;
    this.times.textContent = times > 1 ? `×${times}` : '';
    for (const hatch of this.hatches) hatch.disabled = false;
    for (const { door } of opened) this.hatches[door].disabled = true;
    this.count(opened.filter(({ found }) => found === 'animal').length, opened.filter(({ found }) => found === 'lamp').length);
  }
  count(out, lamps) {
    if (this.out.textContent !== String(out)) again(this.out.parentNode, 'pops');
    this.out.textContent = out;
    this.lamps.forEach((lamp, i) => lamp.classList.toggle('on', i < lamps));
  }

  /** @returns {Promise<number>} the hatch you choose, also when you were a bit early */
  choose() {
    return new Promise((done) => {
      this.chosen = done;
      if (this.early !== null) this.#choose(this.early);
    });
  }
  #choose(i) {
    if (this.hatches[i].disabled) return;
    this.early = this.chosen ? null : i;
    if (!this.chosen) return;
    const { chosen } = this;
    this.chosen = null;
    this.hatches[i].disabled = true;
    chosen(i);
  }
}
