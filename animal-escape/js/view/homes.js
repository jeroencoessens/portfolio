/**
 * The homes in the sanctuary: one for every family, made for who lives there. `part` is the step at which a piece comes:
 * 1 when they move in, and 2, 3 and 4 as they get more flowers. The front is +z, where the yard is.
 */
import * as THREE from 'three';
import { FRIENDS } from '../config/economy.js';
import { LOOKS } from '../config/planets.js';
import { WOOD } from '../config/look.js';
import { ICONS } from '../config/icons.js';
import { HOMES } from '../sim/game.js';
import { hash } from '../sim/random.js';
import { ahead, inShade, inView } from './bend.js';
import { Halos } from './halos.js';
import { material, mesh } from './materials.js';
import { bloom, dim, flags, leafy, lights, windowAt } from './places.js';
import { model } from './shapes.js';
import { signShapes } from './signs.js';
import { YARDS } from './sites.js';

/** The middle of a house: behind the middle of the yard. */
const BACK = -1.9;
const EARTH = '#8a6244', DARK = '#3a2a2c';

const straw = (s, wide, z) => {
  for (let i = 0; i < 8; i++) {
    s.ball(0.42 + hash(i, 1) * 0.16, i % 2 ? '#f0cf74' : '#e2b95a', { at: [(i / 7 - 0.5) * wide, 0.16, z + (hash(i, 2) - 0.3) * 1], size: [1.25, 0.36, 1.1], detail: 1, vary: 0.08 });
  }
};
const rock = (s, color, [x, y, z], r, size = [1, 0.8, 1]) => {
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.84 + 0.3 * hash(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round((p.getZ(i) + x) * 50));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  s.add(g, color, { at: [x, y, z], size, vary: 0.06, under: dim(color, 0.7) });
};

/** Open in front, and out of the wind. @param {{top?:'gable' | 'arc' | 'lean', wide?:number, walls?:string, over?:string}} o */
function stable(s, { wall, roof }, { top = 'gable', wide = 3.5, walls = wall, over = roof } = {}) {
  const deep = 2.1, high = 1.75, back = BACK - deep / 2, front = BACK + deep / 2;
  s.box(wide + 0.3, 0.14, deep + 0.3, WOOD.plain, { at: [0, 0, BACK], edge: 0.04 });
  straw(s, wide - 1, BACK);
  s.box(wide, high, 0.16, walls, { at: [0, 0.1, back], edge: 0.04 });
  windowAt(s, [0, 0.95, back + 0.1], 0, [0.7, 0.5]);
  for (const side of [-1, 1]) {
    s.box(0.16, high * 0.56, deep, walls, { at: [(side * wide) / 2, 0.1, BACK], edge: 0.04 });
    s.box(0.2, high + 0.05, 0.2, WOOD.dark, { at: [(side * wide) / 2, 0.06, front], edge: 0.05 });
    s.box(0.24, 0.1, deep + 0.1, WOOD.dark, { at: [(side * wide) / 2, 0.1 + high * 0.56, BACK], edge: 0.03 });
  }
  s.box(wide + 0.3, 0.2, 0.22, WOOD.dark, { at: [0, high, front], edge: 0.05 });
  if (top === 'gable') {
    s.gable(wide, 1.1, 0.16, walls, { at: [0, high + 0.05, back] });
    s.roof(wide + 0.9, 1.4, deep + 0.8, over, { at: [0, high - 0.05, BACK], thick: 0.13 });
    for (const side of [-1, 1]) s.box(0.09, 0.07, deep + 0.82, dim(over, 0.84), { at: [side * (wide * 0.3), high + 0.58, BACK], turn: [0, 0, -side * 0.57], edge: 0.02 });
  } else if (top === 'arc') {
    const r = wide / 2 + 0.16;
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * (i + 0.5)) / 9;
      s.box(r * 0.37, 0.13, deep + 0.7 + (i % 2) * 0.06, i % 2 ? over : dim(over, 0.93), { at: [Math.cos(a) * r, high - 0.12 + Math.sin(a) * r * 0.62, BACK], turn: [0, 0, a - Math.PI / 2 + (Math.PI / 2 - a) * 0.22], edge: 0.03 });
    }
    s.ball(1, walls, { at: [0, high, back], size: [wide / 2, r * 0.58, 0.09], smooth: true });
  } else {
    s.group({ at: [0, high + 0.42, BACK], turn: [0.26, 0, 0] }, () => {
      s.box(wide + 0.8, 0.14, deep + 1, over, { edge: 0.05 });
      for (let i = 0; i < 6; i++) s.box(0.07, 0.06, deep + 1.02, dim(over, 0.84), { at: [(i / 5 - 0.5) * (wide + 0.4), 0.13, 0], edge: 0.02 });
    });
  }
}

