/** Where the player is and how they move over the planet. Positions are unit vectors. */
import { KIND } from './worldgen.js';
import { add, cross, dot, flatten, length, rotate, scale, turn, unit } from './vector.js';

const PAST = 0.5; // radians between your direction and the camera, see meet()
const EASE = 0.08; // seconds to reach the requested speed
const VEHICLES = new Set(['plane', 'boat', 'raft']);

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
    this.tile = tile;
    this.up = this.sphere.centerOf(tile);
    const pole = Math.abs(this.up[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0];
    this.north = unit(flatten(pole, this.up)); // the direction the camera counts from, carried along while walking
    this.yaw = 0; // camera rotation chosen by the player
    this.facing = Math.PI; // towards the camera
    this.velocity = [0, 0]; // right, forward
    this.speed = 0;
    this.mode = 'idle';
    this.walked = 0;
    this.goal = -1;
  }

  /** Turn to a point of the planet. @param {number[]} point */
  lookAt(point) {
    const to = flatten(point, this.up);
    this.facing = Math.atan2(dot(to, this.right), dot(to, this.forward));
  }
  /** The same, with the camera behind your shoulder. */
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
    return add(scale(this.forward, Math.cos(this.facing)), this.right, Math.sin(this.facing));
  }
  get onWater() {
    return this.game.world.kind[this.tile] === KIND.WATER;
  }

  /** Mode and speed for the current ground, vehicles and input. */
  pace({ boost = false, slow = false }) {
    const m = this.game.econ.movement;
    const has = (v) => this.game.vehicles.has(v);
    if (this.flying) return ['plane', m.farSprint * m.plane];
    if (this.onWater) {
      return has('boat') && !slow ? ['boat', (boost ? m.farSprint : m.sprint) * m.boat] : ['raft', m.walk];
    }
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
    this.mode = this.moving || VEHICLES.has(mode) ? mode : 'idle';
    if (!this.moving) {
      this.speed = 0;
      this.#keepOut(dt);
      return;
    }

    const step = this.speed * dt;
    this.walked += step;
    const dir = unit(add(scale(this.right, this.velocity[0]), this.forward, this.velocity[1]));
    this.#roll(unit(cross(this.up, dir)), step / this.sphere.radius);
    this.#keepOut(dt, dir);
    this.facing += turn(this.facing, Math.atan2(...this.velocity)) * (1 - Math.exp(-dt * 14));
  }

  /** Move along the surface. */
  #roll(axis, angle) {
    this.up = unit(rotate(this.up, axis, angle));
    this.north = unit(flatten(rotate(this.north, axis, angle), this.up));
    this.tile = this.sphere.tileAt(...this.up, this.tile);
  }

  /** Slide around solid buildings. */
  #keepOut(dt, dir = null) {
    if (this.flying) return;
    const { radius } = this.sphere;
    for (const tile of [this.tile, ...this.sphere.neighboursOf(this.tile)]) {
      const size = this.game.solidAt(tile);
      if (!size) continue;
      let away = flatten(add(this.up, this.sphere.centerOf(tile), -1), this.up);
      const distance = length(away) * radius;
      if (distance >= size) continue;
      away = distance > 0.05 ? unit(away) : scale(this.forward, -1);
      // Walking straight at a wall would get you stuck: lean to one side.
      if (dir && dot(away, dir) < -0.95) away = unit(add(away, cross(this.up, away), 0.35));
      const deep = size - distance;
      this.#roll(unit(cross(this.up, away)), Math.min(deep, deep < 0.6 && dir ? deep : dt * 6) / radius);
    }
  }

  /** Turn the camera around the player. */
  turn(angle) {
    this.yaw += angle;
    this.facing -= angle;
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
    const way = flatten(this.sphere.centerOf(this.goal), this.up);
    const distance = length(way) * this.sphere.radius;
    if (distance < 0.5) return [0, 0, 0];
    const to = unit(way);
    const { walk, sprint } = game.econ.movement;
    return [dot(to, this.right), dot(to, this.forward), distance < 1.5 ? walk / 2 : sprint];
  }

  // ── Contact with tiles ────────────────────────────────────────────────

  /** The tiles around the player with their distance. */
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
