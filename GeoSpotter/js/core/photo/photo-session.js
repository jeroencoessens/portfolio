// One encounter in the photo game: where the focus ring is, how nervous the animal gets, its moments, the lens in your hand,
// and what each Snap makes of it. The screen (ui/photo/photo-game.js) draws this and passes in what the
// player does; the rules it runs on are in core/photo/photo.js and CONFIG.SNAP. Its clock is update(dt), its luck is `rand`.
// Port 1:1.

import { clamp } from '../base/maths.js';
import { smoothingFactor } from '../base/geo.js';
import { atEase, beatOf, bonusesFor, chanceOf, develop, nervousnessStep, orbitMoving, ringAt, shotTier, windowOf } from './photo.js';

export class PhotoSession {
  /**
   * @param {{rarity:number, approach:string, plant:boolean, shy?:number, calm?:number, daylight?:string, rules:object, rand?:() => number}} o
   *   approach: how it wants to be photographed (data/wildlife/types.js); plant: studied, not stalked (core/wildlife/groups.js isStill);
   *   shy: 1–5 (core/wildlife/shyness.js); calm: what your buddy adds (core/walking/buddy.js); rules = CONFIG.SNAP
   */
  constructor({ rarity, approach, plant, shy = 1, calm = 1, daylight = 'day', rules, rand = Math.random }) {
    Object.assign(this, { rarity, approach, plant, shy, calm, daylight, rand });
    this.R = rules;
    this.window = windowOf(rarity, plant, rules);
    this.t = 0; // seconds since it opened
    this.zoom = rules.START_ZOOM; // 0 wide … 1 close
    this.nervous = plant ? 0 : rules.NERVOUS.START; // 0…1
    this.ease = !plant; // it has been at ease all this time
    this.scented = false; // you smell of the place
    this.orbit = 0; // degrees walked around it since the last frame
    this.orbitSpeed = 0; // degrees per second, smoothed
    this.moving = 0; // …as 0…1 (orbitMoving)
    this.momentUntil = -1;
    this.nextMoment = rules.MOMENT_FIRST_S;
    this.turned = 0; // degrees a finger turned the lens, either way…
    this.byHand = false; // …and once that's all the way round
    this.misses = 0;
    this.readyAt = 0; // the shutter rests a moment after a miss
    this.stillUntil = 0; // the ring stands still: a finger is down, or you see what a shot made of it
    this.seen = []; // {t, d, phase}: how far the ring was from the line in the last frames (RING.GRACE_S)
    this.#beat();
  }

