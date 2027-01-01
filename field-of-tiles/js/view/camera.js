/** Follows the player, zooms out and turns into a globe you can spin. */
import * as THREE from 'three';
import { turn } from '../sim/planet/vector.js';
import { calm } from './motion.js';

const CLOSEST = 7, DEFAULT = 13.6, FURTHEST = 75; // units from the player
const PITCH = [38, 58, 78]; // degrees, at each of those
const MOST_NORTH = 1.35; // radians from the equator, when you drag
const NORTH = 1.1; // the same, when the globe turns by itself
const CLOSER = 4; // how far you can zoom in on the globe
const TO_GLOBE = 1.5; // seconds
const LOOK = { out: 0.7, back: 0.55 }; // seconds, see lookAround()
const GLOBE_VIEW = 0.34; // half the height of the globe view at distance 1
const LEAST = 80; // pixels that stay free next to a menu

const { clamp, damp, degToRad, lerp, mapLinear, radToDeg, smoothstep } = THREE.MathUtils;
const smooth = (t) => smoothstep(t, 0, 1);

/** Direction to the north pole along the surface. */
function northAt(direction) {
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(direction, -direction.y);
  return north.lengthSq() > 1e-6 ? north.normalize() : new THREE.Vector3(0, 0, 1);
}

export class CameraRig {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.5, 6000);
    /** The height the player chose, and the current one. */
    this.wanted = DEFAULT;
    this.own = DEFAULT;
    /** A short look at the land around: `part` runs from 0 to 1 and back. */
    this.look = { part: 0, stay: 0, radius: 0 };
    /** The camera distance with everything included. */
    this.distance = DEFAULT;
    /** 0 = with the player, 1 = globe. `globe` is the target. */
    this.blend = 1;
    this.globe = true;
    /** How much of the globe view shows, 0 to 1. */
    this.overview = 1;
    /** The middle of the globe view, in radians. */
    this.lat = 0.4;
    this.lon = 0.25;
    this.facing = null;
    /** Zoom on the globe, its target, and the point that stays in place on the screen. */
    this.closerNow = 1;
    this.closer = 1;
    this.towards = null;
    this.spinSpeed = new THREE.Vector2();
    this.idleSpin = 0;
    this.shake = 0;
    /** Pixels covered by menus. */
    this.covered = { left: 0, right: 0, bottom: 0 };
    this.coveredNow = { left: 0, right: 0, bottom: 0 };
    this.size = new THREE.Vector2(1, 1);
  }

  resize(width, height) {
    this.size.set(width, height);
  }

  /** @param {{left:number, right:number, bottom:number}} covered in pixels @param {boolean} [now] without sliding */
  cover(covered, now = false) {
    Object.assign(this.covered, covered);
    if (now) Object.assign(this.coveredNow, covered);
  }

  /** @param {number} factor above 1 zooms out, below 1 zooms in */
  zoom(factor) {
    this.look.stay = 0;
    this.wanted = Math.max(CLOSEST, this.wanted * factor);
    if (this.wanted > FURTHEST) {
      this.wanted = FURTHEST * 0.55; // a comfortable height to come back to
      this.globe = true;
    }
  }

  /**
   * Zoom on the globe.
   * @param {number} factor as in zoom()
   * @param {number[]} [at] the place under the mouse or fingers, in degrees
   * @returns {boolean} false at the end of the range
   */
  closeIn(factor, at) {
    const before = this.closer;
    this.closer = clamp(before / factor, 1, CLOSER);
    if (this.closer === before) return false;
    this.towards = at && this.closer > before ? at.map(degToRad) : null;
    if (this.towards) this.facing = null;
    return true;
  }

  /**
   * Zoom out for a moment to show the land around the player.
   * @param {number} radius in world units
   * @param {number} stay seconds
   */
  lookAround(radius, stay) {
    if (!calm() && !this.globe) Object.assign(this.look, { radius, stay });
  }

  /** Is it showing you around right now? */
  get showing() {
    return this.look.stay > 0 || this.look.part > 0.02;
  }

  /** Turn the globe by dragging. */
  drag(dx, dy) {
    const k = 1.4 / Math.min(this.size.x, this.size.y) / this.closerNow;
    this.facing = this.towards = null;
    this.spinSpeed.set(-dx * k * 20, dy * k * 20);
    this.lon -= dx * k;
    this.lat = clamp(this.lat + dy * k, -MOST_NORTH, MOST_NORTH);
  }

  /** Turn the globe to this place, in degrees. */
  face(lat, lon) {
    this.facing = [clamp(degToRad(lat), -NORTH, NORTH), degToRad(lon)];
    this.towards = null;
    this.spinSpeed.set(0, 0);
  }

  // ── Every frame ───────────────────────────────────────────────────────

  /**
   * @param {number} dt
   * @param {{up:number[], forward:number[]}} player
   * @param {number} radius of the planet
   */
  update(dt, player, radius) {
    const { camera } = this;
    const width = Math.max(1, this.size.x), height = Math.max(1, this.size.y);
    const cover = this.coveredNow;
    for (const side in cover) cover[side] = damp(cover[side], this.covered[side], 10, dt);
    const freeWidth = Math.max(LEAST, width - cover.left - cover.right);
    const freeHeight = Math.max(LEAST, height - cover.bottom);
    const aspect = Math.max(0.3, freeWidth / (height - cover.bottom * 0.6));
    const view = clamp(0.66 / aspect, 0.56, 1.25); // half the height of the view at distance 1
    const up = new THREE.Vector3(...player.up), forward = new THREE.Vector3(...player.forward);

    this.#turnGlobe(dt, up);
    this.own = damp(this.own, this.wanted, 9, dt);
    this.#lookAround(dt, view * Math.min(1, aspect));
    this.blend = clamp(this.blend + (this.globe ? dt : -dt) / (calm() ? 0.01 : TO_GLOBE), 0, 1);
    this.overview = smoothstep(this.blend, 0.25, 0.8);
    const part = smooth(this.blend);

    const zoomed = Math.log(this.distance / CLOSEST) / Math.log(FURTHEST / CLOSEST);
    const focus = up.clone().multiplyScalar(radius + lerp(1.5, 0.4, zoomed));
    const near = this.#behindPlayer(focus, up, forward);
    const globeSize = (GLOBE_VIEW * 0.86 * Math.min(freeWidth, freeHeight)) / height;
    const farDistance = radius / Math.sin(Math.atan(globeSize));

    // Between the two, height changes evenly on a logarithmic scale and north turns up.
    const from = near.clone().normalize();
    const direction = from.clone().applyQuaternion(
      new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(from, this.#aboveGlobe()), part),
    );
    const north = northAt(from);
    const heading = Math.atan2(north.clone().cross(forward).dot(from), north.dot(forward));
    const [low, high] = [near.length() - radius, (farDistance - radius) / this.closerNow];
    camera.position.copy(direction).multiplyScalar(radius + low * (high / low) ** part);
    camera.up.copy(northAt(direction)).applyAxisAngle(direction, heading * (1 - part));
    camera.lookAt(focus.multiplyScalar(1 - part));
    this.#shake(dt, up, forward);

    camera.aspect = width / height;
    camera.fov = radToDeg(2 * Math.atan(lerp(view, GLOBE_VIEW, part)));
    camera.near = lerp(0.5, 20, part);
    camera.far = farDistance + radius * 6;
    camera.setViewOffset(width, height, (cover.right - cover.left) / 2, cover.bottom / 2, width, height);
    camera.updateMatrixWorld();
  }

  #behindPlayer(focus, up, forward) {
    const { distance } = this;
    const pitch = degToRad(distance < DEFAULT
      ? mapLinear(distance, CLOSEST, DEFAULT, PITCH[0], PITCH[1])
      : mapLinear(distance, DEFAULT, FURTHEST, PITCH[1], PITCH[2]));
    return focus.clone()
      .addScaledVector(up, Math.sin(pitch) * distance)
      .addScaledVector(forward, -Math.cos(pitch) * distance);
  }
  #aboveGlobe() {
    const { lat, lon } = this;
    return new THREE.Vector3(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat));
  }

  #turnTo([lat, lon], part) {
    this.lat = lerp(this.lat, lat, part);
    this.lon += turn(this.lon, lon) * part;
  }

  #turnGlobe(dt, up) {
    if (this.blend === 0) {
      // Start above the player.
      this.lat = clamp(Math.asin(clamp(up.y, -1, 1)), -NORTH, NORTH);
      this.lon = Math.atan2(up.x, up.z);
      if (!this.globe) this.facing = null;
      this.closer = this.closerNow = 1;
    }
    const before = this.closerNow;
    this.closerNow *= (this.closer / before) ** (calm() ? 1 : damp(0, 1, 9, dt));
    if (this.towards && this.closerNow > before) this.#turnTo(this.towards, 1 - before / this.closerNow);
    this.lon += (this.spinSpeed.x + (calm() ? 0 : this.idleSpin / this.closerNow ** 2)) * dt;
    this.lat = clamp(this.lat + this.spinSpeed.y * dt, -MOST_NORTH, MOST_NORTH);
    this.spinSpeed.multiplyScalar(Math.exp(-dt * 5));
    if (this.facing) this.#turnTo(this.facing, calm() ? 1 : damp(0, 1, 2.6, dt));
  }

  /** @param {number} width half the width of the view at distance 1 */
  #lookAround(dt, width) {
    const { look, own } = this;
    if (this.globe) {
      if (this.blend === 1) look.part = look.stay = 0; // the zoom of the globe takes over
    } else if (look.stay > 0) {
      look.part = Math.min(1, look.part + dt / LOOK.out);
      if (look.part === 1) look.stay -= dt;
    } else look.part = Math.max(0, look.part - dt / LOOK.back);
    // That land fills two thirds of the view.
    const far = clamp(look.radius / (0.65 * width), own * 1.6, Math.max(own, FURTHEST));
    this.distance = own * (far / own) ** smooth(look.part);
  }

  #shake(dt, up, forward) {
    if (calm()) this.shake = 0;
    if (this.shake < 0.001) return;
    this.camera.position
      .addScaledVector(forward.clone().cross(up), (Math.random() - 0.5) * this.shake)
      .addScaledVector(up, (Math.random() - 0.5) * this.shake);
    this.shake *= Math.exp(-dt * 9);
  }
}
