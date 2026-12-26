// Small helpers for timed and animated UI, for fingers, and a buzz in your hand.

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The player asked their device for less motion. */
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/** An element keeps getting this finger's moves, also when it leaves it. */
export function keepFinger(el, { pointerId }) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* it's gone already, or it was no real one */
  }
}

/** Haptic tick (Android; iOS Safari has no vibrate). Browsers block it until the user has tapped the page. */
export const buzz = (pattern) => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(pattern);
