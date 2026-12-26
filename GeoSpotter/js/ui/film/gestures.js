// The finger, the mouse, the wheel and the phone's own tilt, for whatever is on the stage (roll-view.js): the pouches or the
// strip. They take down(x, y), move(dx, dy, seconds, x, y), up(rested), tap(x, y) and hover(−1…1, −1…1).

import { clamp } from '../../core/base/maths.js';
import { reduceMotion } from '../base/motion.js';

const TAP_PX = 9; // further than this, or longer…
const TAP_MS = 450; // …and it isn't a tap
const REST_MS = 80; // it lay still this long before it let go: then it doesn't fling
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
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* a pointer that's gone already */
      }
      Object.assign(touch, { id: e.pointerId, what: on.active(), x: e.clientX, y: e.clientY, at: e.timeStamp, start: e.timeStamp, far: 0 });
      touch.what?.down(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      if (touch.id === null && e.pointerType === 'mouse') on.active()?.hover(...this.#fromMiddle(el, e));
      if (e.pointerId !== touch.id) return;
      const [dx, dy] = [e.clientX - touch.x, e.clientY - touch.y];
      touch.far += Math.hypot(dx, dy);
      touch.what?.move(dx, dy, (e.timeStamp - touch.at) / 1000, e.clientX, e.clientY);
      Object.assign(touch, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    });
    const up = (e) => {
      if (e.pointerId !== touch.id) return;
      touch.id = null;
      touch.what?.up(e.timeStamp - touch.at > REST_MS);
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

  /** Where the mouse is, −1…1 from the middle: the light follows it. */
  #fromMiddle(el, e) {
    const { width, height } = el.getBoundingClientRect();
    const by = Math.min(width, height) * 0.4;
    return [(e.clientX - width / 2) / by, (height / 2 - e.clientY) / by];
  }

  /**
   * The light moves when you lean the phone. On an iPhone only if you let the game use the compass when it started
   * (services/world/gps-provider.js); nothing is asked here. How you hold it slowly becomes the new "straight".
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
