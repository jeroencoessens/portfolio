// What fingers, mouse and wheel do on the photo screen: a tap takes the photo; a drag that goes along the lens turns it, and letting go takes the photo
// as well; any other drag walks around the animal (sideways) or zooms (up and down); a pinch or the wheel zooms.

import { RAD } from '../../core/base/maths.js';
import { wrapPi } from '../../core/base/geo.js';

const TAP_MOVE_PX = 12; // a press that moves less than this is a tap, however long it takes
const DEG_PER_PX = 0.4; // sideways: degrees walked around the animal
const DRAG_PX = 320; // up or down: this far takes the lens from wide to close…
const PINCH_PX = 260; // …and so do two fingers moving this far apart…
const WHEEL_PX = 600; // …or the wheel turning this much
const HUB_PX = 26; // a finger this near the middle doesn't turn the lens: there it goes round too fast

/**
 * @param {HTMLElement} el
 * @param {{ready:() => boolean, press:() => object, tap:(seen:object) => void, release:() => void, orbit:(deg:number) => void, zoom:(d:number) => void,
 *          grips:(x:number, y:number) => {x:number, y:number}|null, turn:(deg:number) => void, turned:(lifted:boolean) => void}} on
 *   press: a finger comes down; what it returns goes to tap() if the press turns out to be one. If it doesn't: release();
 *   grips: is this on the lens? Then where its middle is; turned: the finger lifts, or something came between (false)
 */
export function photoGestures(el, on) {
  const fingers = new Map();
  let press = null; // may still become a tap
  let lens = null; // what the finger turns round: {x, y, angle}
  let spread = 0; // how far two fingers are apart
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const angleOf = ({ x, y }, middle) => Math.atan2(y - middle.y, x - middle.x);
  const release = () => {
    if (press) on.release();
    if (lens) on.turned(false);
    press = lens = null;
  };

  /** It's a drag. Along the lens? Then it turns that, from where the finger came down. */
  const drag = ({ middle, x, y }, finger) => {
    release();
    if (!middle) return;
    const angle = angleOf({ x, y }, middle);
    const [dx, dy] = [finger.x - x, finger.y - y];
    if (Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) > Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle))) lens = { ...middle, angle };
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers.clear(); // the first finger: any other left here lifted while the screen was closing
    if (!on.ready() || e.button > 0) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic event, or the finger is already gone */
    }
    const [x, y] = [e.clientX, e.clientY];
    fingers.set(e.pointerId, { x, y });
    if (fingers.size === 1) press = { x, y, moved: 0, seen: on.press(), middle: on.grips(x, y) };
    else {
      release();
      spread = apart();
    }
  });

  el.addEventListener('pointermove', (e) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const dx = e.clientX - finger.x;
    const dy = e.clientY - finger.y;
    finger.x = e.clientX;
    finger.y = e.clientY;
    if (fingers.size === 2) {
      const now = apart();
      on.zoom((now - spread) / PINCH_PX);
      spread = now;
      return;
    }
    if (press) {
      press.moved += Math.hypot(dx, dy);
      if (press.moved <= TAP_MOVE_PX) return;
      drag(press, finger);
    }
    if (lens) {
      if (Math.hypot(finger.x - lens.x, finger.y - lens.y) < HUB_PX) return;
      const angle = angleOf(finger, lens);
      on.turn(wrapPi(angle - lens.angle) / RAD);
      lens.angle = angle;
      return;
    }
    on.orbit(dx * DEG_PER_PX);
    on.zoom(-dy / DRAG_PX);
  });

  el.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    const { seen } = press || {};
    const turned = !!lens;
    press = lens = null;
    if (seen) on.tap(seen);
    if (turned) on.turned(true);
  });

  el.addEventListener('pointercancel', (e) => {
    fingers.delete(e.pointerId);
    release();
  });

  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (on.ready()) on.zoom(-e.deltaY / WHEEL_PX);
    },
    { passive: false }
  );
}
