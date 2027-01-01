/** A number that moves to where it belongs as if on a spring. In calm mode it is there at once. */
import { calm } from '../../view/motion.js';

const STEP = 1 / 120; // seconds

export class Spring {
  /** @param {number} stiff how fast it goes @param {number} damp 1 = it stops without swinging */
  constructor(at, stiff = 12, damp = 0.8) {
    Object.assign(this, { at, to: at, stiff, damp, speed: 0, left: 0 });
  }
  /** Go on from here, for example while a finger holds it. */
  set(at) {
    this.at = this.to = at;
    this.speed = 0;
  }
  update(dt) {
    if (calm()) this.set(this.to);
    for (this.left += dt; this.left >= STEP; this.left -= STEP) {
      this.speed += ((this.to - this.at) * this.stiff - 2 * this.damp * this.speed) * this.stiff * STEP;
      this.at += this.speed * STEP;
    }
    return this.at;
  }
}
