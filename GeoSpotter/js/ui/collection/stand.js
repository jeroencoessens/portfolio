// A species you met, in 3D: turn it with your finger, tap it and it does its quirk. The same element goes along when its page is drawn again.

import { WORDS } from '../../data/screens/words.js';
import { REST_MS, everyFrame, keepFinger } from '../base/motion.js';

const PX = 700; // its picture: as wide as the studio's (render/film/studio.js)
const TAP_PX = 8; // a finger that went no further

export class Stand {
  constructor() {
    this.canvas = Object.assign(document.createElement('canvas'), { width: PX, height: PX });
    this.el = Object.assign(document.createElement('button'), { type: 'button', className: 'stand turns', ariaLabel: WORDS.species.turn });
    this.el.append(this.canvas);
    new IntersectionObserver(([{ isIntersecting }]) => (this.inView = isIntersecting)).observe(this.el);
    let finger = null; // {from, x, at, speed}: px, ms, and shares of its width a second
    this.el.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button > 0) return;
      keepFinger(this.el, e);
      finger = { from: e.clientX, x: e.clientX, at: e.timeStamp, speed: 0 };
      this.dragged = false;
      this.table?.let(0);
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!e.isPrimary || !finger) return;
      const by = (e.clientX - finger.x) / this.canvas.clientWidth;
      const ms = e.timeStamp - finger.at;
      if (ms > 0) finger.speed = (finger.speed + (by / ms) * 1000) / 2;
      Object.assign(finger, { x: e.clientX, at: e.timeStamp });
      this.dragged ||= Math.abs(e.clientX - finger.from) > TAP_PX;
      this.table?.turn(by);
    });
    for (const up of ['pointerup', 'pointercancel']) {
      this.el.addEventListener(up, (e) => {
        if (!e.isPrimary || !finger) return;
        if (this.dragged && e.timeStamp - finger.at < REST_MS) this.table?.let(finger.speed);
        finger = null;
      });
    }
    this.el.addEventListener('click', () => this.dragged || this.table?.tap());
  }

  /** Put it in this place, with this species on it. o: see Turntable.show */
  async show(place, o) {
    this.shown = o;
    if (this.el.parentElement !== place) place.append(this.el);
    this.loading ??= import('../../render/models/turntable.js').then(({ Turntable }) => (this.table = new Turntable(this.canvas)));
    await this.loading;
    if (this.shown !== o || !this.el.isConnected) return;
    this.table.show(o);
    this.stop ??= everyFrame((dt) => this.#step(dt));
  }

  /** false: its page is gone. */
  #step(dt) {
    if (this.el.isConnected) return void (this.inView && !this.el.closest('[inert]') && this.table.update(dt));
    this.table.clear();
    this.stop = null;
    return false;
  }
}