  /** The ring comes in (again), as fast as its heart beats now. */
  #beat() {
    this.phase = 0;
    this.beat = beatOf(this, this.plant, this.R);
  }

  /** The ring's size next to the line's: 1 when they meet. */
  get ring() {
    return ringAt(this.phase, this.plant, this.R);
  }

  /** How far the ring is from the line now. */
  get distance() {
    return Math.abs(this.ring - 1);
  }

  /** It strikes a pose right now. */
  get moment() {
    return this.t < this.momentUntil;
  }

  get closeup() {
    return !this.plant && this.zoom >= this.R.CLOSEUP_ZOOM;
  }

  /** Nervous enough to show a warning. */
  get edgy() {
    return this.nervous > this.R.NERVOUS.EDGY;
  }

  /** Too nervous to strike a pose: it fidgets. */
  get restless() {
    return this.nervous >= this.R.NERVOUS.NO_MOMENT;
  }

  /** Can you take a shot now? */
  get ready() {
    return this.t >= this.readyAt;
  }

  /**
   * How likely it is that a photo comes out sharp, 0…1. Without `shot`: one you'd take now, however you time it (the colour of the ring).
   * @param {{film:{sure:number, dark:number}, light:boolean}} o  film: ITEMS[id].film; light: goodLight() of core/photo/photo.js
   * @param {{moment?:boolean, tier?:string}} [shot]
   */
  chance({ film, light }, { moment = this.moment, tier } = {}) {
    const { rarity, shy, plant, nervous, calm, daylight, scented, byHand: hand } = this;
    return chanceOf({ rarity, shy, plant, nervous, calm, daylight, scented, hand, film, light, moment, tier }, this.R);
  }

  /** From now on it's this nervous. Once its heart isn't green any more, you weren't as careful as you could be. */
  #feel(nervous) {
    this.nervous = Math.min(1, nervous);
    if (!atEase(this.nervous, this.R)) this.ease = false;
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
    // Now and then it strikes a pose, unless it's too nervous.
    const [from, to] = R.MOMENT_EVERY_S;
    const poses = !this.restless;
    if (poses) this.momentUntil = this.t + R.MOMENT_S;
    this.nextMoment = this.t + from + this.rand() * (to - from);
    return poses;
  }

  /** Walk around it by this many degrees (either way). */
  orbitBy(deg) {
    this.orbit += Math.abs(deg);
  }

  /** Zoom in (or out, negative). Returns true when it just became a close-up. */
  zoomBy(d) {
    const was = this.closeup;
    this.zoom = clamp(this.zoom + d);
    return this.closeup && !was;
  }

  /** A finger turns the lens by this many degrees; turning back undoes it. Returns true when it just came all the way round. */
  turnBy(deg) {
    const { TURN_DEG, SLACK } = this.R.HAND;
    const was = this.byHand;
    this.turned = clamp(this.turned + deg, -TURN_DEG, TURN_DEG);
    const share = Math.abs(this.turned) / TURN_DEG;
    this.byHand = share >= 1 || (was && share > SLACK);
    return this.byHand && !was;
  }

  /** The lens turns back. */
  letGo() {
    this.turned = 0;
    this.byHand = false;
  }

  /** You smell of the place now, not of yourself: it calms down, minds you less from here on, and soon looks up. */
  scent() {
    const { CALM, POSES_IN_S } = this.R.SCENT;
    this.scented = true;
    this.nervous = Math.min(this.nervous, CALM);
    this.nextMoment = Math.min(this.nextMoment, this.t + POSES_IN_S);
  }

  /**
   * A finger comes down (or, by hand, lifts). The ring stops where you saw it (at its best of the last moments: screen and finger lag) until the finger
   * lifts (snap) or turns out to do something else (release), so what you see is what counts. Returns that, or null while the shutter rests.
   */
  hold() {
    if (!this.ready) return null;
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
   * A Snap, and all that comes of it: which shot it is, and whether it held still. The ring stays where it was: for good after a shot (or until settle()),
   * for a moment after a miss.
   * @param {{d:number, moment:boolean}} aim  hold()
   * @param {{film:object, light:boolean}} o  as in chance()
   * @returns {{tier:string|null, late?:boolean, bonuses:string[], sharp?:boolean, steps?:number}}
   *   tier null: you missed the ring (late: it was past the line), the shutter rests a moment and the animal gets uneasy; sharp, steps: develop()
   */
  snap(aim, { film, light }) {
    const { plant, byHand: hand } = this;
    const tier = shotTier(aim.d, this.window, { plant, hand }, this.R);
    const shot = tier && {
      tier,
      bonuses: bonusesFor({ ease: this.ease, moment: aim.moment, zoom: this.zoom, light, hand }, plant, this.R),
      ...develop(this.rand(), this.chance({ film, light }, { moment: aim.moment, tier }), this.R),
    };
    this.letGo();
    if (shot) return shot;
    this.misses++;
    this.readyAt = this.stillUntil = this.t + this.R.RING.MISS_COOLDOWN_MS / 1000;
    this.#feel(this.nervous + this.R.NERVOUS.MISS);
    return { tier: null, late: this.ring < 1, bonuses: [] };
  }

  /** It had moved, and that photo is lost: it heard you, and the ring comes in anew. */
  settle() {
    this.#feel(this.nervous + this.R.NERVOUS.MOVED);
    this.#beat();
    this.release();
  }
}
