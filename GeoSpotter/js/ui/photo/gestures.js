// What a finger does on the photo screen: a tap takes the photo, and so does a circle, the moment it closes. Nothing else: to walk round the animal or come
// closer there are wheels (dial.js), so a line is always a drawing. While one finger draws, others don't count: one turns a wheel, or it's the side of your hand. One that only rests there makes way.

import { CONFIG } from '../../config.js';
import { Stroke } from '../../core/photo/circle.js';
import { keepFinger } from '../base/motion.js';

const TAP_MOVE_PX = 12; // a press that stays within this is a tap, however long it takes
const WHEEL_PX = 600; // a mouse's wheel turned this much takes the lens from wide to close

/**
 * @param {HTMLElement} el
 * @param {{ready:() => boolean, press:() => object, tap:(seen:object) => void, release:() => void, line:(stroke:Stroke|null) => void,
 *          circle:(stroke:Stroke) => void, zoom:(d:number) => void}} on
 *   press: a finger comes down; what it returns goes to tap() if the press turns out to be one. If it doesn't: release();
 *   line: it draws one, from now on; null: it's gone, and it was no circle; circle: it was
 */
export function photoGestures(el, on) {
  let line = null; // {id: the finger's, x, y: where it came down, stroke, seen, tap: it may still be one}
  /** Where the finger has been since the last time: on a slow phone that's more than one place. */
  const add = (e) => {
    const side = Math.min(innerWidth, innerHeight);
    const all = e.getCoalescedEvents?.() || [];
    for (const { clientX, clientY } of all.length ? all : [e]) line.stroke.add(clientX / side, clientY / side);
  };
  /** It's gone, and it was nothing. */
  const drop = () => {
    if (line?.tap) on.release();
    else if (line) on.line(null);
    line = null;
  };

  el.addEventListener('pointerdown', (e) => {
    if (line && !line.tap && !e.isPrimary) return;
    drop(); // one that rests there, or that lifted while the screen was closing
    if (!on.ready() || e.button > 0) return;
    keepFinger(el, e);
    line = { id: e.pointerId, x: e.clientX, y: e.clientY, stroke: new Stroke(CONFIG.SNAP.CIRCLE), seen: on.press(), tap: true };
    add(e);
  });

  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== line?.id) return;
    add(e);
    const { stroke } = line;
    if (line.tap) {
      if (Math.hypot(e.clientX - line.x, e.clientY - line.y) <= TAP_MOVE_PX) return;
      line.tap = false;
      on.release();
      on.line(stroke);
    }
    if (!stroke.closed) return;
    line = null; // where the finger goes from here means nothing
    on.circle(stroke);
  });

  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== line?.id) return;
    const { tap, seen, stroke } = line;
    if (!tap && !stroke.enough) return drop();
    line = null;
    if (!tap) on.circle(stroke);
    else if (seen) on.tap(seen);
  });

  el.addEventListener('pointercancel', (e) => {
    if (e.pointerId === line?.id) drop();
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
