// Places the scenery around the animal for one encounter, as SCENERY in data/photo/surroundings.js says. What's close by stays low, so it never hides the animal.
// The order in which luck is drawn is part of the picture, in both apps: a call more shifts everything after it.

import * as THREE from 'three';
import { clamp, TAU } from '../../core/base/maths.js';
import { mix, mul, writeLinear } from '../../core/base/colour.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { KINDS, sceneryMaterial } from './scenery-kinds.js';
import { seeded } from '../base/noise.js';

const ORBIT_M = 16; // reference metres: about where the camera walks round the animal
const TALL_M = 1.9; // reference metres: around an animal lower than this the flowers grow lower too

export class Scenery {
  constructor(root) {
    const material = sceneryMaterial();
    this.kinds = {};
    for (const [name, [make, max]] of Object.entries(KINDS)) {
      const m = new THREE.InstancedMesh(make(), material, max);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      m.geometry.setAttribute('instanceColor2', new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3));
      m.count = 0;
      m.visible = false;
      m.frustumCulled = false; // the copies surround the camera
      this.kinds[name] = m;
      root.add(m);
    }
    this.obj = new THREE.Object3D();
  }

  /**
   * @param {object} s  the style (core/world/atmosphere.js backdropFor)
   * @param {import('./layout.js').Layout} l
   * @param {string} [group]  the animal's: no trees close by while you study a tree
   */
  paint(s, l, group) {
    Object.assign(this, { s, l, R: seeded(l.seed) });
    this.low = clamp(l.subjectHeight / TALL_M, 0.35, 1);
    this.clear = l.clearRadius; // nothing tall inside it, so nothing stands between the camera and the animal
    const kinds = Object.values(this.kinds);
    for (const m of kinds) m.count = 0;
    const { SCENERY } = ATMOSPHERE.PHOTO;
    const begins = { near: l.subjectRadius * 1.25, clear: this.clear, trees: group === 'tree' ? 46 : this.clear + 2 };
    for (const { what, seasons, after, plus = 0, from = 0, ...rest } of SCENERY[s.biome] || SCENERY.urban)
      if (!seasons || seasons.includes(s.season)) this[what]({ ...rest, from: after ? Math.max(from, begins[after] + plus) : from });
    for (const m of kinds) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      m.geometry.attributes.instanceColor2.needsUpdate = true;
    }
  }

  // --- the basics ---

  /**
   * One copy at p = [x, z], `lift` above the ground (reference metres).
   * @param {number|number[]} rot  its turn, or [x, y, z] angles
   * @param {number[]} size  [x, y, z], times its own
   */
  put(kind, p, rot, size, main, second, lift = 0) {
    const m = this.kinds[kind];
    if (m.count >= m.instanceMatrix.count) return;
    const { obj } = this;
    const k = this.l.scale;
    const shade = 0.94 + this.R() * 0.12; // no two quite alike
    const i = m.count++;
    obj.position.set(p[0] * k, lift * k, p[1] * k);
    if (typeof rot === 'number') obj.rotation.set(0, rot, 0);
    else obj.rotation.set(...rot);
    obj.scale.set(size[0] * k, size[1] * k, size[2] * k);
    obj.updateMatrix();
    m.setMatrixAt(i, obj.matrix);
    writeLinear(m.instanceColor.array, i * 3, main[0] * shade, main[1] * shade, main[2] * shade);
    writeLinear(m.geometry.attributes.instanceColor2.array, i * 3, ...second);
  }

  turn = () => this.R() * TAU;
  vary = (c, amount) => mul(c, 1 + (this.R() - 0.5) * 2 * amount);
  pick = (list) => list[Math.floor(this.R() * list.length) % list.length];

  inside = (p, radius) => Math.hypot(p[0], p[1]) < radius;

  /** A spot on land in a ring, at least `inland` from any water; null after a few tries. */
  landSpot(from, to, inland) {
    const { R } = this;
    for (let t = 0; t < 6; t++) {
      const a = R() * TAU;
      const r = from + R() ** 1.25 * (to - from); // a little denser toward the inside
      const p = [Math.cos(a) * r, Math.sin(a) * r];
      if (this.l.land(p[0], p[1]) >= inland) return p;
    }
    return null;
  }

  /** place(p) for `count` spots on land. to: how far out at most, or a function of which one it is. */
  onLand(count, from, to, inland, place) {
    for (let i = 0; i < count; i++) {
      const p = this.landSpot(from, typeof to === 'function' ? to(i) : to, inland);
      if (p) place(p);
    }
  }

  /** place(p) for `count` spots where ok(distance from the water, distance from the animal) holds. */
  nearWater(count, tries, radius, ok, place) {
    for (let i = 0; i < count; i++) {
      for (let t = 0; t < tries; t++) {
        const a = this.R() * TAU;
        const r = radius();
        const p = [Math.cos(a) * r, Math.sin(a) * r];
        if (!ok(this.l.land(p[0], p[1]), r)) continue;
        place(p);
        break;
      }
    }
  }

  // --- close by: low cover ---

  cover({ from, to, grass = 0, flowers = 0, pebbles = 0 }) {
    const { s, R } = this;
    if (s.snowy) this.#stalks(grass / 4, from, to);
    else this.#tufts(grass, from, to);
    const bloom = s.flowers.length ? Math.round(flowers * s.flowerDensity) : 0;
    this.onLand(bloom, from, (i) => (i % 3 === 0 ? to : ORBIT_M + 4), 0.5, (p) => {
      const head = this.pick(s.flowers);
      const f = this.inside(p, ORBIT_M) ? (0.8 + R() * 0.3) * this.low : 0.9 + R() * 0.7;
      this.put('flower', p, this.turn(), [f, f, f], head, s.stem);
    });
    this.onLand(pebbles, from, to, 0.3, (p) => {
      const f = 0.15 + R() * R() * 0.6;
      const c = s.biome === 'beach' && R() < 0.4 ? s.shell : this.vary(s.rock, 0.15);
      this.put('rock', p, this.turn(), [f, f, f], c, c);
    });
  }

  mushrooms({ n, from, to }) {
    const { s } = this;
    this.onLand(n, from, to, 0.4, (p) => {
      const cap = this.pick(s.mushrooms);
      const f = 0.8 + this.R() * 0.8;
      this.put('mushroom', p, this.turn(), [f, f, f], cap, s.mushroomFoot);
    });
  }

  #tufts(count, from, to) {
    const { s, R } = this;
    this.onLand(count, from, (i) => (i % 3 === 0 ? to : ORBIT_M), 0.5, (p) => {
      const inside = this.inside(p, ORBIT_M);
      const h = inside ? 0.6 + R() * 0.25 : 0.7 + R() * 0.8;
      const c = mul(mix(s.grassDark, s.grassLight, R() * 0.6), 0.85);
      const f = inside ? (0.7 + R() * 0.25) * this.low : 0.8 + R() * 0.6;
      this.put('grass', p, this.turn(), [f, h * f, f], c, c);
    });
  }

  /** What sticks out of the snow. */
  #stalks(count, from, to) {
    const { straw } = this.s;
    this.onLand(count, from, to, 0.5, (p) => this.put('grass', p, this.turn(), [0.8, 0.5 + this.R() * 0.4, 0.8], this.vary(straw, 0.1), straw));
  }

  ferns({ n, from, to }) {
    const { fern } = this.s;
    this.onLand(n, from, to, 1, (p) => {
      const f = 2.2 + this.R() * 1.4;
      this.put('grass', p, this.turn(), [f * 1.3, f, f * 1.3], this.vary(fern, 0.1), fern);
    });
  }

  duneGrass({ n }) {
    const { R } = this;
    const { duneGrass } = this.s;
    this.onLand(n, this.l.subjectRadius * 1.5, 90, 8, (p) => {
      const f = this.inside(p, this.clear) ? 0.7 + R() * 0.3 : 1.2 + R() * 1.2;
      this.put('grass', p, this.turn(), [f, f * 1.3, f], this.vary(duneGrass, 0.12), duneGrass);
    });
  }

  flowerBeds({ n: beds, from, to }) {
    const { s, R } = this;
    if (!s.flowers.length || s.flowerDensity <= 0.05) return;
    this.onLand(beds, from, to, 1, (c) => {
      const head = this.pick(s.flowers);
      const n = Math.round(26 * s.flowerDensity);
      for (let i = 0; i < n; i++) {
        const p = [c[0] + (R() - 0.5) * 4.5, c[1] + (R() - 0.5) * 4.5];
        if (this.inside(p, this.l.subjectRadius * 1.3)) continue;
        const f = 0.9 + R() * 0.5;
        this.put('flower', p, this.turn(), [f, f, f], this.vary(head, 0.08), s.stem);
      }
    });
  }

  // --- further out: bushes, rocks and trees ---

  #scatter(kind, { n, from, to, min, max, inland = 2 }, color, amount) {
    const { R } = this;
    this.onLand(n, from, to, inland, (p) => {
      const f = min + R() * (max - min);
      const main = this.vary(color, amount);
      this.put(kind, p, this.turn(), [f, f * (0.85 + R() * 0.3), f], main, color);
    });
  }

  bushes = (o) => this.#scatter('bush', o, this.s.bush, 0.12);
  rocks = (o) => this.#scatter('rock', o, this.s.rock, 0.1);

  trees({ n, from, to, pine, far = false, inland = 4 }) {
    const { s, R } = this;
    const kind = (name) => (far ? `${name}Far` : name);
    this.onLand(n, from, to, inland, (p) => {
      const size = (far ? 1 : 0.85) + R() * 0.6;
      if (R() < pine * s.pines) {
        const sc = [size, size * (0.9 + R() * 0.5), size];
        if (s.snowy) this.put(kind('pineSnow'), p, this.turn(), sc, this.vary(s.snowyPine, 0.12), s.foam);
        else this.put(kind('pine'), p, this.turn(), sc, this.vary(s.conifer, 0.12), s.trunk);
      } else if (s.bareTrees) this.put('bare', p, this.turn(), [size, size, size], s.trunk, this.vary(s.trunk, 0.1));
      else {
        const crown = s.blossom.length && R() < 0.35 ? this.pick(s.blossom) : this.pick(s.crowns);
        const tall = R() < 0.2 ? 1.35 : 1;
        this.put(kind('tree'), p, this.turn(), [size, size * tall, size], this.vary(crown, 0.1), s.trunk);
      }
    });
  }

  palms({ from, to, inland }) {
    const { palm, palmTrunk, palms } = this.s;
    this.onLand(palms, from, to, inland, (p) => {
      const f = 0.9 + this.R() * 0.5;
      this.put('palm', p, this.turn(), [f, f, f], this.vary(palm, 0.1), palmTrunk);
    });
  }

  logs({ n, from, to }) {
    const { s, R } = this;
    this.onLand(n, from, to, 1, (p) => this.put('log', p, [0, R() * TAU, Math.PI / 2], [0.7, 3 + R() * 3, 0.7], mul(s.trunk, 0.9), s.trunk, 0.35));
  }

  // --- in and along the water ---

  /** Low inside `clear`: a tall one could stand between the lens and the animal. */
  reeds({ n, land, water }) {
    const { s, R } = this;
    this.nearWater(n, 12, () => this.l.subjectRadius * 1.6 + R() ** 0.8 * 70, (d, r) => d < land && d > -water && (r > this.clear || R() < 0.35), (p) => {
      const h = this.inside(p, this.clear) ? 0.22 + R() * 0.08 : 0.8 + R() * 0.7;
      const f = 0.9 + R() * 0.4;
      this.put('reed', p, this.turn(), [f, h * f, f], this.vary(s.reed, 0.1), s.reedHead);
    });
  }

  lilies({ n }) {
    const { s, R } = this;
    if (s.snowy) return; // frozen
    this.nearWater(n, 12, () => this.l.subjectRadius * 1.8 + R() * 45, (d) => d < -1.5 && d > -16, (p) => {
      const pad = this.vary(s.lilyPad, 0.12);
      const f = 0.7 + R() * 0.8;
      this.put('lily', p, this.turn(), [f, f, f], pad, pad, 0.035);
      if (R() < 0.25 && s.flowers.length) this.put('flower', [p[0] + 0.15, p[1] + 0.1], this.turn(), [1.2, 0.25, 1.2], s.lilyFlower, pad, 0.04);
    });
  }

  /** Light streaks on open water, and rings round an animal swimming in it. */
  ripples({ n }) {
    const { s, l, R } = this;
    if (s.snowy) return;
    const wind = R() * Math.PI;
    this.nearWater(n, 10, () => l.subjectRadius * 2 + R() ** 1.3 * 70, (d) => d < -2.5, (p) => {
      const f = 0.6 + R() * 0.9;
      this.put('ripple', p, wind + (R() - 0.5) * 0.5, [f, 1, f], this.vary(s.ripple, 0.06), s.ripple, 0.035);
    });
    if (l.land(0, 0) > -1) return;
    for (let i = 0; i < 3; i++) {
      const r = l.subjectRadius * (1 + i * 0.55);
      const c = mix(s.ripple, s.water, i * 0.3);
      this.put('ring', [0, 0], 0, [r, 1, r], c, c, 0.04);
    }
  }

  // --- people's traces: farmland and town ---

  /** A point `across` the crop rows (or streets) and `along` them. */
  onRows(across, along) {
    const [x, z] = this.l.rows;
    return [x * across - z * along, z * across + x * along];
  }

  hedgerow({ from, to: length }) {
    const { s, R } = this;
    const sign = R() < 0.5 ? -1 : 1;
    for (let t = -length; t <= length; t += 2.2 + R() * 1.2) {
      const p = this.onRows(sign * (from + (R() - 0.5) * 2), t);
      if (this.inside(p, this.clear) || this.l.land(p[0], p[1]) < 2) continue;
      const f = 1.1 + R() * 0.6;
      this.put('bush', p, this.turn(), [f, f * 1.1, f], this.vary(s.bush, 0.12), s.bush);
      if (R() >= 0.12) continue;
      const f2 = 0.9 + R() * 0.3;
      this.put(s.bareTrees ? 'bare' : 'tree', p, this.turn(), [f2, f2, f2], s.bareTrees ? s.trunk : this.vary(s.crowns[0], 0.1), s.trunk);
    }
  }

  fence({ from }) {
    const { fence } = this.s;
    const [x, z] = this.l.rows;
    const along = Math.atan2(-z, x);
    const across = (this.R() < 0.5 ? -1 : 1) * from;
    for (let t = -45; t <= 45; t += 3.2) {
      this.put('box', this.onRows(across, t), along, [0.18, 1.25, 0.18], fence, fence);
      for (const height of [0.95, 0.5]) this.put('box', this.onRows(across, t + 1.6), along, [0.08, 0.1, 3.2], mul(fence, 0.95), fence, height);
    }
  }

  hay({ n, from, to }) {
    const { hay } = this.s;
    this.onLand(n, from, to, 3, (p) => this.put('log', p, [0, this.R() * TAU, Math.PI / 2], [1.6, 1.3, 1.6], this.vary(hay, 0.08), hay, 0.8));
  }

  barn({ from }) {
    const { barn, roof } = this.s;
    const a = this.turn();
    const p = [Math.cos(a) * from, Math.sin(a) * from];
    const facing = this.turn();
    this.put('box', p, facing, [9, 5.5, 14], barn, barn);
    this.put('roof', p, facing, [10, 3.5, 14.6], roof, roof, 5.5);
  }

  planters({ n, from, to }) {
    const { s, R } = this;
    const stone = mul(s.paving, 0.92);
    this.onLand(n, from, to, 1, (p) => {
      const yaw = this.turn();
      this.put('box', p, yaw, [2.4, 0.6, 1.1], stone, stone);
      if (!s.flowers.length || s.flowerDensity < 0.1) return;
      const head = this.pick(s.flowers);
      const [c, sn] = [Math.cos(yaw), Math.sin(yaw)];
      for (let i = 0; i < 6; i++) {
        const x = (R() - 0.5) * 2;
        const z = (R() - 0.5) * 0.8;
        this.put('flower', [p[0] + x * c + z * sn, p[1] - x * sn + z * c], this.turn(), [1.1, 1.1, 1.1], head, s.stem, 0.6);
      }
    });
  }

  hedges({ n, from, to }) {
    const { hedge } = this.s;
    this.onLand(n, from, to, 1, (p) => this.put('bush', p, this.turn(), [2.4 + this.R() * 1.6, 0.95, 1], this.vary(hedge, 0.06), hedge));
  }

  streetTrees({ from }) {
    const { s } = this;
    for (const across of [from + 4, -(from + 10)])
      for (let t = -70; t <= 70; t += 9) {
        const p = this.onRows(across, t);
        if (this.inside(p, this.clear)) continue;
        if (s.bareTrees) this.put('bare', p, this.turn(), [1, 1, 1], s.trunk, s.trunk);
        else {
          const crown = s.blossom.length && this.R() < 0.5 ? s.blossom[0] : this.pick(s.crowns);
          this.put('tree', p, this.turn(), [0.9, 1.05, 0.9], this.vary(crown, 0.08), s.trunk);
        }
      }
  }
}
