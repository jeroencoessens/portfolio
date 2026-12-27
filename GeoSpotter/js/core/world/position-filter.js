// GPS smoothing: a Kalman filter of position and velocity, north and east. Both share one covariance, because GPS accuracy is a circle.
// The velocity lets you walk on between fixes: without it you'd dash to each one and stop.

import { clamp } from '../base/maths.js';
import { haversineM, bearingDeg, metersPerDegree } from '../base/geo.js';

const STANDING_MPS = 0.5;

export class PositionFilter {
  /**
   * @param {{accelNoiseMps2:number, maxAcceptedAccuracyM:number}} o
   *   accelNoiseMps2: how fast you can speed up or turn: lower is smoother, but later in a turn; maxAcceptedAccuracyM: after a good fix, worse ones
   *   than this are ignored
   */
  constructor({ accelNoiseMps2, maxAcceptedAccuracyM }) {
    this.qa = accelNoiseMps2;
    this.maxAcceptedAccuracyM = maxAcceptedAccuracyM;
    this.reset();
  }

  reset() {
    this.lat = 0;
    this.lng = 0;
    this.vN = 0; // m/s north
    this.vE = 0; // m/s east
    this.P = null; // the covariance: {pp: position, pv, vv: velocity}; null = no estimate yet
    this.timestamp = 0; // of the last fix, by its own clock (ms)
    this.receivedAt = 0; // …and by ours, for predict()
    this.courseDeg = null;
    this.courseAnchor = null;
    this.bestAccuracyM = Infinity;
  }

  get hasEstimate() {
    return this.P !== null;
  }

  /** The error of the position in metres, 1 sigma. */
  get accuracyM() {
    return this.P ? Math.sqrt(this.P.pp) : Infinity;
  }

  get speedMps() {
    return Math.hypot(this.vN, this.vE);
  }

  /**
   * @param {{lat:number, lng:number, accuracy:number, timestamp:number}} fix
   * @returns {boolean} false: too poor, ignored
   */
  update({ lat, lng, accuracy, timestamp }, now = Date.now()) {
    const acc = Math.max(1, Number.isFinite(accuracy) ? accuracy : 50);

    // After a good fix, ignore very poor ones (from Wi-Fi or a phone mast).
    if (this.hasEstimate && acc > this.maxAcceptedAccuracyM && this.bestAccuracyM <= this.maxAcceptedAccuracyM) {
      return false;
    }
    this.bestAccuracyM = Math.min(this.bestAccuracyM, acc);

    const dt = this.hasEstimate ? (timestamp - this.timestamp) / 1000 : 0;
    // The first fix, or a gap so long that the old motion means nothing.
    if (!this.hasEstimate || dt > 30) {
      this.lat = lat;
      this.lng = lng;
      this.vN = 0;
      this.vE = 0;
      this.P = { pp: acc * acc, pv: 0, vv: 4 }; // velocity unknown: ± 2 m/s
      this.timestamp = timestamp;
      this.receivedAt = now;
      this.courseAnchor = { lat, lng };
      return true;
    }

    // Predict: P = F·P·Fᵀ + Q, where Q is white-noise acceleration.
    if (dt > 0) {
      const m = metersPerDegree(this.lat);
      this.lat += (this.vN * dt) / m.lat;
      this.lng += (this.vE * dt) / m.lng;
      const q = this.qa * this.qa;
      const { pp, pv, vv } = this.P;
      this.P = {
        pp: pp + 2 * dt * pv + dt * dt * vv + (q * dt ** 3) / 3,
        pv: pv + dt * vv + (q * dt * dt) / 2,
        vv: vv + q * dt,
      };
    }

    // Update: the variance of the fix is its accuracy².
    const m = metersPerDegree(this.lat);
    const dN = (lat - this.lat) * m.lat;
    const dE = (lng - this.lng) * m.lng;
    const { pp, pv, vv } = this.P;
    const s = pp + acc * acc;
    const kp = pp / s; // gain for position
    const kv = pv / s; // gain for velocity
    this.lat += (kp * dN) / m.lat;
    this.lng += (kp * dE) / m.lng;
    this.vN += kv * dN;
    this.vE += kv * dE;
    this.P = { pp: (1 - kp) * pp, pv: (1 - kp) * pv, vv: Math.max(1e-4, vv - kv * pv) };
    this.timestamp = Math.max(this.timestamp, timestamp);
    this.receivedAt = now;

    // From fix to fix the direction is mostly noise, so it's measured over clearly more than the error.
    const baseline = Math.max(5, 1.5 * this.accuracyM);
    if (haversineM(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng) > baseline) {
      this.courseDeg = bearingDeg(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng);
      this.courseAnchor = { lat: this.lat, lng: this.lng };
    }
    return true;
  }

  /** Which way you go (degrees), by the phone, else by the fixes. null: slower than minMps, where neither can tell. */
  courseOf({ heading, speed }, minMps) {
    if (heading !== null && (speed ?? this.speedMps) >= minMps) return heading;
    return this.speedMps >= minMps ? this.courseDeg : null;
  }

  /** Where you probably are now, for drawing only; null before the first fix. Below STANDING_MPS the velocity is mostly noise. */
  predict(maxAheadS, now = Date.now()) {
    if (!this.hasEstimate) return null;
    if (this.speedMps < STANDING_MPS) return { lat: this.lat, lng: this.lng };
    const dt = clamp((now - this.receivedAt) / 1000, 0, maxAheadS);
    const m = metersPerDegree(this.lat);
    return { lat: this.lat + (this.vN * dt) / m.lat, lng: this.lng + (this.vE * dt) / m.lng };
  }
}
