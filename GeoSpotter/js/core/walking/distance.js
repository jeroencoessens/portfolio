// Which movement counts as walked distance. The web can only count while the game is open; a
// native app should feed health data straight into Movement.credit() instead. Pure; port 1:1.
//   • credited in steps of at least STEP_M
//   • a step of JUMP_M or more at once is a GPS jump, a teleport or a hidden page: not walked
//   • slower than MIN_SPEED_MPS on average is drift while standing still: not walked
//   • the speed band (walk / run / bike / vehicle) decides how much counts (core/walking/movement.js)
// Also notices running or biking for a while (the "fast" pill).

import { haversineM } from '../base/geo.js';

/** Speed band from metres per second. rules = CONFIG.MOVEMENT.BANDS */
export function speedBand(mps, rules) {
  if (!(mps >= 0)) return 'walk';
  if (mps <= rules.WALK_MAX) return 'walk';
  if (mps <= rules.RUN_MAX) return 'run';
  if (mps <= rules.BIKE_MAX) return 'bike';
  return 'vehicle';
}

export class DistanceTracker {
  /** @param {object} rules  CONFIG.MOVEMENT */
  constructor(rules) {
    this.rules = rules;
    this.from = null; // {lat, lng} of the last counted point
    this.at = 0; // when (ms)
    this.fastSince = 0; // when the current fast band started (ms), 0 = walking
    this.fastBand = null;
  }

  /**
   * Feed the current position often (every frame is fine).
   * @param {number} speedMps  the current speed (for the fast pill)
   * @param {number} now       ms, any steady clock
   * @returns {{metres:number, band:string}|null}  distance to credit, or null
   */
  update(lat, lng, speedMps, now) {
    const M = this.rules;
    const band = speedBand(speedMps, M.BANDS);
    if (band === 'walk') this.fastSince = 0;
    else if (!this.fastSince || band !== this.fastBand) this.fastSince = now;
    this.fastBand = band;

    if (!this.from) {
      this.from = { lat, lng };
      this.at = now;
      return null;
    }
    const d = haversineM(this.from.lat, this.from.lng, lat, lng);
    if (d < M.STEP_M) return null;
    const secs = Math.max(0.001, (now - this.at) / 1000);
    this.from = { lat, lng };
    this.at = now;
    if (d >= M.JUMP_M) return null;
    const avg = d / secs;
    if (avg < M.MIN_SPEED_MPS) return null;
    return { metres: d, band: speedBand(avg, M.BANDS) };
  }

  /** 'run' | 'bike' | 'vehicle' once above walking pace for FAST_HINT_S, else null. */
  fastHint(now) {
    return this.fastSince && now - this.fastSince > this.rules.FAST_HINT_S * 1000 ? this.fastBand : null;
  }
}
