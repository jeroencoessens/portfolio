// The finger, the mouse, the wheel and the phone's own tilt, for what's on the stage: the pouches or the strip. Those take down(x, y),
// move(dx, dy, seconds, x, y), up(vx, vy) in px/s, tap(x, y) and hover(x, y), which is from the middle.

import { clamp } from '../../core/base/maths.js';
import { REST_MS, keepFinger } from '../base/motion.js';
import { reduceMotion } from '../../render/base/motion.js';

const TAP_PX = 9; // further than this, or longer…
const TAP_MS = 450; // …and it isn't a tap
const WHEEL_MS = 260; // one frame per turn of the wheel, however long it spins
const LEAN_DEG = 22; // the phone this far over = the light all the way to the side

export class Gestures {
  /**
   * @param {HTMLElement} el
   * @param {{active:() => object, touched:Function, wheel:(way:number) => void, lean:(at:{x:number, y:number}) => void}} on
   *   active(): what the finger is on; touched(): the first moment of every touch
   */
  constructor(el, on) {
    this.on = on;
    const touch = { id: null }; // and `what` it's on: that gets all of it, also when something else comes on the stage halfway
    el.addEventListener('pointerdown', (e) => {
      if (touch.id !== null || e.button > 0) return;
      on.touched();
      keepFinger(el, e);
      Object.assign(touch, { id: e.pointerId, what: on.active(), x: e.clientX, y: e.clientY, at: e.timeStamp, start: e.timeStamp, far: 0, vx: 0, vy: 0 });
      touch.what?.down(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      if (touch.id === null && e.pointerType === 'mouse') on.active()?.hover(...this.#fromMiddle(el, e));
      if (e.pointerId !== touch.id) return;
      const [dx, dy] = [e.clientX - touch.x, e.clientY - touch.y];
      const seconds = Math.max(0.004, (e.timeStamp - touch.at) / 1000);
      touch.far += Math.hypot(dx, dy);
      touch.vx += (dx / seconds - touch.vx) * 0.4;
      touch.vy += (dy / seconds - touch.vy) * 0.4;
      touch.what?.move(dx, dy, seconds, e.clientX, e.clientY);
      Object.assign(touch, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    });
    const up = (e) => {
      if (e.pointerId !== touch.id) return;
      touch.id = null;
      const rested = e.timeStamp - touch.at > REST_MS;
      touch.what?.up(rested ? 0 : touch.vx, rested ? 0 : touch.vy);
      if (e.type === 'pointerup' && touch.far < TAP_PX && e.timeStamp - touch.start < TAP_MS) touch.what?.tap(e.clientX, e.clientY);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    let wheeled = 0;
    el.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) < 12 || e.timeStamp - wheeled < WHEEL_MS) return;
        wheeled = e.timeStamp;
        on.wheel(Math.sign(e.deltaY));
      },
      { passive: true }
    );
  }

  /** Where the mouse is, from the middle: 1 is 40 % of the narrow side. */
  #fromMiddle(el, e) {
    const { width, height } = el.getBoundingClientRect();
    const by = Math.min(width, height) * 0.4;
    return [(e.clientX - width / 2) / by, (height / 2 - e.clientY) / by];
  }

  /**
   * The light moves when you lean the phone; how you hold it slowly becomes the new "straight". On an iPhone only if you allowed the compass
   * when the game started: nothing is asked here.
   */
  listen() {
    let level = null;
    this.hear = ({ beta, gamma }) => {
      if (beta === null || reduceMotion()) return;
      level ??= { beta, gamma };
      const forth = beta - level.beta; // its top comes towards you
      const aside = gamma - level.gamma; // it turns to the right
      level.beta += forth * 0.01;
      level.gamma += aside * 0.01;
      const turned = (screen.orientation.angle * Math.PI) / 180; // on its side, the one is the other
      const [c, s] = [Math.cos(turned), Math.sin(turned)];
      const by = (degrees) => clamp(degrees / LEAN_DEG, -1, 1);
      this.on.lean({ x: by(aside * c + forth * s), y: by(aside * s - forth * c) });
    };
    addEventListener('deviceorientation', this.hear);
  }

  deafen() {
    removeEventListener('deviceorientation', this.hear);
  }
}
