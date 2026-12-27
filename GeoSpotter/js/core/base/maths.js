// The smallest sums, and the order of text.

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

/**
 * Where x is on stops [[at, value], …]: this share of the way from one value to the next. Before the first or past the last: that one.
 * @returns {{from:*, to:*, share:number}}
 */
export function along(stops, x) {
  const i = stops.findIndex(([at]) => x <= at);
  if (i <= 0) return { from: stops.at(i)[1], to: stops.at(i)[1], share: 0 };
  const [[a, from], [b, to]] = [stops[i - 1], stops[i]];
  return { from, to, share: (x - a) / (b - a) };
}

/** For sorting text: by plain code units, the same in every language. */
export const inCodeOrder = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const TAU = 2 * Math.PI;
export const RAD = Math.PI / 180; // degrees × this = radians
