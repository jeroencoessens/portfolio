/**
 * The five places on every planet, each in five steps. `part` is the step at which a piece comes; part 0 is there from
 * the start: a plot with a sign on it. The front is +z. Everything fits in a circle of about 3 units.
 */
import * as THREE from 'three';
import { PLACES, STEPS } from '../config/economy.js';
import { ICONS } from '../config/icons.js';
import { WOOD } from '../config/look.js';
import { hash } from '../sim/random.js';
import { Halos } from './halos.js';
import { material, mesh } from './materials.js';
import { model } from './shapes.js';
import { signShapes } from './signs.js';
import { PLACE_SITES } from './sites.js';

const TAU = Math.PI * 2;
export const dim = (color, much) => `#${new THREE.Color(color).multiplyScalar(much).getHexString()}`;
const GLASS = '#a9d8e0', WARM = '#ffcf7a';

/** A board on a post with the pictogram of the place. */
function sign(s, id, at, turn = 0) {
  s.group({ at, turn: [0, turn, 0] }, () => {
    s.box(0.13, 1.25, 0.13, WOOD.dark, { edge: 0.03 });
    s.box(0.98, 0.84, 0.12, WOOD.light, { at: [0, 0.84, 0.04], edge: 0.05 });
    s.group({ at: [0, 1.26, 0.1], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS[id], 0.66), 0.05, WOOD.deep));
  });
}
/** Lights on a string between two points. */
export function lights(s, from, to, count, sag = 0.35) {
  const at = (t) => [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * t - (i === 1 ? Math.sin(t * Math.PI) * sag : 0));
  for (let i = 0; i < 6; i++) s.limb(at(i / 6), at((i + 1) / 6), 0.014, 0.014, WOOD.deep, { sides: 4 });
  for (let i = 1; i <= count; i++) s.lamp(at(i / (count + 1)).map((v, k) => (k === 1 ? v - 0.07 : v)), { size: 0.07, halo: 0.5 });
}
/** Little flags on a string. */
export function flags(s, from, to, count, colors, sag = 0.3) {
  const at = (t) => [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * t - (i === 1 ? Math.sin(t * Math.PI) * sag : 0));
  const turn = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (let i = 0; i < 5; i++) s.limb(at(i / 5), at((i + 1) / 5), 0.013, 0.013, WOOD.white, { sides: 4 });
  for (let i = 0; i < count; i++) s.cone(0.14, 0.26, colors[i % colors.length], { at: at((i + 0.5) / count), turn: [Math.PI, turn, 0], size: [1, 1, 0.16], sides: 4, sway: 0.8 });
}
export function windowAt(s, at, turn, [w, h], frame = WOOD.white) {
  s.group({ at, turn: [0, turn, 0] }, () => {
    s.box(w + 0.16, h + 0.16, 0.09, frame, { at: [0, -0.08, 0], edge: 0.025 });
    s.box(w, h, 0.06, GLASS, { at: [0, 0, 0.04], edge: 0.01, glow: WARM, vary: 0 });
    s.box(0.045, h, 0.05, frame, { at: [0, 0, 0.065], edge: 0.01 });
    s.box(w, 0.045, 0.05, frame, { at: [0, h / 2 - 0.02, 0.065], edge: 0.01 });
    s.lamps.push({ at: s.out([0, h / 2, 0.15]), size: 0.7, part: s.current });
  });
}
export function leafy(s, r, color, at, { size = [1, 0.85, 1], sway = 0.4 } = {}) {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.88 + 0.26 * hash(Math.round(p.getX(i) * 80), Math.round(p.getY(i) * 80), Math.round(p.getZ(i) * 80));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  s.add(g, color, { at, size, under: dim(color, 0.62), sway });
}
export function bloom(s, at, color, r = 0.11) {
  s.limb([at[0], at[1] - 0.25, at[2]], at, 0.02, 0.02, '#6f9a45', { sides: 4, sway: 0.5 });
  for (let i = 0; i < 5; i++) s.ball(r * 0.6, color, { at: [at[0] + Math.cos((i / 5) * TAU) * r * 0.65, at[1], at[2] + Math.sin((i / 5) * TAU) * r * 0.65], size: [1, 0.5, 1], detail: 0, sway: 0.5 });
  s.ball(r * 0.42, '#f6c642', { at: [at[0], at[1] + 0.03, at[2]], detail: 0, sway: 0.5 });
}

