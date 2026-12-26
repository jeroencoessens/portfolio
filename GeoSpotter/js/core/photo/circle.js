// A line drawn on the photo screen with a finger: what it looks like so far (a circle, or a drag that walks around the animal or zooms), how far
// round it is, and how round, next to a perfect circle. The screen says where the finger is in parts of its narrow side, so a circle is graded the same
// on every screen. The numbers: CONFIG.SNAP.CIRCLE. What a circle does for the photo: core/photo/photo.js shotOf. Port 1:1.

import { RAD, clamp } from '../base/maths.js';
import { wrapPi } from '../base/geo.js';

/**
 * The circle that fits these points best (least squares, Kåsa's way), or null: they're on one line.
 * @param {{x:number, y:number}[]} points
 * @returns {{x:number, y:number, r:number, off:number, turned:number}|null}
 *   off: how far the points are off it, on average (rms), in parts of its radius; turned: degrees from the first to the last one, going along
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

/** How much a line bends, in radians: the angle between its first half and its second. Going round a circle that's half of how far it went. */
function bendOf(points) {
  const middle = Math.floor(points.length / 2);
  const [a, b, c] = [1, middle, points.length - 2].map((at) => {
    const near = points.slice(at - 1, at + 2); // three together: a finger trembles
    return { x: near.reduce((sum, p) => sum + p.x, 0) / near.length, y: near.reduce((sum, p) => sum + p.y, 0) / near.length };
  });
  return Math.abs(wrapPi(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x)));
}

export class Stroke {
  /** @param {object} rules  CONFIG.SNAP.CIRCLE */
  constructor(rules) {
    this.R = rules;
    this.points = []; // evenly spread along it
    this.length = 0;
    this.fit = null; // the circle it's nearest to (fitCircle)
    this.is = null; // 'circle', 'drag', or null: it's too short to tell
  }

  /** The finger is here now. A quick one skips a lot: what's in between is filled in. Once it's all the way round nothing changes any more. */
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
        this.is = this.#look();
      }
    }
  }

  #look() {
    const { TELL, SETTLED, SMALLEST, WIDEST, ROUGH, LONGEST } = this.R;
    if (this.length < TELL) return null;
    if (!this.fit || this.length >= LONGEST) return 'drag';
    if (this.share >= SETTLED) return 'circle';
    const { r, off, turned } = this.fit;
    const bends = 2 * bendOf(this.points) >= this.length / WIDEST; // the fit alone would find a circle in the trembling of a straight line
    const rough = ROUGH[0] + (ROUGH[1] - ROUGH[0]) * (Math.min(360, Math.abs(turned)) / 360) ** 2; // any bend is a bit of a circle, so it's strict at first
    return bends && r >= SMALLEST && r <= WIDEST && off <= rough ? 'circle' : 'drag';
  }

  /** How far round it is, 0…1. */
  get share() {
    return this.is === 'circle' ? Math.min(1, Math.abs(this.fit.turned) / 360) : 0;
  }

  /** It's all the way round. */
  get closed() {
    return this.share === 1;
  }

  /** The finger lifts: is it far enough round to be a circle? */
  get enough() {
    return this.share >= this.R.ENOUGH;
  }

  /** How round it is so far, 0…1: 1 is a perfect circle. */
  get round() {
    return this.is === 'circle' ? clamp(1 - this.R.SLOPE * this.fit.off) : 0;
  }

  /** …and as a whole, in whole percents (what you read is what counts): what's missing lowers it. */
  get grade() {
    return Math.round(this.round * this.share * 100) / 100;
  }
}