/** A hill with round doors in it. @param {{earth:string, door?:string, doors?:number[][], snow?:string | null}} o doors: [angle, how high, radius] */
function burrow(s, { earth, door = WOOD.plain, doors = [[0, 0, 0.62], [-0.72, 0.05, 0.42], [0.72, 0.5, 0.34]], snow = null }) {
  s.ball(1, earth, { at: [0, -0.1, BACK], size: [2.35, 1.85, 1.75], detail: 3, vary: 0.05, under: dim(earth, 0.78) });
  if (snow) s.ball(1, snow, { at: [0.05, 0.12, BACK - 0.06], size: [2.2, 1.8, 1.55], detail: 3, vary: 0.02, paint: null });
  for (const [angle, up, r] of doors) {
    const out = (1.75 - up * 0.42) * (1 + Math.abs(Math.sin(angle)) * 0.24);
    s.group({ at: [Math.sin(angle) * out, up, BACK + Math.cos(angle) * out * 0.94], turn: [-0.16 - up * 0.3, angle, 0] }, () => {
      s.add(new THREE.CylinderGeometry(r * 1.24, r * 1.3, 0.22, 16).rotateX(Math.PI / 2), door, { at: [0, r * 0.95, 0], vary: 0.06 });
      s.add(new THREE.CylinderGeometry(r, r, 0.06, 16).rotateX(Math.PI / 2), DARK, { at: [0, r * 0.95, 0.1], vary: 0, glow: '#6a4416' });
      s.lamps.push({ at: s.out([0, r, 0.3]), size: r * 1.3, part: s.current });
    });
  }
}

/** A house on legs, with a ramp. */
function coop(s, { wall, roof }, { wide = 2.3, walls = wall, over = roof, high = 0.75 } = {}) {
  for (const x of [-1, 1]) for (const z of [-0.75, 0.75]) s.box(0.16, high + 0.1, 0.16, WOOD.dark, { at: [(x * (wide - 0.3)) / 2, 0, BACK + z], edge: 0.03 });
  s.box(wide + 0.2, 0.14, 1.95, WOOD.plain, { at: [0, high, BACK], edge: 0.03 });
  s.box(wide, 1.25, 1.75, walls, { at: [0, high + 0.1, BACK], edge: 0.05 });
  for (let i = 0; i < 5; i++) s.box(0.05, 1.2, 1.78, dim(walls, 0.88), { at: [(i / 4 - 0.5) * (wide - 0.25), high + 0.12, BACK], edge: 0.01 });
  s.gable(wide, 0.85, 1.75, walls, { at: [0, high + 1.33, BACK] });
  s.roof(wide + 0.8, 1.15, 2.5, over, { at: [0, high + 1.18, BACK], thick: 0.12 });
  const front = BACK + 0.9, x = -wide * 0.2;
  s.box(0.74, 0.92, 0.06, WOOD.dark, { at: [x, high + 0.14, front], edge: 0.03 });
  s.box(0.56, 0.8, 0.06, DARK, { at: [x, high + 0.16, front + 0.03], edge: 0.02, glow: '#6a4416' });
  s.lamps.push({ at: [x, high + 0.6, front + 0.2], size: 0.7, part: s.current });
  windowAt(s, [wide * 0.24, high + 0.52, front], 0, [0.5, 0.44]);
  s.group({ at: [x, high + 0.12, front], turn: [0.56, 0, 0] }, () => {
    s.box(0.62, 0.07, 1.5, WOOD.light, { at: [0, -0.04, 0.72], edge: 0.02 });
    for (let i = 0; i < 5; i++) s.box(0.62, 0.05, 0.07, WOOD.dark, { at: [0, 0.03, 0.18 + i * 0.28], edge: 0.01 });
  });
}

