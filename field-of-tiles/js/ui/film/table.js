/** The new photos together, each with a flower for your album. Tap one to see it up close. */
import { h, bounce, setText } from '../dom.js';
import { amounts, hero, meter, setMeter } from '../parts.js';
import { caption, photo, spread, touch } from './pieces.js';
import { Spring } from './spring.js';

const AFTER = 0.09; // seconds between two photos
const FLOWER = 0.55, EACH = 0.17; // seconds until the first flower, and between two
const CLOSER = 0.94; // of the room for the one you look at

const PETALS = 8;
const flower = () => h('i.flower', {}, Array.from({ length: PETALS }, (_, i) =>
  h('i', { style: { '--turn': `${(360 * i) / PETALS}deg` } })));

export class Table {
  /**
   * @param {object} roll with its reward @param {(id:string) => string} nameOf
   * @param {{name:string, photos:number, all:number}} region your album of it, with these photos
   * @param {{sound:object, haptics:object}} o
   */
  constructor(roll, nameOf, { name, photos, all }, { sound, haptics }) {
    Object.assign(this, { all, sound, haptics, count: photos - roll.frames.length, time: 0 });
    this.title = 'New photos';
    this.prints = roll.frames.map(({ id, moment }) => {
      const picture = photo({ region: roll.region, id, moment });
      const el = h('figure.print', {}, picture, caption(nameOf(id), moment), flower());
      return { el, in: new Spring(0, 12, 0.78), up: new Spring(0, 14, 0.9), pop: new Spring(0, 18, 0.5) };
    });
    for (const print of this.prints) touch(print.el, { end: (tap) => tap && this.#pick(print) });
    this.body = h('div.room', {}, this.prints.map(({ el }) => el));
    this.total = hero(String(this.count), `/ ${all}`, { icon: 'photo' }, h('span.soft', {}, name));
    this.bar = meter(this.count / all);
    this.gains = h('div.row.gains', {}, amounts(roll.reward, { sign: true }));
    this.foot = h('div.sum', {}, this.total, this.bar, this.gains);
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
    const { clientHeight, clientWidth } = this.body;
    Object.assign(this, spread(this.prints.length, clientWidth, clientHeight));
    this.large = spread(1, clientWidth * CLOSER, clientHeight * CLOSER).w / this.w;
    this.start = clientHeight * 0.7;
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
        `${(y * part + this.start * (1 - part)) * far}px) rotate(${turn * far + (1 - part) * 20}deg) scale(${size})`;
      el.style.zIndex = near > 0.02 ? 9 : '';
      el.classList.toggle('close', up.to > 0);
      el.lastChild.style.transform = `scale(${Math.max(0, pop.update(dt))})`;
    });
  }

  #stick({ pop }, i) {
    pop.to = 1;
    this.count++;
    setText(this.total.querySelector('strong'), String(this.count));
    bounce(this.total.firstChild, 1.3);
    setMeter(this.bar, this.count / this.all);
    this.sound.stick(i);
    this.haptics.tap();
    if (i === this.prints.length - 1) this.foot.classList.add('done');
  }
}
