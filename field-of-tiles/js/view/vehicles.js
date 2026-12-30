/**
 * Everything Wolfer travels with. The keys are the names in VEHICLES (config/content.js).
 *
 * +z is the front, a boat floats at y = 0 and a bus stands there. The seat is in SEATS (player.js), or `seat` here.
 */
import * as THREE from 'three';
import { LAMP } from '../config/look.js';
import { Shape } from './shapes.js';
import { solid } from './materials.js';

const GLASS = '#36506b', SCREEN = '#9fd0ee', BLACK = '#2c2c2e', CHROME = '#d9d4c8', BULB = '#fff6c8';
const WOOD = '#8f5a30', WOOD_DARK = '#6e4128', PLANK = '#c08a55', CREAM = '#f4f1ea', YELLOW = '#ffd23a';
const ASIDE = [0, 0, Math.PI / 2]; // a tube on its side
const SIDES = [-1, 1];

/** Part of something larger. */
export function part(build, parent, at = [0, 0, 0]) {
  const shape = new Shape();
  build(shape);
  const mesh = new THREE.Mesh(shape.build(), solid);
  mesh.castShadow = true;
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}
export function group(parent, at = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...at);
  parent.add(g);
  return g;
}

// ── Pieces that several of them share ─────────────────────────────────────

/** Wheels on both sides, or one in the middle with x = 0. */
function wheels(s, x, places, { r = 0.36, y = r, width = 0.26 } = {}) {
  for (const side of x ? SIDES : [0]) for (const z of places) {
    const edge = side * x + width / 2;
    s.tube(r, r, width, BLACK, { at: [edge, y, z], turn: ASIDE, sides: 12 })
      .tube(r * 0.47, r * 0.47, width + 0.04, CHROME, { at: [edge + 0.02, y, z], turn: ASIDE, sides: 8 });
  }
  return s;
}
function windows(s, x, y, places, width, height) {
  for (const side of SIDES) for (const z of places) {
    s.box(0.04, height, width, GLASS, { at: [side * x, y, z], glow: '#c98a3a' });
  }
  return s;
}
const headlight = (s, x, y, z) => s.ball(0.14, BULB, { at: [x, y, z], size: [1, 1, 0.4], glow: LAMP });
const headlights = (s, x, y, z) => SIDES.forEach((side) => headlight(s, side * x, y, z));

/** The straight part, with a point in front and maybe behind. */
function hull(s, color, { w = 1.7, h = 0.6, d = 3.2, z = -0.2, bow = 1.5, stern = 0 } = {}) {
  s.box(w, h, d, color, { at: [0, -0.18, z] });
  for (const [side, long] of [[1, bow], [-1, stern]]) {
    if (!long) continue;
    const at = [0, h / 2 - 0.18, z + (side * d) / 2], turn = [(side * Math.PI) / 2, 0, 0];
    s.cone(w / 2, long, color, { at, turn, size: [1, 1, h / w], sides: 4 });
  }
  s.lamp([0, h + 0.1, z + d / 2 + bow * 0.4]);
  return s;
}
/** A sail between three corners, with stripes across from the first. */
function sail(s, [from, ...others], ...colors) {
  const on = (corner, f) => from.map((v, i) => v + (corner[i] - v) * f);
  colors.forEach((color, i) => {
    const [[a, b], [d, c]] = [i, i + 1].map((n) => others.map((corner) => on(corner, n / colors.length)));
    const g = new THREE.BufferGeometry();
    // both sides
    g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, c, b, a, d, c, a].flat(), 3));
    g.computeVertexNormals();
    s.add(g, color, { vary: 0.02 });
  });
  return s;
}
/** Stiff strips around a mast, like a fan. */
function battens(s, z, y, w, h) {
  const turn = 1.05, strips = 5, high = h / strips;
  s.tube(0.05, 0.07, y + h, WOOD_DARK, { at: [0, 0.3, z] });
  for (let i = 0; i < strips; i++) {
    const wide = w * (1 - i * 0.07);
    const at = (up) => ({
      at: [Math.cos(turn) * w * 0.2, y + i * high + up, z - Math.sin(turn) * w * 0.2],
      turn: [0, turn, i * 0.045],
    });
    s.box(wide, high * 0.94, 0.04, i % 2 ? '#c9402f' : '#b53527', at(0))
      .box(wide + 0.12, 0.05, 0.08, WOOD_DARK, at(-0.03));
  }
  return s;
}