/** By the water: a low house, and a jetty. */
function boathouse(s, look, { side, over, walls }) {
  s.group({ at: [side * -1.5, 0, 0.1], turn: [0, side * 0.42, 0], size: 0.92 }, () => {
    stable(s, look, { top: 'arc', wide: 2.5, over, walls });
  });
  s.group({ at: [side * 0.3, -0.2, -0.95], turn: [0, side * 0.2, 0] }, () => {
    for (let i = 0; i < 6; i++) s.box(0.9, 0.09, 0.27, i % 2 ? WOOD.light : WOOD.plain, { at: [0, 0.06, i * 0.3], edge: 0.02 });
    for (const x of [-0.4, 0.4]) for (const z of [0.1, 1.45]) s.box(0.12, 1.05, 0.12, WOOD.dark, { at: [x, -0.65, z], edge: 0.03 });
  });
}

const HEAPS = [[-1.3, 0.5, 0, 1.05], [0.1, 0.75, -0.35, 1.25], [1.35, 0.45, 0.05, 0.95], [-0.6, 0.35, 0.75, 0.72], [0.75, 0.3, 0.85, 0.62]];
/** Rocks to climb on. */
function rocks(s, { rock: stone, land }, { cave = false, flat = false } = {}) {
  for (const [x, y, z, r] of HEAPS) rock(s, stone, [x * 1.1, y, BACK + z], r, [1.1, flat ? 0.72 : 1, 1]);
  if (flat) s.box(3.1, 0.3, 1.9, dim(stone, 1.1), { at: [-0.1, 1.02, BACK + 0.15], edge: 0.14, turn: [0.03, 0.1, 0.02] });
  if (cave) {
    rock(s, stone, [0, 1.45, BACK + 0.1], 1.3, [1.35, 0.62, 1]);
    s.add(new THREE.CylinderGeometry(0.86, 0.86, 0.5, 14).rotateX(Math.PI / 2), DARK, { at: [0.05, 0.62, BACK + 1.06], size: [1, 1.08, 1], vary: 0, glow: '#4a2c10' });
    s.lamps.push({ at: [0.05, 0.8, BACK + 1.6], size: 1.2, part: s.current });
  }
  s.ball(0.5, land[1], { at: [-1.3, 1.45, BACK - 0.1], size: [1.5, 0.28, 1.2] });
  s.ball(0.4, land[2], { at: [1.5, 1.3, BACK], size: [1.4, 0.3, 1.2] });
}

