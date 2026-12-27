// Which movement counts as walked, and whether you go faster than a walk for a while.

import { haversineM } from '../base/geo.js';

/** 'walk' | 'run' | 'bike' | 'vehicle'. rules: CONFIG.MOVEMENT.BANDS */
export function speedBand(mps, rules) {
  if (!(mps >= 0)) return 'walk'; // not known: NaN
  if (mps <= rules.WALK_MAX) return 'walk';
  if (mps <= rules.RUN_MAX) return 'run';
  if (mps <= rules.BIKE_MAX) return 'bike';
  return 'vehicle';
}

const MOVING_MPS = 0.4; // slower is GPS noise

export const isMoving = (mps) => mps > MOVING_MPS;

export class DistanceTracker {
  /** @param {object} rules  CONFIG.MOVEMENT */
  constructor(rules) {
    this.rules = rules;
    this.from = null; // {lat, lng} where the last step ended, whether it counted or not
    this.at = 0; // …and when (ms)
    this.band = 'walk'; // how you go now…
    this.fastSince = 0; // …and since when that's faster than a walk (ms); 0: it isn't
  }

  /**
   * Where you are now: call it often.
   * @param {number} speedMps  only for fastHint(): a step has an average speed of its own
   * @param {number} now  ms, of any steady clock
   * @returns {{metres:number, band:string}|null}  what to credit
   */
  update(lat, lng, speedMps, now) {
    const M = this.rules;
    this.band = speedBand(speedMps, M.BANDS);
    if (this.band === 'walk') this.fastSince = 0;
    else this.fastSince ||= now;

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

  /** The band you're in, once you've been faster than a walk for FAST_HINT_S; else null. */
  fastHint(now) {
    return this.fastSince && now - this.fastSince > this.rules.FAST_HINT_S * 1000 ? this.band : null;
  }
}
