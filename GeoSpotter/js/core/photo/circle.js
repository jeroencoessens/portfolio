// A line drawn with a finger: how far round it goes, and how round it is. Lengths are in parts of the narrow side of the screen.

import { RAD, clamp } from '../base/maths.js';
import { wrapPi } from '../base/geo.js';

/**
 * The circle that fits these points best (least squares, Kåsa's method); null: they're on one line.
 * @param {{x:number, y:number}[]} points
 * @returns {{x:number, y:number, r:number, off:number, turned:number}|null}
 *   off: how far the points are off it (rms), in parts of its radius; turned: degrees, going along them from the first to the last
 */
export function fitCircle(points) {
  const n = points.length;
  const [mx, my] = ['x', 'y'].map((k) => points.reduce((sum, p) => sum + p[k], 0) / n);
  let [uu, uv, vv, uz, vz] = [0, 0, 0, 0, 0];
  for (const { x, y } of points) {
    const [u, v] = [x - mx, y - my];
    const z = u * u + v * v;
    uu += u * u;
    uv += u * v;
    vv += v * v;
    uz += u * z;
    vz += v * z;
  }
  const flat = uu * vv - uv * uv;
  if (flat <= 1e-9 * (uu + vv) ** 2) return null;
  const a = (uz * vv - vz * uv) / (2 * flat);
  const b = (vz * uu - uz * uv) / (2 * flat);
  const [x, y, r] = [mx + a, my + b, Math.sqrt(a * a + b * b + (uu + vv) / n)];
  const off = Math.sqrt(points.reduce((sum, p) => sum + (Math.hypot(p.x - x, p.y - y) - r) ** 2, 0) / n) / r;
  const angles = points.map((p) => Math.atan2(p.y - y, p.x - x));
  const turned = angles.reduce((sum, angle, i) => (i ? sum + wrapPi(angle - angles[i - 1]) : 0), 0) / RAD;
  return { x, y, r, off, turned };
}

export class Stroke {
  /** @param {object} rules  CONFIG.SNAP.CIRCLE */
  constructor(rules) {
    this.R = rules;
    this.points = []; // evenly spread
    this.length = 0;
    this.fit = null; // fitCircle(points)
  }

  /** The finger is here now. A quick one skips a lot, so what's in between is filled in, until the line is closed or LONGEST. */
  add(x, y) {
    const { STEP, LONGEST } = this.R;
    const from = this.points.at(-1);
    if (!from) this.points.push({ x, y });
    else {
      const far = Math.hypot(x - from.x, y - from.y);
      for (let at = STEP; at <= far && !this.closed && this.length < LONGEST; at += STEP) {
        this.points.push({ x: from.x + ((x - from.x) * at) / far, y: from.y + ((y - from.y) * at) / far });
        this.length += STEP;
        this.fit = fitCircle(this.points);
      }
    }
  }

  /** How round it is so far, 0…1. */
  get round() {
    return this.fit ? clamp(1 - this.R.SLOPE * this.fit.off) : 0;
  }

  /** How far round it is, 0…1; of a scribble 0. */
  get share() {
    return this.round && this.fit.r >= this.R.SMALLEST ? Math.min(1, Math.abs(this.fit.turned) / 360) : 0;
  }

  get closed() {
    return this.share === 1;
  }

  /** Does it count when the finger lifts here? */
  get enough() {
    return this.share >= this.R.ENOUGH;
  }

  /** 0…1, in whole percents: what you read is what counts. */
  get grade() {
    return Math.round(this.round * this.share * 100) / 100;
  }
}
