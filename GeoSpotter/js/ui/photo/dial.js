// A wheel for your thumb: it turns along with your finger. Where its ribs are gold a bonus waits, and its lamp says when you're there.

import { RAD } from '../../core/base/maths.js';
import { COLORS, CRAYONS } from '../../data/screens/theme.js';
import { dotsPerPx } from '../../render/base/pixels.js';
import { keepFinger } from '../base/motion.js';

const RIB = 12; // degrees from one rib to the next; it goes into 180, so a wheel that ends has a rib at both ends
const THICK = 4; // px, a rib in the middle; thinner towards the sides
const MARK = 6; // px, how high the mark over its middle is

export class Dial {
  /**
   * @param {HTMLElement} el  with a canvas and a lamp in it
   * @param {{per:number, turned:(by:number) => void}} o  per: how many degrees it turns for one of what it sets; turned: by how much, to the right is more
   */
  constructor(el, { per, turned }) {
    Object.assign(this, { el, per, canvas: el.querySelector('canvas') });
    let finger = null; // {id, x}
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); // it's no tap on the scene
      if (e.button > 0 || (finger && !e.isPrimary)) return;
      keepFinger(el, e);
      finger = { id: e.pointerId, x: e.clientX };
      el.classList.add('held');
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== finger?.id) return;
      const px = e.clientX - finger.x;
      finger.x = e.clientX;
      turned(px / ((this.wide / 2) * RAD * per)); // its middle keeps up with the finger
    });
    for (const end of ['pointerup', 'pointercancel']) {
      el.addEventListener(end, (e) => {
        if (e.pointerId !== finger?.id) return;
        finger = null;
        el.classList.remove('held');
      });
    }
  }

  resize() {
    const { canvas } = this;
    this.sharp = dotsPerPx();
    [this.wide, this.high] = [canvas.clientWidth, canvas.clientHeight];
    [canvas.width, canvas.height] = [this.wide * this.sharp, this.high * this.sharp];
    this.drawn = null;
  }

  /**
   * @param {number} at  what it's set to
   * @param {{gold?:number[]|null, ends?:number[]}} o  gold: from … to: a bonus; ends: it doesn't turn any further
   */
  draw(at, { gold = null, ends = [-Infinity, Infinity] } = {}) {
    const key = `${at.toFixed(3)} ${gold}`;
    if (key === this.drawn) return;
    this.drawn = key;
    const { canvas, sharp, wide, high, per } = this;
    const within = ([from, to], v) => v >= from - 1e-6 && v <= to + 1e-6;
    this.el.classList.toggle('good', !!gold && within(gold, at));

    const g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(sharp, 0, 0, sharp, canvas.width / 2, 0);
    g.fillStyle = COLORS.paper;
    g.fill(new Path2D(`M${-MARK} 0 H${MARK} L0 ${MARK} Z`));
    // A rib with a higher value is on the left: it moves to the right with your finger.
    for (let rib = Math.ceil((at * per - 90) / RIB) * RIB; rib <= at * per + 90; rib += RIB) {
      if (!within(ends, rib / per)) continue;
      const angle = (at * per - rib) * RAD;
      const thick = Math.max(1, THICK * Math.cos(angle));
      g.globalAlpha = 0.2 + 0.8 * Math.cos(angle);
      g.fillStyle = gold && within(gold, rib / per) ? CRAYONS.gold.bright : COLORS.paper;
      g.beginPath();
      g.roundRect((wide / 2) * Math.sin(angle) - thick / 2, MARK + 2, thick, high - MARK - 2, thick / 2);
      g.fill();
    }
  }
}
