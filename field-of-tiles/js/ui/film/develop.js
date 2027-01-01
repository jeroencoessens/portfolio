/** The dark room. Pull the film out of its can, photo by photo. Each of them appears by itself in the light. */
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { RATIO, caption, photo, touch } from './pieces.js';
import { Spring } from './spring.js';

const GATE = 0.43; // where the light is, as a part of the height
const HIGH = 0.58, WIDE = 0.66; // of a photo, as a part of the room
const SPACE = 0.1; // between two of them, as a part of their height
const PEEK = -0.72; // where the film begins: a bit of the first photo sticks out of the can
const PULL = 0.15; // of a photo is enough for the next one
const GIVES = 0.3; // how far you can still pull at an end
const CLOSE = 0.12; // so close to the light it falls through
const BATH = 0.2, WORKS = 1; // seconds until a photo appears, and until it is clear
const ENJOY = 1.3; // seconds for the last one
const WHEEL = 260; // milliseconds between two photos

const placeOf = (index) => (index < 0 ? PEEK : index);

export class Develop {
  /**
   * @param {object} roll @param {(id:string) => string} nameOf
   * @param {{sound:object, haptics:object, done:() => void}} o
   */
  constructor(roll, nameOf, { sound, haptics, done }) {
    Object.assign(this, { sound, haptics, done });
    this.title = 'Dark room';
    this.shots = roll.frames.map(({ id, moment }) => {
      const one = { region: roll.region, id, moment };
      return h('figure.negative', {}, photo(one), photo(one), caption(nameOf(id), moment));
    });
    this.reel = h('div.reel', {}, this.shots);
    this.lamp = h('i.lamp');
    this.hint = h('span.pull', {}, icon('up'));
    this.body = h('div.room', {}, this.lamp, h('div.above', {}, this.reel), h('i.can'), this.hint);
    this.index = -1;
    this.at = new Spring(PEEK, 13, 1);
    this.bath = 0; // seconds that a photo is in the light
    this.left = Infinity; // seconds until the last one is clear
    touch(this.body, {
      start: () => { this.from = this.at.at; },
      move: (_, y) => this.#pull(-y / this.pitch),
      end: (tap) => this.#go(this.index + this.#step(tap ? 1 : this.at.at - placeOf(this.index))),
    });
    let last = 0;
    this.body.addEventListener('wheel', ({ deltaY, timeStamp }) => {
      if (timeStamp - last < WHEEL) return;
      last = timeStamp;
      this.#go(this.index + Math.sign(deltaY));
    }, { passive: true });
  }

  // ── Pulling ───────────────────────────────────────────────────────────

  get last() {
    return this.shots.length - 1;
  }

  /** One pull brings one photo, no matter how hard. */
  #pull(far) {
    const first = placeOf(this.index - 1), last = Math.min(this.last, this.index + 1);
    const at = this.from + far, inside = Math.max(first, Math.min(last, at));
    this.at.set(inside + (at - inside) * GIVES);
  }
  #step(far) {
    return Math.abs(far) < PULL ? 0 : Math.sign(far);
  }
  #go(index) {
    if (index > this.last) {
      if (this.left < ENJOY) this.done();
      index = this.last;
    }
    if (index > this.index) this.sound.wind();
    this.index = Math.max(-1, index);
    this.at.to = placeOf(this.index);
    for (const shot of this.shots.slice(0, Math.max(0, this.index))) this.#develop(shot);
  }
  next() {
    this.#go(this.index + 1);
  }
  previous() {
    this.#go(this.index - 1);
  }

  // ── In the light ──────────────────────────────────────────────────────

  #develop(shot) {
    if (shot.classList.contains('clear')) return;
    shot.classList.add('clear');
    this.bath = 0;
    this.sound.develop();
    this.haptics.tap();
    if (this.shots.every((one) => one.classList.contains('clear'))) this.left = WORKS + ENJOY;
  }

  resize() {
    const { clientHeight: height, clientWidth: width } = this.body;
    const w = Math.min(width * WIDE, (height * HIGH) / RATIO);
    this.pitch = w * RATIO * (1 + SPACE);
    this.middle = height * GATE;
    for (const [name, value] of Object.entries({ w, middle: this.middle, space: w * RATIO * SPACE })) {
      this.body.style.setProperty(`--${name}`, `${value}px`);
    }
  }

  update(dt) {
    const at = this.at.update(dt), near = Math.round(at), lit = near >= 0 && Math.abs(at - near) < CLOSE;
    this.reel.style.transform = `translate(-50%, ${this.middle - at * this.pitch}px)`;
    this.lamp.style.opacity = lit ? 1 : 0.4;
    this.hint.hidden = this.index >= 0;
    this.bath = lit ? this.bath + dt : 0;
    if (this.bath > BATH) this.#develop(this.shots[near]);
    if ((this.left -= dt) <= 0) this.done();
  }
}
