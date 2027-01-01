/** A closed roll: tear off its top, and the film falls out. A tap does it for you. */
import { h, animate, show } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { can, cover, photo, placeOf, pouch, themeOf, touch } from './pieces.js';
import { Spring } from './spring.js';

const BEGUN = 0.02; // part of the way
const ENOUGH = 0.5; // from here it goes on by itself
const THROUGH = 0.94;
const FALL = 0.6; // seconds until the film is out
const RIP = 0.05; // part of the way between two sounds
const BITS = 3; // of foil, with every sound

export class Tear {
  /**
   * @param {{roll:object, photos:object[]}} what see rolls.js
   * @param {{sound:object, haptics:object, done:() => void}} o
   */
  constructor({ roll, photos }, { sound, haptics, done }) {
    Object.assign(this, { sound, haptics, done });
    this.title = 'Who came by?';
    const strip = () => h('i.edge', {}, h('span', {}, 'Tear here'));
    this.edges = h('span.edges', {}, strip(), strip()); // what is still closed, and what hangs loose
    this.pouch = pouch(roll, {
      art: [cover(photos.at(-1)), h('i.gloss'), h('b', {}, themeOf(roll).roll), h('small', {}, placeOf(roll))],
      edge: this.edges,
    });
    this.hint = h('span.pull', {}, icon('next'));
    this.pouch.append(this.hint);
    this.body = h('div.room', {}, can(roll), this.pouch, h('div', { hidden: true }, photos.map(photo))); // made by then
    this.part = new Spring(0, 11, 1);
    this.heard = 0;
    this.left = Infinity; // seconds until it is open
    touch(this.body, {
      start: () => { this.from = this.part.at; },
      move: (x) => this.#pull(x),
      end: (tap) => { this.part.to = tap || this.part.at > ENOUGH ? 1 : 0; },
    });
  }

  next() {
    this.part.to = 1;
  }

  /** From either side. */
  #pull(x) {
    const { classList } = this.edges;
    if (this.part.at < BEGUN) classList.toggle('back', x < 0);
    const along = classList.contains('back') ? -x : x;
    this.part.set(Math.max(0, Math.min(1, this.from + along / this.pouch.offsetWidth)));
  }

  /** Bits of foil fly off where it tears. */
  #rip(part) {
    this.heard = part;
    this.sound.tear();
    const at = this.edges.classList.contains('back') ? 1 - part : part;
    for (let i = 0; i < BITS; i++) {
      const bit = h('i.bit', { style: { left: `${100 * at}%` } });
      const x = (Math.random() - 0.5) * 110, y = 50 + Math.random() * 130;
      const end = { transform: `translate(${x}px, ${y}px) rotate(${x * 9}deg)`, opacity: 0 };
      this.pouch.append(bit);
      animate(bit, [{ transform: `translateY(${-y / 4}px)` }, end], 420 + 3 * y, () => bit.remove());
    }
  }

  update(dt) {
    if ((this.left -= dt) <= 0) return this.done();
    if (this.left < Infinity) return;
    const part = Math.max(0, this.part.update(dt));
    if (part - this.heard > RIP) this.#rip(part);
    if (part < this.heard) this.heard = part;
    show(this.hint, part < BEGUN);
    this.pouch.style.setProperty('--torn', part.toFixed(3));
    if (part < THROUGH) return;
    this.left = FALL;
    this.body.classList.add('open');
    this.sound.torn();
    this.haptics.tap();
  }
}
