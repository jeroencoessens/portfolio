/**
 * Where you look from. A shot says what is on top of the planet (`focus`), how far the land is rolled up (`ball`), and
 * where the eye is. Going from one to another blends the two, and both keep moving meanwhile.
 */
import * as THREE from 'three';
import { BALL, above, drop, edgeBelow, lift, shape, turnIn, turnOut, wayAlong } from './bend.js';
import { heading, lane } from './route.js';
import { sideOf } from './sites.js';

const { clamp, damp, degToRad, lerp, smootherstep } = THREE.MathUtils;
const smoothly = (t) => smootherstep(t, 0, 1);

const SIGHT = 700; // units
const TURNS = 3.2; // units a second, for a planet seen from far away
const OPENS = 0.45; // from here on the land gets flat, on the way down from space
const TALL = 8.5; // units: so high is what you want to see of a place, also above a panel

/** A shot as a pilot would say it: above what you are, how high, where you look, and where on the screen the land ends. */
function pilot({ eye, aim, fov, ball }) {
  shape(ball);
  const { x, y: high, z: rel } = drop(eye), look = turnIn(x, rel, aim.clone().sub(eye)), reach = look.length();
  const flat = Math.hypot(look.x, look.z), aside = flat / reach < 0.001 ? 0 : Math.atan2(-look.x, -look.z);
  const edge = Math.tan(Math.atan2(-look.y, flat) - edgeBelow(high)) / Math.tan(degToRad(fov / 2));
  return { x, high, rel, aside, edge, reach };
}