/** Shade: a roof of leaves, or a cloth, on poles. */
function canopy(s, { trunk, leaf }, { cloth = null, high = 2.5 } = {}) {
  const wide = 1.75, deep = 1.05;
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.limb([x * wide, 0, BACK + z * deep], [x * wide * 0.94, high, BACK + z * deep], 0.13, 0.1, trunk, { sides: 7 });
  if (cloth) {
    for (let i = 0; i < 6; i++) s.box(0.72, 0.07, 2.7, i % 2 ? cloth : '#fff6e4', { at: [(i - 2.5) * 0.7, high - Math.sin(((i + 0.5) / 6) * Math.PI) * 0.3 + 0.16, BACK], turn: [0.06, 0, Math.cos(((i + 0.5) / 6) * Math.PI) * 0.2], edge: 0.02, sway: 0.1 });
    return;
  }
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9 - row * 2; i++) {
      for (const side of [-1, 1]) {
        s.cone(0.34, 1.35, leaf[(i + row) % 3], { at: [(i - (8 - row * 2) / 2) * 0.48, high + 0.15 + row * 0.36, BACK + side * (0.35 - row * 0.1)], turn: [side * (2.05 - row * 0.12), 0, 0], size: [1, 1, 0.34], sides: 4, sway: 0.15 });
      }
    }
  }
}
/** An apple tree, or whatever grows there. */
const tree = (s, { trunk, leaf }, [x, z], { fruit = null, size = 1 } = {}) => {
  s.group({ at: [x, 0, z], size }, () => {
    s.limb([0, 0, 0], [0.08, 1.5, 0], 0.2, 0.13, trunk, { sides: 6, fade: 0.25 });
    for (const [lx, y, lz, r] of [[0.08, 2.35, 0, 0.9], [0.66, 1.95, 0.15, 0.6], [-0.55, 1.95, 0.18, 0.6]]) leafy(s, r, leaf[1], [lx, y, lz]);
    if (fruit) for (let i = 0; i < 9; i++) s.ball(0.11, fruit, { at: [0.08 + Math.cos(i * 0.9) * 0.82, 1.75 + hash(i, 2) * 0.95, 0.2 + Math.abs(Math.sin(i * 0.9)) * 0.72], detail: 1, sway: 0.4 });
  });
};
const puddle = (s, [x, z], r) => {
  s.ball(1, EARTH, { at: [x, 0.02, z], size: [r, 0.07, r * 0.8], detail: 2, vary: 0.02 });
  s.ball(1, '#6f4c34', { at: [x + 0.08, 0.06, z + 0.04], size: [r * 0.72, 0.06, r * 0.55], detail: 2, vary: 0.02 });
};
const bale = (s, [x, y, z], turn = 0) => s.group({ at: [x, y, z], turn: [0, turn, 0] }, () => {
  s.add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 12).rotateZ(Math.PI / 2), '#eec765', { at: [0, 0.49, 0], vary: 0.08, under: '#c99a48' });
  for (const side of [-0.24, 0.24]) s.add(new THREE.CylinderGeometry(0.512, 0.512, 0.05, 12).rotateZ(Math.PI / 2), '#c08f42', { at: [side, 0.49, 0] });
});

