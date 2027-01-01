/** The roll in your camera: what it asks for, and what you have of it. */
import { h } from '../dom.js';
import { FRAMES } from '../../config/photos.js';
import { caption, doing, frame, spread, themeOf } from './pieces.js';
import { Spring } from './spring.js';

const LINE = 18, SPACE = 10; // pixels for a name, and for what it does when that is not the same for all
const AFTER = 0.07; // seconds between two that slide in

export class Wishes {
  /** @param {import('../../sim/game.js').Game} game @param {boolean} fresh just opened */
  constructor({ rolls, wildlife }, fresh) {
    const { current: roll, taken } = rolls, { region, species } = wildlife.regions.get(roll.region);
    const name = (id) => species.find((s) => s.id === id).name;
    this.title = themeOf(roll);
    this.note = [roll.moment && doing(roll.moment), region.name, taken > 0 && h('b', {}, `${taken} / ${FRAMES}`)];
    this.label = SPACE + LINE * (roll.moment ? 1 : 2);
    this.shots = roll.frames.map((f) => h(
      'figure.shot',
      {},
      frame({ ...f, region: region.id }, rolls.took(f)),
      caption(name(f.id), roll.moment ? null : f.moment),
    ));
    this.body = h('div.room', { style: { '--label': `${this.label}px` } }, this.shots);
    this.in = this.shots.map(() => new Spring(fresh ? 0 : 1, 11, 0.72));
    this.time = 0;
  }

  resize() {
    const { clientHeight, clientWidth } = this.body;
    Object.assign(this, spread(this.shots.length, clientWidth, clientHeight, this.label));
    this.body.style.setProperty('--w', `${this.w}px`);
  }

  update(dt) {
    this.time += dt;
    this.in.forEach((spring, i) => {
      if (this.time > i * AFTER) spring.to = 1;
      const part = spring.update(dt), { x, y } = this.places[i], low = (1 - part) * 60;
      const { style } = this.shots[i];
      style.transform = `translate(-50%, -50%) translate(${x * part}px, ${y * part + low}px) scale(${part})`;
      style.opacity = Math.min(1, part * 3);
    });
  }
}
