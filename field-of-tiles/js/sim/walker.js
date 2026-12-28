/**
 * Where the player is and how they move over the planet. Plain maths, no
 * graphics, so it can be tested. Positions are unit vectors ("up").
 */
import { KIND } from './worldgen.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Remove the part of v that points along n. */
const flatten = (v, n) => add(v, n, -dot(v, n));
/** Rotate v around the unit axis k. */
function rotate(v, k, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), d = dot(k, v) * (1 - c), x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}

const PAST = 0.5; // radians between where you look and where the camera looks, see meet()
/** How quickly the player reaches the requested speed, in seconds. */
const EASE = 0.08;

export class Walker {
  /** @param {import('./game.js').Game} game */
  constructor(game, tile) {
    this.game = game;
    this.sphere = game.sphere;
    /** True while the plane is in use. */
    this.flying = false;
    /** True while auto-walk steers. */
    this.auto = false;
    this.place(tile);
  }

  /** Put the player in the middle of a tile, camera facing north. */
  place(tile) {
    const c = this.sphere.centers;
    this.tile = tile;
    this.up = [c[tile * 3], c[tile * 3 + 1], c[tile * 3 + 2]];
    const pole = Math.abs(this.up[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0];
    this.north = unit(flatten(pole, this.up)); // carried along while walking, so the view never spins
    this.yaw = 0; // extra camera rotation chosen by the player
    this.facing = Math.PI; // look at the camera at first
    this.velocity = [0, 0]; // right, forward
    this.speed = 0;
    this.mode = 'idle';
    this.walked = 0;
    this.goal = -1;
  }

  /** Turn to a point of the planet. The camera stays where it is. @param {number[]} point */
  lookAt(point) {
    const to = flatten(point, this.up);
    this.facing = Math.atan2(dot(to, this.right), dot(to, this.forward));
  }
  /** The same, and the camera looks past your shoulder, so you are both in the picture. */
  meet(point) {
    this.yaw = 0;
    this.lookAt(point);
    this.turn(this.facing - PAST);
  }

  get forward() {
    return this.yaw ? rotate(this.north, this.up, -this.yaw) : this.north;
  }
  get right() {
    return cross(this.forward, this.up);
  }
  /** Direction the character looks in. */
  get heading() {
    return add(add([0, 0, 0], this.forward, Math.cos(this.facing)), this.right, Math.sin(this.facing));
  }
  get onWater() {
    return this.game.world.kind[this.tile] === KIND.WATER;
  }

  /** Mode and speed for the current ground, vehicles and input. */
  pace({ boost = false, slow = false }) {
    const m = this.game.econ.movement;
    const has = (v) => this.game.vehicles.has(v);
    if (this.flying) return ['plane', m.farSprint * m.plane];
    if (this.onWater) return has('boat') && !slow ? ['boat', (boost ? m.farSprint : m.sprint) * m.boat] : ['raft', m.walk];
    if (slow) return ['walk', m.walk];
    if (!boost) return ['sprint', m.sprint];
    return has('bus') ? ['bus', m.farSprint * m.bus] : ['run', m.farSprint];
  }

  /**
   * @param {number} dt seconds
   * @param {{x:number, y:number, boost?:boolean, slow?:boolean}} input x = right, y = forward, length up to 1
   */
  update(dt, input) {
    let { x, y } = input;
    let speedLimit = Infinity;
    if (Math.hypot(x, y) > 0.01) this.auto = false;
    else if (this.auto) [x, y, speedLimit] = this.#autoSteer();
    const size = Math.hypot(x, y);
    const [mode, pace] = this.pace(this.auto ? {} : input);
    const speed = size > 0.01 ? Math.min(pace, speedLimit) : 0;
    const k = 1 - Math.exp(-dt / EASE);
    const want = size > 0.01 ? [(x / size) * speed, (y / size) * speed] : [0, 0];
    this.velocity[0] += (want[0] - this.velocity[0]) * k;
    this.velocity[1] += (want[1] - this.velocity[1]) * k;
    this.speed = Math.hypot(...this.velocity);
    this.moving = this.speed > 0.15;
    const vehicle = mode === 'plane' || mode === 'boat' || mode === 'raft' || (mode === 'bus' && this.moving);
    this.mode = vehicle ? mode : this.moving ? (mode === 'bus' ? 'run' : mode) : 'idle';
    if (!this.moving) {
      this.speed = 0;
      this.#keepOut(dt);
      return;
    }

    const step = this.speed * dt;
    this.walked += step;
    const dir = unit(add(add([0, 0, 0], this.right, this.velocity[0]), this.forward, this.velocity[1]));
    const axis = unit(cross(this.up, dir));
    const angle = step / this.sphere.radius;
    this.#roll(axis, angle);
    this.#keepOut(dt, dir);

    const target = Math.atan2(this.velocity[0], this.velocity[1]);
    let turn = ((target - this.facing + Math.PI) % (2 * Math.PI)) - Math.PI;
    if (turn < -Math.PI) turn += 2 * Math.PI;
    this.facing += turn * (1 - Math.exp(-dt * 14));
  }

  /** Move along the surface by turning around an axis. */
  #roll(axis, angle) {
    this.up = unit(rotate(this.up, axis, angle));
    this.north = unit(flatten(rotate(this.north, axis, angle), this.up));
    this.tile = this.sphere.tileAt(...this.up, this.tile);
  }

