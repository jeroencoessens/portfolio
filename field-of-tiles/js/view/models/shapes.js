/**
 * A small modelling kit: boxes, cones and balls, merged into one mesh with colours per face.
 *
 * World units: a tile is about 4 wide, the player about 2.6 tall. +y is up, +z is the front.
 */
import * as THREE from 'three';
import { LAMP } from '../../config/look.js';
import { hash01 } from '../../sim/planet/rng.js';

const matrix = new THREE.Matrix4();
const place = new THREE.Vector3();
const scale = new THREE.Vector3();
const turnBy = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, 'YXZ'); // tilt first, then spin
const tint = new THREE.Color(), shine = new THREE.Color();
const DARK = '#000000';

/** A gable roof with the ridge along z. */
function prism(w, h, d) {
  const x = w / 2, z = d / 2;
  const g = new THREE.BufferGeometry();
  const front = [0, h, z], back = [0, h, -z];
  const [frontLeft, frontRight, backLeft, backRight] = [[-x, 0, z], [x, 0, z], [-x, 0, -z], [x, 0, -z]];
  g.setAttribute('position', new THREE.Float32BufferAttribute([
    frontLeft, frontRight, front, backRight, backLeft, back,
    backLeft, frontLeft, front, backLeft, front, back,
    frontRight, backRight, back, frontRight, back, front,
  ].flat(), 3));
  g.computeVertexNormals();
  return g;
}

/** Part numbers with a meaning in materials.js. */
export const PLANT = 30; // this one and up: the plants of a farm
export const FLOAT = 50; // hovers and spins

const PLANT_SPOTS = [[0, 0.1], [0.62, -0.12], [-0.6, 0.02], [0.3, 0.7], [-0.36, 0.68], [0.34, -0.62], [-0.38, -0.56]];
export const PLANTS = PLANT_SPOTS.length;

/**
 * How much of a model is drawn: everything, less for what stands on many tiles, or the least for what is far away.
 * `coarser` takes away faces of balls, `sides` limits them for tubes, and parts smaller than `tiny` are left out.
 */
export const DETAIL = {
  FULL: { coarser: 0, sides: Infinity, tiny: 0 },
  MANY: { coarser: 1, sides: 5, tiny: 0.012 },
  FAR: { coarser: 3, sides: 4, tiny: 0.04 },
};
/** Faces that make a smooth ball look round at its size. */
const roundness = (radius) => (radius > 0.25 ? 3 : radius > 0.07 ? 2 : 1);

export class Shape {
  /** @param {object} [detail] one of DETAIL */
  constructor(detail = DETAIL.FULL) {
    this.data = { position: [], normal: [], color: [], glow: [], part: [], anchor: [], sway: [] };
    this.lamps = [];
    this.current = 0;
    this.anchor = [0, 0, 0];
    this.pieces = 0;
    this.faces = 0;
    this.detail = detail;
    this.frame = null; // of the group we are in
  }

  /**
   * Places everything that `draw` adds as a group.
   * @param {{at?:number[], turn?:number[], size?:number, around?:number[]}} o as in add(). It turns and grows around
   *   a point of the group
   * @param {(shape:Shape) => void} draw
   */
  group({ at = [0, 0, 0], turn = [0, 0, 0], size = 1, around = [0, 0, 0] }, draw) {
    const outer = this.frame, [x, y, z] = around;
    const own = new THREE.Matrix4().compose(
      new THREE.Vector3(at[0] + x, at[1] + y, at[2] + z),
      new THREE.Quaternion().setFromEuler(euler.set(...turn)),
      new THREE.Vector3(size, size, size),
    ).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
    this.frame = outer ? outer.clone().multiply(own) : own;
    draw(this);
    this.frame = outer;
    return this;
  }

  /**
   * What follows belongs to piece `n` (1, 2, 3 ...), which can appear and disappear on its own.
   * Soft pieces duck for the player.
   */
  piece(n, anchor = [0, 0, 0], soft = false) {
    this.current = soft ? n + 0.25 : n;
    this.anchor = anchor;
    if (n < PLANT) this.pieces = Math.max(this.pieces, n);
    return this;
  }
  /** For models that stand on many tiles at once. */
  many() {
    if (this.detail === DETAIL.FULL) this.detail = DETAIL.MANY;
    return this;
  }
  /** Start the next piece. */
  next(anchor, soft) {
    return this.piece(this.pieces + 1, anchor, soft);
  }

  /**
   * @param {THREE.BufferGeometry} geometry
   * @param {string} color
   * @param {object} [o]
   * @param {number[]} [o.at] position
   * @param {number[]} [o.turn] tilt around x, spin around y, tilt around z, in radians
   * @param {number|number[]} [o.size] scale
   * @param {boolean} [o.smooth] round shading instead of facets
   * @param {number} [o.vary] brightness differences between faces
   * @param {number} [o.sway] how much it moves in the wind
   * @param {string} [o.glow] the light it gives at night
   */
  add(geometry, color, {
    at = [0, 0, 0], turn = [0, 0, 0], size = 1, smooth = false, vary = smooth ? 0 : 0.05, sway = 0, glow = DARK,
  } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    scale.set(...(typeof size === 'number' ? [size, size, size] : size));
    g.applyMatrix4(matrix.compose(place.set(...at), turnBy.setFromEuler(euler.set(turn[0], turn[1], turn[2])), scale));
    if (this.frame) g.applyMatrix4(this.frame);
    if (this.detail.tiny) {
      g.computeBoundingSphere();
      if (g.boundingSphere.radius < this.detail.tiny) return this;
    }
    if (!smooth) g.computeVertexNormals();
    const { position, normal } = g.attributes;
    const d = this.data;
    tint.set(color);
    shine.set(glow);
    for (let i = 0; i < position.count; i++) {
      if (i % 3 === 0) this.faces++;
      const light = 1 + (hash01(this.faces, 3) - 0.5) * 2 * vary;
      d.position.push(position.getX(i), position.getY(i), position.getZ(i));
      d.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      d.color.push(tint.r * light, tint.g * light, tint.b * light);
      d.glow.push(shine.r, shine.g, shine.b);
      d.part.push(this.current);
      d.anchor.push(...this.anchor);
      d.sway.push(sway);
    }
    return this;
  }

