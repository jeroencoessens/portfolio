/**
 * A small modelling kit: boxes, tubes and balls with soft edges, put together in one mesh with a colour for every face.
 * +y is up and +z is the front. Two tiles are 4 units apart, and an animal is about 1.5 long.
 */
import * as THREE from 'three';
import { hash } from '../sim/random.js';

const matrix = new THREE.Matrix4(), place = new THREE.Vector3(), scale = new THREE.Vector3();
const turnBy = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'); // tilt first, then spin
const tint = new THREE.Color(), shine = new THREE.Color();
const FIELDS = {
  position: 3, normal: 3, color: 3, glow: 3, part: 1, pivot: 3, sway: 1, tinted: 1,
};

/** A darker or a lighter colour. */
export const dim = (color, much) => `#${new THREE.Color(color).multiplyScalar(much).getHexString()}`;
/**
 * A ball with bumps, for leaves and rocks. Corners at the same place stay together, so it gets no holes.
 * @param {number} r
 * @param {number[]} out how far from the middle its points are at least and at most, in parts of `r`
 * @param {{detail?:number, grain?:number, seed?:number}} [o]
 */
export function lumpy(r, [least, most], { detail = 1, grain = 80, seed = 0 } = {}) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, near = (v) => Math.round(v * grain);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], far = least + (most - least) * hash(near(x), near(y) + seed, near(z));
    p.setXYZ(i, x * far, y * far, z * far);
  }
  return g;
}

/** A box with its edges taken off, as if somebody sanded it. */
function sanded(w, h, d, c) {
  const x = w / 2, y = h / 2, z = d / 2, out = [];
  const corner = (sx, sy, sz) => [
    [sx * x, sy * (y - c), sz * (z - c)], [sx * (x - c), sy * y, sz * (z - c)], [sx * (x - c), sy * (y - c), sz * z],
  ];
  const face = (a, b, e, f) => out.push(a, b, e, a, e, f);
  const S = [-1, 1];
  for (const s of S) {
    const quad = (list) => face(...(s > 0 ? list : list.reverse()));
    quad([corner(s, -1, 1)[0], corner(s, -1, -1)[0], corner(s, 1, -1)[0], corner(s, 1, 1)[0]]);
    quad([corner(-1, s, 1)[1], corner(1, s, 1)[1], corner(1, s, -1)[1], corner(-1, s, -1)[1]]);
    quad([corner(-1, -1, s)[2], corner(1, -1, s)[2], corner(1, 1, s)[2], corner(-1, 1, s)[2]]);
    for (const t of S) {
      const edge = (list) => face(...(s * t > 0 ? list : list.reverse()));
      edge([corner(-1, s, t)[1], corner(-1, s, t)[2], corner(1, s, t)[2], corner(1, s, t)[1]]);
      edge([corner(s, -1, t)[2], corner(s, -1, t)[0], corner(s, 1, t)[0], corner(s, 1, t)[2]]);
      edge([corner(s, t, 1)[1], corner(s, t, 1)[0], corner(s, t, -1)[0], corner(s, t, -1)[1]]);
      for (const u of S) {
        const [a, b, e] = corner(s, t, u);
        out.push(...(s * t * u > 0 ? [a, b, e] : [e, b, a]));
      }
    }
  }
  return fromCorners(out);
}
function fromCorners(list) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  g.computeVertexNormals();
  return g;
}
/** A gable roof with the ridge along z, and a bit of thickness. */
function gable(w, h, d, thick) {
  const x = w / 2, z = d / 2, t = thick;
  const at = (px, py, pz) => [px, py, pz];
  const [fl, fr, ft, bl, br, bt] = [at(-x, 0, z), at(x, 0, z), at(0, h, z), at(-x, 0, -z), at(x, 0, -z), at(0, h, -z)];
  const low = ([px, py, pz]) => [px * (1 - t * 0.9), py - t * (py > 0 ? 1.3 : 0), pz];
  const [fl2, fr2, ft2, bl2, br2, bt2] = [fl, fr, ft, bl, br, bt].map(low);
  return fromCorners([
    bl, fl, ft, bl, ft, bt, fr, br, bt, fr, bt, ft, // outside
    fl2, bl2, bt2, fl2, bt2, ft2, br2, fr2, ft2, br2, ft2, bt2, // inside
    fl, fl2, ft2, fl, ft2, ft, fr2, fr, ft, fr2, ft, ft2, // the front edge
    bl2, bl, bt, bl2, bt, bt2, br, br2, bt2, br, bt2, bt,
    fl, bl, bl2, fl, bl2, fl2, br, fr, fr2, br, fr2, br2, // and along the gutters
  ]);
}
/** The wall under a gable. */
const wedge = (w, h, d) => {
  const x = w / 2, z = d / 2;
  return fromCorners([
    [-x, 0, z], [x, 0, z], [0, h, z], [x, 0, -z], [-x, 0, -z], [0, h, -z],
    [-x, 0, -z], [-x, 0, z], [0, h, z], [-x, 0, -z], [0, h, z], [0, h, -z],
    [x, 0, z], [x, 0, -z], [0, h, -z], [x, 0, z], [0, h, -z], [0, h, z],
  ]);
};