export class Camera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, SIGHT);
    this.runner = { along: 0, x: 0 }; // where the one you follow is
    this.along = 0; // and where the camera thinks so: it comes after
    this.x = 0;
    this.turned = 0;
    this.drag = { yaw: 0, pitch: 0, held: false };
    this.spin = 0; // how far the planet has turned, while you see all of it
    this.shake = 0;
    this.close = 0; // 1 = near the runner
    this.room = { beside: 0, below: 0, asked: [0, 0] }; // parts of the screen that a panel takes
    this.to({ kind: 'follow' }, 0);
    this.now = this.#make(this.shot);
  }

  resize(wide, high) {
    this.camera.aspect = wide / high;
    /** 0 on a phone held upright, 1 on a wide screen. */
    this.wide = clamp((this.camera.aspect - 0.62) / 0.9, 0, 1);
    /** 1 where the buttons are below you, and 0 on a phone on its side, where they are in the corners: see css/hud.css. */
    this.tall = high > 500 ? 1 : 0;
  }

  /**
   * @param {{kind:'follow' | 'site' | 'ball', site?:object, near?:number, turn?:number, aside?:number}} shot
   * @param {number} [seconds] how long it takes @param {(t:number) => number} [ease]
   */
  to(shot, seconds = 1.4, ease = smoothly) {
    this.start = this.now;
    this.shot = shot;
    this.ease = ease;
    this.t = seconds ? 0 : 1;
    this.seconds = seconds || 1;
  }
  /** You see a whole planet, and do not go anywhere. */
  get far() {
    return this.shot.kind === 'ball' && !this.moving;
  }
  /** So far you are from a whole planet: there is room for words above it and buttons below it. */
  get #space() {
    return lerp(146, this.tall ? 136 : 116, this.wide);
  }
  /** So far to the side a planet is out of sight, in units. */
  get beyond() {
    return this.#space * Math.tan(degToRad(lerp(48, 42, this.wide) / 2)) * this.camera.aspect + BALL * 1.35;
  }
  get moving() {
    return this.t < 1;
  }
  /** From which side it looks at a place. */
  get yaw() {
    const { eye, aim } = this.now;
    return Math.atan2(eye.x - aim.x, eye.z - aim.z);
  }
  /** A panel takes a part of the screen: what you look at moves to the middle of the rest. @param {number} beside @param {number} below 0 to 1 */
  makeRoom(beside, below) {
    this.room.asked = [beside, below];
  }
  /** The runner is somewhere else at once. */
  jump(along) {
    this.along = along;
    this.x = lane(along);
  }

  #make({ kind, site, near = 1, turn = 0, aside = 0 }) {
    const { wide } = this, out = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), ball: 0, focus: 0, fov: 60 };
    if (kind === 'ball') {
      out.ball = 1;
      out.focus = this.along + this.spin;
      const away = this.#space * near;
      out.eye.set(-aside, -BALL + away * 0.3, away * 0.954);
      out.aim.set(-aside, -BALL + lerp(3, 0, wide), 0);
      out.fov = lerp(48, 42, wide);
      return out;
    }
    if (kind === 'site') {
      const { drag, room: { beside, below } } = this, free = clamp(1 - (beside + below) * 4, 0, 1);
      out.focus = site.along;
      out.fov = lerp(50, 42, wide);
      const far = lerp(17.5, 15, wide), sees = 2 * far * Math.tan(degToRad(out.fov / 2)) * (1 - below), away = far * near * Math.max(1, TALL / sees);
      const yaw = sideOf(site) + turn + drag.yaw, pitch = clamp(0.4 + drag.pitch, 0.12, 1.1), high = site.high ?? 2;
      out.eye.set(site.x + Math.sin(yaw) * Math.cos(pitch) * away, high + Math.sin(pitch) * away, Math.cos(yaw) * Math.cos(pitch) * away);
      out.aim.set(site.x, high - lerp(1.3, 0.4, wide) * free, 0); // a bit above the middle, as there are buttons below
      return out;
    }
    // Behind the runner, a bit above it.
    const { along, x, drag, close } = this;
    out.focus = along;
    const yaw = this.turned + drag.yaw, pitch = clamp(drag.pitch, -0.3, 0.5);
    const away = lerp(lerp(12.4, 12.6, wide), 6.5, close), high = lerp(lerp(10.2, 7.6, wide), 4, close) * (1 + pitch * 1.4);
    out.eye.set(x + Math.sin(yaw) * away, high, Math.cos(yaw) * away);
    const ahead = lerp(lerp(7.2, this.tall ? 6.4 : 8.6, wide), 2, close);
    out.aim.set(x - Math.sin(yaw) * ahead, lerp(lerp(0.4, 0.9, wide), 1, close) - pitch * 5, -Math.cos(yaw) * ahead);
    out.fov = lerp(64, 44, wide);
    return out;
  }

  /** From one shot to another over the same land. */
  #glide(a, b, time) {
    const t = this.ease(time);
    return {
      eye: new THREE.Vector3().lerpVectors(a.eye, b.eye, t),
      aim: new THREE.Vector3().lerpVectors(a.aim, b.aim, t),
      fov: lerp(a.fov, b.fov, t),
      focus: a.focus + wayAlong(a.focus, b.focus) * t,
      ball: b.ball,
    };
  }

  /**
   * From space to the land, in a straight line to where you go. You come closer evenly, and the edge of the planet stays
   * about where it is on the screen. It is a ball until you are near: only then the land opens up around you. Going up
   * is the same, the other way round.
   */
  #fly(a, b, time) {
    const lands = b.ball < a.ball, [top, low] = lands ? [a, b] : [b, a], t = lands ? time : 1 - time;
    const from = pilot(top), to = pilot(low), near = smootherstep(t, 0, 1);
    const fov = lerp(top.fov, low.fov, near), ball = lerp(top.ball, low.ball, smootherstep(t, OPENS, 1));
    const high = Math.exp(lerp(Math.log(from.high), Math.log(to.high), near));
    // High up you go a long way in no time, and near the ground there is only a bit left.
    const left = from.high > to.high ? (high - to.high) / (from.high - to.high) : 1 - near;
    const rel = lerp(from.rel, to.rel, near), x = lerp(from.x, to.x, near), aside = lerp(from.aside, to.aside, near);
    const along = low.focus + to.rel - wayAlong(top.focus + from.rel, low.focus + to.rel) * left;
    shape(ball);
    const down = edgeBelow(high) + Math.atan(lerp(from.edge, to.edge, near) * Math.tan(degToRad(fov / 2)));
    const aim = new THREE.Vector3(-Math.sin(aside) * Math.cos(down), -Math.sin(down), -Math.cos(aside) * Math.cos(down));
    const eye = lift(x, high, rel);
    turnOut(x, rel, aim).multiplyScalar(lerp(from.reach, to.reach, near)).add(eye);
    return { eye, aim, fov, ball, focus: along - rel };
  }

  /** @param {number} dt */
  update(dt) {
    const { runner, drag } = this;
    // Come after the runner.
    const rest = wayAlong(this.along, runner.along);
    this.along += rest * (1 - Math.exp(-dt * 4.2));
    const ahead = lane(this.along + 9);
    this.x = damp(this.x, lerp(runner.x, ahead, 0.3), 4.2, dt);
    this.turned = damp(this.turned, -heading(this.along + 7) * 0.75, 2.5, dt);
    if (!drag.held) {
      drag.yaw = damp(drag.yaw, 0, 1.6, dt);
      drag.pitch = damp(drag.pitch, 0, 1.6, dt);
    }
    if (this.shot.kind === 'ball' && !drag.held) this.spin += dt * TURNS;
    let now = this.#make(this.shot);
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.seconds);
      now = this.start.ball === now.ball ? this.#glide(this.start, now, this.t) : this.#fly(this.start, now, this.t);
    }
    this.now = now;
    shape(now.ball);
    const { camera } = this;
    this.shake = damp(this.shake, 0, 7, dt);
    camera.fov = now.fov;
    camera.far = Math.max(SIGHT, now.eye.length() * 1.3); // also when the planet is only a dot
    camera.position.copy(now.eye);
    camera.position.y -= this.shake * 0.5;
    camera.lookAt(now.aim);
    const { room } = this, { aspect } = camera, [beside, below] = room.asked;
    room.beside = damp(room.beside, beside, 5, dt);
    room.below = damp(room.below, below, 5, dt);
    camera.setViewOffset(aspect, 1, (room.beside / 2) * aspect, room.below / 2, aspect, 1);
    camera.updateMatrixWorld();
  }

  /** Where a place on the strip is on the screen: from -1 to 1, and `z` above 1 is behind you. */
  onScreen(x, h, along, y = 0, out = new THREE.Vector3()) {
    return above(x, h, along, y, out).project(this.camera);
  }
}
