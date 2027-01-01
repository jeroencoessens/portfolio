/** Where the player is and how they move over the planet. Positions are unit vectors. */
import { KIND } from '../planet/worldgen.js';
import { add, cross, dot, flatten, length, rotate, scale, turn, unit } from '../planet/vector.js';

/** Where you stand when you meet somebody, in units to the right and forward: the first with room for you. */
const BESIDE = [[1.9, -1.3], [-1.9, -1.3], [0, -2.4]];
const PAST = 0.5; // radians between your direction and the camera, see face()
const EASE = 0.08; // seconds to reach the requested speed
/** How the camera turns back to north: this part of the way per second, and at most so many radians. */
const BACK = { part: 5, most: 1.5 };
const CAP = 0.9945; // within 6 degrees of a pole north is somewhere else after every step
const VEHICLES = new Set(['plane', 'boat', 'raft']);

/** The way to the north pole, or some way from the pole itself. */
const northOf = (up) => unit(flatten(Math.abs(up[1]) > 0.99999 ? [0, 0, 1] : [0, 1, 0], up));

export class Walker {
  /** @param {import('../game.js').Game} game */
  constructor(game, tile) {
    this.game = game;
    this.sphere = game.sphere;
    /** North stays at the top of the screen. Otherwise the camera stays as you turn it. */
    this.northUp = true;
    /** True while the plane is in use. */
    this.flying = false;
    /** True while auto-walk steers. */
    this.auto = false;
    this.place(tile);
  }

  /** Put the player on a tile, camera facing north. @param {number[]} [up] where exactly */
  place(tile, up = this.sphere.centerOf(tile)) {
    this.tile = tile;
    this.up = up;
    this.forward = northOf(this.up); // up on the screen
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
  /** The same, with the camera behind your shoulder if it is free to turn. */
  face(point) {
    this.lookAt(point);
    if (!this.northUp) this.turn(this.facing - PAST);
  }
  /**
   * Go and stand next to somebody, so that both of you show.
   * @param {number} tile @param {number[]} point where they are
   * @returns {boolean} false if there is no room
   */
  meet(tile, point) {
    const { game } = this;
    const stand = (fits) => BESIDE.some(([x, y]) => {
      this.place(tile, point);
      const way = add(scale(this.right, x), this.forward, y);
      this.#roll(unit(cross(this.up, way)), length(way) / this.sphere.radius);
      this.face(point);
      return fits(this.tile);
    });
    return stand((t) => game.isOpen(t)) || stand((t) => game.isLand(t) && !game.solidAt(t)); // better not on a farm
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
   * @param {{x:number, y:number, boost?:boolean, slow?:boolean, turning?:boolean}} input x = right, y = forward,
   *   length up to 1. turning = the player holds the camera
   */
  update(dt, input) {
    if (this.northUp && !input.turning) this.#straighten(dt);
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
    this.forward = unit(flatten(rotate(this.forward, axis, angle), this.up));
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

  /** Turn the camera around the player, to the right. */
  turn(angle) {
    this.forward = rotate(this.forward, this.up, -angle);
    this.facing -= angle;
  }
  /** Turn it back to north. Close to a pole only while you stand still, or it would keep on turning. */
  #straighten(dt) {
    if (this.moving && Math.abs(this.up[1]) > CAP) return;
    const north = northOf(this.up);
    const off = Math.atan2(dot(north, this.right), dot(north, this.forward));
    this.turn(Math.sign(off) * Math.min(Math.abs(off) * BACK.part, BACK.most) * dt);
  }

  // ── Auto-walk ─────────────────────────────────────────────────────────

  /** @returns {boolean} false when there is no insight or nothing to walk to */
  startAuto() {
    this.goal = this.#nextGoal();
    this.auto = this.goal >= 0 && this.game.resources.PITY >= 1;
    return this.auto;
  }

  #nextGoal() {
    return this.game.nearest(this.tile, (t) => this.game.farms.canChange(t), 12) ?? -1;
  }

  /** @returns {[number, number, number]} right, forward and the highest useful speed */
  #autoSteer() {
    const { game } = this;
    if (game.resources.PITY < 1) this.auto = false;
    if (this.goal < 0 || !game.farms.canChange(this.goal)) this.goal = this.#nextGoal();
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
    const short = (v) => +v.toFixed(6);
    return { up: this.up.map(short), forward: this.forward.map(short) };
  }

  load(data) {
    const { up, forward = data?.north } = data ?? {}; // it had another name before
    if (![up, forward].every((v) => Array.isArray(v) && v.every(Number.isFinite))) return;
    this.up = unit(up);
    this.forward = unit(flatten(forward, this.up));
    this.tile = this.sphere.tileAt(...this.up, this.tile);
  }
}
