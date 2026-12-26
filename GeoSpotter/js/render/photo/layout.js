// Where things go around the subject for one encounter: the water and its shore, the park path, the crop rows.
// In reference metres (the camera's opening distance is 12 of them), so a beetle and a deer get the same
// picture; `scale` turns them into scene metres. The Unity app's PhotoLayout.

import { clamp, TAU } from '../../core/base/maths.js';
import { seeded } from '../base/noise.js';

export class Layout {
  /** @param {object} s the style; o: {scale, subjectRadius, subjectHeight (scene m), clearRadius (ref m), aquatic, swimmer, seed} */
  constructor(s, o) {
    const r = seeded(o.seed + 31);
    this.scale = Math.max(0.05, o.scale);
    this.seed = o.seed >>> 0;
    this.water = s.waterKind;
    this.subjectRadius = clamp(o.subjectRadius / this.scale, 0.6, 4);
    this.subjectHeight = o.subjectHeight / this.scale;
    this.clearRadius = o.clearRadius;
    const a = r() * TAU;
    this.shore = [Math.cos(a), Math.sin(a)];
    const [dx, dz] = this.shore;
    this.waterCentre = [0, 0];
    this.waterRadius = 0;
    this.shoreDistance = 0;
    if (this.water === 'lake') {
      this.waterRadius = 72; // aquatic animals 14 m out from one shore; others on the bank, the water just in front
      const k = o.aquatic ? -(this.waterRadius - 14) : this.waterRadius + 4;
      this.waterCentre = [dx * k, dz * k];
    } else if (this.water === 'pond') {
      this.waterRadius = 15 + r() * 6;
      const k = o.aquatic ? -(this.waterRadius - 6) : this.waterRadius + 4 + r() * 4;
      this.waterCentre = [dx * k, dz * k];
    } else if (this.water === 'sea') {
      this.shoreDistance = o.swimmer ? -6 : 5 + r() * 4; // fish swim in it, the rest stand on the beach
    }
    const p = r() * TAU;
    this.pathRadius = 26 + r() * 14;
    const pd = this.pathRadius + 5 + r() * 6; // the park path passes 5–11 m away
    this.pathCentre = [Math.cos(p) * pd, Math.sin(p) * pd];
    const rows = r() * Math.PI;
    this.rows = [Math.cos(rows), Math.sin(rows)];
    this.hillTurn = r() * TAU;
    this.mountainTurn = r() * TAU;
  }

  /** How far a point (reference metres) is from the water: positive on land, negative in the water. */
  land(x, z) {
    if (this.water === 'pond' || this.water === 'lake') return Math.hypot(x - this.waterCentre[0], z - this.waterCentre[1]) - this.waterRadius - this.wobble(x, z);
    if (this.water === 'sea') {
      const along = -x * this.shore[1] + z * this.shore[0];
      return this.seaShore(along) - (x * this.shore[0] + z * this.shore[1]);
    }
    return 1e6;
  }

  wobble(x, z) {
    return this.#wave(Math.atan2(z - this.waterCentre[1], x - this.waterCentre[0]), 1);
  }

  seaShore(along) {
    return this.shoreDistance + this.#wave(along * 0.05, 0.6);
  }

  #wave(a, k) {
    return (Math.sin(a * 3 + (this.seed % 7)) * 1.6 + Math.sin(a * 7 + (this.seed % 11)) * 0.7) * k;
  }

  path(x, z) {
    return Math.abs(Math.hypot(x - this.pathCentre[0], z - this.pathCentre[1]) - this.pathRadius);
  }
}
