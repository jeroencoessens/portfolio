/** All the way round, in radians. */
export const TAU = Math.PI * 2;
/** Slow at both ends. From 0 to 1. */
export const soft = (t) => t * t * (3 - 2 * t);
/** 0 before `from` and 1 after `to`, gradually in between. `to` may also be less than `from`. */
export const ramp = (x, from, to) => soft(Math.max(0, Math.min(1, (x - from) / (to - from))));
/** The shortest way from `a` to `b` on something that is `round` long, like a full turn. Less than 0 is back. */
export function wayTo(a, b, round) {
  const half = round / 2;
  return ((((b - a + half) % round) + round) % round) - half;
}
