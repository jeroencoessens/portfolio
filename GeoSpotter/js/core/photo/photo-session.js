// One encounter in the photo game, by the rules in core/photo/photo.js: the ring, the animal's nerves and moments, and what each shot becomes.
// Its clock is update(dt), its luck is `rand`.

import { clamp } from '../base/maths.js';
import { smoothingFactor } from '../base/geo.js';
import { atEase, beatOf, bonusesFor, chanceOf, develop, nervousnessStep, orbitMoving, ringAt, shotOf, windowOf } from './photo.js';

export class PhotoSession {
  /** shy: 1–5 (core/wildlife/shyness.js); calm: calmFactor() of core/walking/buddy.js; tries: see chanceOf(), and from here on it counts; rules: CONFIG.SNAP */
  constructor({ rarity, approach, plant, shy = 1, calm = 1, daylight = 'day', tries = 0, rules, rand = Math.random }) {
    Object.assign(this, { rarity, approach, plant, shy, calm, daylight, tries, rand });
    this.R = rules;
    this.window = windowOf(rarity, plant, rules);
    this.t = 0; // seconds since it opened
    this.zoom = rules.START_ZOOM; // 0 wide … 1 close
    this.nervous = plant ? 0 : rules.NERVOUS.START; // 0…1
    this.ease = !plant; // at ease all this time
    this.scented = false; // you used a scent
    this.orbit = 0; // degrees you walked round it since the last frame
    this.orbitSpeed = 0; // degrees per second, smoothed
    this.moving = 0; // …as 0…1
    this.momentUntil = -1;
    this.nextMoment = rules.MOMENT_FIRST_S;
    this.misses = 0;
    this.readyAt = 0; // the shutter rests until then
    this.stillUntil = 0; // the ring stands still until then
    this.seen = []; // {t, d, phase} of the frames of the last RING.GRACE_S; d: how far the ring was from the line
    this.#beat();
  }

  /** The ring comes in (again), at one pace until the next time. */
  #beat() {
    this.phase = 0;
    this.beat = beatOf(this, this.plant, this.R);
  }

  get ring() {
    return ringAt(this.phase, this.plant, this.R);
  }

  get distance() {
    return Math.abs(this.ring - 1);
  }

  /** Does it strike a pose now? */
  get moment() {
    return this.t < this.momentUntil;
  }

  /** …and how far it is with that, 0…1; null: it doesn't. */
  get posing() {
    return this.moment ? 1 - (this.momentUntil - this.t) / this.R.MOMENT_S : null;
  }

  get edgy() {
    return this.nervous > this.R.NERVOUS.EDGY;
  }

  get restless() {
    return this.nervous >= this.R.NERVOUS.NO_MOMENT;
  }

  get ready() {
    return this.t >= this.readyAt;
  }

  /**
   * How likely it is that a photo is sharp, 0…1. Without `sure`: one you'd take now, which is the colour of the ring.
   * film: ITEMS[id].film; light: goodLight(); sure: shotOf()
   */
  chance({ film, light }, { moment = this.moment, sure } = {}) {
    const { rarity, shy, plant, nervous, calm, daylight, scented, tries } = this;
    return chanceOf({ rarity, shy, plant, nervous, calm, daylight, scented, tries, film, light, moment, sure }, this.R);
  }

  #feel(nervous) {
    this.nervous = Math.min(1, nervous);
    if (!atEase(this.nervous, this.R)) this.ease = false; // for good
  }

  /** A frame of dt seconds. Returns true when a moment starts. */
  update(dt) {
    const R = this.R;
    this.t += dt;
    if (this.t >= this.stillUntil) {
      this.phase += dt / this.beat;
      if (this.phase >= 1) this.#beat();
    }
    this.seen.push({ t: this.t, d: this.distance, phase: this.phase });
    while (this.seen.length > 2 && this.t - this.seen[0].t > R.RING.GRACE_S) this.seen.shift();
    if (dt > 0) {
      this.orbitSpeed += (this.orbit / dt - this.orbitSpeed) * smoothingFactor(R.NERVOUS.MOVE_SMOOTH, dt);
      this.orbit = 0;
      this.moving = orbitMoving(this.orbitSpeed, R);
    }
    if (this.plant) return false;
    this.#feel(nervousnessStep(this.nervous, this, dt, R));
    if (this.t < this.nextMoment) return false;
    const [from, to] = R.MOMENT_EVERY_S;
    const poses = !this.restless;
    if (poses) this.momentUntil = this.t + R.MOMENT_S;
    this.nextMoment = this.t + from + this.rand() * (to - from);
    return poses;
  }

  orbitBy(deg) {
    this.orbit += Math.abs(deg);
  }

  zoomBy(d) {
    this.zoom = clamp(this.zoom + d);
  }

  scent() {
    const { CALM, POSES_IN_S } = this.R.SCENT;
    this.scented = true;
    this.nervous = Math.min(this.nervous, CALM);
    this.nextMoment = Math.min(this.nextMoment, this.t + POSES_IN_S);
  }

  /**
   * A finger comes down, or a circle closes: the ring stops at its best of the last GRACE_S (screen and finger lag) until snap() or release().
   * @returns {{d:number, moment:boolean}|null}  for snap(); null: the shutter rests, which it doesn't for a circle
   */
  hold(circle = false) {
    if (!this.ready && !circle) return null;
    const { d, phase } = this.seen.reduce((best, frame) => (frame.d < best.d ? frame : best), { d: this.distance, phase: this.phase });
    this.phase = phase;
    this.stillUntil = Infinity;
    return { d, moment: this.t < this.momentUntil + this.R.MOMENT_GRACE_S };
  }

  /** It wasn't a shot: the ring goes on. */
  release() {
    this.stillUntil = this.readyAt;
  }

  /**
   * Take the shot. After it the ring stands still until settle(), after a miss only while the shutter rests.
   * @param {{d:number, moment:boolean}} aim  hold()
   * @param {{film:object, light:boolean}} o  as in chance()
   * @param {number|null} [circle]  its grade, 0…1; null: a tap
   * @returns {{tier:string|null, late?:boolean, bonuses:string[], sharp?:boolean, steps?:number}}
   *   tier: null when you missed the ring (late: it was past the line); sharp, steps: develop()
   */
  snap({ d, moment }, { film, light }, circle = null) {
    const { plant, ease, zoom } = this;
    const { tier, beat, sure } = shotOf(d, this.window, { plant, circle }, this.R);
    if (tier) {
      const photo = develop(this.rand(), this.chance({ film, light }, { moment, sure }), this.R);
      if (!photo.sharp) this.tries++;
      return { tier, bonuses: bonusesFor({ ease, moment, zoom, light, circle, beat }, plant, this.R), ...photo };
    }
    this.tries++;
    this.misses++;
    this.readyAt = this.stillUntil = this.t + this.R.RING.MISS_COOLDOWN_MS / 1000;
    this.#feel(this.nervous + this.R.NERVOUS.MISS);
    return { tier: null, late: this.ring < 1, bonuses: [] };
  }

  /** The photo was blurred: the animal heard you, and the ring comes in anew. */
  settle() {
    this.#feel(this.nervous + this.R.NERVOUS.MOVED);
    this.#beat();
    this.release();
  }
}
