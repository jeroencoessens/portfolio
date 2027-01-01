/** Everything that grows. A part of it stands there from the start, and the rest comes as the planet gets free. */
import * as THREE from 'three';
import { BOARD } from '../config/economy.js';
import { hash, seeded } from '../sim/random.js';
import { LENGTH, inShade, inView } from './bend.js';
import { Copies } from './copies.js';
import { noise } from './ground.js';
import { material } from './materials.js';
import { alongOf, heading, lane } from './route.js';
import { model } from './shapes.js';
import { toRoute } from './sites.js';

const TAU = Math.PI * 2;
const shade = (color, much) => `#${new THREE.Color(color).multiplyScalar(much).getHexString()}`;
const mixed = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/** A ball of leaves: lumpy, lighter on top. */
function leaves(s, r, color, { at, size = [1, 0.9, 1], sway = 0.5, seed = 0, detail = 1, tinted = true }) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.86 + 0.3 * hash(Math.round(x * 90), Math.round(y * 90) + seed, Math.round(z * 90));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  s.add(g, color, { at, size, vary: 0.05, under: mixed(shade(color, 0.68), '#2f5a6a', 0.14), sway, tinted });
}
const blade = (s, color, { at, lean, turn, high, wide = 0.07, tip = color, sway = 1 }) =>
  s.cone(wide, high, tip, { at, turn: [lean, turn, 0], sides: 3, under: shade(color, 0.72), vary: 0.03, sway, tinted: true, soft: true });

/** A flower seen from above, with petals that point up a bit. */
function petals(n, r) {
  const v = [], at = (a, far, y) => [Math.cos(a) * far, y, Math.sin(a) * far];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, wide = TAU / n / 2;
    const root = [0, 0.02, 0], left = at(a - wide * 0.86, r * 0.72, r * 0.2), right = at(a + wide * 0.86, r * 0.72, r * 0.2), top = at(a, r, r * 0.12), low = at(a, r * 0.6, -r * 0.16);
    v.push(root, right, left, left, right, top, root, left, low, root, low, right, left, top, low, right, low, top);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  return g;
}