const DRAW = {
  /** A barn with straw, always open. */
  shelter(s, { roof, wall, leaf, flower }) {
    s.part(1);
    s.box(4.3, 0.18, 3.3, WOOD.plain, { at: [0, 0, -0.3], edge: 0.05 });
    for (let i = 0; i < 9; i++) s.ball(0.5 + hash(i, 1) * 0.2, i % 2 ? '#f0cf74' : '#e2b95a', { at: [(i % 3 - 1) * 0.95 + hash(i, 2) * 0.3, 0.24, -0.9 + Math.floor(i / 3) * 0.75], size: [1.25, 0.4, 1.1], detail: 1, vary: 0.08 });
    for (const x of [-1.95, 1.95]) for (const z of [-1.75, 1.15]) s.box(0.24, 2, 0.24, WOOD.dark, { at: [x, 0.1, z], edge: 0.05 });
    s.part(2, [0, 0, -0.3]);
    s.box(4.1, 1.95, 0.2, wall, { at: [0, 0.15, -1.75], edge: 0.04 });
    for (const x of [-1.98, 1.98]) {
      s.box(0.2, 1.95, 2.8, wall, { at: [x, 0.15, -0.3], edge: 0.04 });
      for (let i = 0; i < 3; i++) s.box(0.23, 0.07, 2.84, dim(wall, 0.86), { at: [x, 0.62 + i * 0.5, -0.3], edge: 0.02 });
    }
    for (const x of [-1.5, 1.5]) s.box(0.95, 1.95, 0.2, wall, { at: [x, 0.15, 1.15], edge: 0.04 });
    s.box(4.1, 0.34, 0.24, WOOD.dark, { at: [0, 1.95, 1.15], edge: 0.05 });
    s.part(3, [0, 2.1, -0.3]);
    s.gable(4.1, 1.5, 2.95, wall, { at: [0, 2.15, -0.3] });
    s.roof(5.1, 1.85, 3.9, roof, { at: [0, 1.95, -0.3], thick: 0.13 });
    for (const [x, y] of [[0.85, 1.23], [1.7, 0.62]]) for (const side of [-1, 1]) s.box(0.09, 0.07, 3.92, dim(roof, 0.84), { at: [side * x, 1.97 + y, -0.3], turn: [0, 0, -side * 0.627], edge: 0.02 });
    s.part(4, [0, 1.6, 1.2]);
    s.add(new THREE.CylinderGeometry(0.44, 0.44, 0.1, 16).rotateX(Math.PI / 2), WOOD.white, { at: [0, 2.78, 1.2] });
    s.add(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16).rotateX(Math.PI / 2), GLASS, { at: [0, 2.78, 1.23], glow: WARM, vary: 0 });
    s.lamps.push({ at: [0, 2.78, 1.4], size: 1, part: 4 });
    for (const side of [-1, 1]) {
      s.box(0.9, 1.55, 0.1, dim(roof, 0.92), { at: [side * 1.5, 0.2, 1.3], edge: 0.03 });
      s.box(1, 0.1, 0.06, WOOD.white, { at: [side * 1.5, 0.9, 1.37], turn: [0, 0, side * 0.98], edge: 0.02 });
      windowAt(s, [side * 2.08, 0.85, -0.4], side * Math.PI / 2, [0.7, 0.6]);
      s.limb([side * 0.98, 1.95, 1.3], [side * 0.98, 1.75, 1.42], 0.025, 0.025, WOOD.deep);
      s.lamp([side * 0.98, 1.66, 1.42], { size: 0.11, halo: 1 });
    }
    s.part(5, [0, 3.6, 0]);
    s.box(0.5, 0.9, 0.5, '#b98a78', { at: [1.05, 2.95, -1], edge: 0.06 });
    s.box(0.62, 0.14, 0.62, '#9a6f60', { at: [1.05, 3.8, -1], edge: 0.04 });
    s.limb([0, 3.75, 1.3], [0, 4.5, 1.3], 0.03, 0.03, WOOD.deep);
    s.group({ at: [0, 4.72, 1.3], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.heart, 0.62), 0.09, '#e0533f', { at: [0, -0.04, 0] }));
    for (const side of [-1, 1]) {
      s.box(0.95, 0.24, 0.3, WOOD.dark, { at: [side * 1.5, 0, 1.72], edge: 0.05 });
      for (let i = 0; i < 4; i++) bloom(s, [side * 1.5 - 0.33 + i * 0.22, 0.46 + (i % 2) * 0.08, 1.72], flower[i % 4]);
      leafy(s, 0.46, leaf[1], [side * 2.5, 0.3, 0.6]);
    }
    lights(s, [-2.4, 2.15, 1.72], [2.4, 2.15, 1.72], 9, 0.3);
  },

  /** Beds with vegetables, a fruit tree and a glasshouse. */
  garden(s, { roof, leaf, flower, trunk }) {
    const beds = [[-1.55, 0.75], [0, 0.75], [1.55, 0.75], [-1.55, -0.85]];
    s.part(1);
    for (const [x, z] of beds) {
      s.box(1.24, 0.24, 1.3, WOOD.plain, { at: [x, 0, z], edge: 0.05 });
      s.box(1.08, 0.24, 1.14, '#7a5138', { at: [x, 0.04, z], edge: 0.06 });
      for (let i = 0; i < 6; i++) s.cone(0.07, 0.2, leaf[2], { at: [x - 0.32 + (i % 3) * 0.32, 0.28, z - 0.24 + Math.floor(i / 3) * 0.5], sides: 4, sway: 0.6 });
    }
    s.part(2, [0, 0.2, 0.75]);
    for (let i = 0; i < 4; i++) {
      const at = [-1.55 - 0.27 + (i % 2) * 0.54, 0.42, 0.75 - 0.3 + Math.floor(i / 2) * 0.58];
      s.ball(0.23, '#a9cf6a', { at, size: [1, 0.85, 1] });
      for (let k = 0; k < 5; k++) s.ball(0.2, '#7fb556', { at: [at[0] + Math.cos(k * 1.26) * 0.16, at[1] - 0.06, at[2] + Math.sin(k * 1.26) * 0.16], size: [0.8, 0.55, 0.8], detail: 0 });
    }
    for (let i = 0; i < 6; i++) {
      const at = [-0.32 + (i % 3) * 0.32, 0.28, 0.5 + Math.floor(i / 3) * 0.5];
      s.cone(0.085, 0.16, '#f08a3c', { at, turn: [Math.PI, 0, 0], sides: 6 });
      for (const a of [-0.35, 0, 0.35]) s.cone(0.045, 0.36, '#6fae48', { at: [at[0], at[1] - 0.02, at[2]], turn: [0, 0, a], sides: 4, sway: 0.8 });
    }
    for (let i = 0; i < 4; i++) {
      const [x, z] = [1.55 - 0.27 + (i % 2) * 0.54, 0.47 + Math.floor(i / 2) * 0.58];
      s.limb([x, 0.2, z], [x, 1.15, z], 0.025, 0.02, WOOD.light, { sides: 5 });
      for (const y of [0.45, 0.72, 0.98]) s.ball(0.13, '#79b04c', { at: [x + 0.06, y, z], detail: 0, sway: 0.3 });
      for (const y of [0.56, 0.86]) s.ball(0.075, '#e2472f', { at: [x + 0.1, y, z + 0.1], detail: 1, sway: 0.3 });
    }
    s.part(3, [1.3, 0, -1.3]);
    s.limb([1.35, 0, -1.3], [1.45, 1.35, -1.3], 0.2, 0.13, trunk, { sides: 6 });
    for (const [x, y, z, r] of [[1.45, 2.1, -1.3, 0.85], [2, 1.75, -1.1, 0.58], [0.9, 1.75, -1.05, 0.58], [1.45, 1.8, -1.85, 0.5]]) leafy(s, r, leaf[1], [x, y, z]);
    for (let i = 0; i < 11; i++) {
      const a = hash(i, 1) * TAU, y = 1.5 + hash(i, 2) * 0.95;
      s.ball(0.11, i % 3 ? '#e2472f' : '#f0b63c', { at: [1.45 + Math.cos(a) * 0.8, y, -1.25 + Math.abs(Math.sin(a)) * 0.72], detail: 1, sway: 0.4 });
    }
    s.part(4, [-0.25, 0, -2.1]);
    s.box(2.5, 0.3, 1.5, '#c9a48c', { at: [-0.55, 0, -2.35], edge: 0.05 });
    for (const x of [-1.75, -0.95, -0.15, 0.65]) for (const z of [-3.05, -1.65]) s.box(0.08, 1.2, 0.08, WOOD.white, { at: [x, 0.25, z], edge: 0.02 });
    s.box(2.4, 1.15, 1.36, '#c6e8e6', { at: [-0.55, 0.28, -2.35], edge: 0.03, glow: '#8a7a3c', vary: 0.02 });
    s.roof(2.66, 0.75, 1.72, '#d5f0ec', { at: [-0.55, 1.4, -2.35], thick: 0.06, glow: '#7a6a34' });
    s.box(0.1, 0.1, 1.76, WOOD.white, { at: [-0.55, 2.1, -2.35], edge: 0.02 });
    for (let i = 0; i < 3; i++) leafy(s, 0.3, leaf[0], [-1.35 + i * 0.8, 0.62, -1.9]);
    s.lamps.push({ at: [-0.55, 1, -1.5], size: 1.6, part: 4 });
    s.part(5, [0, 0, 1.6]);
    for (const [x, z, r] of [[-0.5, 1.95, 0.4], [0.12, 2.15, 0.31], [-1.05, 2.05, 0.26]]) {
      for (let k = 0; k < 7; k++) s.ball(r * 0.62, k % 2 ? '#ee8a34' : '#e2762a', { at: [x + Math.cos((k / 7) * TAU) * r * 0.5, r * 0.62, z + Math.sin((k / 7) * TAU) * r * 0.5], size: [0.9, 1.12, 0.9], vary: 0.02 });
      s.tube(0.03, 0.05, 0.16, '#6f8a3c', { at: [x, r * 1.15, z], sides: 5 });
    }
    for (const [x, z] of [[-2.5, 0.2], [-2.5, 1.1], [2.5, 0.3], [2.55, 1.15]]) {
      s.limb([x, 0, z], [x, 1.5, z + 0.05], 0.035, 0.03, '#6f9a45', { sides: 5, sway: 0.5 });
      for (let k = 0; k < 10; k++) s.ball(0.11, '#f6c236', { at: [x + Math.cos((k / 10) * TAU) * 0.22, 1.52 + Math.sin((k / 10) * TAU) * 0.22, z + 0.07], size: [0.9, 0.9, 0.4], detail: 0, sway: 0.5 });
      s.ball(0.17, '#7a4f30', { at: [x, 1.52, z + 0.1], size: [1, 1, 0.45], sway: 0.5 });
      s.ball(0.17, leaf[1], { at: [x + 0.16, 0.7, z], size: [1.3, 0.3, 0.8], detail: 0, sway: 0.5 });
    }
    for (const x of [-2.75, 2.75]) s.limb([x, 0, 1.9], [x, 1.9, 1.9], 0.05, 0.04, WOOD.dark);
    flags(s, [-2.75, 1.88, 1.9], [2.75, 1.88, 1.9], 11, [roof, flower[1], WOOD.white, leaf[2]], 0.45);
    lights(s, [-2.75, 1.75, 1.9], [2.75, 1.75, 1.9], 6, 0.5);
  },

  /** Water to swim in and mud to roll in. The pond itself is part of the land. */
  pond(s, { rock, leaf, roof, land }) {
    s.part(1);
    for (let i = 0; i < 11; i++) {
      const a = 2.5 + (i / 11) * 2.9, r = 3.05 + hash(i, 4) * 0.2;
      s.ball(0.26 + hash(i, 5) * 0.2, rock, { at: [Math.cos(a) * r, 0.05, Math.sin(a) * r * 0.95], size: [1.1, 0.75, 1], vary: 0.08 });
    }
    s.ball(0.95, '#7d5638', { at: [-1.9, -0.02, 2.35], size: [1.35, 0.12, 0.85], detail: 2, vary: 0.02 });
    s.ball(0.6, '#6a4730', { at: [-1.9, 0.03, 2.35], size: [1.3, 0.13, 0.8], detail: 2, vary: 0.02 });
    s.part(2, [1.6, 0, 2]);
    for (let i = 0; i < 6; i++) s.box(1.05, 0.1, 0.34, i % 2 ? WOOD.light : WOOD.plain, { at: [1.2, 0.05, 2.5 - i * 0.4], edge: 0.025 });
    for (const x of [0.72, 1.68]) for (const z of [2.3, 1.3, 0.55]) s.tube(0.08, 0.09, 1.25, WOOD.dark, { at: [x, -0.85, z], sides: 7 });
    s.part(3, [-0.5, -0.3, -0.7]);
    s.ball(0.95, land[1], { at: [-0.55, -0.42, -0.75], size: [1.1, 0.36, 0.95], detail: 2, vary: 0.04 });
    s.box(0.95, 0.62, 0.85, WOOD.white, { at: [-0.55, -0.1, -0.8], edge: 0.05 });
    s.box(0.36, 0.42, 0.06, WOOD.deep, { at: [-0.55, -0.08, -0.36], edge: 0.02, glow: '#c98a3c' });
    s.roof(1.3, 0.55, 1.2, roof, { at: [-0.55, 0.48, -0.8], thick: 0.1 });
    s.limb([-0.55, -0.1, -0.3], [-0.5, -0.5, 0.35], 0.06, 0.06, WOOD.light, { sides: 4 });
    s.part(4, [0.6, -0.4, 0]);
    for (const [x, z, r] of [[0.5, -1.6, 0.34], [0.98, -1.15, 0.26], [-1.65, 0.5, 0.32], [-1.2, 0.95, 0.24], [0.1, 0.9, 0.28], [1.75, -0.5, 0.3]]) {
      s.add(new THREE.CylinderGeometry(r, r * 0.94, 0.05, 9, 1, false, 0.3, TAU - 0.5), '#6fb05a', { at: [x, -0.48, z] });
      if (r > 0.27) for (let k = 0; k < 7; k++) s.ball(0.1, k % 2 ? '#ffe4ee' : '#f8b6cf', { at: [x + Math.cos((k / 7) * TAU) * 0.1, -0.36 + (k % 2) * 0.04, z + Math.sin((k / 7) * TAU) * 0.1], size: [0.8, 1.1, 0.8], detail: 0 });
    }
    for (const [x, z, h] of [[-2.35, -1.3, 1.4], [-2.05, -1.65, 1.1], [2.35, -1.3, 1.3], [2.05, -1.75, 1.5]]) {
      for (let k = 0; k < 4; k++) s.cone(0.05, h * (0.8 + k * 0.1), leaf[1], { at: [x + k * 0.1 - 0.15, -0.3, z + (k % 2) * 0.12], turn: [0, 0, (k - 1.5) * 0.09], sides: 4, sway: 0.8 });
      s.tube(0.06, 0.06, 0.3, '#8a5c38', { at: [x, h - 0.45, z], sides: 6, sway: 0.8 });
    }
    s.part(5, [0.4, -0.4, 0.2]);
    for (const [x, y, z, r] of [[1.5, 0.1, -2.35, 0.62], [0.85, 0, -2.6, 0.5], [2, -0.05, -2.05, 0.45], [1.3, 0.62, -2.6, 0.48], [1.7, 0.55, -2.55, 0.36]]) s.ball(r, rock, { at: [x, y, z], size: [1.1, 0.85, 1], vary: 0.08 });
    for (const [y, z, h] of [[0.5, -2.18, 0.5], [-0.05, -1.92, 0.5]]) s.box(0.46, h + 0.1, 0.1, '#c9f0f2', { at: [1.35, y - h / 2, z], turn: [-0.25, 0, 0], edge: 0.04, vary: 0.02, glow: '#22405a' });
    s.ball(0.42, '#e6fbfa', { at: [1.35, -0.48, -1.7], size: [1.2, 0.16, 0.7], detail: 1 });
    s.group({ at: [-0.9, -0.42, 1.5], turn: [0, 0.6, 0] }, () => {
      s.box(1.5, 0.3, 0.62, roof, { edge: 0.13 });
      s.box(1.22, 0.1, 0.42, WOOD.light, { at: [0, 0.22, 0], edge: 0.03 });
      s.limb([-0.1, 0.3, 0.2], [0.7, 0.42, 0.7], 0.03, 0.03, WOOD.light);
    });
    for (const x of [0.66, 1.74]) {
      s.limb([x, 0.1, 2.5], [x, 1.25, 2.5], 0.05, 0.045, WOOD.dark);
      s.lamp([x, 1.34, 2.5], { size: 0.12, halo: 1.2 });
    }
    for (const a of [3.5, 4.3, 5.2]) s.lamp([Math.cos(a) * 3, 0.42, Math.sin(a) * 2.9], { size: 0.1, halo: 0.9 });
  },

  /** Where somebody looks after who is ill or hurt. */
  clinic(s, { roof, wall, leaf, flower }) {
    s.part(1);
    s.box(3.5, 0.24, 2.9, '#cdbba2', { at: [0, 0, -0.4], edge: 0.06 });
    s.box(1.1, 0.14, 0.5, '#bba88e', { at: [-0.5, 0, 1.25], edge: 0.05 });
    for (const x of [-1.55, 1.55]) for (const z of [-1.65, 0.85]) s.box(0.2, 1.9, 0.2, WOOD.light, { at: [x, 0.2, z], edge: 0.04 });
    s.part(2, [0, 0.2, -0.4]);
    s.box(3.2, 1.9, 2.6, wall, { at: [0, 0.2, -0.4], edge: 0.07 });
    s.box(3.28, 0.42, 2.68, '#c98f6e', { at: [0, 0.2, -0.4], edge: 0.06 });
    for (const x of [-1.58, 1.58]) s.box(0.16, 1.9, 0.16, WOOD.plain, { at: [x, 0.2, 0.86], edge: 0.03 });
    s.part(3, [0, 2, -0.4]);
    s.gable(3.1, 1.35, 2.5, wall, { at: [0, 2.05, -0.4] });
    s.roof(4.1, 1.75, 3.5, roof, { at: [0, 1.82, -0.4], thick: 0.14 });
    s.box(0.16, 0.14, 3.54, dim(roof, 0.82), { at: [0, 3.48, -0.4], edge: 0.04 });
    s.part(4, [0, 1, 0.95]);
    s.box(0.86, 1.5, 0.12, '#5f9a86', { at: [-0.5, 0.22, 0.94], edge: 0.04 });
    s.ball(0.05, '#f0c25a', { at: [-0.2, 0.95, 1.03], detail: 1 });
    windowAt(s, [0.75, 0.95, 0.92], 0, [0.86, 0.66]);
    windowAt(s, [-1.64, 0.95, -0.4], -Math.PI / 2, [0.9, 0.66]);
    windowAt(s, [1.64, 0.95, -0.4], Math.PI / 2, [0.9, 0.66]);
    s.box(1.34, 0.1, 0.8, roof, { at: [-0.5, 1.85, 1.25], turn: [0.22, 0, 0], edge: 0.03 });
    for (const x of [-1.05, 0.05]) s.limb([x, 0.1, 1.55], [x, 1.84, 1.55], 0.045, 0.045, WOOD.white);
    s.add(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 20).rotateX(Math.PI / 2), WOOD.white, { at: [0, 2.72, 0.9] });
    s.group({ at: [0, 2.72, 0.95], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.clinic, 0.8), 0.06, '#dd4f48'));
    s.lamp([0.12, 1.98, 1.15], { size: 0.1, halo: 1.1 });
    s.part(5, [0.6, 0, 1.6]);
    s.box(0.5, 1, 0.5, '#c98f6e', { at: [-0.95, 2.75, -1.15], edge: 0.05 });
    s.box(0.62, 0.13, 0.62, '#a8705a', { at: [-0.95, 3.7, -1.15], edge: 0.04 });
    s.box(1, 0.26, 0.3, WOOD.dark, { at: [0.75, 0.62, 1.08], edge: 0.05 });
    for (let i = 0; i < 4; i++) bloom(s, [0.42 + i * 0.22, 1.02 + (i % 2) * 0.07, 1.1], flower[(i + 1) % 4]);
    // A bath with foam.
    s.ball(0.56, '#fbfaf5', { at: [1.35, 0.38, 2], size: [1.3, 0.62, 0.8], detail: 2, vary: 0.01 });
    for (let i = 0; i < 8; i++) s.ball(0.15 + hash(i, 1) * 0.1, '#eefaff', { at: [1.35 + (hash(i, 2) - 0.5) * 1, 0.68 + hash(i, 3) * 0.12, 2 + (hash(i, 4) - 0.5) * 0.55], detail: 1, vary: 0.02 });
    for (const [x, z] of [[-1.5, 1.7], [-1.95, 1.2], [2.15, 0.7]]) leafy(s, 0.42, leaf[1], [x, 0.3, z]);
    for (let i = 0; i < 5; i++) bloom(s, [-1.95 + i * 0.13, 0.66 + (i % 2) * 0.1, 1.52 + (i % 3) * 0.14], flower[i % 4]);
    lights(s, [-1.95, 2.02, 1.3], [1.95, 2.02, 1.3], 7, 0.22);
  },
};