  #sides(n) {
    return Math.min(n, this.detail.sides);
  }

  // Boxes, tubes, cones and roofs stand on `at`, balls are centred on it.
  box(w, h, d, color, o) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, o);
  }
  tube(top, bottom, h, color, { sides = 7, ...o } = {}) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, this.#sides(sides)).translate(0, h / 2, 0), color, o);
  }
  /** `open`: without the bottom, for plants. */
  cone(r, h, color, { sides = 6, open = false, ...o } = {}) {
    return this.add(new THREE.ConeGeometry(r, h, this.#sides(sides), 1, open).translate(0, h / 2, 0), color, o);
  }
  ball(r, color, { detail = null, ...o } = {}) {
    const faces = detail ?? (o.smooth ? roundness(r) : 1);
    return this.add(new THREE.IcosahedronGeometry(r, Math.max(0, faces - this.detail.coarser)), color, o);
  }
  roof(w, h, d, color, o) {
    return this.add(prism(w, h, d), color, o);
  }
  /** A stick with round ends, for limbs, necks and horns. */
  limb(from, to, r1, r2, color, { sides = 7, ...o } = {}) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), this.#sides(sides), 1);
    g.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    );
    return this.add(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color, o);
  }

  /**
   * A small lamp, with a glow around it at night.
   * @param {number[]} at
   * @param {{color?:string, size?:number, pool?:number}} [o] `pool`: how far it lights the ground, in units
   */
  lamp(at, { color = LAMP, size = 0.07, pool = 0 } = {}) {
    this.lamps.push({ at, color, size, pool, piece: Math.floor(this.current) });
    return this.ball(size, '#fff1cf', { at, glow: color, detail: 0, vary: 0 });
  }

  // ── Plants ────────────────────────────────────────────────────────────

  /** A round tree. */
  tree(x, z, h, color = '#7fa045', trunk = '#8a5a3a') {
    const y = h * 0.42;
    this.tube(h * 0.045, h * 0.07, y + 0.1, trunk, { at: [x, 0, z], sides: 5 });
    this.ball(h * 0.3, color, {
      at: [x, y + h * 0.24, z], turn: [0, x * 7, 0], size: [1, 1.1, 1], vary: 0.13, sway: 0.5,
    });
    return this.ball(h * 0.19, color, { at: [x + h * 0.16, y + h * 0.08, z + h * 0.08], vary: 0.13, sway: 0.5 });
  }
  fir(x, z, h, color = '#4f7a45') {
    this.tube(h * 0.04, h * 0.06, h * 0.25, '#7a5136', { at: [x, 0, z], sides: 5 });
    for (let i = 0; i < 3; i++) {
      this.cone(h * (0.27 - i * 0.065), h * 0.4, color, {
        at: [x, h * (0.18 + i * 0.21), z], turn: [0, i + x, 0], open: true, vary: 0.12, sway: 0.4,
      });
    }
    return this;
  }
  palm(x, z, h, color = '#6d9a3f') {
    this.limb([x, 0, z], [x + h * 0.12, h * 0.8, z], h * 0.05, h * 0.03, '#a5794c', { sides: 5 });
    for (let i = 0; i < 6; i++) {
      this.cone(h * 0.07, h * 0.42, color, {
        at: [x + h * 0.12, h * 0.8, z], turn: [1.9, (i * Math.PI) / 3, 0], size: [1.6, 1, 0.4], sides: 4,
        sway: 0.6, vary: 0.12,
      });
    }
    return this;
  }
  bush(x, z, r, color = '#8fb14a') {
    this.ball(r, color, { at: [x, r * 0.55, z], size: [1, 0.8, 1], vary: 0.14, sway: 0.2, turn: [0, x * 9, 0] });
    return this.ball(r * 0.65, color, {
      at: [x + r * 0.8, r * 0.35, z + r * 0.2], size: [1, 0.8, 1], vary: 0.14, sway: 0.2,
    });
  }
  /** The plants of a farm, which grow one by one. */
  plants() {
    PLANT_SPOTS.forEach(([x, z], i) => this.piece(PLANT + i, [x, 0, z]).spikes(x, z, 0.46, '#ffffff', 6, i));
    return this.piece(0);
  }
  /** A spiky plant with `blades` leaves. */
  spikes(x, z, h, color, blades = 5, spin = 0) {
    for (let i = 0; i < blades; i++) {
      const a = spin + (i / blades) * Math.PI * 2;
      const lean = 0.35 + hash01(i, 11 + Math.round(x * 50)) * 0.5;
      const long = h * (0.7 + hash01(i, 12 + Math.round(z * 50)) * 0.5);
      this.cone(h * 0.17, long, color, {
        at: [x, -0.02, z], turn: [lean, a, 0], size: [1, 1, 0.45], sides: 4, open: true, sway: 0.5, vary: 0.16,
      });
    }
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [
      ['position', 3], ['normal', 3], ['color', 3], ['glow', 3], ['part', 1], ['anchor', 3], ['sway', 1],
    ]) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(this.data[name], size));
    }
    Object.assign(g.userData, { pieces: this.pieces, lamps: this.lamps });
    return g;
  }
}