/** How plants look, in the colours of the planet. */
const MODELS = {
  oak: (s, { leaf, trunk }) => {
    s.limb([0, 0, 0], [0.05, 1.5, 0], 0.26, 0.17, trunk, { sides: 6, fade: 0.3 });
    s.limb([0.03, 1, 0], [0.6, 1.8, 0.1], 0.11, 0.07, trunk, { sides: 5 });
    leaves(s, 1.15, leaf[1], { at: [0, 2.55, 0], seed: 1 });
    leaves(s, 0.8, leaf[0], { at: [0.86, 2.05, 0.22], seed: 2 });
    leaves(s, 0.78, leaf[0], { at: [-0.8, 2.1, 0.28], seed: 3 });
    leaves(s, 0.72, leaf[2], { at: [0.12, 3.25, -0.1], seed: 4 });
    leaves(s, 0.66, leaf[1], { at: [-0.1, 2.15, -0.75], seed: 5 });
  },
  birch: (s, { leaf }) => {
    s.limb([0, 0, 0], [0.12, 3, 0], 0.13, 0.07, '#f3ede0', { sides: 6, fade: 0.18, sway: 0.2 });
    for (const [y, x] of [[0.5, 0.1], [1.05, -0.08], [1.5, 0.11]]) s.box(0.12, 0.05, 0.1, '#5a5048', { at: [x, y, 0.07], edge: 0.01 });
    leaves(s, 0.66, leaf[2], { at: [0.1, 3.3, 0], size: [0.9, 1.35, 0.9], sway: 0.8, seed: 6 });
    leaves(s, 0.52, leaf[1], { at: [0.45, 2.6, 0.14], size: [1, 1.15, 1], sway: 0.8, seed: 7 });
    leaves(s, 0.5, leaf[2], { at: [-0.34, 2.4, 0.1], size: [1, 1.15, 1], sway: 0.8, seed: 8 });
  },
  willow: (s, { leaf, trunk }) => {
    s.limb([0, 0, 0], [0.2, 1.7, 0], 0.27, 0.18, trunk, { sides: 6, fade: 0.3 });
    leaves(s, 1.15, leaf[1], { at: [0.1, 2.6, 0], size: [1.2, 0.72, 1.2], seed: 9 });
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU, r = 1.02 + 0.2 * hash(i, 4), long = 1.5 + hash(i, 5) * 0.9;
      leaves(s, 0.32, leaf[i % 2 ? 1 : 2], { at: [0.1 + Math.cos(a) * r, 2.45 - long * 0.36, Math.sin(a) * r], size: [0.95, long * 1.25, 0.95], sway: 1, seed: 20 + i });
    }
  },
  fir: (s, { leaf, trunk }) => {
    s.tube(0.13, 0.17, 0.8, trunk, { sides: 6 });
    [[1.15, 1.35, 0.55], [0.9, 1.25, 1.3], [0.64, 1.1, 2.05], [0.38, 0.85, 2.75]].forEach(([r, h, y], i) =>
      s.cone(r, h, '#4f8f58', { at: [0, y, 0], turn: [0, i * 0.5, 0], sides: 8, under: '#2b5f50', vary: 0.06, sway: 0.25, tinted: true }));
  },
  snowfir: (s, { leaf, trunk }) => {
    s.tube(0.13, 0.17, 0.8, trunk, { sides: 6 });
    [[1.15, 1.35, 0.55], [0.9, 1.25, 1.3], [0.64, 1.1, 2.05], [0.38, 0.85, 2.75]].forEach(([r, h, y], i) => {
      s.cone(r, h, leaf[1], { at: [0, y, 0], turn: [0, i * 0.5, 0], sides: 8, under: shade(leaf[2], 0.7), vary: 0.06, sway: 0.25 });
      s.cone(r * 0.78, h * 0.72, '#fbfdff', { at: [0, y + h * 0.33, 0], turn: [0, i * 0.5 + 0.3, 0], sides: 8, under: '#cfdff2', vary: 0.03, sway: 0.25 });
    });
  },
  cypress: (s, { leaf, trunk }) => {
    s.tube(0.1, 0.13, 0.5, trunk, { sides: 5 });
    leaves(s, 0.62, leaf[0], { at: [0, 2.2, 0], size: [0.82, 3, 0.82], sway: 0.5, seed: 10 });
  },
  olive: (s, { leaf, trunk }) => {
    s.limb([0, 0, 0], [0.25, 0.85, 0.05], 0.22, 0.14, trunk, { sides: 6, fade: 0.25 });
    s.limb([0.2, 0.75, 0], [-0.45, 1.5, 0.1], 0.12, 0.07, trunk, { sides: 5 });
    s.limb([0.2, 0.75, 0], [0.7, 1.45, -0.1], 0.12, 0.07, trunk, { sides: 5 });
    leaves(s, 0.78, leaf[1], { at: [-0.5, 1.85, 0.1], size: [1.1, 0.75, 1], seed: 11 });
    leaves(s, 0.8, leaf[2], { at: [0.68, 1.85, -0.08], size: [1.1, 0.75, 1], seed: 12 });
    leaves(s, 0.6, leaf[1], { at: [0.1, 2.25, 0], size: [1.1, 0.75, 1], seed: 13 });
  },
  palm: (s, { leaf, trunk }) => {
    const bow = [[0, 0], [0.18, 1], [0.5, 2], [0.95, 2.9]];
    for (let i = 0; i < 3; i++) s.limb([bow[i][0], bow[i][1], 0], [bow[i + 1][0], bow[i + 1][1], 0], 0.2 - i * 0.03, 0.16 - i * 0.03, trunk, { sides: 7, vary: 0.08 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2, long = 1.5 + 0.3 * hash(i, 9);
      s.group({ at: [0.95, 2.92, 0], turn: [0, a, 0] }, () => {
        const g = new THREE.BufferGeometry(), v = [];
        const spine = [[0, 0, 0], [0, 0.24, long * 0.38], [0, 0.1, long * 0.72], [0, -0.42, long]], wide = [0.07, 0.3, 0.24, 0.02];
        for (let k = 0; k < 3; k++) {
          for (const side of [-1, 1]) {
            const p = (j, w) => [spine[j][0] + side * wide[j] * w, spine[j][1] - w * 0.13, spine[j][2]];
            const quad = [p(k, 0), p(k, 1), p(k + 1, 1), p(k + 1, 0)];
            const order = side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
            for (const n of order) v.push(...quad[n]);
            for (const n of [...order].reverse()) v.push(quad[n][0], quad[n][1] - 0.02, quad[n][2]); // and from below
          }
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        s.add(g, leaf[i % 3], { sway: 0.9, vary: 0.05, tinted: true });
      });
    }
    for (const [x, z] of [[0.1, 0.12], [-0.12, 0.06], [0.02, -0.14]]) s.ball(0.13, '#8a5c3a', { at: [0.95 + x, 2.78, z] });
  },
  bush: (s, { leaf, flower }) => {
    leaves(s, 0.56, leaf[1], { at: [0, 0.4, 0], size: [1.15, 0.85, 1], sway: 0.5, seed: 14 });
    leaves(s, 0.42, leaf[0], { at: [0.5, 0.28, 0.12], sway: 0.5, seed: 15 });
    leaves(s, 0.38, leaf[2], { at: [-0.44, 0.27, 0.16], sway: 0.5, seed: 16 });
    for (let i = 0; i < 9; i++) {
      const a = hash(i, 31) * TAU, r = 0.35 + hash(i, 32) * 0.3;
      s.ball(0.07, flower[i % 2], { at: [Math.cos(a) * r * 1.2, 0.5 + hash(i, 33) * 0.3, Math.sin(a) * r + 0.12], detail: 0, sway: 0.5 });
    }
  },
  hedge: (s, { leaf }) => {
    for (let i = 0; i < 4; i++) leaves(s, 0.52, leaf[i % 2], { at: [i * 0.72 - 1.08, 0.36, 0], size: [1, 0.85, 0.8], sway: 0.2, seed: 17 + i });
  },
  tuft: (s, { land }) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + hash(i, 1);
      blade(s, land[1], { at: [Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13], lean: 0.24 + hash(i, 2) * 0.34, turn: -a + Math.PI / 2, high: 0.3 + hash(i, 3) * 0.26, wide: 0.042, tip: land[2] });
    }
  },
  wheat: (s, { crops }) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU, r = 0.1 + hash(i, 1) * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.62 + hash(i, 3) * 0.25;
      s.limb([x, 0, z], [x * 1.5, h, z * 1.5], 0.022, 0.018, crops[1], { sides: 3, sway: 1 });
      s.cone(0.06, 0.3, crops[3], { at: [x * 1.5, h - 0.04, z * 1.5], sides: 4, sway: 1 });
    }
  },
  flower: (s, { land }) => {
    for (const [i, [x, z, h, r]] of [[0, 0, 0.5, 0.17], [0.24, 0.13, 0.34, 0.14], [-0.2, 0.18, 0.38, 0.13]].entries()) {
      s.limb([x * 0.5, 0, z * 0.5], [x, h, z], 0.022, 0.018, shade(land[0], 0.85), { sides: 3, sway: 1, soft: true });
      s.add(petals(5, r * 1.18), '#ffffff', { at: [x, h, z], turn: [0, i * 0.7, 0], tinted: true, sway: 1, vary: 0.05 });
      s.cone(r * 0.4, r * 0.34, '#f6c642', { at: [x, h + r * 0.1, z], sides: 5, sway: 1 });
    }
  },
  reed: (s, { land }) => {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU, r = 0.12 + hash(i, 1) * 0.25, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.8 + hash(i, 3) * 0.6;
      blade(s, land[0], { at: [x, 0, z], lean: 0.14, turn: -a + Math.PI / 2, high: h, wide: 0.05 });
      if (i % 2) s.tube(0.055, 0.055, 0.28, '#8a5c38', { at: [x * 1.1, h * 0.9, z * 1.1], sides: 5, sway: 1 });
    }
  },
  rock: (s, { rock, land }) => {
    const g = new THREE.IcosahedronGeometry(0.55, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.78 + 0.4 * hash(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50));
      p.setXYZ(i, p.getX(i) * k, Math.max(-0.15, p.getY(i) * k * 0.78), p.getZ(i) * k);
    }
    s.add(g, rock, { at: [0, 0.16, 0], vary: 0.07, under: shade(rock, 0.72) });
    s.ball(0.24, land[1], { at: [0.05, 0.5, 0], size: [1.2, 0.28, 1], detail: 1 });
  },
  mushroom: (s) => {
    for (const [x, z, h, r] of [[0, 0, 0.34, 0.24], [0.26, 0.12, 0.2, 0.15]]) {
      s.tube(0.055, 0.075, h, '#f6ead6', { at: [x, 0, z], sides: 6 });
      s.ball(r, '#d9482f', { at: [x, h, z], size: [1, 0.62, 1], detail: 1, vary: 0.02 });
      for (let i = 0; i < 4; i++) s.ball(0.035, '#fff8ea', { at: [x + Math.cos(i * 1.7) * r * 0.62, h + r * 0.44, z + Math.sin(i * 1.7) * r * 0.62], detail: 0 });
    }
  },
  hay: (s, { crops }) => {
    s.add(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 12).rotateZ(Math.PI / 2), crops[3], { at: [0, 0.6, 0], vary: 0.08, under: shade(crops[1], 0.8) });
    for (const x of [-0.3, 0.3]) s.add(new THREE.CylinderGeometry(0.635, 0.635, 0.06, 12).rotateZ(Math.PI / 2), shade(crops[1], 0.75), { at: [x, 0.6, 0] });
  },
};

