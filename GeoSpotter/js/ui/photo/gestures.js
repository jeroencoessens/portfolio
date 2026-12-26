// What fingers, mouse and wheel do on the photo screen: a tap takes the photo, and so does a circle, the moment it closes; any other drag walks around
// the animal (sideways) or zooms (up and down); a pinch or the wheel zooms. A circle starts like a drag, so until it's clear which of the two it is, what
// you see hardly moves: then it catches up, or goes back (core/photo/circle.js).

import { CONFIG } from '../../config.js';
import { Stroke } from '../../core/photo/circle.js';

const TAP_MOVE_PX = 12; // a press that moves less than this is a tap, however long it takes
const DEG_PER_PX = 0.4; // sideways: degrees walked around the animal
const DRAG_PX = 320; // up or down: this far takes the lens from wide to close…
const PINCH_PX = 260; // …and so do two fingers moving this far apart…
const WHEEL_PX = 600; // …or the wheel turning this much
const FOLLOWS = { drag: 1, circle: 0, null: 0.15 }; // how much of the finger's way the view goes along, by what it looks like (Stroke.is)…
const CATCHES_UP = 0.3; // …and how much nearer to that it gets each time the finger moves

/**
 * @param {HTMLElement} el
 * @param {{ready:() => boolean, press:() => object, tap:(seen:object) => void, release:() => void, line:(stroke:Stroke|null) => void,
 *          circle:(stroke:Stroke) => void, orbit:(deg:number) => void, zoom:(d:number) => void}} on
 *   press: a finger comes down; what it returns goes to tap() if the press turns out to be one. If it doesn't: release();
 *   line: it draws one, from now on; null: it's gone, and it was no circle; circle: it was
 */
export function photoGestures(el, on) {
  const fingers = new Map();
  let line = null; // of one finger: {x, y: where it began, stroke, seen, moved, tap: it may still be one, follows, went: how far the view went along}
  let spread = 0; // how far two fingers are apart
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  /** Where the finger has been since the last time: on a slow phone that's more than one place. */
  const add = (e) => {
    const side = Math.min(innerWidth, innerHeight);
    const all = e.getCoalescedEvents?.() || [];
    for (const { clientX, clientY } of all.length ? all : [e]) line.stroke.add(clientX / side, clientY / side);
  };
  const view = (dx, dy) => {
    on.orbit(dx * DEG_PER_PX);
    on.zoom(-dy / DRAG_PX);
  };
  /** Something else happens: whatever it was going to be, it isn't any more. */
  const drop = () => {
    if (line?.tap) on.release();
    else if (line) on.line(null);
    line = null;
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.isPrimary) fingers.clear(); // the first finger: any other left here lifted while the screen was closing
    if (!on.ready() || e.button > 0) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic event, or the finger is already gone */
    }
    const finger = { x: e.clientX, y: e.clientY };
    fingers.set(e.pointerId, finger);
    drop();
    if (fingers.size === 1) {
      line = { ...finger, stroke: new Stroke(CONFIG.SNAP.CIRCLE), seen: on.press(), moved: 0, tap: true, follows: 0, went: { x: 0, y: 0 } };
      add(e);
    } else spread = apart();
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
    if (!line) return view(dx, dy); // what's left of a pinch
    add(e);
    line.moved += Math.hypot(dx, dy);
    if (line.tap) {
      if (line.moved <= TAP_MOVE_PX) return;
      line.tap = false;
      on.release();
      on.line(line.stroke);
    }
    const { stroke, went } = line;
    if (stroke.closed) {
      fingers.delete(e.pointerId); // where it goes from here means nothing
      line = null;
      return on.circle(stroke);
    }
    line.follows += (FOLLOWS[stroke.is] - line.follows) * CATCHES_UP;
    line.went = { x: (finger.x - line.x) * line.follows, y: (finger.y - line.y) * line.follows };
    view(line.went.x - went.x, line.went.y - went.y);
  });

  el.addEventListener('pointerup', (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size || !line) return;
    const { tap, seen, stroke } = line;
    if (!tap && !stroke.enough) return drop();
    line = null;
    if (!tap) on.circle(stroke);
    else if (seen) on.tap(seen);
  });

  el.addEventListener('pointercancel', (e) => {
    fingers.delete(e.pointerId);
    drop();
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