/** The place to look far away from is another one on every planet. */
const LOOKOUTS = {
  treehouse(s, { roof, wall, leaf, trunk, flower }) {
    s.part(1);
    s.limb([0, 0, 0], [0.1, 3.4, 0], 0.66, 0.42, trunk, { sides: 9, fade: 0.25 });
    for (const [x, z] of [[0.8, 0.35], [-0.75, 0.4], [0.2, -0.85]]) s.limb([0, 0.45, 0], [x, -0.05, z], 0.3, 0.12, trunk, { sides: 6 });
    for (const [x, y, z, r] of [[0, 4.5, -0.3, 1.5], [1.15, 4, -0.5, 1.05], [-1.15, 4, -0.45, 1.05], [0, 4.2, -1.3, 1.1]]) leafy(s, r, leaf[1], [x, y, z]);
    s.part(2, [0, 1.9, 0.2]);
    s.box(3, 0.16, 2.5, WOOD.light, { at: [0.05, 1.95, 0.35], edge: 0.04 });
    for (const [x, z] of [[-1.1, 1.2], [1.2, 1.2]]) s.limb([x * 0.25, 1, z * 0.3], [x, 1.98, z], 0.09, 0.08, WOOD.dark);
    for (let i = 0; i < 7; i++) s.box(0.62, 0.07, 0.1, WOOD.light, { at: [-0.95, 0.24 + i * 0.27, 1.78 - i * 0.035], edge: 0.02 });
    for (const x of [-1.24, -0.66]) s.limb([x, 0, 1.84], [x, 2.05, 1.58], 0.045, 0.045, WOOD.dark);
    s.part(3, [0.2, 2.1, 0]);
    s.box(1.9, 1.35, 1.35, wall, { at: [0.3, 2.1, -0.05], edge: 0.06 });
    windowAt(s, [0.72, 2.55, 0.64], 0, [0.55, 0.5]);
    s.box(0.5, 0.95, 0.08, '#5f9a86', { at: [-0.2, 2.12, 0.64], edge: 0.03 });
    s.part(4, [0.3, 3.4, 0]);
    s.roof(2.6, 1.1, 2, roof, { at: [0.3, 3.35, -0.05], thick: 0.12 });
    for (let i = 0; i < 6; i++) s.box(0.07, 0.55, 0.07, WOOD.white, { at: [-1.35 + i * 0.56, 2.1, 1.52], edge: 0.02 });
    s.box(2.95, 0.08, 0.1, WOOD.white, { at: [0.05, 2.6, 1.52], edge: 0.02 });
    s.part(5, [0.3, 4.4, 0]);
    s.limb([0.3, 4.35, 0.1], [0.3, 6.5, 0.1], 0.05, 0.04, WOOD.light);
    s.box(0.95, 0.56, 0.04, flower[1], { at: [0.82, 5.9, 0.1], edge: 0.01, sway: 0.5, glow: '#5a4410' });
    for (const [x, y, z, r] of [[1.35, 4.7, -0.3, 0.8], [-1.1, 4.8, -0.2, 0.85], [0.3, 5.3, -0.7, 0.95]]) leafy(s, r, leaf[2], [x, y, z]);
    lights(s, [-1.4, 2.62, 1.56], [1.5, 2.62, 1.56], 6, 0.25);
    s.lamp([1.35, 2.3, 1.45], { size: 0.12, halo: 1.2 });
    // A swing.
    for (const z of [-0.1, 0.35]) s.limb([1.72, 3.7, z], [1.78, 0.62, z], 0.02, 0.02, WOOD.deep, { sides: 4, sway: 0.2 });
    s.box(0.32, 0.07, 0.66, WOOD.light, { at: [1.78, 0.56, 0.12], edge: 0.02, sway: 0.2 });
  },
  windmill: (s, look) => mill(s, look, { body: look.wall, cap: look.roof, sails: '#fbf7ee', wide: 1.2 }),
  mill: (s, look) => mill(s, look, { body: '#e9b98a', cap: look.roof, sails: '#fff1d6', wide: 1.3 }),
  belltower(s, { roof, wall, rock, leaf }) {
    s.part(1);
    s.box(2.3, 0.4, 2.3, rock, { edge: 0.08 });
    s.box(1.95, 1.6, 1.95, dim(rock, 1.08), { at: [0, 0.3, 0], edge: 0.1, vary: 0.06 });
    s.box(0.72, 1.15, 0.1, WOOD.deep, { at: [0, 0.35, 0.98], edge: 0.05 });
    s.part(2, [0, 1.8, 0]);
    s.box(1.75, 2.1, 1.75, wall, { at: [0, 1.85, 0], edge: 0.06 });
    windowAt(s, [0, 2.6, 0.9], 0, [0.46, 0.7]);
    s.box(1.95, 0.16, 1.95, WOOD.plain, { at: [0, 1.82, 0], edge: 0.04 });
    s.part(3, [0, 3.9, 0]);
    s.box(2.05, 0.18, 2.05, WOOD.plain, { at: [0, 3.9, 0], edge: 0.05 });
    for (const x of [-0.78, 0.78]) for (const z of [-0.78, 0.78]) s.box(0.24, 1.2, 0.24, WOOD.white, { at: [x, 4.05, z], edge: 0.04 });
    s.part(4, [0, 5.2, 0]);
    s.add(new THREE.ConeGeometry(1.72, 1.7, 4).rotateY(Math.PI / 4).translate(0, 0.85, 0), roof, { at: [0, 5.15, 0] });
    s.box(2.35, 0.14, 2.35, dim(roof, 0.84), { at: [0, 5.1, 0], edge: 0.04 });
    s.tube(0.16, 0.42, 0.55, '#e8b347', { at: [0, 4.42, 0], sides: 12, glow: '#8a5c1c' });
    s.ball(0.09, '#c9922e', { at: [0, 4.38, 0] });
    s.part(5, [0, 5.5, 0]);
    s.limb([0, 6.75, 0], [0, 7.4, 0], 0.035, 0.03, WOOD.iron);
    s.group({ at: [0, 7.5, 0], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.leaf, 0.7), 0.07, '#f0b63c'));
    for (let i = 0; i < 12; i++) leafy(s, 0.24 + hash(i, 1) * 0.16, leaf[i % 3], [-0.95 + hash(i, 2) * 0.3, 0.5 + i * 0.28, 0.9 - hash(i, 3) * 0.5], { size: [1, 1, 0.5] });
    for (const [x, z] of [[-0.78, 0.85], [0.78, 0.85]]) s.lamp([x, 4.25, z + 0.12], { size: 0.11, halo: 1.3 });
  },
  observatory(s, { roof, wall, rock }) {
    s.part(1);
    s.tube(1.6, 1.75, 0.5, rock, { sides: 12, vary: 0.06 });
    for (let i = 0; i < 3; i++) s.box(0.9, 0.17, 0.3, dim(rock, 1.1), { at: [0, 0.34 - i * 0.16, 1.62 + i * 0.26], edge: 0.03 });
    s.part(2, [0, 0.5, 0]);
    s.tube(1.38, 1.42, 1.9, wall, { at: [0, 0.48, 0], sides: 12, vary: 0.05 });
    s.box(0.66, 1.15, 0.12, WOOD.deep, { at: [0, 0.5, 1.36], edge: 0.04 });
    for (const a of [-0.9, 0.9]) windowAt(s, [Math.sin(a) * 1.36, 1.2, Math.cos(a) * 1.36], a, [0.42, 0.6]);
    s.part(3, [0, 2.4, 0]);
    s.tube(1.6, 1.6, 0.2, WOOD.white, { at: [0, 2.36, 0], sides: 14 });
    s.add(new THREE.SphereGeometry(1.42, 16, 8, 0, TAU, 0, Math.PI / 2), roof, { at: [0, 2.55, 0], vary: 0.03 });
    s.ball(1.44, '#f6fbff', { at: [0, 2.78, 0], size: [0.86, 0.9, 0.86], detail: 2, vary: 0.02 });
    s.part(4, [0, 3.2, 0.4]);
    s.group({ at: [0, 3.35, 0.5], turn: [0.78, 0, 0] }, () => {
      s.tube(0.34, 0.3, 1.5, '#e9edf3', { sides: 12 });
      s.tube(0.4, 0.4, 0.2, '#d9a441', { at: [0, 1.4, 0], sides: 12 });
      s.tube(0.33, 0.33, 0.04, '#8fc7ea', { at: [0, 1.58, 0], sides: 12, glow: '#5c8fc0' });
    });
    s.part(5, [0, 3.9, 0]);
    s.limb([-1.1, 2.9, -0.5], [-1.1, 4.9, -0.5], 0.035, 0.03, WOOD.iron);
    s.group({ at: [-1.1, 4.95, -0.5], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.sun, 0.75), 0.07, '#f2c14e', { glow: '#a06c1c' }));
    for (let i = 0; i < 7; i++) s.lamp([Math.sin((i / 7) * TAU) * 1.66, 2.3, Math.cos((i / 7) * TAU) * 1.66], { size: 0.08, halo: 0.7 });
    s.box(1.05, 0.12, 0.36, WOOD.light, { at: [1.9, 0.34, 1.1], turn: [0, -0.7, 0], edge: 0.03 });
    for (const x of [-0.35, 0.35]) s.box(0.1, 0.36, 0.3, WOOD.dark, { at: [1.9 + x * 0.76, 0, 1.1 + x * 0.64], turn: [0, -0.7, 0], edge: 0.02 });
  },
  lighthouse(s, { rock, leaf }) {
    const at = (y) => 1.15 - y * 0.095;
    s.part(1);
    for (let i = 0; i < 8; i++) s.ball(0.6 + hash(i, 1) * 0.3, rock, { at: [Math.cos((i / 8) * TAU) * 1.3, 0.05, Math.sin((i / 8) * TAU) * 1.3], size: [1, 0.65, 1], vary: 0.08 });
    s.tube(at(1.5), at(0), 1.5, '#fdf8ee', { at: [0, 0.3, 0], sides: 14, vary: 0.02 });
    s.box(0.6, 1, 0.14, '#4079b8', { at: [0, 0.42, 1.03], edge: 0.05 });
    s.part(2, [0, 1.8, 0]);
    s.tube(at(2.6), at(1.5), 1.1, '#e0604a', { at: [0, 1.8, 0], sides: 14, vary: 0.02 });
    s.tube(at(3.7), at(2.6), 1.1, '#fdf8ee', { at: [0, 2.9, 0], sides: 14, vary: 0.02 });
    windowAt(s, [0, 3.2, 0.86], 0, [0.3, 0.42]);
    s.part(3, [0, 4, 0]);
    s.tube(at(4.8), at(3.7), 1.1, '#e0604a', { at: [0, 4, 0], sides: 14, vary: 0.02 });
    s.tube(1.05, 0.9, 0.2, WOOD.white, { at: [0, 5.1, 0], sides: 14 });
    for (let i = 0; i < 12; i++) s.limb([Math.cos((i / 12) * TAU) * 0.96, 5.25, Math.sin((i / 12) * TAU) * 0.96], [Math.cos((i / 12) * TAU) * 0.96, 5.62, Math.sin((i / 12) * TAU) * 0.96], 0.02, 0.02, WOOD.iron, { sides: 4 });
    s.add(new THREE.TorusGeometry(0.96, 0.03, 5, 20).rotateX(Math.PI / 2), WOOD.iron, { at: [0, 5.64, 0] });
    s.part(4, [0, 5.2, 0]);
    s.tube(0.5, 0.5, 0.85, '#fff0c0', { at: [0, 5.28, 0], sides: 10, glow: '#ffd67a', vary: 0 });
    s.cone(0.86, 0.7, '#4079b8', { at: [0, 6.1, 0], sides: 12 });
    s.ball(0.11, '#f0b63c', { at: [0, 6.85, 0] });
    s.lamps.push({ at: [0, 5.7, 0], size: 4.2, part: 4 });
    s.part(5, [0, 0, 1.5]);
    for (const [x, z] of [[-1.7, 1.1], [1.75, 0.9], [-1.9, 0.4]]) leafy(s, 0.46, leaf[1], [x, 0.3, z]);
    for (let i = 0; i < 5; i++) s.box(0.95, 0.09, 0.3, i % 2 ? WOOD.light : WOOD.plain, { at: [0, 0.06, 1.55 + i * 0.36], edge: 0.02 });
    lights(s, [0, 5.1, 0.95], [-2.3, 0.9, 2], 8, 0.4);
    lights(s, [0, 5.1, 0.95], [2.3, 0.9, 2], 8, 0.4);
    for (const x of [-2.3, 2.3]) s.limb([x, 0, 2], [x, 0.95, 2], 0.05, 0.045, WOOD.dark);
  },
};
function mill(s, { roof, flower, leaf, rock }, { body, cap, sails, wide }) {
  s.part(1);
  s.tube(wide * 1.12, wide * 1.2, 0.6, rock, { sides: 10, vary: 0.07 });
  s.box(0.72, 1.1, 0.14, WOOD.deep, { at: [0, 0.3, wide * 1.06], edge: 0.05 });
  s.part(2, [0, 0.6, 0]);
  s.tube(wide * 0.74, wide * 1.05, 2.9, body, { at: [0, 0.58, 0], sides: 10, vary: 0.03 });
  windowAt(s, [0, 2.1, wide * 0.88], 0, [0.4, 0.5]);
  s.part(3, [0, 3.4, 0]);
  s.tube(wide * 1, wide * 0.92, 0.16, WOOD.plain, { at: [0, 3.36, 0], sides: 10 });
  s.cone(wide * 0.98, 1.3, cap, { at: [0, 3.5, 0], sides: 10 });
  s.part(4, [0, 3.7, 1]);
  s.add(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 8).rotateX(Math.PI / 2), WOOD.dark, { at: [0, 3.72, 0.9] });
  s.part(5, [0, 0, 1.4]);
  for (const [x, z] of [[-1.7, 1], [1.7, 1.05], [-2, 0.3], [2, 0.2]]) leafy(s, 0.42, leaf[1], [x, 0.28, z]);
  for (let i = 0; i < 6; i++) bloom(s, [(i - 2.5) * 0.3 + (i < 3 ? -0.75 : 0.75), 0.5 + (i % 2) * 0.1, 1.72], flower[i % 4]);
  lights(s, [-wide * 1, 3.34, 0.4], [-2.4, 0.9, 1.9], 7, 0.35);
  lights(s, [wide * 1, 3.34, 0.4], [2.4, 0.9, 1.9], 7, 0.35);
  for (const x of [-2.4, 2.4]) s.limb([x, 0, 1.9], [x, 0.95, 1.9], 0.05, 0.045, WOOD.dark);
}
/** The sails turn, so they are on their own. */
const sails = (cloth) => model((s) => {
  s.part(4, [0, 0, 0]);
  s.ball(0.2, WOOD.dark);
  for (let i = 0; i < 4; i++) {
    s.group({ turn: [0, 0, (i * Math.PI) / 2] }, () => {
      s.box(0.1, 2.5, 0.08, WOOD.dark, { edge: 0.02 });
      s.box(0.62, 1.85, 0.05, cloth, { at: [0.33, 0.58, 0], edge: 0.01 });
      for (let k = 0; k < 4; k++) s.box(0.66, 0.05, 0.07, WOOD.plain, { at: [0.33, 0.62 + k * 0.58, 0.02], edge: 0.01 });
    });
  }
});
const MILLS = { windmill: '#fbf7ee', mill: '#fff1d6' };
/** How high the middle of a place is: where the camera looks when you build. */
const HIGH = [1.9, 1.1, 0.5, 1.7, 2.9];