/** How far from the route they stand at least, their size, where they like to be, and how many are there at the start. */
const WAYS = {
  oak: { clear: 5.4, size: [0.85, 1.6], groups: 0.46, first: 0.55 },
  birch: { clear: 4.8, size: [0.8, 1.35], groups: 0.4, first: 0.5 },
  willow: { clear: 5.4, size: [0.8, 1.4], water: 7, first: 0.5 },
  fir: { clear: 5.2, size: [0.8, 1.7], groups: 0.45, first: 0.6 },
  snowfir: { clear: 5, size: [0.75, 1.8], groups: 0.42, first: 0.6 },
  cypress: { clear: 5, size: [0.75, 1.35], groups: 0.35, first: 0.6 },
  olive: { clear: 5, size: [0.9, 1.5], groups: 0.4, first: 0.5 },
  palm: { clear: 5, size: [0.9, 1.5], groups: 0.38, first: 0.5 },
  bush: { clear: 3.5, size: [0.7, 1.5], first: 0.3, far: 24 },
  hedge: { clear: 6.5, size: [1, 1.3], first: 1, far: 30, rows: true },
  tuft: { clear: 2.1, size: [0.8, 1.5], first: 0.4, far: 15, spread: 2.2 },
  wheat: { clear: 3.1, size: [0.9, 1.4], first: 0.9, far: 16, spread: 1.6 },
  flower: { clear: 2.3, size: [0.8, 1.5], first: 0.16, far: 15, spread: 2, flowers: true },
  reed: { clear: 2.6, size: [0.8, 1.5], water: 1.3, first: 0.5, far: 24 },
  rock: { clear: 3, size: [0.5, 1.8], first: 1, far: 34 },
  mushroom: { clear: 2.3, size: [0.8, 1.6], first: 0.3, far: 14, spread: 1.6 },
  hay: { clear: 4.6, size: [1, 1.3], first: 1, far: 20 },
};
const TREES = new Set(['oak', 'birch', 'willow', 'fir', 'snowfir', 'cypress', 'olive', 'palm']);
/** A model that shares its corners with another one. */
function shared(geometry) {
  const own = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) own.setAttribute(name, attribute);
  return own;
}
/** What grows at a meadow where you land: [kind, how many, at which step]. */
const PLANTED = [['flower', 3, 1], ['flower', 4, 2], ['bush', 1, 2], ['bush', 1, 3], ['flower', 3, 3], ['tree', 1, 3]];

