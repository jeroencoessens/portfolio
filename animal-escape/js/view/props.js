/** What stands along the route: the farm, your gate, lanterns, neighbours, and what comes by. */
import * as THREE from 'three';
import { FARM, WOOD } from '../config/look.js';
import { ICONS } from '../config/icons.js';
import { hash, seeded } from '../sim/random.js';
import { HALF, LENGTH, toWorld } from './bend.js';
import { Copies } from './copies.js';
import { apple } from './food.js';
import { Halos } from './halos.js';
import { material, mesh } from './materials.js';
import { ramp } from './maths.js';
import { LANTERNS, alongOf, heading, lane } from './route.js';
import { model } from './shapes.js';
import { signShapes } from './signs.js';
import { BRIDGE, SHED_SITES, WATCH_SITES } from './sites.js';
import { TOP } from './tiles.js';

const TAU = Math.PI * 2;
const dim = (color, much) => `#${new THREE.Color(color).multiplyScalar(much).getHexString()}`;

// ── Models ──────────────────────────────────────────────────────────────

/** Long, low and shut. */
const shed = () => model((s) => {
  s.box(5, 2.05, 3.5, FARM.wall, { at: [0, 0, -0.6], edge: 0.05 });
  for (let i = 0; i < 13; i++) s.box(0.05, 1.9, 3.54, FARM.wallDark, { at: [-2.4 + i * 0.4, 0.08, -0.6], edge: 0.01 });
  s.box(5.08, 0.3, 3.58, '#8f8880', { at: [0, 0, -0.6], edge: 0.04 });
  s.gable(5, 1.15, 3.5, FARM.wall, { at: [0, 2.03, -0.6] });
  s.roof(5.9, 1.45, 4.4, FARM.roof, { at: [0, 1.86, -0.6], thick: 0.11 });
  for (let i = 0; i < 9; i++) for (const side of [-1, 1]) s.box(2.95, 0.05, 0.06, FARM.roofLight, { at: [side * 1.5, 2.6, -2.6 + i * 0.5], turn: [0, 0, -side * 0.457], edge: 0.01 });
  for (const z of [-1.7, 0.4]) {
    s.tube(0.24, 0.28, 0.5, '#8f97a2', { at: [0, 3.1, z], sides: 9 });
    s.cone(0.4, 0.22, '#7a828e', { at: [0, 3.62, z], sides: 9 });
  }
  // The doorway is dark, and the doors are on their own.
  s.box(2.3, 1.84, 0.1, '#2b1d20', { at: [0, 0.04, 1.13], edge: 0.02 });
  s.box(2.62, 0.16, 0.18, FARM.trim, { at: [0, 1.88, 1.2], edge: 0.03 });
  for (const x of [-1.24, 1.24]) s.box(0.16, 1.9, 0.18, FARM.trim, { at: [x, 0, 1.2], edge: 0.03 });
  for (const x of [-2, 2]) {
    s.box(0.72, 0.34, 0.08, '#2b1d20', { at: [x, 1.35, 1.14], edge: 0.02, glow: '#7a5a22' });
    for (let i = 0; i < 3; i++) s.box(0.05, 0.38, 0.06, WOOD.iron, { at: [x - 0.18 + i * 0.18, 1.33, 1.2], edge: 0.01 });
  }
  s.limb([0, 2.5, 1.15], [0, 2.56, 1.5], 0.035, 0.035, WOOD.iron);
  s.cone(0.2, 0.2, WOOD.iron, { at: [0, 2.4, 1.5], sides: 8 });
  s.lamp([0, 2.4, 1.5], { size: 0.09, halo: 1.7, color: '#ffd9a0' });
  s.box(0.56, 0.56, 0.06, FARM.trim, { at: [1.62, 0.55, 1.17], edge: 0.03 });
  s.group({ at: [1.62, 0.83, 1.2], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.lock, 0.38), 0.03, FARM.wallDark));
});
/** Half a door, hanging on its left side. */
const shedDoor = () => model((s) => {
  s.box(1.12, 1.78, 0.1, FARM.door, { at: [0.56, 0, 0], edge: 0.03 });
  for (const y of [0.16, 1.48]) s.box(1.06, 0.12, 0.05, FARM.trim, { at: [0.56, y, 0.06], edge: 0.02 });
  s.box(0.1, 1.5, 0.05, FARM.trim, { at: [0.56, 0.16, 0.055], turn: [0, 0, 0.5], edge: 0.02 });
});
const silo = () => model((s) => {
  s.tube(0.85, 0.85, 4, '#aab1ba', { at: [0, 0.2, 0], sides: 12 });
  for (let i = 0; i < 5; i++) s.tube(0.89, 0.89, 0.09, '#8e96a1', { at: [0, 0.5 + i * 0.8, 0], sides: 12 });
  s.ball(0.85, '#8e96a1', { at: [0, 4.2, 0], size: [1, 0.62, 1], detail: 1 });
  s.tube(0.95, 1, 0.24, '#8f8880', { sides: 12 });
});
/** When the farm is gone for the most part, green takes it over. */
const ivy = (leaf) => model((s) => {
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, x = side * (1.5 + hash(i, 1) * 1.1), y = hash(i, 2) * 2.1;
    s.ball(0.22 + hash(i, 3) * 0.2, leaf[i % 3], { at: [x, y, 1.18 - (Math.abs(x) > 2.45 ? hash(i, 4) * 2 : 0)], size: [1, 1, 0.55], detail: 1, sway: 0.15 });
  }
  for (let i = 0; i < 12; i++) s.ball(0.24 + hash(i, 5) * 0.2, leaf[i % 3], { at: [-2.6 + hash(i, 6) * 5.2, 2 + hash(i, 8) * 0.9, 1.3 - hash(i, 7) * 0.4], size: [1.1, 0.8, 0.7], detail: 1, sway: 0.15 });
});
/** High enough to look under it when you have just left, and low enough to look over it a bit later. */
const gate = (roof, flower, leaf) => model((s) => {
  for (const x of [-2.3, 2.3]) {
    s.box(0.34, 4.75, 0.34, WOOD.plain, { at: [x, 0, 0], edge: 0.07 });
    s.limb([x, 3.7, 0], [x * 0.68, 4.5, 0], 0.09, 0.09, WOOD.plain);
    s.box(0.5, 0.3, 0.5, WOOD.dark, { at: [x, 0, 0], edge: 0.06 });
    s.lamp([x, 4.9, 0], { size: 0.15, halo: 1.5 });
    for (let i = 0; i < 12; i++) s.ball(0.17 + hash(i, 1) * 0.1, leaf[i % 3], { at: [x + (hash(i, 2) - 0.5) * 0.35, 0.3 + i * 0.3, 0.16], size: [1, 1, 0.7], detail: 1, sway: 0.15 });
    for (let i = 0; i < 7; i++) s.ball(0.085, flower[i % 4], { at: [x + (hash(i, 5) - 0.5) * 0.5, 0.6 + i * 0.55, 0.34], detail: 0, sway: 0.15 });
  }
  s.box(5.5, 0.28, 0.3, WOOD.plain, { at: [0, 4.46, 0], edge: 0.07 });
  s.add(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 20).rotateX(Math.PI / 2), WOOD.white, { at: [0, 4.74, 0] });
  for (const side of [1, -1]) s.group({ at: [0, 4.74, side * 0.18], turn: [side * Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.heart, 0.78), 0.06, '#e0533f'));
  for (let i = 0; i < 10; i++) {
    const t = (i + 0.5) / 10;
    s.cone(0.15, 0.28, [roof, flower[1], WOOD.white, leaf[2]][i % 4], { at: [-2.1 + t * 4.2, 4.43 - Math.sin(t * Math.PI) * 0.16, 0.02], turn: [Math.PI, 0, 0], size: [1, 1, 0.16], sides: 4, sway: 0.4 });
  }
});
/** Logs around a fire, beside your gate. */
const campfire = () => model((s) => {
  for (let i = 0; i < 8; i++) s.ball(0.2, '#9a958c', { at: [Math.cos((i / 8) * TAU) * 0.62, 0.08, Math.sin((i / 8) * TAU) * 0.62], size: [1, 0.8, 1], vary: 0.1 });
  for (let i = 0; i < 4; i++) s.limb([Math.cos(i * 1.6) * 0.42, 0.05, Math.sin(i * 1.6) * 0.42], [0, 0.42, 0], 0.07, 0.05, WOOD.deep, { sides: 6 });
  s.cone(0.26, 0.62, '#ffb03c', { at: [0, 0.12, 0], sides: 6, glow: '#ff9a30', sway: 1.6 });
  s.cone(0.15, 0.42, '#fff0a0', { at: [0.03, 0.14, 0.08], sides: 5, glow: '#ffe08a', sway: 2 });
  s.lamps.push({ at: [0, 0.45, 0], size: 3, part: 0 });
  for (const [a, long] of [[0.4, 1.5], [2.5, 1.4], [4.3, 1.5]]) {
    s.group({ at: [Math.cos(a) * 1.6, 0.2, Math.sin(a) * 1.6], turn: [0, -a + Math.PI / 2, 0] }, () => {
      s.add(new THREE.CylinderGeometry(0.2, 0.2, long, 9).rotateZ(Math.PI / 2), WOOD.dark, { vary: 0.07 });
      for (const x of [-1, 1]) s.add(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 9).rotateZ(Math.PI / 2), WOOD.light, { at: [x * (long / 2 + 0.005), 0, 0] });
    });
  }
});
export const lantern = () => model((s) => {
  s.box(0.13, 1.95, 0.13, WOOD.dark, { edge: 0.035 });
  s.box(0.24, 0.16, 0.24, WOOD.deep, { edge: 0.04 });
  s.box(0.42, 0.08, 0.1, WOOD.dark, { at: [0.15, 1.86, 0], edge: 0.02 });
  s.box(0.25, 0.3, 0.25, '#ffe6ad', { at: [0.3, 1.46, 0], edge: 0.04, glow: '#ffc060', vary: 0 });
  s.cone(0.24, 0.17, WOOD.iron, { at: [0.3, 1.75, 0], sides: 4, turn: [0, Math.PI / 4, 0] });
  s.box(0.3, 0.05, 0.3, WOOD.iron, { at: [0.3, 1.42, 0], edge: 0.01 });
  s.lamps.push({ at: [0.3, 1.6, 0], size: 1.5, part: 0 });
});
const bridge = () => model((s) => {
  const long = BRIDGE.to - BRIDGE.from, middle = (BRIDGE.to + BRIDGE.from) / 2;
  for (const x of [-1.95, 1.95]) {
    s.box(0.24, 0.26, long + 0.8, WOOD.dark, { at: [x, -0.2, 0], edge: 0.05 });
    for (let i = 0; i < 4; i++) {
      const z = -long / 2 + 0.3 + (i * (long - 0.6)) / 3;
      s.box(0.2, 1.05, 0.2, WOOD.plain, { at: [x, 0, z], edge: 0.05 });
      s.ball(0.13, WOOD.light, { at: [x, 1.1, z] });
    }
    for (const y of [0.42, 0.82]) s.box(0.09, 0.1, long, WOOD.light, { at: [x, y, 0], edge: 0.025 });
  }
  for (let i = 0; i < 16; i++) s.box(4.1, 0.1, 0.38, i % 2 ? WOOD.plain : WOOD.light, { at: [0, -0.08, -long / 2 + 0.2 + i * ((long - 0.4) / 15)], edge: 0.025 });
  return middle;
});
/** A neighbour: a wooden doll with a lantern. */
const NEIGHBOURS = [
  { coat: '#5f9a6c', skin: '#f2c49c', hair: '#6a4630', hat: '#f0cf7c', dog: '#c98a50' },
  { coat: '#4f7fb5', skin: '#8d5a3c', hair: '#2f2422', hat: '#e0604a', dog: '#f4ead8' },
  { coat: '#e08a4a', skin: '#f6d3b4', hair: '#e5b85c', hat: null, dog: '#6a5148' },
  { coat: '#8f6bb0', skin: '#c98d62', hair: '#3a2a28', hat: '#4f9a8c', dog: '#e9b566' },
  { coat: '#d9605a', skin: '#f2c49c', hair: '#e9e4dc', hat: '#f7efdf', dog: '#8a6040' },
];
function person(s, { coat, skin, hair, hat }, at = [0, 0, 0], size = 1, turn = 0) {
  s.group({ at, size, turn: [0, turn, 0] }, () => {
    s.add(new THREE.CylinderGeometry(0.19, 0.36, 0.95, 14).translate(0, 0.475, 0), coat, { smooth: true });
    s.ball(0.19, coat, { at: [0, 0.95, 0], smooth: true });
    s.ball(0.27, skin, { at: [0, 1.28, 0], smooth: true });
    s.ball(0.285, hair, { at: [0, 1.345, -0.045], size: [1, 0.86, 0.95], smooth: true });
    for (const x of [-0.095, 0.095]) s.ball(0.035, '#2a2022', { at: [x, 1.27, 0.25], smooth: true, detail: 1 });
    for (const x of [-0.16, 0.16]) s.ball(0.05, '#ee9a84', { at: [x, 1.2, 0.205], size: [1, 0.7, 0.5], smooth: true, detail: 1 });
    if (hat) {
      s.tube(0.4, 0.42, 0.05, hat, { at: [0, 1.43, -0.02], sides: 16 });
      s.add(new THREE.SphereGeometry(0.25, 14, 7, 0, TAU, 0, Math.PI / 2), hat, { at: [0, 1.46, -0.02], size: [1, 0.85, 1], smooth: true });
    }
    for (const side of [-1, 1]) s.limb([side * 0.2, 0.93, 0.02], [side * 0.36, 0.6, 0.2], 0.075, 0.065, coat, { sides: 8, smooth: true });
    s.ball(0.075, skin, { at: [0.37, 0.56, 0.22], smooth: true, detail: 1 });
  });
}
const neighbour = (looks) => model((s) => {
  person(s, looks);
  s.limb([0.37, 0.56, 0.22], [0.37, 0.42, 0.24], 0.015, 0.015, WOOD.iron);
  s.box(0.17, 0.22, 0.17, '#ffe6ad', { at: [0.37, 0.2, 0.24], edge: 0.03, glow: '#ffc060' });
  s.cone(0.15, 0.1, WOOD.iron, { at: [0.37, 0.41, 0.24], sides: 4, turn: [0, Math.PI / 4, 0] });
  s.lamps.push({ at: [0.37, 0.3, 0.3], size: 1.5, part: 0 });
  // And a dog, who hears everything first.
  s.group({ at: [-0.75, 0, 0.15], turn: [0, 0.35, 0] }, () => {
    const fur = looks.dog;
    s.ball(0.2, fur, { at: [0, 0.27, -0.06], size: [0.85, 1.15, 0.95], smooth: true });
    s.ball(0.19, fur, { at: [0, 0.62, 0.06], smooth: true });
    s.ball(0.1, dim(fur, 1.12), { at: [0, 0.57, 0.21], size: [0.9, 0.75, 1.1], smooth: true, detail: 2 });
    s.ball(0.035, '#2a2022', { at: [0, 0.6, 0.315], smooth: true, detail: 1 });
    for (const x of [-0.075, 0.075]) s.ball(0.028, '#2a2022', { at: [x, 0.67, 0.222], smooth: true, detail: 1 });
    for (const x of [-1, 1]) {
      s.ball(0.085, dim(fur, 0.72), { at: [x * 0.17, 0.62, 0.02], size: [0.5, 1.35, 0.85], turn: [0, 0, x * 0.25], smooth: true, detail: 2 });
      s.limb([x * 0.09, 0.3, 0.08], [x * 0.09, 0.02, 0.14], 0.05, 0.05, fur, { sides: 7, smooth: true });
    }
    s.limb([0, 0.15, -0.22], [0.05, 0.42, -0.36], 0.04, 0.025, fur, { sides: 6, smooth: true });
  });
});
/** Where the neighbours stand: a fence with a bench, which waits for them. */
const post = () => model((s) => {
  for (let i = 0; i < 5; i++) {
    s.box(0.13, 0.85, 0.09, WOOD.white, { at: [-1.5 + i * 0.5, 0, -0.5], edge: 0.03 });
    s.cone(0.09, 0.12, WOOD.white, { at: [-1.5 + i * 0.5, 0.84, -0.5], sides: 4, turn: [0, Math.PI / 4, 0] });
  }
  for (const y of [0.28, 0.6]) s.box(2.3, 0.08, 0.06, WOOD.white, { at: [-0.5, y, -0.44], edge: 0.02 });
  s.box(1.15, 0.09, 0.42, WOOD.light, { at: [1.35, 0.4, -0.35], edge: 0.03 });
  for (const x of [0.9, 1.8]) s.box(0.1, 0.42, 0.34, WOOD.dark, { at: [x, 0, -0.35], edge: 0.02 });
});
/** It looks tidy. That is the trick of it. */
const truck = () => model((s) => {
  s.box(1.75, 0.3, 4.1, '#4a525e', { at: [0, 0.36, -0.1], edge: 0.06 });
  s.box(1.9, 1.15, 1.15, '#7d94a8', { at: [0, 0.58, 1.4], edge: 0.16 });
  s.box(1.72, 0.66, 0.85, '#7d94a8', { at: [0, 1.62, 1.28], edge: 0.16 });
  s.box(1.5, 0.46, 0.06, '#cfe4ee', { at: [0, 1.7, 1.7], edge: 0.02, glow: '#3a4652' });
  s.box(1.3, 0.34, 0.06, '#56616e', { at: [0, 0.72, 1.98], edge: 0.04 });
  for (const x of [-0.68, 0.68]) s.lamp([x, 0.92, 1.98], { size: 0.14, halo: 1.6, color: '#fff0c8' });
  for (const x of [-0.94, 0.94]) for (const z of [1.35, -0.85, -1.55]) {
    s.add(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateZ(Math.PI / 2), '#2f343c', { at: [x, 0.36, z] });
    s.add(new THREE.CylinderGeometry(0.17, 0.17, 0.28, 10).rotateZ(Math.PI / 2), '#b9c2cc', { at: [x, 0.36, z] });
  }
  // The box: boards with gaps.
  s.box(1.8, 0.12, 2.9, '#6a5a50', { at: [0, 0.66, -0.75], edge: 0.02 });
  s.box(1.86, 0.1, 2.96, '#9a8878', { at: [0, 2.32, -0.75], edge: 0.03 });
  for (const x of [-0.88, 0.88]) {
    for (const y of [0.78, 1.18, 1.92]) s.box(0.08, 0.28, 2.86, '#a8957f', { at: [x, y, -0.75], edge: 0.02 });
    for (const z of [-2.12, -1.2, -0.3, 0.6]) s.box(0.12, 1.65, 0.12, '#7d6c5e', { at: [x, 0.72, z], edge: 0.02 });
  }
  s.box(1.7, 1.55, 0.08, '#a8957f', { at: [0, 0.75, 0.68], edge: 0.02 });
  s.box(1.5, 0.9, 2.4, '#2b2226', { at: [0, 0.8, -0.75], edge: 0.05 });
});
/** Who is in it: noses in the gaps. */
const riders = () => model((s) => {
  for (const [side, z, skin, nose] of [[1, -0.1, '#f6aca4', '#ee8b88'], [1, -1.5, '#fbf5ea', '#f0b3a6'], [-1, -0.75, '#f6aca4', '#ee8b88'], [-1, -1.7, '#b56f42', '#f1cfae']]) {
    s.ball(0.19, skin, { at: [side * 0.86, 1.68, z], size: [1, 0.85, 1], smooth: true });
    s.ball(0.105, nose, { at: [side * 1.02, 1.64, z], size: [0.7, 0.85, 1], smooth: true, detail: 2 });
  }
});
const truckDoor = () => model((s) => {
  for (const y of [0, 0.4, 1.14]) s.box(1.72, 0.3, 0.08, '#a8957f', { at: [0, y, 0], edge: 0.02 });
  for (const x of [-0.8, 0, 0.8]) s.box(0.12, 1.46, 0.1, '#7d6c5e', { at: [x, 0, -0.02], edge: 0.02 });
});
const fence = () => model((s) => {
  const n = 6, wide = 3.5;
  for (let i = 0; i < n; i++) s.box(0.24, 1.25, 0.13, i % 2 ? '#8d97a5' : '#7b8594', { at: [-wide / 2 + (i * wide) / (n - 1), 0, 0], edge: 0.04 });
  for (const y of [0.34, 0.86]) s.box(wide + 0.3, 0.13, 0.09, '#626c7b', { at: [0, y, 0.1], edge: 0.03 });
});
const heart = () => model((s) => s.group({ turn: [Math.PI / 2, 0, 0] }, () => {
  s.flat(signShapes(ICONS.heart, 0.95), 0.2, '#f0574a', { at: [0, -0.1, 0], glow: '#7a201a' });
  s.flat(signShapes(ICONS.heart, 0.66), 0.25, '#f98a72', { at: [0, -0.125, 0], glow: '#8a3020' });
}));
export const cloud = () => model((s) => {
  for (const [x, y, z, r] of [[0, 0, 0, 1.6], [1.7, -0.2, 0.2, 1.15], [-1.7, -0.25, -0.1, 1.1], [0.6, 0.55, -0.2, 1.1], [-0.8, 0.4, 0.3, 0.95], [2.7, -0.4, 0, 0.7], [-2.6, -0.45, 0.1, 0.65]]) {
    s.ball(r, '#ffffff', { at: [x, y, z], size: [1.15, 0.66, 1], detail: 2, vary: 0.012, under: '#dfe6f2' });
  }
});
const butterfly = () => model((s) => {
  s.limb([0, 0, 0.1], [0, 0, -0.1], 0.016, 0.012, '#3a2c2a', { sides: 4 });
  const wing = (points) => {
    const v = [];
    for (let i = 1; i < points.length - 1; i++) for (const k of [0, i, i + 1]) v.push(points[k]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...v, ...[...v].reverse()].flat(), 3));
    return g;
  };
  for (const side of [-1, 1]) {
    s.add(wing([[0, 0, 0], [side * 0.08, 0, 0.12], [side * 0.24, 0, 0.13], [side * 0.22, 0, 0]]), '#ffffff', { vary: 0, tinted: true });
    s.add(wing([[0, 0, 0], [side * 0.2, 0, -0.01], [side * 0.17, 0, -0.15], [side * 0.05, 0, -0.1]]), '#e6dccb', { vary: 0, tinted: true });
  }
});
const bird = () => model((s) => {
  const g = new THREE.BufferGeometry(), v = [];
  for (const side of [-1, 1]) {
    const wing = [[0, 0, 0.16], [side * 0.5, 0.16, 0.05], [side * 1, 0.02, -0.16], [side * 0.48, 0.1, -0.14], [0, 0, -0.16]];
    for (const [a, b, c] of [[0, 1, 4], [1, 3, 4], [1, 2, 3]]) v.push(wing[a], wing[b], wing[c], wing[c], wing[b], wing[a]);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  s.add(g, '#fbf7ee', { vary: 0.02 });
});

// ── In the world ────────────────────────────────────────────────────────

export const LAMP_POSTS = Array.from({ length: LENGTH / LANTERNS.every }, (_, i) => {
  const along = LANTERNS.first + i * LANTERNS.every, side = i % 2 ? -1 : 1;
  return { x: lane(along) + side * (LANTERNS.aside + 0.3), along, turn: -heading(along) + (side > 0 ? Math.PI : 0) };
});
const CLOUDS = 30, BUTTERFLIES = 16, BIRDS = 7;
const spot = new THREE.Vector3();
const WINGS = ['#ffd23a', '#ff9a5c', '#fff6dc', '#9fd8ff', '#ff9db0', '#c9a0f0'];
const GONE = { x: 0, h: -60, along: 0 };

/** Hearts or treats on the route: they hover, and whoever takes one sees it fly up. */
class Lying {
  /** @param {Copies} copies @param {{size:number, high:number, turns?:number}} o */
  constructor(copies, { size, high, turns = 1.6 }) {
    Object.assign(this, { copies, size, high, turns, tiles: [], leaving: [] });
    for (let i = 0; i < copies.count; i++) copies.light(i, 1.3);
  }
  take(tile) {
    if (!this.tiles.includes(tile)) return;
    this.tiles = this.tiles.filter((one) => one !== tile);
    this.leaving.push({ tile, t: 0 });
  }
  update(dt, time) {
    const { copies, size, tiles, leaving } = this;
    for (const one of leaving) one.t += dt * 2.6;
    for (let i = 0; i < copies.count; i++) {
      const { tile, t } = i < tiles.length ? { tile: tiles[i], t: 0 } : leaving[i - tiles.length] ?? { tile: null };
      if (tile === null) {
        copies.put(i, { ...GONE, size: 0.001 });
        continue;
      }
      const along = alongOf(tile), h = TOP + this.high + (t ? t * 2.4 : Math.sin(time * 2.2 + tile) * 0.1);
      copies.put(i, { x: lane(along), h, along, turn: time * this.turns + tile + t * 9, size: size * Math.max(0, 1 - t) + 0.001 });
    }
    this.leaving = leaving.filter(({ t }) => t < 1);
  }
}
/** The neighbours stand at the three posts: first one at each, then a second. */
const NEIGHBOUR_PLACES = [[0, -0.55, 0.25], [1, -0.55, 0.25], [2, -0.55, 0.25], [1, 1.15, 0.55], [2, 1.15, 0.55]].map(([site, dx, dz]) => {
  const { x, along, turn } = WATCH_SITES[site], c = Math.cos(turn), s = Math.sin(turn);
  return { x: x + dx * c + dz * s, along: along + dx * s - dz * c, turn };
});

/** And here they stand when they stop the truck: [to the side, ahead of your gate]. */
const IN_THE_WAY = [[0.35, 4.5], [-1.6, 4.2], [2.2, 4.1], [-2.9, 3.2], [3.4, 2.9]];

export class Props {
  constructor(look, ground) {
    this.look = look;
    this.ground = ground;
    this.group = new THREE.Group();
    this.many = material(['MANY', 'RIM']);
    this.solid = material(['RIM']);
    this.air = material(['MANY', 'AIRY'], {}, { transparent: true, opacity: 0.94 });
    this.halos = [];
    this.copies = [];
    const on = (geometry, places, options) => {
      const copies = new Copies(geometry, options?.material ?? this.many, places.length, options);
      places.forEach((place, i) => {
        copies.put(i, { h: 0, ...place });
        copies.show(i, 1);
      });
      if (geometry.userData.lamps?.length) copies.glow = this.#glow(geometry.userData.lamps, places);
      this.copies.push(copies);
      this.group.add(copies.object);
      return copies;
    };
    on(shed(), SHED_SITES);
    this.doors = on(shedDoor(), SHED_SITES.flatMap((site) => [0, 1].map((i) => this.#door(site, i, 0))));
    on(silo(), [0, 2].map((i) => {
      const { x, along, turn } = SHED_SITES[i], side = Math.sign(SHED_SITES[i].aside);
      return { x: x + side * 3.6, along: along + 3.4, turn };
    }));
    this.ivy = on(ivy(look.leaf), SHED_SITES);
    on(lantern(), LAMP_POSTS);
    on(post(), WATCH_SITES);
    this.neighbours = NEIGHBOURS.map((looks, i) => on(neighbour(looks), [NEIGHBOUR_PLACES[i]]));
    on(gate(look.roof, look.flower, look.leaf), [{ x: lane(0), along: 0, turn: -heading(0) }]);
    on(campfire(), [{ x: lane(-4) - 5.6, along: -4.4 + LENGTH, turn: 0.4 }]);
    on(bridge(), [{ x: lane((BRIDGE.from + BRIDGE.to) / 2), along: (BRIDGE.from + BRIDGE.to) / 2, turn: -heading(46) }]);

    const random = seeded(31);
    this.sky = Array.from({ length: CLOUDS }, () => {
      const side = (random() * 2 - 1) * HALF * 1.5;
      return { x: side, h: 13 + random() * 9, along: random() * LENGTH, turn: random() * 0.8 - 0.4, size: 0.9 + random() * 1.5, speed: 0.25 + random() * 0.35 };
    });
    this.clouds = on(cloud(), this.sky, { material: this.air, casts: false, takes: false });
    this.butterflies = on(butterfly(), Array(BUTTERFLIES).fill(GONE), { casts: false });
    this.birds = on(bird(), Array(BIRDS).fill(GONE), { casts: false });
    for (let i = 0; i < BUTTERFLIES; i++) this.butterflies.put(i, { ...GONE, color: WINGS[i % WINGS.length] });
    this.flowers = [];
    this.hearts = new Lying(on(heart(), Array(10).fill(GONE)), { size: 0.82, high: 0.95 });
    this.treats = new Lying(on(model(apple), Array(5).fill(GONE)), { size: 1.3, high: 0.5, turns: 1.1 });

    this.truck = new THREE.Group();
    this.truckBody = mesh(truck(), this.solid);
    this.truckDoor = mesh(truckDoor(), this.solid);
    this.riders = mesh(riders(), this.solid);
    this.fences = Array.from({ length: 4 }, () => mesh(fence(), this.solid));
    for (const one of [this.truckBody, this.truckDoor, this.riders, ...this.fences]) {
      one.visible = false;
      this.group.add(one);
    }
    this.truckLamps = this.#glow(this.truckBody.geometry.userData.lamps, [{ x: 0, along: 0, turn: 0 }]);
    this.truckLamps.points.visible = false;
    this.time = 0;
    this.people = 0;
  }

  #glow(lamps, places) {
    const halos = new Halos(lamps, places);
    this.halos.push(halos);
    this.group.add(halos.points);
    return halos;
  }

  /** @param {number} open 0 to 1 */
  #door({ x, along, turn }, i, open) {
    const side = i ? 1 : -1, c = Math.cos(turn), s = Math.sin(turn), dx = side * 1.13, dz = 1.24;
    return { x: x + dx * c + dz * s, h: 0.04, along: along + dx * s - dz * c, turn: turn + (i ? Math.PI : 0) - side * open * 2.1 * -1 };
  }
  /** @param {number} i which shed @param {number} open 0 to 1 */
  openShed(i, open) {
    for (const k of [0, 1]) this.doors.put(i * 2 + k, this.#door(SHED_SITES[i], k, open));
  }

  /**
   * @param {{progress:number, watch:number, found:number[], fruit:number[], meadows:number[]}} state
   */
  set({ progress, watch, found, fruit, meadows }, now = false) {
    SHED_SITES.forEach((_, i) => this.ivy.show(i, Math.max(0, (progress - 0.35) / 0.65)));
    this.watching = watch;
    if (now) {
      this.people = watch;
      this.#showPeople();
      this.hearts.leaving = this.treats.leaving = [];
    }
    this.lay(found, fruit);
    this.flowers = meadows.flatMap((grown, tile) => (grown > 1 ? [tile] : []));
  }
  #showPeople() {
    this.neighbours.forEach((one, i) => this.#person(one, this.people - i));
  }
  #person(one, there) {
    one.show(0, Math.max(0, Math.min(1, there)));
    one.glow.points.visible = there > 0.5;
  }
  /** So many neighbours stand in front of the truck at your gate. With 0 everybody is back at their post. */
  stand(n) {
    this.neighbours.forEach((one, i) => {
      const [aside, ahead] = IN_THE_WAY[i], there = i < n ? { x: lane(ahead) + aside, h: 0, along: ahead, turn: -aside * 0.16 } : NEIGHBOUR_PLACES[i];
      one.put(0, { h: 0, ...there });
      one.glow.put(0, there);
      if (i < n) this.#person(one, 1);
    });
    if (!n) this.#showPeople();
  }

  /** Hearts and treats on the route. Those that somebody took fly up first. @param {number[]} found @param {number[]} fruit */
  lay(found, fruit) {
    this.hearts.tiles = [...found];
    this.treats.tiles = [...fruit];
  }
  /** Somebody takes what lies there. */
  take(tile) {
    this.hearts.take(tile);
    this.treats.take(tile);
  }

  /** The truck stands or drives there. @param {number | null} along */
  driveTo(along) {
    const there = along !== null;
    this.truckBody.visible = this.truckDoor.visible = this.truckLamps.points.visible = there;
    if (!there) {
      this.riders.visible = false;
      return;
    }
    const x = lane(along), turn = Math.PI - heading(along);
    this.at = { x, along, turn };
    this.truckBody.position.set(x, TOP + Math.abs(Math.sin(this.time * 9)) * 0.02, -along);
    this.truckBody.rotation.set(0, turn, 0);
    this.riders.position.copy(this.truckBody.position);
    this.riders.rotation.copy(this.truckBody.rotation);
    this.#truckDoor(this.open ?? 0);
  }
  #truckDoor(open) {
    this.open = open;
    this.riders.visible = open < 0.5;
    const { x, along, turn } = this.at, c = Math.cos(turn), s = Math.sin(turn), dz = -2.24;
    this.truckDoor.position.set(x + dz * s, TOP + 0.76, -along + dz * c);
    this.truckDoor.rotation.set(-open * 2.05, turn, 0, 'YXZ');
  }
  openTruck(open) {
    this.#truckDoor(open);
  }

  /** The fence of the pen, which comes out of the ground. @param {number} up 0 to 1 @param {number} [open] the front of it */
  pen(up, tile = 20, open = 0) {
    const along = alongOf(tile), x = lane(along), own = -heading(along);
    this.fences.forEach((side, i) => {
      side.visible = up > 0.01;
      const turn = own + (i * Math.PI) / 2, far = 1.85;
      side.position.set(x + Math.sin(turn) * far, (up - 1) * 1.5 + 0.1, -along + Math.cos(turn) * far);
      side.rotation.set(i === 2 ? open * 1.5 : 0, turn, 0, 'YXZ');
    });
  }

  /**
   * @param {number} ball 1 = you see the whole planet: then no clouds hang in front of the route
   * @param {THREE.Vector3} eye of the camera: a cloud makes way for it
   */
  update(dt, runner, ball, eye) {
    this.time += dt;
    const { time } = this;
    this.sky.forEach((one, i) => {
      one.x += one.speed * dt;
      if (one.x > HALF * 1.55) one.x = -HALF * 1.55;
      const edge = Math.min(1, (HALF * 1.55 - Math.abs(one.x)) / 6), room = one.size * 4.5;
      const way = ramp(toWorld(one.x, one.h, one.along, spot).distanceTo(eye), room, room + 8);
      this.clouds.put(i, one);
      this.clouds.show(i, edge * way * (1 - ball * ramp(Math.abs(one.x), 19, 11)));
    });
    if (this.people !== this.watching) {
      this.people += Math.sign(this.watching - this.people) * Math.min(Math.abs(this.watching - this.people), dt * 2.4);
      this.#showPeople();
    }
    this.hearts.update(dt, time);
    this.treats.update(dt, time);
    this.#fly(runner);
  }

  #fly(runner) {
    const { time, flowers } = this;
    for (let i = 0; i < BUTTERFLIES; i++) {
      if (!flowers.length) break;
      const tile = flowers[i % flowers.length], along = alongOf(tile) + Math.sin(time * 0.5 + i * 2.1) * 1.9 + Math.sin(time * 1.3 + i) * 0.4;
      const side = i % 2 ? 1 : -1, x = lane(along) + side * (2.3 + Math.sin(time * 0.62 + i * 1.7) * 1.1);
      const h = this.ground.height(x, along) + 0.9 + Math.sin(time * 1.9 + i * 3) * 0.3;
      const flap = Math.abs(Math.sin(time * 13 + i * 2));
      this.butterflies.put(i, { x, h, along, turn: time * 0.7 + i * 2 + Math.sin(time + i) * 0.8, size: [0.3 + flap * 0.95, 1.25, 1.25] });
    }
    for (let i = 0; i < BIRDS; i++) {
      const t = time * 0.035 + 0.3, along = runner.along + 46 + Math.sin(t * 1.3) * 12 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * -1.1;
      const x = ((time * 1.7 + 30) % 90) - 45 + Math.ceil(i / 2) * 1.5 * -1;
      const flap = Math.sin(time * 6 + i * 0.9);
      this.birds.put(i, { x, h: 11 + i * 0.22 + Math.sin(time * 0.8 + i) * 0.3, along, turn: Math.PI / 2, size: [0.8 * (0.55 + 0.45 * Math.abs(flap)), 0.8 * flap * 2.2, 0.8] });
    }
  }

  dispose() {
    for (const one of this.copies) one.dispose();
    for (const one of this.halos) one.dispose();
    for (const one of [this.truckBody, this.truckDoor, this.riders, ...this.fences]) one.geometry.dispose();
    for (const { main, depth } of [this.many, this.solid, this.air]) {
      main.dispose();
      depth.dispose();
    }
  }
}