  /** Slide around solid buildings, or step aside when one was just built here. */
  #keepOut(dt, dir = null) {
    if (this.flying) return;
    const { centers: c, radius } = this.sphere;
    for (const tile of [this.tile, ...this.sphere.neighboursOf(this.tile)]) {
      const size = this.game.solidAt(tile);
      if (!size) continue;
      let away = flatten([this.up[0] - c[tile * 3], this.up[1] - c[tile * 3 + 1], this.up[2] - c[tile * 3 + 2]], this.up);
      const distance = Math.hypot(...away) * radius;
      if (distance >= size) continue;
      away = distance > 0.05 ? unit(away) : add([0, 0, 0], this.forward, -1);
      // Walking straight at a wall would get you stuck, so lean to one side.
      if (dir && dot(away, dir) < -0.95) away = unit(add(away, cross(this.up, away), 0.35));
      const deep = size - distance;
      this.#roll(unit(cross(this.up, away)), Math.min(deep, deep < 0.6 && dir ? deep : dt * 6) / radius);
    }
  }

  /** Turn the camera around the player. */
  turn(angle) {
    this.yaw += angle;
    this.facing -= angle; // the character keeps looking the same way
  }

  // ── Auto-walk ─────────────────────────────────────────────────────────

  /** @returns {boolean} false when there is no insight or nothing to walk to */
  startAuto() {
    this.goal = this.#nextGoal();
    this.auto = this.goal >= 0 && this.game.resources.PITY >= 1;
    return this.auto;
  }

  #nextGoal() {
    return this.game.nearest(this.tile, (t) => this.game.canChange(t), 12) ?? -1;
  }

  /** @returns {[number, number, number]} right, forward and the highest useful speed */
  #autoSteer() {
    const { game } = this;
    if (game.resources.PITY < 1) this.auto = false;
    if (this.goal < 0 || !game.canChange(this.goal)) this.goal = this.#nextGoal();
    if (this.goal < 0) this.auto = false;
    if (!this.auto) return [0, 0, 0];
    const c = this.sphere.centers, g = this.goal * 3;
    let to = flatten([c[g], c[g + 1], c[g + 2]], this.up);
    const distance = Math.hypot(...to) * this.sphere.radius;
    if (distance < 0.5) return [0, 0, 0];
    to = unit(to); // on a big planet the raw vector is tiny
    return [dot(to, this.right), dot(to, this.forward), distance < 1.5 ? game.econ.movement.walk / 2 : game.econ.movement.sprint];
  }

  // ── Contact with tiles ────────────────────────────────────────────────

  /** The tiles around the player with their distance. The game decides which ones count as touched. */
  touching() {
    return this.sphere.around(...this.up, this.tile);
  }

  toSave() {
    return { up: this.up.map((v) => +v.toFixed(6)), north: this.north.map((v) => +v.toFixed(6)) };
  }

  load(data) {
    if (!data?.up?.every(Number.isFinite) || !data.north?.every(Number.isFinite)) return;
    this.up = unit(data.up);
    this.north = unit(flatten(data.north, this.up));
    this.tile = this.sphere.tileAt(...this.up, this.tile);
  }
}
