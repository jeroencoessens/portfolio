// GPS smoothing: a small constant-velocity Kalman filter.
//
// State per axis (north, east): position + velocity. Both axes share one 2×2
// covariance because GPS accuracy is a circle, so the maths stays tiny:
//
//   predict (dt):  pos += vel·dt;  P = F·P·Fᵀ + Q   (Q = white-noise acceleration, ACCEL_NOISE_MPS2²)
//   update (fix):  gain from P and the fix's accuracy²; pulls position and velocity
//
// Why velocity matters: phones report about one fix per second. With a position-only
// filter the avatar dashes to each new fix and stops, a stop-start shuffle that the
// locked camera turns into whole-screen jitter. Tracking velocity lets the view
// extrapolate between fixes (predict()) so walking looks like walking.
//
// Course (direction of travel) is measured from the filtered track over a baseline
// longer than the GPS error, so standing still never spins the avatar.

import { haversineM, bearingDeg, metersPerDegree } from './geo.js';

export class PositionFilter {
  /**
   * @param {object} o
   * @param {number} [o.accelNoiseMps2=1]  how hard we believe the player can speed up / turn (m/s²).
   *   Lower = smoother but slower to react to a turn.
   * @param {number} [o.maxAcceptedAccuracyM=120]  fixes worse than this are ignored once we had a good one
   */
  constructor({ accelNoiseMps2 = 1, maxAcceptedAccuracyM = 120 } = {}) {
    this.qa = accelNoiseMps2;
    this.maxAcceptedAccuracyM = maxAcceptedAccuracyM;
    this.reset();
  }

  reset() {
    this.lat = 0;
    this.lng = 0;
    this.vN = 0; // velocity north, m/s
    this.vE = 0; // velocity east, m/s
    this.P = null; // {pp, pv, vv}: position var (m²), pos/vel covariance, velocity var; null = no estimate
    this.timestamp = 0; // fix time (ms) of the last update
    this.receivedAt = 0; // local Date.now() of the last update, for predict()
    this.courseDeg = null;
    this.courseAnchor = null;
    this.bestAccuracyM = Infinity;
  }

  get hasEstimate() {
    return this.P !== null;
  }

  /** Estimated 1-sigma error of the filtered position, in metres. */
  get accuracyM() {
    return this.P ? Math.sqrt(this.P.pp) : Infinity;
  }

  get speedMps() {
    return Math.hypot(this.vN, this.vE);
  }

  /**
   * Feed a raw fix. Returns false if the fix was rejected.
   * @param {{lat:number, lng:number, accuracy:number, timestamp:number}} fix
   */
  update({ lat, lng, accuracy, timestamp }, now = Date.now()) {
    const acc = Math.max(1, Number.isFinite(accuracy) ? accuracy : 50);

    // Once we've had a reasonable fix, ignore very poor ones (Wi-Fi/cell fallbacks).
    if (this.hasEstimate && acc > this.maxAcceptedAccuracyM && this.bestAccuracyM <= this.maxAcceptedAccuracyM) {
      return false;
    }
    this.bestAccuracyM = Math.min(this.bestAccuracyM, acc);

    const dt = this.hasEstimate ? (timestamp - this.timestamp) / 1000 : 0;
    // First fix, or a gap so long (tunnel, app in background) that the old motion means nothing.
    if (!this.hasEstimate || dt > 30) {
      this.lat = lat;
      this.lng = lng;
      this.vN = 0;
      this.vE = 0;
      this.P = { pp: acc * acc, pv: 0, vv: 4 }; // velocity unknown: ±2 m/s
      this.timestamp = timestamp;
      this.receivedAt = now;
      this.courseAnchor = { lat, lng };
      return true;
    }

    // --- predict ---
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

    // --- update with the fix (position measurement, variance = accuracy²) ---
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

    // Course (direction of travel): fix-to-fix bearings are mostly noise, so only
    // measure it once we've moved clearly further than the position error.
    const baseline = Math.max(5, 1.5 * this.accuracyM);
    if (haversineM(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng) > baseline) {
      this.courseDeg = bearingDeg(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng);
      this.courseAnchor = { lat: this.lat, lng: this.lng };
    }
    return true;
  }

  /**
   * Where the player probably is *now*, extrapolated from the last fix along the
   * estimated velocity (for drawing only; game logic uses the filtered fix).
   * Below `minSpeedMps` the velocity is mostly noise, so we don't extrapolate.
   */
  predict(now = Date.now(), { maxAheadS = 2, minSpeedMps = 0.5 } = {}) {
    if (!this.hasEstimate) return null;
    const speed = this.speedMps;
    if (speed < minSpeedMps) return { lat: this.lat, lng: this.lng };
    const dt = Math.min(maxAheadS, Math.max(0, (now - this.receivedAt) / 1000));
    const m = metersPerDegree(this.lat);
    return { lat: this.lat + (this.vN * dt) / m.lat, lng: this.lng + (this.vE * dt) / m.lng };
  }
}
