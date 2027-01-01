/** The new photos go into your photobook, each with a flower. Tap one to see it up close. */
import { h, bounce, setText } from '../kit/dom.js';
import { amounts, meter, setMeter } from '../kit/parts.js';
import { caption, flower, photo, placeOf, spread, touch } from './pieces.js';
import { Spring } from './spring.js';

const AFTER = 0.12; // seconds between two photos
const FLOWER = 0.6, EACH = 0.22; // seconds until the first flower, and between two
const CLOSER = 0.94; // of the room for the one you look at
const PAD = 16; // pixels around the photos

export class Book {
  /**
   * @param {object} roll with its photos and its reward
   * @param {{photos:number, all:number}} album what you have of this region, with these photos
   * @param {{sound:object, haptics:object}} o
   */
  constructor(roll, { photos, all }, { sound, haptics }) {
    Object.assign(this, { all, sound, haptics, count: photos, time: 0 });
    this.title = 'Your photobook';
    this.prints = roll.photos.map(({ region, species: { id, name }, moment }) => {
      const el = h('figure.print', {}, photo({ region, id, moment }), caption(name, moment), flower());
      const one = { el, in: new Spring(0, 12, 0.78), up: new Spring(0, 14, 0.9), pop: new Spring(0, 18, 0.5) };
      if (region === roll.region) this.count--; // it counts once its flower is there
      return { ...one, counts: region === roll.region };
    });
    for (const print of this.prints) touch(print.el, { end: (tap) => tap && this.#pick(print) });
    this.total = h('span', {}, h('b'), ` / ${all}`);
    this.bar = meter();
    this.head = h('div.head', {}, h('h3', {}, placeOf(roll)), this.total, this.bar);
    this.body = h('div.room', {}, h('div.page', {}, this.head), this.prints.map(({ el }) => el));
    this.foot = h('div.row.gains', {}, amounts(roll.reward, { sign: true }));
    this.#tell();
  }

  #tell() {
    setText(this.total.firstChild, String(this.count));
    setMeter(this.bar, this.count / this.all);
  }

  #pick(print) {
    const up = print.up.to;
    for (const one of this.prints) one.up.to = 0;
    print.up.to = 1 - up;
    this.sound.slide();
  }
  /** @returns {boolean} false when nothing was up close */
  putDown() {
    const up = this.prints.filter((print) => print.up.to);
    for (const print of up) print.up.to = 0;
    return up.length > 0;
  }

  resize() {
    const { clientHeight: height, clientWidth: width } = this.body;
    this.top = this.head.offsetHeight / 2;
    Object.assign(this, spread(this.prints.length, width - 2 * PAD, height - 2 * (this.top + PAD)));
    this.large = spread(1, width * CLOSER, height * CLOSER).w / this.w;
    this.start = height * 0.7;
    this.body.style.setProperty('--w', `${this.w}px`);
  }

  update(dt) {
    this.time += dt;
    this.prints.forEach((print, i) => {
      const { el, up, pop } = print, { x, y, turn } = this.places[i];
      if (!print.in.to && this.time > i * AFTER) {
        print.in.to = 1;
        this.sound.slide();
      }
      if (!pop.to && this.time > FLOWER + i * EACH) this.#stick(print, i);
      const part = print.in.update(dt), near = up.update(dt), far = 1 - near;
      const size = (0.55 + 0.45 * part) * (1 + (this.large - 1) * near);
      el.style.transform = `translate(-50%, -50%) translate(${x * part * far}px, ` +
        `${((y + this.top) * part + this.start * (1 - part)) * far}px) ` +
        `rotate(${turn * far + (1 - part) * 20}deg) scale(${size})`;
      el.style.zIndex = near > 0.02 ? 9 : '';
      el.classList.toggle('close', up.to > 0);
      el.lastChild.style.transform = `scale(${Math.max(0, pop.update(dt))})`;
    });
  }

  #stick({ counts, pop }, i) {
    pop.to = 1;
    if (counts) this.count++;
    this.#tell();
    bounce(this.total, 1.3);
    this.sound.stick(i);
    this.haptics.tap();
    if (i === this.prints.length - 1) this.foot.classList.add('done');
  }
}
