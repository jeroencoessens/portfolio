/**
 * A smooth skin over a row of ovals, like a body from tail to neck. Every oval is [z, y, half its width, half its
 * height], and stands at right angles to the way the row goes, so it can also bend up into a neck or down into a trunk.
 */
import * as THREE from 'three';

const spline = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export class Loft {
  /** While this is on they get fewer faces: for a model that you only see from far away. */
  static rough = false;

  /**
   * @param {number[][]} ovals
   * @param {{round?:number, steps?:number}} [o] round: 1 is an oval, less is more like a box. steps: rings between two ovals
   */
  constructor(ovals, { round = 1, steps = 5 } = {}) {
    this.round = round;
    const at = (i) => ovals[Math.max(0, Math.min(ovals.length - 1, i))], rings = [];
    for (let i = 0; i < ovals.length - 1; i++) {
      for (let k = 0; k < steps; k++) {
        rings.push([0, 1, 2, 3].map((n) => spline(at(i - 1)[n], at(i)[n], at(i + 1)[n], at(i + 2)[n], k / steps)));
      }
    }
    rings.push([...ovals.at(-1)]);
    this.rings = rings.map(([z, y, w, h], i) => {
      const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
      const dz = b[0] - a[0], dy = b[1] - a[1], long = Math.hypot(dz, dy) || 1;
      return { z, y, w: Math.max(0.004, w), h: Math.max(0.004, h), up: [dz / long, -dy / long] }; // up as y and z
    });
  }

  #point({ z, y, w, h, up }, angle, out = new THREE.Vector3()) {
    const c = Math.cos(angle), s = Math.sin(angle), { round } = this;
    const x = Math.sign(c) * Math.abs(c) ** round * w, high = Math.sign(s) * Math.abs(s) ** round * h;
    return out.set(x, y + up[0] * high, z + up[1] * high);
  }

  /**
   * A place on the skin.
   * @param {number} t 0 to 1, along the row
   * @param {number} degrees 0 = the right, 90 = on top
   * @param {number} [out] so far above the skin
   * @returns {number[]}
   */
  at(t, degrees, out = 0) {
    const i = Math.round(t * (this.rings.length - 1)), ring = this.rings[i], a = THREE.MathUtils.degToRad(degrees);
    const p = this.#point(ring, a), middle = new THREE.Vector3(0, ring.y, ring.z);
    return p.add(p.clone().sub(middle).normalize().multiplyScalar(out)).toArray();
  }

  geometry(sides = 18) {
    const { rough } = Loft, rings = rough ? this.rings.filter((_, i, { length }) => i % 3 === 0 || i === length - 1) : this.rings;
    const position = [], index = [], p = new THREE.Vector3();
    if (rough) sides = Math.max(5, Math.round(sides * 0.55));
    for (const ring of rings) for (let k = 0; k < sides; k++) position.push(...this.#point(ring, (k / sides) * Math.PI * 2, p).toArray());
    for (let i = 0; i < rings.length - 1; i++) {
      for (let k = 0; k < sides; k++) {
        const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = a + sides, d = b + sides;
        index.push(a, b, c, b, d, c);
      }
    }
    for (const [i, flip] of [[0, true], [rings.length - 1, false]]) {
      const middle = position.length / 3;
      position.push(0, rings[i].y, rings[i].z);
      for (let k = 0; k < sides; k++) {
        const a = i * sides + k, b = i * sides + ((k + 1) % sides);
        index.push(...(flip ? [middle, b, a] : [middle, a, b]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
}
