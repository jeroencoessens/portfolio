/** What you bring to the sanctuary: everybody gets what they like best, and all of it grows. */
import * as THREE from 'three';
import { hash } from '../sim/random.js';
import { Copies } from './copies.js';
import { material } from './materials.js';
import { TAU } from './maths.js';
import { model } from './shapes.js';

const ROUND = { smooth: true, detail: 2 };
const LEAF = '#6fae48';

export const apple = (s) => {
  s.ball(0.34, '#e0473a', { at: [0, 0.33, 0], size: [1, 0.94, 1], ...ROUND, detail: 3, under: '#b02f2c' });
  s.ball(0.1, '#ff9a80', { at: [-0.13, 0.48, 0.22], size: [1, 1.2, 0.5], ...ROUND });
  s.limb([0, 0.58, 0], [0.05, 0.8, 0], 0.03, 0.025, '#6b4630', { sides: 5 });
  s.ball(0.15, LEAF, { at: [0.17, 0.74, 0], size: [1.1, 0.35, 0.6], turn: [0, 0, 0.35], ...ROUND });
};
const MODELS = {
  apple,
  carrot: (s) => s.group({ at: [0, 0.16, 0.2], turn: [-1.35, 0, 0] }, () => {
    s.cone(0.18, 0.78, '#f0852f', { turn: [Math.PI, 0, 0], at: [0, 0.3, 0], sides: 10, smooth: true });
    for (const a of [-0.45, 0, 0.45]) s.cone(0.06, 0.42, LEAF, { at: [0, 0.28, 0], turn: [0.1, 0, a], sides: 5 });
  }),
  corn: (s) => s.group({ at: [0, 0.18, 0], turn: [0, 0.5, 1.35] }, () => {
    s.ball(0.2, '#f5c93c', { size: [0.85, 2, 0.85], detail: 2, vary: 0.12 });
    for (let i = 0; i < 3; i++) s.ball(0.2, i % 2 ? LEAF : '#8cc25a', { at: [Math.cos((i / 3) * TAU) * 0.1, -0.22, Math.sin((i / 3) * TAU) * 0.1], size: [0.62, 1.35, 0.62], ...ROUND });
  }),
  cabbage: (s) => {
    s.ball(0.3, '#b5d977', { at: [0, 0.3, 0], detail: 2, vary: 0.06 });
    for (let i = 0; i < 6; i++) s.ball(0.27, i % 2 ? '#86bd58' : '#74ad4c', { at: [Math.cos((i / 6) * TAU) * 0.22, 0.2, Math.sin((i / 6) * TAU) * 0.22], turn: [0, -(i / 6) * TAU, -0.5], size: [0.4, 1, 1.05], detail: 1 });
  },
  berries: (s) => {
    for (const [i, [x, y, z]] of [[0, 0.13, 0], [0.24, 0.12, 0.06], [-0.23, 0.12, 0.08], [0.06, 0.12, 0.25], [-0.1, 0.12, -0.22], [0.1, 0.33, 0.06], [-0.1, 0.32, 0.03]].entries()) {
      s.ball(0.145, i % 3 ? '#8a4fb0' : '#d6406a', { at: [x, y, z], ...ROUND });
    }
    s.ball(0.15, LEAF, { at: [0.1, 0.48, 0], size: [1.3, 0.3, 0.7], ...ROUND });
  },
  melon: (s) => {
    s.ball(0.42, '#4f9a52', { at: [0, 0.38, 0], size: [1.25, 0.95, 1], ...ROUND, detail: 3, paint: (x, y, z, out) => out.multiplyScalar(Math.sin(Math.atan2(y, z) * 7) > 0.2 ? 1.25 : 0.92) });
  },
  pumpkin: (s) => {
    for (let i = 0; i < 8; i++) s.ball(0.27, i % 2 ? '#ee8a34' : '#e2762a', { at: [Math.cos((i / 8) * TAU) * 0.22, 0.28, Math.sin((i / 8) * TAU) * 0.22], size: [0.9, 1.05, 0.9], smooth: true, detail: 2 });
    s.tube(0.05, 0.08, 0.2, '#6f8a3c', { at: [0, 0.5, 0], sides: 6 });
  },
};
/** Who likes what. */
const LIKES = {
  apple: ['pig', 'brown', 'dark'], carrot: ['rabbit', 'sheep'], corn: ['hen', 'rooster', 'chick', 'goose', 'gosling'],
  cabbage: ['duck', 'duckling', 'goat'], berries: ['fox', 'arctic', 'mink', 'bear'], melon: ['spotted', 'elephant'], pumpkin: ['cow', 'lion'],
};
export const CRUMBS = {
  apple: ['#fff0d0', '#e0473a'], carrot: ['#f0852f', '#6fae48'], corn: ['#f5c93c', '#ffe38a'], cabbage: ['#b5d977', '#74ad4c'],
  berries: ['#8a4fb0', '#d6406a'], melon: ['#f0574a', '#4f9a52'], pumpkin: ['#ee8a34', '#ffd08a'],
};
export const likes = (kind) => Object.keys(LIKES).find((food) => LIKES[food].includes(kind)) ?? 'apple';

/** A heap is three of them: that is three bites. */
export const BITES = 3;
const HEAP = [[0, 0], [0.52, 0.12], [-0.46, 0.2]];

export class Food {
  constructor() {
    this.group = new THREE.Group();
    this.material = material(['MANY', 'RIM']);
    this.kinds = new Map();
  }

  #copies(kind) {
    if (!this.kinds.has(kind)) {
      const copies = new Copies(model(MODELS[kind]), this.material, BITES);
      this.kinds.set(kind, copies);
      this.group.add(copies.object);
    }
    return this.kinds.get(kind);
  }

  /** A heap of it lies there. @param {{x:number, h:number, along:number}} at @returns {(i:number, shown:number) => void} how much there is of each */
  serve(kind, { x, h, along }, size = 1) {
    const copies = this.#copies(kind);
    HEAP.forEach(([dx, dz], i) => copies.put(i, { x: x + dx * size, h, along: along - dz * size, turn: hash(i, 4) * TAU, size }));
    return (i, shown) => copies.show(i, shown);
  }
  clear() {
    for (const copies of this.kinds.values()) for (let i = 0; i < BITES; i++) copies.show(i, 0);
  }
}
