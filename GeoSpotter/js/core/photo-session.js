// One encounter in the photo game: where the focus ring is, how nervous the animal gets, its moments, the
// berry, and what each Snap makes of it. The screen (ui/photo/photo-game.js) draws this and passes in what the
// player does; the rules it runs on are in core/photo.js and CONFIG.SNAP. Its clock is update(dt), its luck is `rand`.
// Port 1:1.

import { smoothingFactor } from './geo.js';
import { bonusesFor, escapeChance, nervousnessStep, orbitMoving, ringFor, ringScale, shotTier } from './photo.js';

export class PhotoSession {
  /**
   * @param {{rarity:number, plant:boolean, calm?:number, rules:object, berry:object, rand?:() => number}} o
   *   plant: studied, not stalked (core/groups.js isStill); calm: the buddy's startle factor (core/buddy.js)
   *   rules = CONFIG.SNAP, berry = CONFIG.BERRY_EFFECT
   */
  constructor({ rarity, plant, calm = 1, rules, berry, rand = Math.random }) {
    this.R = rules;
    this.B = berry;
    this.rand = rand;
    this.rarity = rarity;
    this.plant = plant;
    this.calm = calm;
    ({ speed: this.speed, window: this.window } = ringFor({ rarity }, plant, rules));
    this.angle = plant ? 0 : Math.PI / 2; // animals: at its widest and closing in, so the first meeting comes in under a second
    this.t = 0; // seconds since it opened
    this.zoom = rules.START_ZOOM; // 0 wide … 1 close
    this.nervous = plant ? 0 : rules.NERVOUS.START; // 0…1
    this.orbit = 0; // degrees walked around it since the last frame
    this.orbitSpeed = 0; // degrees per second, smoothed
    this.moving = 0; // …as 0…1 (orbitMoving)
    this.momentUntil = -1;
    this.nextMoment = rules.MOMENT_FIRST_S;
    this.berried = false;
    this.misses = 0;
    this.readyAt = 0; // the shutter rests a moment after a miss
    this.startled = false;
    this.seen = []; // {t, d}: how far the ring was from the target in the last frames (RING.GRACE_S)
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

  /** A frame of dt seconds. Returns true when a moment starts. */
  update(dt) {
    const R = this.R;
    this.t += dt;
    this.angle += dt * this.speed;
    this.seen.push({ t: this.t, d: this.distance });
    while (this.seen.length > 2 && this.t - this.seen[0].t > R.RING.GRACE_S) this.seen.shift();
    if (dt > 0) {
      this.orbitSpeed += (this.orbit / dt - this.orbitSpeed) * smoothingFactor(R.NERVOUS.MOVE_SMOOTH, dt);
      this.orbit = 0;
      this.moving = orbitMoving(this.orbitSpeed, R);
    }
    if (this.plant) return false;
    this.nervous = nervousnessStep(this.nervous, this, dt, R);
    if (this.t < this.nextMoment || this.startled) return false;
    // Now and then it strikes a pose, unless it's too nervous.
    const [from, to] = R.MOMENT_EVERY_S;
    const poses = !this.restless;
    if (poses) this.momentUntil = this.t + R.MOMENT_S * (this.berried ? this.B.MOMENT : 1);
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
    this.zoom = Math.min(1, Math.max(0, this.zoom + d));
    return this.closeup && !was;
  }

  /** Offer a berry (one per encounter, animals only): it calms down and the ring slows and is easier to meet. */
  offerBerry() {
    if (this.plant || this.berried) return false;
    this.berried = true;
    this.speed *= this.B.SPEED; // the ring carries on from where it is, only slower
    this.window *= this.B.WINDOW;
    this.nervous *= this.R.NERVOUS.BERRY;
    this.momentUntil = -1;
    this.nextMoment = this.t + this.B.MOMENT_IN_S;
    return true;
  }

  /** What the player sees right now: the ring at its best in the last moments, and whether it poses. */
  aim() {
    const d = this.seen.reduce((best, frame) => Math.min(best, frame.d), Infinity);
    return { d: d === Infinity ? this.distance : d, moment: this.t < this.momentUntil + this.R.MOMENT_GRACE_S };
  }

  /**
   * A Snap: which shot it is (tier null = blurry; then the shutter rests a moment and the animal gets uneasy).
   * @param {{d:number, moment:boolean}} aim  aim() when the finger came down
   * @param {{film:{window:number}, light:boolean}} o  light: goodLight() of core/photo.js
   */
  snap(aim, { film, light }) {
    const tier = shotTier(aim.d, this.focusWindow(film), this.plant);
    if (tier) return { tier, bonuses: bonusesFor({ moment: aim.moment, zoom: this.zoom, light }, this.plant, this.R) };
    this.misses++;
    this.readyAt = this.t + this.R.RING.MISS_COOLDOWN_MS / 1000;
    this.nervous = Math.min(1, this.nervous + this.R.NERVOUS.MISS);
    return { tier: null, bonuses: [] };
  }

  /** Does it startle as the shutter clicks? Then the shot is lost, and settle() is due after SNAP.STARTLE_S. */
  startles(tier, film) {
    const { rarity, berried, calm, nervous, plant } = this;
    this.startled = this.rand() < escapeChance({ rarity, tier, filmEscape: film.escape, berried, calm, nervous, plant }, this.R, this.B.ESCAPE);
    return this.startled;
  }

  /** It has settled after a startle, a little more on edge: you can try again. */
  settle() {
    this.startled = false;
    this.nervous = Math.min(1, this.nervous + this.R.NERVOUS.STARTLE);
  }
}
