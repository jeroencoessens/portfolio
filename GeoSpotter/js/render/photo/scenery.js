// Places the scenery around the subject for one encounter: grass and flowers close by (low, so they never hide
// the animal), bushes, reeds, logs, hedges, a fence and a barn further out, a near tree line and a denser
// far one. Which of it, and how much, is each biome's recipe at the bottom. Everything comes from the spawn's
// seed, so an encounter always looks the same, in both apps (Unity: PhotoScenery).
//
// The order in which luck is drawn is part of the picture: adding a call shifts everything after it, and the app has to follow.

import * as THREE from 'three';
import { clamp, TAU } from '../../core/base/maths.js';
import { hex, mix, mul, writeLinear } from '../../core/base/colour.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { KINDS, sceneryMaterial } from './scenery-kinds.js';
import { seeded } from '../base/noise.js';

const ORBIT_M = 16; // reference metres: the camera walks round the subject about this far out
const TALL_M = 1.9; // an animal at least this tall stands out above the flowers; for a lower one they grow lower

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
   * @param {string} [group]  the subject's group of life: no trees close by while you study a tree
   */
  paint(s, l, group) {
    Object.assign(this, { s, l, R: seeded(l.seed) });
    this.near = l.subjectRadius * 1.25;
    this.low = clamp(l.subjectHeight / TALL_M, 0.35, 1);
    this.clear = l.clearRadius; // nothing tall inside it, so nothing stands between the camera and the animal
    this.treesFrom = group === 'tree' ? 46 : this.clear + 2;
    this.stem = mix(s.grassDark, hex('#3f8a35'), 0.4);
    const kinds = Object.values(this.kinds);
    for (const m of kinds) m.count = 0;
    (RECIPES[s.biome] || RECIPES.urban)(this, s);
    for (const m of kinds) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      m.geometry.attributes.instanceColor2.needsUpdate = true;
    }
  }

  // --- the basics --------------------------------------------------------------------------------------

  /**
   * One copy at p = [x, z] (reference metres), `lift` above the ground.
   * @param {number|number[]} rot  its turn, or [x, y, z] angles
   * @param {number[]} size  [x, y, z]
   * @param {number[]} main, second  its two colours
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
  bushColours = () => [this.vary(this.s.bush, 0.12), this.s.bush];
  /** A colour by night, and one by day. */
  byNight = (night, day) => hex(this.s.night ? night : day);

  /** Inside the camera's circle, where everything stays low. */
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

  /** `count` times: a spot on land, and what to do with it. */
  onLand(count, from, to, inland, place) {
    for (let i = 0; i < count; i++) {
      const p = this.landSpot(from, typeof to === 'function' ? to(i) : to, inland);
      if (p) place(p);
    }
  }

  /** `count` times: a spot near the water's edge where ok(distance from the water, radius) holds. */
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

  // --- close by: low cover -------------------------------------------------------------------------------

  /** Grass tufts, flowers in the season's colours, pebbles and mushrooms. */
  cover(from, to, grass, flowers, pebbles, mushrooms) {
    const { s, R } = this;
    if (s.snowy) this.#stalks(grass / 4, from, to);
    else this.#tufts(grass, from, to);
    const bloom = s.flowers.length ? Math.round(flowers * s.flowerDensity) : 0;
    this.onLand(bloom, from, (i) => (i % 3 === 0 ? to : ORBIT_M + 4), 0.5, (p) => {
      const head = this.pick(s.flowers);
      const f = this.inside(p, ORBIT_M) ? (0.8 + R() * 0.3) * this.low : 0.9 + R() * 0.7;
      this.put('flower', p, this.turn(), [f, f, f], head, this.stem);
    });
    this.onLand(pebbles, from, to, 0.3, (p) => {
      const f = 0.15 + R() * R() * 0.6;
      const c = s.biome === 'beach' && R() < 0.4 ? this.byNight('#8e8a86', '#f4ede2') : this.vary(s.rock, 0.15);
      this.put('rock', p, this.turn(), [f, f, f], c, c);
    });
    this.onLand(mushrooms, from, to, 0.4, (p) => {
      let cap = hex(R() < 0.4 ? '#d8432f' : R() < 0.5 ? '#b07a45' : '#e8d2a8');
      if (s.night) cap = mix(cap, hex(ATMOSPHERE.DARK.INK), 0.4);
      const f = 0.8 + R() * 0.8;
      this.put('mushroom', p, this.turn(), [f, f, f], cap, this.byNight('#9a9488', '#f1e8d6'));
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

  /** In snow only a few dry stalks poke through. */
  #stalks(count, from, to) {
    const straw = this.byNight('#6f6a5c', '#c9b78a');
    this.onLand(count, from, to, 0.5, (p) => this.put('grass', p, this.turn(), [0.8, 0.5 + this.R() * 0.4, 0.8], this.vary(straw, 0.1), straw));
  }

  ferns(count, from, to) {
    const fern = mix(this.s.grassDark, hex(this.s.season === 'autumn' ? '#b8783a' : '#2f7a3a'), 0.4);
    this.onLand(count, from, to, 1, (p) => {
      const f = 2.2 + this.R() * 1.4;
      this.put('grass', p, this.turn(), [f * 1.3, f, f * 1.3], this.vary(fern, 0.1), fern);
    });
  }

  duneGrass(count) {
    const { R } = this;
    const c = mix(this.s.grassLight, this.s.sand, 0.35);
    this.onLand(count, this.l.subjectRadius * 1.5, 90, 8, (p) => {
      const f = this.inside(p, this.clear) ? 0.7 + R() * 0.3 : 1.2 + R() * 1.2;
      this.put('grass', p, this.turn(), [f, f * 1.3, f], this.vary(c, 0.12), c);
    });
  }

  flowerBeds(beds, from, to) {
    const { s, R } = this;
    if (!s.flowers.length || s.flowerDensity <= 0.05) return;
    this.onLand(beds, from, to, 1, (c) => {
      const head = this.pick(s.flowers);
      const n = Math.round(26 * s.flowerDensity);
      for (let i = 0; i < n; i++) {
        const p = [c[0] + (R() - 0.5) * 4.5, c[1] + (R() - 0.5) * 4.5];
        if (this.inside(p, this.l.subjectRadius * 1.3)) continue;
        const f = 0.9 + R() * 0.5;
        this.put('flower', p, this.turn(), [f, f, f], this.vary(head, 0.08), this.stem);
      }
    });
  }

  // --- further out: bushes and trees -----------------------------------------------------------------------

  /** `count` of one kind, `min` … `max` in size; colours() → [main, second]. */
  scatter(kind, count, from, to, min, max, colours, inland = 2) {
    const { R } = this;
    this.onLand(count, from, to, inland, (p) => {
      const f = min + R() * (max - min);
      const [a, b] = colours();
      this.put(kind, p, this.turn(), [f, f * (0.85 + R() * 0.3), f], a, b);
    });
  }

  /** A ring of trees, `pine` of them conifers: the near line, or the far and denser one (simpler shapes). */
  trees(count, from, to, pine, { far = false, inland = 4 } = {}) {
    const { s, R } = this;
    const kind = (name) => (far ? `${name}Far` : name);
    this.onLand(count, from, to, inland, (p) => {
      const size = (far ? 1 : 0.85) + R() * 0.6;
      if (R() < pine) {
        const sc = [size, size * (0.9 + R() * 0.5), size];
        if (s.snowy) this.put(kind('pineSnow'), p, this.turn(), sc, this.vary(this.byNight('#1d3a34', '#2c5e45'), 0.12), s.foam);
        else this.put(kind('pine'), p, this.turn(), sc, this.vary(s.conifer, 0.12), s.trunk);
      } else if (s.bareTrees) this.put('bare', p, this.turn(), [size, size, size], s.trunk, this.vary(s.trunk, 0.1));
      else {
        const crown = s.blossom.length && R() < 0.35 ? this.pick(s.blossom) : this.pick(s.crowns);
        const tall = R() < 0.2 ? 1.35 : 1;
        this.put(kind('tree'), p, this.turn(), [size, size * tall, size], this.vary(crown, 0.1), s.trunk);
      }
    });
  }

  palms(count) {
    const leaves = this.byNight('#1f4a3a', '#3fa850');
    const trunk = this.byNight('#5a4c3c', '#a8875a');
    this.onLand(count, this.clear, 80, 14, (p) => {
      const f = 0.9 + this.R() * 0.5;
      this.put('palm', p, this.turn(), [f, f, f], this.vary(leaves, 0.1), trunk);
    });
  }

  logs(count, from, to) {
    const { s, R } = this;
    this.onLand(count, from, to, 1, (p) => this.put('log', p, [0, R() * TAU, Math.PI / 2], [0.7, 3 + R() * 3, 0.7], mul(s.trunk, 0.9), s.trunk, 0.35));
  }

  // --- in and along the water -------------------------------------------------------------------------------

  /** Up to `landSide` metres on land and `waterSide` in the water. Inside the camera's circle as low as the grass
   *  (a tall clump there could stand between the lens and the animal). */
  reeds(count, landSide, waterSide) {
    const { s, R } = this;
    this.nearWater(count, 12, () => this.l.subjectRadius * 1.6 + R() ** 0.8 * 70, (d, r) => d < landSide && d > -waterSide && (r > this.clear || R() < 0.35), (p) => {
      const h = this.inside(p, this.clear) ? 0.22 + R() * 0.08 : 0.8 + R() * 0.7;
      const f = 0.9 + R() * 0.4;
      this.put('reed', p, this.turn(), [f, h * f, f], this.vary(s.reed, 0.1), s.reedHead);
    });
  }

  lilies(count) {
    const { s, R } = this;
    if (s.snowy) return; // frozen
    this.nearWater(count, 12, () => this.l.subjectRadius * 1.8 + R() * 45, (d) => d < -1.5 && d > -16, (p) => {
      const pad = this.vary(s.lilyPad, 0.12);
      const f = 0.7 + R() * 0.8;
      this.put('lily', p, this.turn(), [f, f, f], pad, pad, 0.035);
      if (R() < 0.25 && s.flowers.length) this.put('flower', [p[0] + 0.15, p[1] + 0.1], this.turn(), [1.2, 0.25, 1.2], this.byNight('#9b8aa6', '#ffd1e6'), pad, 0.04);
    });
  }

  /** Light streaks on open water, and rings round an animal swimming in it. */
  ripples(count) {
    const { s, l, R } = this;
    if (s.snowy) return;
    const light = mix(s.water, s.foam, 0.3);
    const wind = R() * Math.PI;
    this.nearWater(count, 10, () => l.subjectRadius * 2 + R() ** 1.3 * 70, (d) => d < -2.5, (p) => {
      const f = 0.6 + R() * 0.9;
      this.put('ripple', p, wind + (R() - 0.5) * 0.5, [f, 1, f], this.vary(light, 0.06), light, 0.035);
    });
    if (l.land(0, 0) > -1) return;
    for (let i = 0; i < 3; i++) {
      const r = l.subjectRadius * (1 + i * 0.55);
      const c = mix(light, s.water, i * 0.3);
      this.put('ring', [0, 0], 0, [r, 1, r], c, c, 0.04);
    }
  }

  // --- people's traces: farmland and town ---------------------------------------------------------------------

  /** A point `across` the crop rows (or streets) and `along` them. */
  onRows(across, along) {
    const [x, z] = this.l.rows;
    return [x * across - z * along, z * across + x * along];
  }

  hedgerow(distance, length) {
    const { s, R } = this;
    const sign = R() < 0.5 ? -1 : 1;
    for (let t = -length; t <= length; t += 2.2 + R() * 1.2) {
      const p = this.onRows(sign * (distance + (R() - 0.5) * 2), t);
      if (this.inside(p, this.clear) || this.l.land(p[0], p[1]) < 2) continue;
      const f = 1.1 + R() * 0.6;
      this.put('bush', p, this.turn(), [f, f * 1.1, f], this.vary(s.bush, 0.12), s.bush);
      if (R() >= 0.12) continue;
      const f2 = 0.9 + R() * 0.3;
      this.put(s.bareTrees ? 'bare' : 'tree', p, this.turn(), [f2, f2, f2], s.bareTrees ? s.trunk : this.vary(s.crowns[0], 0.1), s.trunk);
    }
  }

  fence(distance) {
    const { fence } = this.s;
    const [x, z] = this.l.rows;
    const along = Math.atan2(-z, x);
    const across = (this.R() < 0.5 ? -1 : 1) * distance;
    for (let t = -45; t <= 45; t += 3.2) {
      this.put('box', this.onRows(across, t), along, [0.18, 1.25, 0.18], fence, fence);
      for (const height of [0.95, 0.5]) this.put('box', this.onRows(across, t + 1.6), along, [0.08, 0.1, 3.2], mul(fence, 0.95), fence, height);
    }
  }

  hayBales(count) {
    const { hay } = this.s;
    this.onLand(count, this.clear + 6, 80, 3, (p) => this.put('log', p, [0, this.R() * TAU, Math.PI / 2], [1.6, 1.3, 1.6], this.vary(hay, 0.08), hay, 0.8));
  }

  barn(distance) {
    const { s, R } = this;
    const a = R() * TAU;
    const p = [Math.cos(a) * distance, Math.sin(a) * distance];
    const facing = R() * TAU;
    const wall = this.byNight('#5a2a2a', s.snowy ? '#a8473a' : '#b8463a');
    this.put('box', p, facing, [9, 5.5, 14], wall, wall);
    this.put('roof', p, facing, [10, 3.5, 14.6], s.roof, s.roof, 5.5);
  }

  planters(count, from, to) {
    const { s, R } = this;
    const stone = mul(s.paving, 0.92);
    this.onLand(count, from, to, 1, (p) => {
      const yaw = this.turn();
      this.put('box', p, yaw, [2.4, 0.6, 1.1], stone, stone);
      if (!s.flowers.length || s.flowerDensity < 0.1) return;
      const head = this.pick(s.flowers);
      const c = Math.cos(yaw);
      const n = Math.sin(yaw);
      for (let i = 0; i < 6; i++) {
        const x = (R() - 0.5) * 2;
        const z = (R() - 0.5) * 0.8;
        this.put('flower', [p[0] + x * c + z * n, p[1] - x * n + z * c], this.turn(), [1.1, 1.1, 1.1], head, this.stem, 0.6);
      }
    });
  }

  hedges(count, from, to) {
    const { s } = this;
    const hedge = s.snowy ? s.bush : mix(s.bush, hex('#2f6b3a'), 0.2);
    this.onLand(count, from, to, 1, (p) => this.put('bush', p, this.turn(), [2.4 + this.R() * 1.6, 0.95, 1], this.vary(hedge, 0.06), hedge));
  }

  streetTrees(from) {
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

// --- the recipes, per biome (the same numbers in the Unity app) -----------------------------------------------

const RECIPES = {
  forest(g, s) {
    g.cover(g.near, 34, 110, 30, 10, s.season === 'autumn' ? 22 : 8);
    g.scatter('bush', 34, g.clear, 42, 0.9, 1.5, g.bushColours);
    g.ferns(36, g.clear, 40);
    g.logs(4, g.clear, 40);
    g.trees(150, g.treesFrom, 95, 0.45);
    g.trees(220, 95, 150, 0.5, { far: true });
  },
  park(g) {
    g.cover(g.near, 32, 50, 0, 6, 0);
    g.flowerBeds(5, 10, 30);
    g.scatter('bush', 30, g.clear, 45, 0.9, 1.4, g.bushColours);
    g.trees(55, g.treesFrom, 110, 0.1);
    g.trees(200, 110, 150, 0.15, { far: true });
  },
  meadow(g) {
    g.cover(g.near, 36, 190, 170, 8, 0);
    g.hedgerow(g.clear + 12, 70);
    g.trees(14, Math.max(g.treesFrom, 40), 110, 0.05);
    g.trees(160, 110, 150, 0.1, { far: true });
  },
  wetland(g) {
    g.cover(g.near, 32, 90, 30, 0, 0);
    g.reeds(90, 3.5, 3);
    g.lilies(28);
    g.ripples(30);
    g.scatter('bush', 26, g.clear, 45, 0.9, 1.4, g.bushColours);
    g.trees(45, g.treesFrom, 105, 0.15);
    g.trees(180, 105, 150, 0.2, { far: true });
  },
  water(g) {
    g.cover(g.near, 32, 60, 20, 6, 0);
    g.reeds(110, 3, 2.5);
    g.lilies(45);
    g.ripples(80);
    g.scatter('bush', 22, g.clear, 50, 0.9, 1.4, g.bushColours);
    g.trees(70, g.treesFrom, 120, 0.25);
    g.trees(200, 120, 160, 0.3, { far: true });
  },
  beach(g, s) {
    g.duneGrass(90);
    g.ripples(60);
    g.cover(g.near, 30, 0, 6, 26, 0);
    if (s.tropical || s.season !== 'winter') g.palms(s.tropical ? 16 : 6);
    g.scatter('bush', 14, g.clear, 60, 0.8, 1.2, g.bushColours, 30);
    g.trees(70, 70, 150, 0.4, { far: true, inland: 45 });
  },
  mountain(g, s) {
    g.cover(g.near, 34, 70, 45, 30, 0);
    g.scatter('rock', 28, g.clear, 60, 1.6, 3.2, () => [g.vary(s.rock, 0.1), s.rock]);
    g.scatter('bush', 16, g.clear, 45, 0.7, 1.1, g.bushColours);
    g.trees(60, g.treesFrom, 120, 0.85);
    g.trees(160, 120, 160, 0.9, { far: true });
  },
  farmland(g, s) {
    g.cover(g.near, 30, 60, 30, 6, 0);
    g.fence(g.clear + 2);
    if (s.season === 'summer' || s.season === 'autumn') g.hayBales(14);
    g.barn(78);
    g.hedgerow(g.clear + 18, 55);
    g.trees(18, Math.max(g.treesFrom, 40), 110, 0.05);
    g.trees(170, 110, 150, 0.1, { far: true });
  },
  urban(g) {
    g.cover(g.near, 30, 40, 0, 4, 0);
    g.planters(7, g.clear - 6, 32);
    g.hedges(18, g.clear, 40);
    g.streetTrees(g.treesFrom);
    g.trees(60, 95, 125, 0.05, { far: true });
  },
};
