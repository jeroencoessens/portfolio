// What moves like a weight on a spring: the film, the pouches, and the light on them.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A value that lies still. x: where it is; v: how fast it goes; to: where it wants to be. */
export const still = (x = 0) => ({ x, v: 0, to: x });

/**
 * Let it follow `to`, for dt seconds.
 * @param {number} stiff  how fast  @param {number} damp  1 = without swinging
 * @returns {boolean} whether it moved
 */
export function spring(s, dt, stiff, damp) {
  for (let left = dt; left > 0; left -= 1 / 120) {
    const t = Math.min(left, 1 / 120);
    s.v += ((s.to - s.x) * stiff * stiff - 2 * damp * stiff * s.v) * t;
    s.x += s.v * t;
  }
  if (Math.abs(s.to - s.x) < 1e-4 && Math.abs(s.v) < 1e-3) {
    const moved = s.x !== s.to;
    s.x = s.to;
    s.v = 0;
    return moved;
  }
  return true;
}
