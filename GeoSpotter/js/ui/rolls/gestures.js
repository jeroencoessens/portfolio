// The finger, the mouse, the wheel and the phone's own tilt, for whatever is on the stage (roll-view.js): the pouches or the
// strip. They take down(x, y), move(dx, dy, seconds, x, y), up(), tap(x, y) and hover(−1…1, −1…1).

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
    const touch = { id: null };
    el.addEventListener('pointerdown', (e) => {
      if (touch.id !== null) return;
      on.touched();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* a pointer that's gone already */
      }
      Object.assign(touch, { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, start: e.timeStamp, far: 0 });
      on.active()?.down(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      if (touch.id === null && e.pointerType === 'mouse') on.active()?.hover(...this.#fromMiddle(el, e));
      if (e.pointerId !== touch.id) return;
      const [dx, dy] = [e.clientX - touch.x, e.clientY - touch.y];
      touch.far += Math.hypot(dx, dy);
      on.active()?.move(dx, dy, (e.timeStamp - touch.at) / 1000, e.clientX, e.clientY);
      Object.assign(touch, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    });
    const up = (e) => {
      if (e.pointerId !== touch.id) return;
      touch.id = null;
      on.active()?.up();
      if (e.type === 'pointerup' && touch.far < TAP_PX && e.timeStamp - touch.start < TAP_MS) on.active()?.tap(e.clientX, e.clientY);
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
   * (services/gps-provider.js); nothing is asked here. How you hold it slowly becomes the new "straight".
   */
  listen() {
    let level = null;
    this.hear = ({ beta, gamma }) => {
      if (beta === null) return;
      level ??= { beta, gamma };
      level.beta += (beta - level.beta) * 0.01;
      level.gamma += (gamma - level.gamma) * 0.01;
      const by = (degrees) => Math.max(-1, Math.min(1, degrees / LEAN_DEG));
      this.on.lean({ x: by(gamma - level.gamma), y: by(level.beta - beta) });
    };
    addEventListener('deviceorientation', this.hear);
  }

  deafen() {
    removeEventListener('deviceorientation', this.hear);
  }
}
