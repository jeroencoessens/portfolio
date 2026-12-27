// Small helpers for time, animation, fingers and vibration.

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Every frame: step(seconds since the last one, now), until it says false.
 * @returns {() => void} stops it
 */
export function everyFrame(step) {
  let last = performance.now();
  let id = requestAnimationFrame(function frame(now) {
    id = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (step(dt, now) === false) cancelAnimationFrame(id);
  });
  return () => cancelAnimationFrame(id);
}

/**
 * Restart a CSS animation class on an element.
 * @param {string[]} [group]  classes that animate the same thing: only one of them can play at a time
 */
export function replay(el, cls, group = []) {
  el.classList.remove(cls, ...group);
  void el.offsetWidth;
  el.classList.add(cls);
}

export const REST_MS = 80; // a finger that lay still this long before it let go has no speed

/** The element keeps getting this finger's moves, also outside it. */
export function keepFinger(el, { pointerId }) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* it throws for a pointer that's gone, or that was never real */
  }
}

/** Vibrate. iOS Safari can't, and browsers block it until the first tap on the page. */
export const buzz = (pattern) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(pattern);
