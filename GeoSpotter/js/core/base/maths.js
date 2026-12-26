// The smallest sums, shared by everything.

/** Not below `lo`, not above `hi`. */
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

export const TAU = 2 * Math.PI; // all the way round
export const RAD = Math.PI / 180; // from degrees to radians