/** How far it stays from the view on a place, so nothing hides that. */
const TALL = new Set(['bush', 'hedge', 'rock', 'hay', 'reed']);
const roomFor = (kind) => (kind === 'tree' || TREES.has(kind) ? 3.3 : TALL.has(kind) ? 2 : 0);

export class Plants {
  /**
   * @param {import('./ground.js').Ground} ground
   * @param {{from?:number, long?:number, parts?:number, yards?:object[]}} [o] on which part of the ring they grow. They are
   *   drawn in so many parts, because you only see what lies ahead. `yards`: beds with flowers, and not those on the route
   */
  constructor(look, ground, seed, { from = 0, long = LENGTH, parts = 10, yards = null } = {}) {
    this.group = new THREE.Group();
    this.material = material(['MANY']);
    this.busy = new Map(); // those that are growing now
    this.progress = -1;
    this.from = from;
    this.part = long / parts;
    const random = seeded(seed * 77 + 5), plants = Object.fromEntries(Object.keys(look.plants).map((kind) => [kind, []]));
    const between = ([a, b]) => a + random() * (b - a);
    for (const [kind, all] of Object.entries(look.plants)) {
      const count = Math.round((all * long) / LENGTH);
      for (let i = 0, tries = count * 14; i < count && tries > 0; tries--) {
        const plant = this.#find(kind, ground, random, seed, between, long);
        if (!plant) continue;
        if (WAYS[kind].flowers) plant.color = look.flower[Math.floor(random() * look.flower.length)];
        plants[kind].push(plant);
        i++;
      }
    }
    if (yards) this.#plantBeds(look, ground, random, yards, plants);
    else this.#plantMeadows(look, ground, random, between, plants);
    this.kinds = Object.entries(plants).flatMap(([kind, all]) => {
      if (!all.length) return [];
      const geometry = model((s) => MODELS[kind](s, look)), casts = kind !== 'tuft' && kind !== 'wheat';
      return Array.from({ length: parts }, (_, part) => {
        const list = all.filter(({ along }) => this.#partOf(along, parts) === part);
        if (!list.length) return null;
        list.sort((a, b) => (a.step ?? a.need) - (b.step ?? b.need)); // who comes first is first
        const copies = new Copies(shared(geometry), this.material, list.length, { casts });
        list.forEach((plant, i) => copies.put(i, plant));
        this.group.add(copies.object);
        return { kind, part, casts, copies, list, shown: list.map(() => 0) };
      }).filter(Boolean);
    });
  }

  #partOf(along, parts) {
    const at = THREE.MathUtils.euclideanModulo(along - this.from, LENGTH), before = at > (LENGTH + this.part * parts) / 2;
    return before ? 0 : Math.min(parts - 1, Math.floor(at / this.part));
  }

