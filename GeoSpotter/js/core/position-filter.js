// GPS smoothing: a minimal 2D Kalman filter with a shared variance for lat and lng.
//
// Each fix comes with an accuracy (1-sigma radius in metres). The filter keeps an
// estimate plus its variance; between fixes the variance grows with
// PROCESS_NOISE² · dt (the player may have moved), and every new fix is blended
// in with gain K = P / (P + accuracy²). A precise fix pulls hard, a sloppy fix
// barely moves the estimate, so a 60 m cell-tower jump doesn't teleport the avatar.
//
// The filter only smooths *data*. The rendered avatar is interpolated separately
// (see main.js) so it glides between fixes instead of stepping once a second.

import { haversineM, bearingDeg } from './geo.js';

export class PositionFilter {
  constructor({ processNoiseMps = 3, maxAcceptedAccuracyM = 120 } = {}) {
    this.q = processNoiseMps;
    this.maxAcceptedAccuracyM = maxAcceptedAccuracyM;
    this.reset();
  }

  reset() {
    this.lat = 0;
    this.lng = 0;
    this.variance = -1; // < 0 means "no estimate yet"
    this.timestamp = 0;
    this.speedMps = 0;
    this.courseDeg = null; // direction of travel derived from filtered positions
    this.courseAnchor = null;
    this.bestAccuracyM = Infinity;
  }

  get hasEstimate() {
    return this.variance >= 0;
  }

  /** Estimated 1-sigma error of the filtered position, in metres. */
  get accuracyM() {
    return this.variance < 0 ? Infinity : Math.sqrt(this.variance);
  }

  /**
   * Feed a raw fix. Returns false if the fix was rejected.
   * @param {{lat:number, lng:number, accuracy:number, timestamp:number}} fix
   */
  update({ lat, lng, accuracy, timestamp }) {
    const acc = Math.max(1, Number.isFinite(accuracy) ? accuracy : 50);

    // Once we've had a reasonable fix, ignore very poor ones (Wi-Fi/cell fallbacks).
    if (this.hasEstimate && acc > this.maxAcceptedAccuracyM && this.bestAccuracyM <= this.maxAcceptedAccuracyM) {
      return false;
    }
    this.bestAccuracyM = Math.min(this.bestAccuracyM, acc);

    if (!this.hasEstimate) {
      this.lat = lat;
      this.lng = lng;
      this.variance = acc * acc;
      this.timestamp = timestamp;
      return true;
    }

    const dt = Math.max(0, (timestamp - this.timestamp) / 1000);
    if (dt > 0) this.variance += dt * this.q * this.q;

    const prevLat = this.lat;
    const prevLng = this.lng;
    const k = this.variance / (this.variance + acc * acc);
    this.lat += k * (lat - this.lat);
    this.lng += k * (lng - this.lng);
    this.variance = (1 - k) * this.variance;
    this.timestamp = timestamp;

    // Speed from the filtered track (smoothed again so it doesn't jitter).
    if (dt > 0) {
      const moved = haversineM(prevLat, prevLng, this.lat, this.lng);
      this.speedMps = this.speedMps * 0.6 + (moved / dt) * 0.4;
    }

    // Course (direction of travel): fix-to-fix bearings are mostly noise, so only
    // measure it once we've moved clearly further than the position error.
    if (!this.courseAnchor) this.courseAnchor = { lat: this.lat, lng: this.lng };
    const baseline = Math.max(5, 1.5 * this.accuracyM);
    if (haversineM(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng) > baseline) {
      this.courseDeg = bearingDeg(this.courseAnchor.lat, this.courseAnchor.lng, this.lat, this.lng);
      this.courseAnchor = { lat: this.lat, lng: this.lng };
    }
    return true;
  }
}
