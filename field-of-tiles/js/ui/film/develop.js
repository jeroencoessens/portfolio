/** Pull the film out of its can, photo by photo. In the light each gets its colours, and the best comes last. */
import { h, show } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { confetti, marks, rarity as gems, setMarks } from '../kit/parts.js';
import { RATIO, can, caption, flower, photo, placeOf, themeOf, touch } from './pieces.js';
import { Spring } from './spring.js';

const GATE = 0.42; // where the light is, as a part of the height
const HIGH = 0.62, WIDE = 0.74; // of a photo, as a part of the room
const SPACE = 0.1; // between two of them, as a part of their height
const LEAD = 64; // pixels of empty film that stick out at first
const PULL = 0.12; // of a photo is enough for the next one
const GIVES = 0.3; // how far you can still pull at an end
const CLOSE = 0.12; // so close to the light it falls through
const LANDS = 0.55; // seconds until the can lies still
const BATH = 0.25, WORKS = 0.9; // seconds until a photo appears, and until it is clear
const ENJOY = 1.8; // seconds for the last one
const WHEEL = 260; // milliseconds between two photos

export class Develop {
  /** @param {object} roll with its photos, see rolls.js @param {{sound:object, haptics:object, done:() => void}} o */
  constructor(roll, { sound, haptics, done }) {
    Object.assign(this, { sound, haptics, done });
    this.title = themeOf(roll).roll;
    this.seen = marks();
    this.note = [placeOf(roll), this.seen];
    this.shots = roll.photos.map(({ region, species: { id, name, rarity }, moment, first }) => {
      const one = { region, id, moment };
      return h('figure.negative', {}, photo(one), photo(one), h('i.sweep'), gems(rarity), first && flower(),
        caption(name, moment));
    });
    this.reel = h('div.reel', {}, this.shots);
    this.lamp = h('i.lamp');
    this.can = can(roll);
    this.hint = h('span.pull', {}, icon('up'));
    this.party = h('div.cheer', { hidden: true }, h('i.rays'), confetti());
    this.body = h('div.room', {}, this.lamp, this.party, h('div.above', {}, this.reel), this.can, this.hint);
    this.index = -1;
    this.clear = 0; // photos with their colours
    this.at = new Spring(0, 13, 1);
    this.drop = new Spring(1, 11, 0.38); // where the can is: 1 is in the middle, 0 on the ground
    this.drop.to = 0;
    this.time = 0;
    this.bath = 0; // seconds that a photo is in the light
    this.left = Infinity; // seconds until the last one is clear
    touch(this.body, {
      start: () => { this.from = this.at.at; },
      move: (_, y) => this.#pull(-y / this.pitch),
      end: (tap) => this.#go(this.index + this.#step(tap ? 1 : this.at.at - this.#placeOf(this.index))),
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
  /** Before the first photo only the empty film sticks out. */
  #placeOf(index) {
    return index < 0 ? this.rest : index;
  }

  /** One pull brings one photo, no matter how hard. */
  #pull(far) {
    const first = this.#placeOf(this.index - 1), last = Math.min(this.last, this.index + 1);
    const at = this.from + far, inside = Math.max(first, Math.min(last, at));
    this.at.set(inside + (at - inside) * GIVES);
  }
  #step(far) {
    return Math.abs(far) < PULL ? 0 : Math.sign(far);
  }
  #go(index) {
    if (this.time < LANDS) return;
    if (index > this.last) {
      if (this.left < ENJOY) this.done();
      index = this.last;
    }
    if (index > this.index) this.sound.wind();
    this.index = Math.max(-1, index);
    this.at.to = this.#placeOf(this.index);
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
    this.haptics.tap();
    if (++this.clear < this.shots.length) return this.sound.develop();
    this.left = WORKS + ENJOY;
    show(this.party, true);
    this.sound.best();
  }

  resize() {
    const { clientHeight: height, clientWidth: width } = this.body, floor = height - this.can.offsetHeight;
    const w = Math.min(width * WIDE, (height * HIGH) / RATIO), high = w * RATIO;
    this.pitch = high * (1 + SPACE);
    this.middle = height * GATE;
    this.rise = floor / 2;
    this.rest = (this.middle - floor - high / 2) / this.pitch;
    if (this.index < 0) this.at.set(this.rest - LEAD / this.pitch); // all of it is still inside
    this.at.to = this.#placeOf(this.index);
    const sizes = { w, middle: this.middle, space: high * SPACE, lead: LEAD, can: height - floor };
    for (const [name, value] of Object.entries(sizes)) this.body.style.setProperty(`--${name}`, `${value}px`);
  }

  update(dt) {
    this.time += dt;
    setMarks(this.seen, this.shots.length, this.clear);
    const up = Math.abs(this.drop.update(dt)), pulls = this.at.speed * 0.6;
    this.can.style.transform = `translate(-50%, ${-up * this.rise}px) rotate(${Math.max(-4, Math.min(4, pulls))}deg)`;
    const at = this.time < LANDS ? this.at.at : this.at.update(dt), near = Math.round(at);
    const lit = near >= 0 && Math.abs(at - near) < CLOSE;
    this.reel.style.transform = `translate(-50%, ${this.middle - at * this.pitch}px)`;
    this.lamp.style.opacity = lit ? 1 : 0.4;
    show(this.hint, this.index < 0 && this.time > LANDS);
    this.bath = lit ? this.bath + dt : 0;
    if (this.bath > BATH) this.#develop(this.shots[near]);
    if ((this.left -= dt) <= 0) this.done();
  }
}
