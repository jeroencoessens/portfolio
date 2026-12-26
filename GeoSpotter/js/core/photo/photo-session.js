// One encounter in the photo game: where the focus ring is, how nervous the animal gets, its moments,
// and what each Snap makes of it. The screen (ui/photo/photo-game.js) draws this and passes in what the
// player does; the rules it runs on are in core/photo/photo.js and CONFIG.SNAP. Its clock is update(dt), its luck is `rand`.
// Port 1:1.

import { clamp } from '../base/maths.js';
import { smoothingFactor } from '../base/geo.js';
import { atEase, bonusesFor, escapeChance, nervousnessStep, orbitMoving, ringFor, ringScale, shotTier } from './photo.js';

export class PhotoSession {
  /**
   * @param {{rarity:number, approach:string, plant:boolean, calm?:number, rules:object, rand?:() => number}} o
   *   approach: how it wants to be photographed (data/wildlife/types.js); plant: studied, not stalked (core/wildlife/groups.js isStill);
   *   calm: the buddy's startle factor (core/walking/buddy.js); rules = CONFIG.SNAP
   */
  constructor({ rarity, approach, plant, calm = 1, rules, rand = Math.random }) {
    this.R = rules;
    this.rand = rand;
    this.rarity = rarity;
    this.approach = approach;
    this.plant = plant;
    this.calm = calm;
    ({ speed: this.speed, window: this.window } = ringFor({ rarity, approach }, plant, rules));
    this.angle = plant ? 0 : Math.PI / 2; // animals: at its widest and closing in, so the first meeting comes in under a second
    this.t = 0; // seconds since it opened
    this.zoom = rules.START_ZOOM; // 0 wide … 1 close
    this.nervous = plant ? 0 : rules.NERVOUS.START; // 0…1
    this.ease = !plant; // it has been at ease all this time
    this.orbit = 0; // degrees walked around it since the last frame
    this.orbitSpeed = 0; // degrees per second, smoothed
    this.moving = 0; // …as 0…1 (orbitMoving)
    this.momentUntil = -1;
    this.nextMoment = rules.MOMENT_FIRST_S;
    this.misses = 0;
    this.readyAt = 0; // the shutter rests a moment after a miss
    this.stillUntil = 0; // the ring stands still: a finger is down, or you see what a shot made of it
    this.startled = false;
    this.seen = []; // {t, d, angle}: how far the ring was from the target in the last frames (RING.GRACE_S)
  }

  /** The ring's size next to the target ring: 1 when they meet. */
  get ring() {
    return ringScale(this.angle, this.plant, this.R);
  }

  /** How far the ring is from the target now. */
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
    return !this.startled && this.t >= this.readyAt;
  }

  /** The focus window with this film in ({window, escape}, ITEMS[id].film). */
  focusWindow(film) {
    return this.window * film.window;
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
    if (this.t >= this.stillUntil) this.angle += dt * this.speed;
    this.seen.push({ t: this.t, d: this.distance, angle: this.angle });
    while (this.seen.length > 2 && this.t - this.seen[0].t > R.RING.GRACE_S) this.seen.shift();
    if (dt > 0) {
      this.orbitSpeed += (this.orbit / dt - this.orbitSpeed) * smoothingFactor(R.NERVOUS.MOVE_SMOOTH, dt);
      this.orbit = 0;
      this.moving = orbitMoving(this.orbitSpeed, R);
    }
    if (this.plant) return false;
    this.#feel(nervousnessStep(this.nervous, this, dt, R));
    if (this.t < this.nextMoment || this.startled) return false;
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

  /**
   * A finger comes down. The ring stops where you saw it (at its best of the last moments: screen and finger lag) until the finger lifts
   * (snap) or turns out to do something else (release), so what you see is what counts. Returns that, or null while the shutter rests.
   */
  hold() {
    if (!this.ready) return null;
    const { d, angle } = this.seen.reduce((best, frame) => (frame.d < best.d ? frame : best), { d: this.distance, angle: this.angle });
    this.angle = angle;
    this.stillUntil = Infinity;
    return { d, moment: this.t < this.momentUntil + this.R.MOMENT_GRACE_S };
  }

  /** It wasn't a shot: the ring breathes on. */
  release() {
    this.stillUntil = this.readyAt;
  }

  /**
   * A Snap: which shot it is (tier null = blurry; then the shutter rests a moment and the animal gets uneasy). The ring stays where it was:
   * for good after a shot, for that moment after a miss.
   * @param {{d:number, moment:boolean}} aim  hold() when the finger came down
   * @param {{film:{window:number}, light:boolean}} o  light: goodLight() of core/photo/photo.js
   */
  snap(aim, { film, light }) {
    const tier = shotTier(aim.d, this.focusWindow(film), this.plant);
    if (tier) return { tier, bonuses: bonusesFor({ ease: this.ease, moment: aim.moment, zoom: this.zoom, light }, this.plant, this.R) };
    this.misses++;
    this.readyAt = this.stillUntil = this.t + this.R.RING.MISS_COOLDOWN_MS / 1000;
    this.#feel(this.nervous + this.R.NERVOUS.MISS);
    return { tier: null, bonuses: [] };
  }

  /** Does it startle as the shutter clicks? Then the shot is lost, and settle() is due after SNAP.STARTLE_S. */
  startles(tier, film) {
    const { rarity, calm, nervous, plant } = this;
    this.startled = this.rand() < escapeChance({ rarity, tier, filmEscape: film.escape, calm, nervous, plant }, this.R);
    if (this.startled) this.ease = false;
    return this.startled;
  }

  /** It has settled after a startle, a little more on edge: you can try again, and the ring closes in anew. */
  settle() {
    this.startled = false;
    this.angle = Math.PI / 2;
    this.release();
    this.#feel(this.nervous + this.R.NERVOUS.STARTLE);
  }
}
