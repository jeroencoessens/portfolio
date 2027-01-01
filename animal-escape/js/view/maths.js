/** 0 before `from` and 1 after `to`, gradually in between. `to` may also be less than `from`. */
export function ramp(x, from, to) {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
/** Goes past its goal and comes back, like something that pops up. From 0 to 1. */
export const popUp = (t) => t + Math.sin(t * Math.PI) * 0.28;