/** An American school bus, also in the colours of its second life in Guatemala. */
function schoolBus(s, { body, roof, front, bands }) {
  s.box(1.75, 1.36, 2.75, body, { at: [0, 0.34, -0.4] })
    .box(1.66, 0.12, 2.65, roof, { at: [0, 1.68, -0.4] })
    .box(1.5, 0.62, 0.82, body, { at: [0, 0.34, 1.32] })
    .box(1.05, 0.38, 0.05, front, { at: [0, 0.46, 1.73] })
    .box(1.8, 0.14, 0.12, front, { at: [0, 0.3, 1.77] })
    .box(1.45, 0.46, 0.05, GLASS, { at: [0, 1.12, 0.98] })
    .box(1.25, 0.4, 0.05, GLASS, { at: [0, 1.14, -1.79] });
  for (const [color, y, h] of bands) s.box(1.79, h, 2.79, color, { at: [0, y, -0.4] });
  headlights(s, 0.6, 0.72, 1.74);
  windows(s, 0.885, 1.13, [-1.46, -0.94, -0.42, 0.1, 0.62], 0.4, 0.42);
  return wheels(s, 0.79, [-1.2, 1.15]);
}

/** Body, tail and a screen in front of the open cockpit. */
function plane(s, body, wings, nose = wings) {
  return s
    .limb([0, 0.1, -2.1], [0, 0.35, 0.2], 0.16, 0.56, body, { sides: 9 })
    .limb([0, 0.35, 0.2], [0, 0.3, 1.5], 0.56, 0.42, body, { sides: 9 })
    .limb([0, 0.3, 1.5], [0, 0.28, 1.8], 0.43, 0.3, nose, { sides: 9 })
    .box(2.0, 0.08, 0.6, wings, { at: [0, 0.22, -1.95] })
    .box(0.09, 0.85, 0.62, wings, { at: [0, 0.25, -2.0] });
}
const screen = (s, z) => s.box(0.7, 0.3, 0.06, SCREEN, { at: [0, 0.78, z], turn: [-0.4, 0, 0] });
/** From the body to the wheels or skis. */
const legs = (s, x, y, z) => SIDES.forEach((side) =>
  s.limb([side * x, y, z], [side * 0.3, 0.1, z - 0.1], 0.05, 0.05, '#8a8a8a'));

// ── The vehicles ──────────────────────────────────────────────────────────