/** In the order of the families, three for every planet. */
const DRAW = [
  (s, look) => { // pigs
    stable(s, look);
    puddle(s, [-2.1, 1], 0.95);
  },
  (s, look) => { // pigs with spots
    stable(s, look, { top: 'arc', walls: '#e9c08a', over: '#8fae5a' });
    tree(s, look, [2.5, -1.3], { fruit: '#e2472f', size: 0.9 });
  },
  (s, { land }) => burrow(s, { earth: land[1] }), // rabbits
  (s, look) => { // hens
    coop(s, look);
    for (const [x, h] of [[1.75, 0.62], [2.2, 0.95]]) s.box(0.14, h, 0.14, WOOD.dark, { at: [x, 0, -0.5], edge: 0.03 });
    s.limb([1.5, 0.6, -0.5], [2.5, 0.98, -0.5], 0.05, 0.05, WOOD.light);
  },
  (s, look) => { // a rooster and chicks
    coop(s, look, { wide: 1.9, high: 0.4, walls: '#f0d7a0', over: '#d98a4a' });
    s.add(new THREE.CylinderGeometry(0.62, 0.5, 0.3, 12), '#d9a94e', { at: [1.75, 0.15, -0.7], vary: 0.1 });
    s.ball(0.5, '#f0cf74', { at: [1.75, 0.27, -0.7], size: [1, 0.25, 1] });
  },
  (s, look) => boathouse(s, look, { side: 1, over: look.roof, walls: look.wall }), // ducks
  (s, look) => { // cows
    stable(s, look, { wide: 3.9 });
    bale(s, [-2.6, 0, -1.1], 0.5);
    bale(s, [2.65, 0, -1.3], -0.3);
  },
  (s, look) => { // brown cows
    stable(s, look, { top: 'lean', wide: 3.6, walls: '#d9b48c', over: '#8aa646' });
    tree(s, { ...look, leaf: [look.leaf[0], look.leaf[0], look.leaf[1]] }, [-2.5, -1.7], { size: 1.15 });
  },
  (s, look) => { // goats
    rocks(s, look);
    for (const [from, to] of [[[-2.9, 0.1, -0.4], [-1.5, 1.3, -1.6]], [[-0.9, 1.5, -2.1], [1, 1.55, -2]]]) s.limb(from, to, 0.13, 0.13, WOOD.light, { sides: 4 });
  },
  (s, look) => { // sheep
    stable(s, look, { top: 'arc', over: '#fbf3e2', walls: '#c98a5a' });
    bale(s, [2.5, 0, -0.9], -0.5);
  },
  (s, look) => { // dark sheep
    stable(s, look, { top: 'lean', walls: look.rock, over: look.leaf[1] });
    tree(s, look, [2.5, -1.8], { size: 1.1 });
  },
  (s, look) => boathouse(s, look, { side: -1, over: '#c8643c', walls: look.wall }), // geese
  (s, { land, trunk }) => { // foxes
    burrow(s, { earth: '#a58263', snow: land[2], door: WOOD.dark });
    s.limb([0.5, 1.5, BACK - 0.3], [0.62, 2.35, BACK - 0.35], 0.34, 0.27, trunk, { sides: 9 });
    s.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 9), WOOD.light, { at: [0.62, 2.37, BACK - 0.35], turn: [0, 0, -0.14] });
  },
  (s, { land }) => burrow(s, { earth: '#dfeaf5', snow: land[2], door: '#9fc3e6', doors: [[-0.15, 0, 0.66], [0.85, 0.05, 0.4]] }), // foxes in the snow
  (s, { land, rock: stone }) => { // mink
    s.group({ at: [0.9, 0, 0], size: 0.86 }, () => burrow(s, { earth: '#9a7a5e', snow: land[2], doors: [[-0.3, 0, 0.56], [0.6, 0.1, 0.4]] }));
    for (let i = 0; i < 3; i++) s.limb([-2.9 + i * 0.4, 0.16, -1.1], [-1.7 + i * 0.5, 0.2, -0.3 - i * 0.2], 0.17, 0.14, WOOD.dark, { sides: 7 });
    rock(s, stone, [-2.8, 0.15, 0.2], 0.42);
  },
  (s, look) => canopy(s, look), // elephants
  (s, look) => { // lions
    rocks(s, look, { flat: true });
    s.group({ at: [0, 0.3, 0] }, () => canopy(s, look, { cloth: look.roof, high: 2.6 }));
  },
  (s, look) => rocks(s, look, { cave: true }), // bears
];

