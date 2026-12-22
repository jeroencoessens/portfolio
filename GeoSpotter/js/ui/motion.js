// Small helpers for timed and animated UI.

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The player asked their device for less motion. */
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Restart a CSS animation class on an element.
 * @param {string[]} [group]  classes that animate the same thing: only one of them can play at a time
 */
export function replay(el, cls, group = []) {
  el.classList.remove(cls, ...group);
  void el.offsetWidth;
  el.classList.add(cls);
}
