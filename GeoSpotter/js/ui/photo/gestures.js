// What fingers, mouse and wheel do on the photo screen: a tap takes the photo; a drag walks around the animal
// (sideways) or zooms (up and down); a pinch or the wheel zooms.

const TAP_MOVE_PX = 12; // a press that moves less than this…
const TAP_MAX_MS = 600; // …and is shorter than this is a tap
const DEG_PER_PX = 0.4; // sideways: degrees walked around the animal
const DRAG_PX = 320; // up or down: this far takes the lens from wide to close…
const PINCH_PX = 260; // …and so do two fingers moving this far apart…
const WHEEL_PX = 600; // …or the wheel turning this much

/**
 * @param {HTMLElement} el
 * @param {{ready:() => boolean, press:() => object, tap:(seen:object) => void, orbit:(deg:number) => void, zoom:(d:number) => void}} on
 *   press: a finger comes down; what it returns goes to tap() if the press turns out to be one
 */
export function photoGestures(el, on) {
  const fingers = new Map();
  let press = null; // may still become a tap
  let spread = 0; // how far two fingers are apart
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers.clear(); // the first finger: any other left here lifted while the screen was closing
    if (!on.ready() || e.button > 0) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic event, or the finger is already gone */
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) press = { at: performance.now(), moved: 0, seen: on.press() };
    else {
      press = null;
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
    if (press) press.moved += Math.hypot(dx, dy);
    if (press && press.moved <= TAP_MOVE_PX) return;
    on.orbit(dx * DEG_PER_PX);
    on.zoom(-dy / DRAG_PX);
  });

  el.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    if (press && press.moved <= TAP_MOVE_PX && performance.now() - press.at < TAP_MAX_MS) on.tap(press.seen);
    press = null;
  });

  el.addEventListener('pointercancel', (e) => {
    fingers.delete(e.pointerId);
    press = null;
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