const MODELS = {
  /** Before the first boat. */
  raft: { build: (s) => s
    .box(1.5, 0.12, 2.3, '#a8703f', { at: [0, -0.08, 0] })
    .box(0.14, 0.42, 2.3, WOOD, { at: [-0.78, -0.06, 0], turn: [0, 0, 0.18] })
    .box(0.14, 0.42, 2.3, WOOD, { at: [0.78, -0.06, 0], turn: [0, 0, -0.18] })
    .box(1.5, 0.42, 0.14, WOOD, { at: [0, -0.06, -1.15], turn: [-0.12, 0, 0] })
    .box(1.1, 0.46, 0.14, WOOD, { at: [0, -0.06, 1.22], turn: [0.3, 0, 0] })
    .box(1.4, 0.08, 0.34, PLANK, { at: [0, 0.2, -0.35] }) },

  sailboat: { build(s) {
    hull(s, CREAM)
      .box(1.76, 0.17, 3.24, '#0aa587', { at: [0, 0.26, -0.2] })
      .box(1.3, 0.1, 2.4, PLANK, { at: [0, 0.36, -0.3] })
      .tube(0.05, 0.07, 3.3, WOOD, { at: [0, 0.3, 0.75] })
      .limb([0, 0.86, 0.72], [1.08, 0.94, -0.58], 0.04, 0.03, WOOD);
    sail(s, [[0, 3.4, 0.7], [0, 0.9, 0.7], [1.05, 0.98, -0.55]], '#ffffff');
    sail(s, [[0, 3.0, 0.84], [0, 0.45, 2.5], [0.5, 0.8, 1.0]], '#0aa587');
  } },
  felucca: { build(s) {
    hull(s, WOOD, { w: 1.5, h: 0.48, d: 2.7, bow: 1.8, stern: 0.8 })
      .box(1.56, 0.12, 2.74, CREAM, { at: [0, 0.22, -0.2] })
      .box(1.57, 0.05, 2.75, '#2f7fb8', { at: [0, 0.16, -0.2] })
      .box(1.2, 0.06, 2.4, PLANK, { at: [0, 0.31, -0.25] })
      .tube(0.05, 0.07, 1.9, WOOD_DARK, { at: [0, 0.3, 0.8] })
      .limb([0, 0.62, 1.86], [0, 4.2, -0.4], 0.05, 0.03, PLANK);
    sail(s, [[0, 0.75, 1.75], [0, 4.05, -0.3], [1.0, 1.0, -0.2]], '#fbf6e8');
  } },
  junk: { build(s) {
    hull(s, '#7a4530', { d: 3.0, bow: 1.1 })
      .box(1.76, 0.12, 3.04, '#b5382c', { at: [0, 0.32, -0.2] })
      .box(1.3, 0.06, 2.0, PLANK, { at: [0, 0.4, 0.1] })
      .box(1.66, 0.36, 0.75, WOOD, { at: [0, 0.4, -1.45], turn: [0.12, 0, 0] })
      .box(1.72, 0.07, 0.8, '#b5382c', { at: [0, 0.74, -1.5], turn: [0.12, 0, 0] });
    battens(s, 0.85, 0.95, 1.5, 2.2);
    battens(s, 1.7, 0.8, 0.95, 1.4);
  } },
  outrigger: { build(s) {
    hull(s, CREAM, { w: 0.86, h: 0.5, d: 2.9, bow: 1.4, stern: 1.0 })
      .box(0.92, 0.13, 2.94, '#2f7fb8', { at: [0, 0.2, -0.2] })
      .box(0.93, 0.05, 2.95, '#e0433c', { at: [0, 0.13, -0.2] })
      .tube(0.04, 0.06, 2.3, WOOD, { at: [0, 0.3, 0.95] });
    for (const x of SIDES) {
      s.limb([x * 1.6, 0.02, -1.5], [x * 1.6, 0.06, 1.6], 0.1, 0.07, '#e9c98a');
      for (const z of [-1.1, 0.85]) s.limb([0, 0.42, z], [x * 1.6, 0.08, z], 0.05, 0.05, PLANK);
    }
    sail(s, [[0, 0.6, 1.95], [0, 3.6, 0.1], [0.95, 1.2, -0.25]], CREAM, '#f08a24', CREAM, '#2f7fb8', '#e0433c');
  } },
  riverboat: { seat: { y: 0.5, z: -0.25 }, build(s) {
    hull(s, CREAM, { w: 1.8, h: 0.55, d: 3.4, bow: 1.2 })
      .box(1.86, 0.14, 3.44, '#2f7fb8', { at: [0, 0.24, -0.2] })
      .box(1.5, 0.06, 3.0, PLANK, { at: [0, 0.35, 0] })
      .box(1.35, 0.64, 0.75, CREAM, { at: [0, 0.4, 0.82] })
      .box(1.15, 0.26, 0.05, GLASS, { at: [0, 0.68, 1.19] })
      .box(1.86, 0.1, 3.0, '#2f8f4e', { at: [0, 1.04, -0.3] })
      .box(1.7, 0.04, 2.84, PLANK, { at: [0, 1.12, -0.3] })
      .tube(0.1, 0.12, 0.5, '#2f7fb8', { at: [0.55, 1.14, -1.5] });
    for (const x of SIDES) {
      s.box(0.05, 0.05, 2.9, CREAM, { at: [x * 0.88, 1.38, -0.3] });
      for (const z of [-1.7, -0.75, 0.2, 1.1]) s.box(0.06, 1.0, 0.06, CREAM, { at: [x * 0.88, 0.4, z] });
    }
    for (const [hammock, x] of [['#e0338c', -0.45], [YELLOW, 0], ['#2ec4b6', 0.45]]) {
      s.ball(0.2, hammock, { at: [x, 0.68, -0.65], size: [0.95, 0.45, 3.6] });
    }
  } },

  camper: { build(s) {
    s.box(1.75, 0.75, 3.3, '#f08a24', { at: [0, 0.32, 0] })
      .box(1.68, 0.62, 3.1, '#fdf6e4', { at: [0, 1.07, -0.05] })
      .box(1.5, 0.12, 2.9, '#f08a24', { at: [0, 1.69, -0.05] })
      .box(1.45, 0.42, 0.06, GLASS, { at: [0, 1.15, 1.5] })
      .box(1.3, 0.38, 0.06, GLASS, { at: [0, 1.15, -1.6] })
      .box(1.8, 0.14, 0.12, CHROME, { at: [0, 0.32, 1.66] });
    headlights(s, 0.55, 0.72, 1.66);
    windows(s, 0.86, 1.15, [-1.05, -0.2, 0.65], 0.68, 0.4);
    wheels(s, 0.78, [-1.05, 1.05]);
  } },
  matatu: { build(s) {
    s.box(1.72, 0.74, 3.2, '#5a35a0', { at: [0, 0.32, 0] })
      .box(1.62, 0.64, 2.95, '#6f45bd', { at: [0, 1.06, -0.08] })
      .box(1.5, 0.1, 2.8, YELLOW, { at: [0, 1.7, -0.08] })
      .box(1.76, 0.14, 3.24, YELLOW, { at: [0, 0.88, 0] }) // the yellow line of every matatu
      .box(1.42, 0.4, 0.06, GLASS, { at: [0, 1.12, 1.4] })
      .box(1.54, 0.14, 0.14, '#e0338c', { at: [0, 1.54, 1.42] })
      .box(1.3, 0.38, 0.06, GLASS, { at: [0, 1.15, -1.56] })
      .box(1.78, 0.14, 0.12, CHROME, { at: [0, 0.32, 1.62] });
    headlights(s, 0.56, 0.68, 1.61);
    windows(s, 0.82, 1.14, [-1.1, -0.36, 0.38], 0.6, 0.38);
    wheels(s, 0.77, [-1.0, 1.05]);
    const paint = [
      ['#e0338c', -0.5, 0.34], ['#2ec4b6', -0.22, 0.24], ['#a6e22e', 0.04, 0.34], ['#ff8c2b', 0.3, 0.24],
      ['#2ec4b6', 0.54, 0.34],
    ];
    for (const x of SIDES) for (const [color, z, h] of paint) {
      s.box(0.03, h, 0.18, color, { at: [x * 0.865, 0.42, z], turn: [0.45, 0, 0] });
    }
    s.box(1.35, 0.05, 0.85, CHROME, { at: [0, 1.82, -1.05] })
      .box(0.55, 0.32, 0.42, '#c9402f', { at: [-0.32, 1.87, -1.15] })
      .box(0.45, 0.24, 0.55, '#3f6fae', { at: [0.32, 1.87, -1.05] })
      .ball(0.2, '#d9c08a', { at: [0.3, 2.2, -1.1] });
  } },
  rickshaw: { build(s) {
    s.box(1.3, 0.48, 1.95, '#2f8f4e', { at: [0, 0.3, -0.42] })
      .box(1.34, 0.08, 1.99, '#f4c430', { at: [0, 0.74, -0.42] })
      .box(0.92, 0.6, 0.62, '#2f8f4e', { at: [0, 0.4, 0.82] })
      .box(0.36, 0.1, 0.62, '#f4c430', { at: [0, 0.6, 1.28], turn: [0.2, 0, 0] })
      .box(1.12, 0.58, 0.05, SCREEN, { at: [0, 1.0, 1.05], turn: [-0.18, 0, 0] })
      .box(1.2, 0.26, 0.5, WOOD, { at: [0, 0.8, -0.72] })
      .box(1.2, 0.5, 0.12, WOOD, { at: [0, 1.0, -1.02] })
      .box(1.44, 0.12, 2.5, '#f4c430', { at: [0, 1.6, -0.14] })
      .box(1.42, 0.86, 0.08, '#f4c430', { at: [0, 0.78, -1.36] })
      .box(0.55, 0.22, 0.04, GLASS, { at: [0, 1.24, -1.4] });
    headlight(s, 0, 0.84, 1.14);
    for (const x of SIDES) {
      s.limb([x * 0.56, 0.95, 1.08], [x * 0.62, 1.64, 0.95], 0.03, 0.03, BLACK)
        .limb([x * 0.64, 0.78, -0.3], [x * 0.64, 1.64, -0.3], 0.03, 0.03, BLACK);
    }
    for (let i = -2; i <= 2; i++) s.ball(0.065, i % 2 ? '#e0338c' : '#ff8c2b', { at: [i * 0.3, 1.56, 1.1], detail: 0 });
    wheels(s, 0.62, [-0.85], { r: 0.3, width: 0.18 });
    wheels(s, 0, [1.3], { r: 0.3, width: 0.16 });
  } },
  schoolbus: { build(s) {
    const bands = [[BLACK, 0.66, 0.05], [BLACK, 0.98, 0.05]];
    schoolBus(s, { body: '#f5b312', roof: CREAM, front: BLACK, bands });
    s.tube(0.24, 0.24, 0.05, CREAM, { at: [0.95, 0.83, 0.55], turn: ASIDE, sides: 8 })
      .tube(0.2, 0.2, 0.07, '#d3342c', { at: [0.96, 0.83, 0.55], turn: ASIDE, sides: 8 });
    for (const x of SIDES) s.box(0.2, 0.12, 0.08, '#d3342c', { at: [x * 0.6, 1.62, 1.0] });
  } },
  camioneta: { build(s) {
    const bands = [['#1fb5b0', 0.58, 0.18], [YELLOW, 0.8, 0.08], [CREAM, 1.0, 0.04]];
    schoolBus(s, { body: '#cf2f2a', roof: CREAM, front: CHROME, bands });
    s.box(1.62, 0.06, 0.36, YELLOW, { at: [0, 1.6, 1.1], turn: [0.3, 0, 0] })
      .box(1.2, 0.12, 0.04, '#1fb5b0', { at: [0, 0.86, 1.74] })
      .box(1.5, 0.05, 1.0, CHROME, { at: [0, 1.8, -1.15] })
      .tube(0.28, 0.22, 0.3, '#d9a860', { at: [-0.38, 1.85, -1.2], sides: 9 })
      .tube(0.28, 0.22, 0.3, '#d9a860', { at: [0.36, 1.85, -1.3], sides: 9 });
    const orange = '#f08a24', avocado = '#7fa045';
    const fruit = [[-0.46, -1.28, orange], [-0.28, -1.14, orange], [0.28, -1.36, avocado], [0.44, -1.22, avocado]];
    for (const [x, z, color] of fruit) s.ball(0.14, color, { at: [x, 2.18, z] });
  } },

  sportplane: { blades: 2, build(s) {
    screen(plane(s, CREAM, '#e0433c'), 0.62)
      .box(5.4, 0.1, 1.05, '#e0433c', { at: [0, 0.2, 0.55] })
      .box(5.42, 0.11, 0.24, CREAM, { at: [0, 0.2, 0.12] });
    wheels(s, 0.76, [0.75], { r: 0.2, y: -0.66, width: 0.12 });
    legs(s, 0.76, -0.62, 0.75);
  } },
  biplane: { blades: 4, seat: { z: -0.55 }, build(s) {
    screen(plane(s, '#5f7f3c', '#e9b93a'), 0.12)
      .box(4.6, 0.09, 0.95, '#e9b93a', { at: [0, 0, 0.75] })
      .box(5.2, 0.1, 1.0, '#e9b93a', { at: [0, 1.42, 0.9] });
    for (const x of SIDES) {
      s.box(0.34, 0.11, 1.01, CREAM, { at: [x * 2.1, 1.42, 0.9] });
      for (const z of [0.5, 1.15]) {
        s.limb([x * 1.75, 0.04, z - 0.1], [x * 1.75, 1.44, z], 0.04, 0.04, WOOD_DARK)
          .limb([x * 0.3, 0.7, z], [x * 0.3, 1.44, z], 0.035, 0.035, WOOD_DARK);
      }
    }
    wheels(s, 0.76, [0.85], { r: 0.24, y: -0.62, width: 0.14 });
    legs(s, 0.76, -0.6, 0.85);
  } },
  bushplane: { blades: 2, seat: { z: -0.1 }, build(s) {
    plane(s, '#f4c430', '#f4c430', BLACK)
      .box(0.84, 0.44, 0.85, GLASS, { at: [0, 0.6, 1.02] })
      .box(5.6, 0.11, 0.95, '#f4c430', { at: [0, 1.02, 1.05] });
    for (const x of SIDES) {
      s.box(0.6, 0.12, 0.96, BLACK, { at: [x * 2.4, 1.015, 1.05] })
        .limb([x * 1.7, 1.04, 1.05], [x * 0.42, 0.05, 0.95], 0.045, 0.045, BLACK);
    }
    wheels(s, 0.78, [0.95], { r: 0.36, y: -0.52, width: 0.3 });
    legs(s, 0.78, -0.5, 0.95);
  } },
  skiplane: { blades: 2, build(s) {
    screen(plane(s, CREAM, '#2f6fb0', '#f07c22'), 0.62)
      .box(5.4, 0.1, 1.05, '#2f6fb0', { at: [0, 0.2, 0.55] });
    for (const x of SIDES) {
      s.box(0.75, 0.11, 1.07, '#f07c22', { at: [x * 2.35, 0.195, 0.55] })
        .box(0.28, 0.06, 1.7, '#f07c22', { at: [x * 0.74, -0.86, 0.6] })
        .box(0.28, 0.06, 0.42, '#f07c22', { at: [x * 0.74, -0.8, 1.6], turn: [-0.45, 0, 0] });
    }
    s.box(0.18, 0.05, 0.6, '#f07c22', { at: [0, -0.3, -1.9] })
      .limb([0, -0.28, -1.9], [0, 0.1, -1.95], 0.04, 0.04, '#8a8a8a');
    legs(s, 0.74, -0.82, 0.7);
  } },
};

/**
 * @param {string} id a name from VEHICLES in config/content.js, or 'raft'
 * @returns {THREE.Group & {body:THREE.Mesh, propeller?:THREE.Mesh, seat?:{y?:number, z?:number}}}
 */
export function vehicle(id, parent) {
  const { build, blades, seat } = MODELS[id];
  const v = group(parent);
  v.seat = seat;
  v.body = part(build, v);
  if (blades) {
    v.propeller = part((s) => {
      for (let i = 0; i < blades / 2; i++) {
        s.box(2.0, 0.16, 0.05, '#5a4636', { at: [i * 0.08, i ? 0 : -0.08, 0], turn: [0, 0, (i * Math.PI) / 2] });
      }
      s.ball(0.13, '#f0b429');
    }, v, [0, 0.28, 1.88]);
  }
  return v;
}