class Shape {
  constructor() {
    this.data = Object.fromEntries(Object.keys(FIELDS).map((name) => [name, []]));
    this.current = 0;
    this.pivot = [0, 0, 0];
    this.frame = null;
    this.faces = 0;
    this.lamps = [];
    this.rough = false; // everything round gets fewer faces
  }

  /** What follows belongs to part `n`: a step of a building, or a bone. It grows or turns around `pivot`. */
  part(n, pivot = [0, 0, 0]) {
    this.current = n;
    this.pivot = this.frame ? this.out(pivot) : pivot;
    return this;
  }

  /** Places everything that `draw` adds together. */
  group({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }, draw) {
    const outer = this.frame, own = new THREE.Matrix4().compose(
      new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(euler.set(...turn)),
      new THREE.Vector3().setScalar(size),
    );
    this.frame = outer ? outer.clone().multiply(own) : own;
    draw(this);
    this.frame = outer;
    return this;
  }
  /** Where a point of the group is in the model. */
  out([x, y, z]) {
    return place.set(x, y, z).applyMatrix4(this.frame ?? matrix.identity()).toArray();
  }

  /**
   * @param {THREE.BufferGeometry} geometry
   * @param {string} color
   * @param {object} [o]
   * @param {number[]} [o.at]
   * @param {number[]} [o.turn] tilt around x, spin around y, tilt around z, in radians
   * @param {number|number[]} [o.size]
   * @param {boolean} [o.smooth] round instead of facets
   * @param {number} [o.vary] how much the faces differ in light
   * @param {number} [o.fade] how much darker it is below than on top: that makes leaves and hills look round
   * @param {string} [o.under] the colour it fades to below
   * @param {number} [o.sway] in the wind
   * @param {string} [o.glow] the light it gives at night
   * @param {boolean} [o.tinted] takes the colour of its copy
   * @param {boolean} [o.soft] gets its light from above, like the ground it grows on
   * @param {(x:number, y:number, z:number, color:THREE.Color) => void} [o.paint] changes the colour at a point
   */
  add(geometry, color, {
    at = [0, 0, 0], turn = [0, 0, 0], size = 1, smooth = false, vary = smooth ? 0 : 0.045, fade = 0, under = null,
    sway = 0, glow = '#000000', tinted = false, soft = false, paint = null,
  } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, d = this.data;
    const before = paint ? g.attributes.position.array.slice() : null;
    scale.set(...(typeof size === 'number' ? [size, size, size] : size));
    g.applyMatrix4(matrix.compose(place.set(...at), turnBy.setFromEuler(euler.set(...turn)), scale));
    if (this.frame) g.applyMatrix4(this.frame);
    if (!smooth) g.computeVertexNormals();
    else g.normalizeNormals();
    const { position: p, normal: n } = g.attributes;
    let low = Infinity, high = -Infinity;
    if (fade || under) for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); }
    shine.set(glow);
    const base = new THREE.Color(color), dark = new THREE.Color(under ?? color);
    const { pivot } = this;
    for (let i = 0; i < p.count; i++) {
      if (i % 3 === 0) this.faces++;
      const up = high > low ? (p.getY(i) - low) / (high - low) : 1;
      const light = (1 + (hash(this.faces, 3) - 0.5) * 2 * vary) * (1 - fade * (1 - up));
      tint.lerpColors(dark, base, under ? up : 1);
      paint?.(before[i * 3], before[i * 3 + 1], before[i * 3 + 2], tint);
      d.position.push(p.getX(i), p.getY(i), p.getZ(i));
      d.normal.push(...(soft ? [0, 1, 0] : [n.getX(i), n.getY(i), n.getZ(i)]));
      d.color.push(tint.r * light, tint.g * light, tint.b * light);
      d.glow.push(shine.r, shine.g, shine.b);
      d.part.push(this.current);
      d.pivot.push(...pivot);
      d.sway.push(sway);
      d.tinted.push(tinted ? 1 : 0);
    }
    return this;
  }

  // Boxes, tubes, cones and roofs stand on `at`. Balls are centred on it.

  /** `edge`: how much of the edges is taken off. */
  box(w, h, d, color, { edge = Math.min(w, h, d) * 0.16, ...o } = {}) {
    return this.add(sanded(w, h, d, Math.min(edge, Math.min(w, h, d) * 0.49)).translate(0, h / 2, 0), color, o);
  }
  tube(top, bottom, h, color, { sides = 9, ...o } = {}) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, h / 2, 0), color, o);
  }
  cone(r, h, color, { sides = 7, open = false, ...o } = {}) {
    return this.add(new THREE.ConeGeometry(r, h, sides, 1, open).translate(0, h / 2, 0), color, o);
  }
  ball(r, color, { detail = null, ...o } = {}) {
    const faces = Math.max(0, (detail ?? (o.smooth ? (r > 0.3 ? 3 : 2) : 1)) - (this.rough ? 1 : 0)), g = new THREE.IcosahedronGeometry(r, faces);
    if (o.smooth && !faces) g.setAttribute('normal', g.attributes.position.clone()); // with so few, three makes it flat
    return this.add(g, color, o);
  }
  roof(w, h, d, color, { thick = 0.1, ...o } = {}) {
    return this.add(gable(w, h, d, thick), color, o);
  }
  gable(w, h, d, color, o) {
    return this.add(wedge(w, h, d), color, o);
  }
  /** A stick from one point to another. */
  limb(from, to, r1, r2, color, { sides = 7, ...o } = {}) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), g = new THREE.CylinderGeometry(r2, r1, a.distanceTo(b), sides, 1);
    g.applyQuaternion(turnBy.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()).clone());
    return this.add(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), color, o);
  }
  /** A flat shape with some thickness, lying on the ground. @param {THREE.Shape[]} shapes in units, y is up on paper */
  flat(shapes, thick, color, o) {
    for (const shape of shapes) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 5 });
      this.add(g.rotateX(-Math.PI / 2), color, { vary: 0, ...o });
    }
    return this;
  }
  /** A lamp with a glow around it at night. */
  lamp(at, { size = 0.1, color = '#ffb04f', halo = 1 } = {}) {
    this.lamps.push({ at: this.out(at), size: halo, part: this.current });
    return this.ball(size, '#fff0cc', { at, glow: color, vary: 0, detail: 1 });
  }

  build() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of Object.entries(FIELDS)) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(this.data[name], size));
    }
    g.userData.lamps = this.lamps;
    return g;
  }
}

/** Draw a model. @param {(s:Shape) => void} draw @param {{rough?:boolean}} [o] @returns {THREE.BufferGeometry} */
export function model(draw, { rough = false } = {}) {
  const shape = new Shape();
  shape.rough = rough;
  draw(shape);
  return shape.build();
}