export class Places {
  /** @param {object} look of the planet */
  constructor(look, group) {
    this.group = group;
    this.sites = PLACE_SITES.map((site, i) => ({ ...site, high: HIGH[i] }));
    this.all = PLACES.map(({ id }, i) => {
      const site = this.sites[i], built = { value: 0 }, own = material(['PIECES'], { built });
      const draw = id === 'lookout' ? LOOKOUTS[look.lookout] : DRAW[id];
      const geometry = model((s) => {
        sign(s, id, [site.aside > 0 ? -2.7 : 2.7, 0, 2.5], site.aside > 0 ? 0.3 : -0.3);
        draw(s, look);
      });
      const parts = [this.#stand(geometry, own, site)];
      if (id === 'lookout' && MILLS[look.lookout]) {
        const turning = this.#stand(sails(MILLS[look.lookout]), own, site, [0, 3.72, 1.42]);
        parts.push(turning);
        this.turning = turning;
      }
      return { id, site, built, own, parts, shown: 0, goal: 0, halos: new Halos(geometry.userData.lamps, site, built) };
    });
    for (const { halos } of this.all) group.add(halos.points);
    this.time = 0;
  }

  #stand(geometry, own, site, [x, y, z] = [0, 0, 0]) {
    const object = mesh(geometry, own), c = Math.cos(site.turn), sin = Math.sin(site.turn);
    object.position.set(site.x + x * c + z * sin, y, -site.along - x * sin + z * c);
    object.rotation.set(0, site.turn, 0, 'YXZ');
    this.group.add(object);
    return object;
  }

  /** @param {number[]} steps of every place @param {boolean[]} broken the last step is gone */
  set(steps, broken, now = false) {
    this.all.forEach((place, i) => {
      place.goal = Math.max(0, steps[i] - (broken[i] ? 1 : 0));
      if (now) place.built.value = place.goal;
    });
  }

  update(dt) {
    this.time += dt;
    for (const place of this.all) {
      const { built, goal } = place;
      if (built.value !== goal) built.value += Math.sign(goal - built.value) * Math.min(Math.abs(goal - built.value), dt * 1.5);
    }
    if (this.turning) this.turning.rotation.z = -this.time * 0.55;
  }

  dispose() {
    for (const { parts, own, halos } of this.all) {
      for (const part of parts) {
        part.geometry.dispose();
        this.group.remove(part);
      }
      own.main.dispose();
      own.depth.dispose();
      this.group.remove(halos.points);
      halos.dispose();
    }
  }
}
export const MOST_STEPS = STEPS.length;