const ball = (s, at, r, colors) => {
  s.add(new THREE.SphereGeometry(r, 12, 9), colors[0], { at: [at[0], r, at[1]], smooth: true });
  s.add(new THREE.CylinderGeometry(r * 1.01, r * 1.01, r * 0.5, 14, 1, true), colors[1], { at: [at[0], r, at[1]], turn: [0.5, 0, 0.4], smooth: true });
};
/** To play with. */
const TOYS = [
  (s, at, { flower }) => ball(s, at, 0.34, ['#e0533f', flower[1]]),
  (s, [x, z]) => { // a stump to jump on
    s.tube(0.42, 0.5, 0.46, WOOD.dark, { at: [x, 0, z], sides: 9 });
    s.tube(0.4, 0.4, 0.03, WOOD.light, { at: [x, 0.45, z], sides: 9 });
  },
  (s, [x, z], { roof }) => { // a seesaw
    s.cone(0.24, 0.36, WOOD.dark, { at: [x, 0, z], sides: 4 });
    s.box(1.5, 0.08, 0.34, roof, { at: [x, 0.32, z], turn: [0, 0.3, 0.2], edge: 0.03 });
  },
];
/** What comes with the flowers, next to every house. */
function more(s, look, home) {
  const side = home % 2 ? 1 : -1, pool = [5, 11, 14, 15, 17].includes(home);
  s.part(2, [side * 2.75, 0, 0]);
  s.box(0.13, 1.5, 0.13, WOOD.dark, { at: [side * 2.85, 0, -0.35], edge: 0.03 });
  s.lamp([side * 2.85, 1.62, -0.35], { size: 0.15, halo: 1.5 });
  TOYS[home % 3](s, pool ? [side * 2.5, 2.3] : [side * 2.15, 0.5], look);
  s.part(3, [-side * 2.7, 0, -0.4]);
  s.box(1.05, 0.3, 0.42, WOOD.plain, { at: [-side * 2.55, 0, -0.35], turn: [0, side * 0.6, 0], edge: 0.05 });
  for (let i = 0; i < 4; i++) bloom(s, [-side * 2.55 + (i - 1.5) * 0.21, 0.52 + (i % 2) * 0.1, -0.35 + side * (i - 1.5) * -0.14], look.flower[i % 4], 0.13);
  // All flowers: the yard is dressed up.
  const top = 2.75;
  s.part(4, [0, 1.5, -0.6]);
  for (const x of [-3, 3]) {
    s.limb([x, 0, -0.75], [x, top + 0.1, -0.75], 0.055, 0.045, WOOD.light);
    s.ball(0.1, '#f0b63c', { at: [x, top + 0.16, -0.75] });
  }
  flags(s, [-3, top, -0.75], [3, top, -0.75], 13, [look.flower[1], look.flower[2], look.roof, look.flower[3]], 0.55);
  lights(s, [-3, top - 0.12, -0.72], [3, top - 0.12, -0.72], 9, 0.72);
  s.group({ at: [0, top + 0.02, -0.72], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.heart, 0.66), 0.1, '#e0533f', { at: [0, -0.04, 0] }));
}

/** How far a house is, by the flowers of who lives there. */
const stepsOf = (family) => (family ? 1 + Math.floor((family.flowers / (FRIENDS.family * 3)) * 3 + 0.001) : 0);

export class Homes {
  constructor(group) {
    this.all = Array.from({ length: HOMES }, (_, home) => {
      const look = LOOKS[Math.floor((home * LOOKS.length) / HOMES)], site = YARDS[home], built = { value: 0 };
      const geometry = model((s) => {
        s.part(1, [0, 0, BACK]);
        DRAW[home](s, look);
        more(s, look, home);
      });
      const object = mesh(geometry, material(['PIECES'], { built }));
      object.position.set(site.x, 0, -site.along);
      object.rotation.set(0, site.turn, 0, 'YXZ');
      const halos = new Halos(geometry.userData.lamps, site, built);
      group.add(object, halos.points);
      return { site, built, object, halos, goal: 0 };
    });
  }

  /** @param {(object | null)[]} families who lives in every home */
  set(families, now = false) {
    this.all.forEach((home, i) => {
      home.goal = stepsOf(families[i]);
      if (now) home.built.value = home.goal;
    });
  }

  update(dt) {
    for (const { site, built, object, halos, goal } of this.all) {
      if (built.value !== goal) built.value += Math.sign(goal - built.value) * Math.min(Math.abs(goal - built.value), dt * 1.4);
      const far = ahead(site.along);
      object.visible = halos.points.visible = built.value > 0 && inView(far);
      object.castShadow = inShade(far);
    }
  }
}