  #find(kind, ground, random, seed, between, long) {
    const { clear, size, groups, first, far = 38, water, spread = 1.5, rows } = WAYS[kind], { layout } = ground;
    const along = this.from + random() * long, side = random() < 0.5 ? -1 : 1, wide = TREES.has(kind) && random() < 0.14 ? 62 : far;
    const x = lane(along) + side * (clear + (wide - clear) * random() ** spread);
    if (toRoute(x, along) < clear || layout.toPlot(x, along) < (TREES.has(kind) ? 0.9 : 0.2) || layout.toView(x, along) < roomFor(kind)) return null;
    const wet = layout.toWater(x, along);
    if (wet < 0.5 || (water && wet > water * (0.4 + random()))) return null;
    if (groups && noise(x, along, 16, seed + 9) < groups * (0.6 + random() * 0.6)) return null;
    const turn = rows ? (random() < 0.5 ? 0 : Math.PI / 2) + (random() - 0.5) * 0.2 : random() * TAU;
    const light = 0.9 + random() * 0.17, warm = (random() - 0.5) * 0.17; // no two are quite the same green
    return {
      x, along, h: ground.height(x, along) - 0.04, turn, size: between(size), need: random() < first ? -1 : random() * 0.96,
      color: `#${new THREE.Color(Math.min(1, light * (1 + warm)), light, light * (0.95 - warm * 0.5)).getHexString()}`,
    };
  }

  /** At every meadow on the route: what comes when you land there. */
  #plantMeadows(look, ground, random, between, plants) {
    const tree = Object.keys(look.plants).find((kind) => TREES.has(kind));
    BOARD.forEach((own, tile) => {
      if (own !== 'meadow') return;
      for (const [what, count, step] of PLANTED) {
        const kind = what === 'tree' ? tree : what;
        for (let i = 0; i < count; i++) {
          for (let tries = 0; tries < 20; tries++) {
            const a = alongOf(tile), along = a + (random() - 0.5) * 3.4, side = (tile + i + step) % 2 ? 1 : -1;
            const aside = what === 'tree' ? 4.3 + random() * 0.6 : what === 'bush' ? 2.9 + random() * 0.5 : 2 + random() * 1.5;
            const x = lane(along) + side * aside, { layout } = ground;
            if (layout.toWater(x, along) < 0.5 || (what !== 'flower' && layout.toPlot(x, along) < -1.2) || layout.toView(x, along) < roomFor(what)) continue;
            plants[kind].push({
              x, along, h: ground.height(x, along) - 0.04, turn: random() * TAU - heading(a), tile, step,
              size: what === 'tree' ? 0.62 + random() * 0.12 : between(WAYS[kind].size) * (what === 'bush' ? 0.72 : 1.05),
              color: what === 'flower' ? look.flower[(tile + Math.floor(random() * 2)) % look.flower.length] : '#ffffff',
            });
            break;
          }
        }
      }
    });
  }

  /** In the sanctuary: a few flowers for everyone that somebody there has. `tile` is the home then, and `step` which one. */
  #plantBeds(look, ground, random, yards, plants) {
    for (const { home, beds } of yards) {
      beds.forEach(({ x, along }, i) => {
        for (const [dx, da] of [[0, 0], [0.42, 0.22], [-0.3, 0.38]]) {
          const at = { x: x + dx + (random() - 0.5) * 0.2, along: along + da + (random() - 0.5) * 0.2 };
          plants.flower.push({
            ...at, h: ground.height(at.x, at.along) - 0.04, turn: random() * TAU, size: 1.25 + random() * 0.5, tile: home, step: i + 1,
            color: look.flower[(i + (random() < 0.3 ? 1 : 0)) % look.flower.length],
          });
        }
      });
    }
  }

  /**
   * @param {{progress:number, meadows:number[]}} state
   * @param {boolean} [now] at once, without growing
   */
  set({ progress, meadows }, now = false) {
    for (const kind of this.kinds) {
      let drawn = 0;
      kind.list.forEach((plant, i) => {
        const there = plant.step ? meadows[plant.tile] >= plant.step : progress > plant.need;
        const goal = there ? 1 : 0;
        if (goal || (kind.shown[i] && !now)) drawn = i + 1;
        if (goal === kind.shown[i]) return;
        kind.shown[i] = goal;
        const key = `${kind.kind} ${kind.part} ${i}`;
        if (now) {
          this.busy.delete(key);
          kind.copies.show(i, goal);
        } else {
          const wait = plant.step ? hash(i, 3) * 0.35 : hash(i, 3) * 1.6;
          this.busy.set(key, { kind, i, goal, wait, at: this.busy.get(key)?.at ?? 1 - goal });
        }
      });
      kind.copies.object.count = drawn;
    }
  }

  /** @param {number} dt @param {number} focus what you look at */
  update(dt, focus) {
    for (const { part, casts, copies } of this.kinds) {
      const ahead = THREE.MathUtils.euclideanModulo(this.from + (part + 0.5) * this.part - focus + 40, LENGTH) - 40;
      copies.object.visible = copies.object.count > 0 && inView(ahead);
      copies.object.castShadow = casts && inShade(ahead);
    }
    for (const [key, plant] of this.busy) {
      if ((plant.wait -= dt) > 0) continue;
      plant.at = THREE.MathUtils.clamp(plant.at + Math.sign(plant.goal - plant.at) * dt * 2.2, 0, 1);
      plant.kind.copies.show(plant.i, plant.at);
      if (plant.at === plant.goal) this.busy.delete(key);
    }
  }

  dispose() {
    for (const { copies } of this.kinds) copies.dispose();
    this.material.main.dispose();
    this.material.depth.dispose();
  }
}
