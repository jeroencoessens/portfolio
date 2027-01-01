/** A closed roll: tear off its top. A tap does it for you. */
import { h, show } from '../dom.js';
import { icon } from '../icons.js';
import { pouch, touch } from './pieces.js';
import { Spring } from './spring.js';

const BEGUN = 0.02; // part of the way
const ENOUGH = 0.55; // from here it goes on by itself
const THROUGH = 0.94;
const FALL = 0.55; // seconds until you see what was inside
const RIP = 0.05; // part of the way between two sounds

export class Tear {
  /** @param {{sound:object, haptics:object, done:() => void}} o */
  constructor({ sound, haptics, done }) {
    Object.assign(this, { sound, haptics, done });
    this.edges = h('span.edges', {}, h('i.edge'), h('i.edge'));
    this.pouch = pouch(this.edges);
    this.hint = h('span.pull', {}, icon('next'));
    this.pouch.append(this.hint);
    this.body = h('div.room', {}, this.pouch);
    this.title = 'Film roll';
    this.part = new Spring(0, 11, 1);
    this.heard = 0;
    this.left = Infinity; // seconds until it is open
    touch(this.pouch, {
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

  update(dt) {
    if ((this.left -= dt) <= 0) return this.done();
    if (this.left < Infinity) return;
    const part = Math.max(0, this.part.update(dt));
    if (part - this.heard > RIP) this.sound.tear();
    if (Math.abs(part - this.heard) > RIP) this.heard = part;
    show(this.hint, part < BEGUN);
    this.pouch.style.setProperty('--torn', part.toFixed(3));
    if (part < THROUGH) return;
    this.left = FALL;
    this.pouch.classList.add('open');
    this.sound.torn();
    this.haptics.tap();
  }
}
