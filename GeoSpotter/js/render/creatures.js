// Low-poly 3D wildlife: one procedural model per art archetype (the closed list used by
// js/data/catalog.js), tinted per species. Same toon style as the places.
//
// Each archetype is a list of parts: {g: geometry, m: material role, a?: animation, at?: pivot,
// ground?: true}. Still parts are merged into ONE mesh per material (cached per archetype,
// shared by every instance), so a creature costs ~3–6 draw calls. Animated parts (wings,
// tails, heads) stay separate meshes around their pivot. `ground` parts (lily pad, rock,
// water) sit on the ground and don't move with the body.
//
// Ground decals (shadow, ring) ignore the depth buffer so they never clip into the 3D relief.
// They live on three.js layer DECAL_LAYER, which ThreeLayer draws in a first pass, so solid
// models (drawn second) always cover them.
//
// Models face −Z (north) at rotation 0, like the avatar. ~1–2.6 units tall before scaling.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './toon.js';

const PI = Math.PI;

// --- geometry helpers ------------------------------------------------------------------
const S = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const HS = (r, w = 14, h = 7) => new THREE.SphereGeometry(r, w, h, 0, PI * 2, 0, PI / 2); // dome
const C = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
const K = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const I = (r) => new THREE.IcosahedronGeometry(r, 0);
const DISC = (r, seg = 24) => new THREE.CircleGeometry(r, seg).rotateX(-PI / 2);
/** Transform in place: scale, rotate X/Y/Z, then move. */
function T(g, { s = [1, 1, 1], r = [0, 0, 0], p = [0, 0, 0] } = {}) {
  return g.scale(...s).rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(...p);
}
const part = (g, m, extra = {}) => ({ g, m, ...extra });
const pair = (fn) => [fn(1), fn(-1)]; // mirrored left/right parts

// --- colours -----------------------------------------------------------------------------
const FIXED = {
  eye: '#1d1d1f', beak: '#f2a93b', white: '#f7f7f2', pink: '#ff9bb3', yellow: '#ffd23f', stem: '#4e9a3a',
  leaf: '#5fae4f', wood: '#8a5a3c', rock: '#a39e93', sand: '#ecd9a0', cream: '#f3e6c9', skin: '#c9b38f',
  water: '#5cc8ff', nut: '#9b6a3c', gold: '#ffcf33', snow: '#ffffff',
};
const materials = new Map(); // "role|tint" → shared material
function matFor(role, tint) {
  const doubleSided = role.endsWith('2');
  const base = doubleSided ? role.slice(0, -1) : role;
  const key = `${role}|${base === 'main' || base === 'dark' || base === 'light' ? tint : ''}`;
  if (materials.has(key)) return materials.get(key);
  const c = new THREE.Color(tint);
  const color =
    base === 'main' ? c : base === 'dark' ? c.clone().lerp(new THREE.Color('#1d2b24'), 0.45) : base === 'light' ? c.clone().lerp(new THREE.Color('#ffffff'), 0.5) : new THREE.Color(FIXED[base] || tint);
  const extra = { side: doubleSided ? THREE.DoubleSide : THREE.FrontSide };
  if (base === 'water') Object.assign(extra, { transparent: true, opacity: 0.8 });
  if (base === 'gold') extra.emissive = new THREE.Color('#6b4a00');
  if (base === 'snow') extra.emissive = new THREE.Color('#7d8c99'); // stays white in the toon shadows
  const m = toon(color, extra);
  materials.set(key, m);
  return m;
}

// --- reusable bits -----------------------------------------------------------------------
// Snow caps: separate meshes (anim 'snow' keeps them out of the merged body), hidden until winter.
const snowCap = (r, p, flat = 0.4) => part(T(new THREE.SphereGeometry(r, 10, 5, 0, PI * 2, 0, PI / 2), { s: [1, flat, 1], p }), 'snow', { a: 'snow', at: [0, 0, 0] });
const eyes = (x, y, z, r = 0.07) => pair((sd) => part(T(S(r, 8, 6), { p: [sd * x, y, z] }), 'eye'));
const flowerHead = (x, y, z, k = 1) => [
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * PI * 2;
    return part(T(S(0.26 * k, 10, 6), { s: [1, 0.25, 0.55], r: [0, -a, 0], p: [x + Math.cos(a) * 0.32 * k, y, z + Math.sin(a) * 0.32 * k] }), 'main');
  }),
  part(T(S(0.18 * k, 10, 6), { s: [1, 0.6, 1], p: [x, y + 0.03, z] }), 'yellow'),
];

// --- the archetypes ------------------------------------------------------------------------
// motion: hop | bob | idle | float | jump | sway | crawl. h: model height (for the sparkle).
const SPECS = {
  songbird: { motion: 'hop', h: 1.9, parts: () => [
    part(T(S(0.62), { s: [0.95, 0.85, 1.15], p: [0, 0.95, 0] }), 'main'),
    part(T(S(0.5), { s: [0.8, 0.7, 0.9], p: [0, 0.85, -0.22] }), 'light'),
    part(T(S(0.42), { p: [0, 1.55, -0.45] }), 'main'),
    part(T(K(0.11, 0.32, 6), { r: [-PI / 2, 0, 0], p: [0, 1.5, -0.95] }), 'beak'),
    ...eyes(0.22, 1.62, -0.78),
    part(T(B(0.5, 0.08, 0.75), { r: [0.5, 0, 0], p: [0, 1.05, 0.85] }), 'dark'),
    ...pair((sd) => part(T(S(0.5), { s: [0.2, 0.5, 0.85], p: [sd * 0.55, 1.0, 0.05] }), 'dark')),
    ...pair((sd) => part(T(C(0.04, 0.04, 0.5, 5), { p: [sd * 0.18, 0.25, 0] }), 'beak')),
  ] },
  waterbird: { motion: 'bob', h: 1.9, parts: () => [
    part(DISC(1.5), 'water', { ground: true }),
    part(T(S(0.75), { s: [0.9, 0.6, 1.3], p: [0, 0.45, 0] }), 'main'),
    part(T(C(0.14, 0.18, 0.95, 8), { r: [0.35, 0, 0], p: [0, 1.05, -0.62] }), 'main'),
    part(T(S(0.28), { p: [0, 1.56, -0.8] }), 'dark'),
    part(T(K(0.08, 0.45, 6), { r: [-PI / 2, 0, 0], p: [0, 1.5, -1.18] }), 'beak'),
    ...eyes(0.15, 1.63, -0.92, 0.05),
    part(T(K(0.25, 0.5, 6), { r: [PI / 2 + 0.4, 0, 0], p: [0, 0.65, 0.95] }), 'dark'),
  ] },
  raptor: { motion: 'idle', h: 2.9, parts: () => [
    part(T(C(0.45, 0.55, 0.9, 8), { p: [0, 0.45, 0] }), 'wood', { ground: true }),
    part(T(S(0.6), { s: [0.95, 1.2, 0.9], p: [0, 1.55, 0] }), 'main'),
    part(T(S(0.48), { s: [0.8, 1.0, 0.6], p: [0, 1.5, -0.3] }), 'light'),
    ...pair((sd) => part(T(S(0.5), { s: [0.18, 0.75, 0.95], p: [sd * 0.55, 1.6, 0.1] }), 'dark')),
    part(T(B(0.45, 0.08, 0.7), { r: [-0.6, 0, 0], p: [0, 1.0, 0.6] }), 'dark'),
    ...pair((sd) => part(T(S(0.1, 8, 6), { p: [sd * 0.2, 0.95, -0.12] }), 'beak')),
    // head turns slowly (owls!)
    part(S(0.42), 'main', { a: 'head', at: [0, 2.35, -0.15] }),
    part(T(K(0.1, 0.3, 6), { r: [-PI / 2 - 0.4, 0, 0], p: [0, -0.08, -0.42] }), 'beak', { a: 'head', at: [0, 2.35, -0.15] }),
    ...pair((sd) => part(T(S(0.08, 8, 6), { p: [sd * 0.17, 0.08, -0.34] }), 'eye', { a: 'head', at: [0, 2.35, -0.15] })),
  ] },
  rodent: { motion: 'idle', h: 1.1, parts: () => [
    part(T(S(0.55), { s: [0.85, 0.7, 1.2], p: [0, 0.45, 0] }), 'main'),
    part(T(S(0.36), { p: [0, 0.6, -0.65] }), 'main'),
    ...pair((sd) => part(T(S(0.17, 10, 6), { s: [1, 1, 0.4], p: [sd * 0.2, 0.92, -0.6] }), 'light')),
    part(T(S(0.06, 8, 6), { p: [0, 0.58, -1.0] }), 'pink'),
    ...eyes(0.15, 0.7, -0.9, 0.06),
    part(T(C(0.04, 0.06, 1.2, 5), { r: [PI / 2 - 0.3, 0, 0], p: [0, 0.1, 0.55] }), 'skin', { a: 'tail', at: [0, 0.4, 0.55] }),
  ] },
  squirrel: { motion: 'hop', h: 2.2, parts: () => [
    part(T(S(0.5), { s: [0.8, 1.05, 0.8], p: [0, 0.75, 0] }), 'main'),
    part(T(S(0.38), { s: [0.7, 0.9, 0.5], p: [0, 0.7, -0.25] }), 'light'),
    part(T(S(0.38), { p: [0, 1.45, -0.15] }), 'main'),
    ...pair((sd) => part(T(K(0.1, 0.3, 5), { p: [sd * 0.18, 1.85, -0.1] }), 'main')),
    ...eyes(0.16, 1.5, -0.48),
    part(T(S(0.12, 8, 6), { p: [0, 1.05, -0.45] }), 'nut'),
    part(T(S(0.45), { s: [0.6, 1.6, 0.6], r: [-0.3, 0, 0], p: [0, 0.75, 0.25] }), 'main', { a: 'tail', at: [0, 0.5, 0.4] }),
  ] },
  rabbit: { motion: 'hop', h: 2.3, parts: () => [
    part(T(S(0.62), { s: [0.9, 0.85, 1.1], p: [0, 0.6, 0.1] }), 'main'),
    part(T(S(0.4), { p: [0, 1.15, -0.5] }), 'main'),
    ...pair((sd) => part(T(C(0.09, 0.13, 0.95, 6), { r: [0, 0, sd * 0.15], p: [sd * 0.15, 1.75, -0.4] }), 'main')),
    part(T(S(0.18, 8, 6), { p: [0, 0.78, 0.75] }), 'white'),
    part(T(S(0.05, 8, 6), { p: [0, 1.1, -0.88] }), 'pink'),
    ...eyes(0.17, 1.25, -0.8),
    ...pair((sd) => part(T(S(0.18, 8, 6), { s: [0.8, 0.5, 1.6], p: [sd * 0.3, 0.12, 0.1] }), 'main')),
  ] },
  deer: { motion: 'idle', h: 3.2, parts: () => {
    const at = [0, 1.85, -0.75];
    return [
      part(T(S(0.75), { s: [0.75, 0.7, 1.35], p: [0, 1.55, 0.1] }), 'main'),
      ...[[-0.5], [0.7]].flatMap(([z]) => pair((sd) => part(T(C(0.08, 0.06, 1.2, 6), { p: [sd * 0.3, 0.6, z] }), 'dark'))),
      part(T(S(0.14, 8, 6), { p: [0, 1.75, 1.12] }), 'white'),
      part(T(C(0.18, 0.24, 0.9, 8), { r: [0.5, 0, 0], p: [0, 0.35, -0.15] }), 'main', { a: 'graze', at }),
      part(T(S(0.3), { s: [0.8, 0.8, 1.3], p: [0, 0.85, -0.45] }), 'main', { a: 'graze', at }),
      ...pair((sd) => part(T(K(0.1, 0.3, 5), { r: [0, 0, sd * -0.5], p: [sd * 0.22, 1.08, -0.3] }), 'main', { a: 'graze', at })),
      ...pair((sd) => part(T(C(0.03, 0.04, 0.65, 5), { r: [0, 0, sd * -0.35], p: [sd * 0.18, 1.35, -0.38] }), 'wood', { a: 'graze', at })),
      ...pair((sd) => part(T(C(0.025, 0.03, 0.3, 5), { r: [0.5, 0, sd * -0.2], p: [sd * 0.26, 1.45, -0.5] }), 'wood', { a: 'graze', at })),
      ...pair((sd) => part(T(S(0.06, 8, 6), { p: [sd * 0.17, 0.95, -0.7] }), 'eye', { a: 'graze', at })),
      part(T(S(0.07, 8, 6), { p: [0, 0.78, -0.86] }), 'eye', { a: 'graze', at }),
    ];
  } },
  carnivore: { motion: 'idle', h: 1.6, parts: () => [
    part(T(S(0.55), { s: [0.8, 0.75, 1.4], p: [0, 0.75, 0.1] }), 'main'),
    part(T(S(0.35), { s: [0.8, 0.9, 0.5], p: [0, 0.85, -0.55] }), 'light'),
    ...[[-0.45], [0.6]].flatMap(([z]) => pair((sd) => part(T(C(0.07, 0.06, 0.5, 6), { p: [sd * 0.25, 0.25, z] }), 'dark'))),
    part(T(S(0.38), { p: [0, 1.05, -0.75] }), 'main'),
    part(T(K(0.17, 0.45, 8), { r: [-PI / 2, 0, 0], p: [0, 0.95, -1.15] }), 'light'),
    part(T(S(0.06, 8, 6), { p: [0, 0.95, -1.38] }), 'eye'),
    ...pair((sd) => part(T(K(0.13, 0.32, 4), { p: [sd * 0.2, 1.42, -0.65] }), 'dark')),
    ...eyes(0.15, 1.12, -1.02),
    part(T(S(0.3), { s: [0.8, 0.8, 2.2], r: [-0.4, 0, 0], p: [0, 0.25, 0.55] }), 'main', { a: 'tail', at: [0, 0.85, 0.75] }),
    part(T(S(0.18, 10, 6), { p: [0, 0.55, 1.25] }), 'white', { a: 'tail', at: [0, 0.85, 0.75] }),
  ] },
  bat: { motion: 'float', h: 0.8, parts: () => {
    const wing = new THREE.Shape([[0, 0.15], [1.3, 0.35], [1.15, -0.15], [0.85, -0.02], [0.55, -0.3], [0.2, -0.08]].map(([x, y]) => new THREE.Vector2(x, y)));
    return [
      part(T(S(0.35), { s: [0.8, 1, 0.8] }), 'main'),
      part(T(S(0.25), { p: [0, 0.38, -0.1] }), 'main'),
      ...pair((sd) => part(T(K(0.08, 0.22, 4), { p: [sd * 0.12, 0.62, -0.1] }), 'main')),
      ...eyes(0.09, 0.42, -0.31, 0.04),
      part(new THREE.ShapeGeometry(wing), 'dark2', { a: 'flapR', at: [0.2, 0.05, 0] }),
      part(T(new THREE.ShapeGeometry(wing), { s: [-1, 1, 1] }), 'dark2', { a: 'flapL', at: [-0.2, 0.05, 0] }),
    ];
  } },
  butterfly: { motion: 'float', h: 0.6, parts: () => {
    const wings = (sd) => mergeGeometries([T(new THREE.CircleGeometry(0.55, 16), { s: [1, 0.75, 1], p: [sd * 0.55, 0, -0.15] }), T(new THREE.CircleGeometry(0.38, 14), { p: [sd * 0.4, 0, 0.32] })]).rotateX(-PI / 2);
    return [
      part(T(C(0.05, 0.07, 0.75, 6), { r: [PI / 2, 0, 0] }), 'dark'),
      part(T(S(0.09, 8, 6), { p: [0, 0, -0.42] }), 'dark'),
      ...pair((sd) => part(T(C(0.015, 0.015, 0.4, 4), { r: [-0.9, 0, sd * 0.3], p: [sd * 0.07, 0.15, -0.55] }), 'dark')),
      part(wings(1), 'main2', { a: 'flutterR', at: [0, 0, 0] }),
      part(wings(-1), 'main2', { a: 'flutterL', at: [0, 0, 0] }),
    ];
  } },
  bug: { motion: 'crawl', h: 0.9, parts: () => [
    part(T(S(1, 12, 6), { s: [1.25, 0.06, 0.75], p: [0, 0.06, 0] }), 'leaf', { ground: true }),
    part(T(HS(0.55), { s: [1, 0.85, 1.25], p: [0, 0.14, 0.05] }), 'main'),
    part(T(S(0.25), { p: [0, 0.3, -0.7] }), 'dark'),
    ...[[0.22, 0.48, 0.15], [-0.22, 0.48, 0.15], [0, 0.55, 0.42], [0.2, 0.4, -0.3], [-0.2, 0.4, -0.3]].map((p) => part(T(S(0.09, 8, 6), { p }), 'eye')),
    ...[-0.3, 0.05, 0.4].flatMap((z) => pair((sd) => part(T(C(0.025, 0.025, 0.55, 4), { r: [0, 0, sd * 1.1], p: [sd * 0.62, 0.17, z] }), 'dark'))),
    ...pair((sd) => part(T(C(0.015, 0.015, 0.35, 4), { r: [-0.8, 0, sd * 0.4], p: [sd * 0.1, 0.45, -0.95] }), 'dark')),
  ] },
  spider: { motion: 'idle', h: 1.1, parts: () => [
    part(T(S(0.45), { s: [1, 0.85, 1.2], p: [0, 0.65, 0.35] }), 'main'),
    part(T(S(0.28), { p: [0, 0.55, -0.25] }), 'dark'),
    ...eyes(0.08, 0.66, -0.5, 0.05),
    ...[-0.45, -0.2, 0.05, 0.3].flatMap((z, i) => pair((sd) => part(T(C(0.03, 0.03, 1.0, 4), { r: [0, (i - 1.5) * 0.25 * sd, sd * 0.95], p: [sd * 0.5, 0.42, z] }), 'dark'))),
  ] },
  snail: { motion: 'crawl', h: 1.1, parts: () => [
    part(T(S(0.3), { s: [0.8, 0.45, 2.2], p: [0, 0.15, -0.1] }), 'skin'),
    part(T(new THREE.TorusGeometry(0.32, 0.2, 8, 16), { r: [0, PI / 2, 0], p: [0, 0.62, 0.15] }), 'main'),
    part(T(S(0.2), { p: [0, 0.62, 0.15] }), 'dark'),
    ...pair((sd) => part(T(C(0.025, 0.03, 0.42, 4), { r: [-0.4, 0, sd * 0.2], p: [sd * 0.09, 0.42, -0.75] }), 'skin')),
    ...eyes(0.13, 0.62, -0.85, 0.05),
  ] },
  frog: { motion: 'hop', h: 1.1, parts: () => [
    part(new THREE.CircleGeometry(1.15, 22, 0.3, PI * 2 - 0.55).rotateX(-PI / 2).translate(0, 0.06, 0), 'leaf2', { ground: true }),
    part(T(S(0.55), { s: [1.1, 0.65, 1.0], p: [0, 0.42, 0] }), 'main'),
    part(T(S(0.42), { s: [1, 0.5, 0.8], p: [0, 0.32, -0.16] }), 'light'),
    ...pair((sd) => part(T(S(0.2), { p: [sd * 0.28, 0.8, -0.3] }), 'main')),
    ...eyes(0.32, 0.86, -0.46, 0.09),
    ...pair((sd) => part(T(S(0.22, 10, 6), { s: [0.8, 0.5, 1.6], p: [sd * 0.55, 0.22, 0.25] }), 'main')),
    ...pair((sd) => part(T(S(0.12, 8, 6), { p: [sd * 0.35, 0.12, -0.5] }), 'main')),
  ] },
  reptile: { motion: 'crawl', h: 1.0, parts: () => [
    part(T(S(0.7, 7, 5), { s: [1.4, 0.45, 1.1], p: [0, 0.15, 0] }), 'rock', { ground: true }),
    part(T(C(0.22, 0.26, 1.2, 8), { r: [PI / 2, 0, 0], p: [0, 0.55, 0] }), 'main'),
    part(T(S(0.24), { s: [0.9, 0.7, 1.3], p: [0, 0.6, -0.8] }), 'main'),
    part(T(K(0.2, 1.3, 8), { r: [PI / 2, 0, 0], p: [0, 0.5, 1.25] }), 'main'),
    ...[[-0.35], [0.35]].flatMap(([z]) => pair((sd) => part(T(C(0.05, 0.05, 0.42, 5), { r: [0, 0, sd * 1.1], p: [sd * 0.3, 0.42, z] }), 'dark'))),
    ...eyes(0.14, 0.7, -0.98, 0.05),
  ] },
  fish: { motion: 'jump', h: 1.8, parts: () => [
    part(DISC(1.3), 'water', { ground: true }),
    part(T(new THREE.RingGeometry(0.9, 1.15, 24), { r: [-PI / 2, 0, 0], p: [0, 0.07, 0] }), 'white', { ground: true }),
    part(T(S(0.45), { s: [0.6, 0.8, 1.5] }), 'main'),
    part(T(K(0.38, 0.5, 3), { s: [0.3, 1, 1], r: [-PI / 2, 0, 0], p: [0, 0, 0.88] }), 'dark'),
    part(T(K(0.16, 0.32, 3), { s: [0.3, 1, 1], p: [0, 0.42, 0] }), 'dark'),
    ...eyes(0.17, 0.12, -0.45, 0.06),
  ] },
  shell: { motion: 'idle', h: 1.1, parts: () => [
    part(T(S(0.8, 10, 6), { s: [1.3, 0.22, 1.1] }), 'sand', { ground: true }),
    part(T(K(0.42, 0.95, 10), { r: [-0.3, 0, 0], p: [0, 0.55, 0] }), 'main'),
    part(T(new THREE.TorusGeometry(0.34, 0.07, 6, 14), { r: [PI / 2, 0, 0], p: [0, 0.35, 0] }), 'dark'),
    part(T(new THREE.TorusGeometry(0.24, 0.06, 6, 14), { r: [PI / 2, 0, 0], p: [0, 0.6, -0.08] }), 'dark'),
  ] },
  flower: { motion: 'sway', h: 1.9, parts: () => [
    part(T(C(0.05, 0.06, 1.6, 6), { p: [0, 0.8, 0] }), 'stem'),
    part(T(C(0.04, 0.05, 1.05, 6), { p: [0.6, 0.52, 0.35] }), 'stem'),
    ...pair((sd) => part(T(S(0.3, 10, 6), { s: [1, 0.12, 0.45], r: [0, 0, sd * 0.5], p: [sd * 0.22, 0.6, 0] }), 'leaf')),
    ...flowerHead(0, 1.65, 0),
    ...flowerHead(0.6, 1.08, 0.35, 0.7),
  ] },
  tree: { motion: 'sway', h: 3.0, parts: () => [
    part(T(C(0.15, 0.22, 1.4, 7), { p: [0, 0.7, 0] }), 'wood'),
    part(T(I(0.75), { p: [0, 1.9, 0] }), 'main'),
    part(T(I(0.55), { p: [0.4, 2.4, 0.15] }), 'main'),
    part(T(I(0.45), { p: [-0.3, 2.65, -0.1] }), 'light'),
    snowCap(0.62, [0, 2.3, 0]),
    snowCap(0.46, [0.4, 2.72, 0.15]),
    snowCap(0.38, [-0.3, 2.95, -0.1]),
  ] },
  conifer: { motion: 'sway', h: 3.0, parts: () => [
    part(T(C(0.12, 0.18, 0.8, 7), { p: [0, 0.4, 0] }), 'wood'),
    part(T(K(0.8, 1.15, 8), { p: [0, 1.25, 0] }), 'main'),
    part(T(K(0.62, 0.95, 8), { p: [0, 1.85, 0] }), 'main'),
    part(T(K(0.42, 0.8, 8), { p: [0, 2.4, 0] }), 'light'),
    part(T(K(0.3, 0.42, 8), { p: [0, 2.62, 0] }), 'snow', { a: 'snow', at: [0, 0, 0] }),
    part(T(K(0.48, 0.38, 8), { p: [0, 2.08, 0] }), 'snow', { a: 'snow', at: [0, 0, 0] }),
    part(T(K(0.62, 0.4, 8), { p: [0, 1.5, 0] }), 'snow', { a: 'snow', at: [0, 0, 0] }),
  ] },
  palm: { motion: 'sway', h: 3.0, parts: () => [
    ...[0, 1, 2, 3].map((i) => part(T(C(0.12, 0.16, 0.62, 7), { p: [i * 0.07, 0.31 + i * 0.6, 0] }), 'wood')),
    ...Array.from({ length: 7 }, (_, i) => part(T(S(0.5, 10, 6), { s: [0.28, 0.07, 1.25], r: [0.45, (i / 7) * PI * 2, 0], p: [0.25, 2.45, 0] }), 'main')),
  ] },
  shrub: { motion: 'sway', h: 1.4, parts: () => [
    part(T(I(0.6), { p: [0, 0.6, 0] }), 'main'),
    part(T(I(0.45), { p: [0.5, 0.48, 0.2] }), 'main'),
    part(T(I(0.5), { p: [-0.45, 0.5, -0.15] }), 'dark'),
    part(T(I(0.42), { p: [0.1, 0.98, 0.1] }), 'light'),
    snowCap(0.48, [0.1, 1.2, 0.1]),
    snowCap(0.42, [-0.45, 0.82, -0.15]),
  ] },
  berry: { motion: 'sway', h: 1.4, parts: () => [
    part(T(I(0.62), { p: [0, 0.62, 0] }), 'leaf'),
    part(T(I(0.48), { p: [0.5, 0.5, 0.2] }), 'leaf'),
    part(T(I(0.48), { p: [-0.45, 0.5, -0.15] }), 'leaf'),
    ...[[0.3, 0.95, -0.4], [-0.35, 0.8, -0.45], [0.65, 0.65, -0.15], [-0.7, 0.55, 0.2], [0.05, 1.2, -0.1], [0.4, 0.35, 0.55], [-0.2, 0.4, 0.6]].map((p) =>
      part(T(S(0.13, 8, 6), { p }), 'main')
    ),
  ] },
  nut: { motion: 'idle', h: 1.3, parts: () => [
    part(T(S(0.5, 10, 6), { s: [1.1, 0.06, 0.5], r: [0, 0.6, 0], p: [0.55, 0.06, 0.3] }), 'leaf', { ground: true }),
    part(T(S(0.4), { s: [0.85, 1.1, 0.85], p: [0, 0.48, 0] }), 'main'),
    part(T(HS(0.42), { p: [0, 0.75, 0] }), 'nut'),
    part(T(C(0.04, 0.04, 0.25, 5), { p: [0, 1.25, 0] }), 'nut'),
  ] },
  leaf: { motion: 'sway', h: 1.2, parts: () =>
    Array.from({ length: 7 }, (_, i) => part(T(S(0.5, 10, 6), { s: [0.2, 0.06, 1.05], p: [0, 0, -0.55] }).rotateX(-0.75).rotateY((i / 7) * PI * 2).translate(0, 0.12, 0), i % 2 ? 'main' : 'light')) },
  mushroom: { motion: 'sway', h: 1.3, parts: () => {
    const shroom = (x, z, k) => [
      part(T(C(0.12 * k, 0.16 * k, 0.75 * k, 8), { p: [x, 0.37 * k, z] }), 'cream'),
      part(T(HS(0.48 * k), { s: [1, 0.7, 1], p: [x, 0.72 * k, z] }), 'main'),
    ];
    return [
      ...shroom(0, 0, 1),
      ...shroom(0.55, 0.32, 0.62),
      ...shroom(-0.42, 0.38, 0.46),
      ...[[0.18, 1.0, -0.1], [-0.2, 0.96, 0.12], [0.05, 1.04, 0.22], [-0.05, 0.98, -0.28]].map((p) => part(T(S(0.065, 6, 5), { p }), 'white')),
    ];
  } },
  grass: { motion: 'sway', h: 2.0, parts: () => [
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * PI * 2;
      return part(T(K(0.06, 1.7 - (i % 3) * 0.2, 4), { r: [Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15], p: [Math.cos(a) * 0.3, 0.8, Math.sin(a) * 0.3] }), i % 2 ? 'main' : 'leaf');
    }),
    part(T(C(0.08, 0.08, 0.45, 6), { p: [0.15, 1.75, 0.05] }), 'wood'),
    part(T(C(0.08, 0.08, 0.4, 6), { p: [-0.25, 1.55, -0.12] }), 'wood'),
  ] },
  sprout: { motion: 'sway', h: 1.0, parts: () => [
    part(T(S(0.65, 12, 6), { s: [1.2, 0.35, 1.2], p: [0, 0.05, 0] }), 'main', { ground: true }),
    part(T(C(0.04, 0.05, 0.5, 5), { p: [0, 0.42, 0] }), 'stem'),
    ...pair((sd) => part(T(S(0.35, 10, 6), { s: [1, 0.15, 0.5], r: [0, 0, sd * 0.6], p: [sd * 0.25, 0.68, 0] }), 'leaf')),
  ] },
  cactus: { motion: 'idle', h: 2.1, parts: () => [
    part(T(C(0.35, 0.4, 1.8, 10), { p: [0, 0.9, 0] }), 'main'),
    part(T(S(0.35, 10, 6), { p: [0, 1.8, 0] }), 'main'),
    part(T(C(0.17, 0.19, 0.55, 8), { r: [0, 0, PI / 2], p: [0.5, 0.95, 0] }), 'main'),
    part(T(C(0.17, 0.17, 0.5, 8), { p: [0.72, 1.2, 0] }), 'main'),
    part(T(C(0.17, 0.19, 0.45, 8), { r: [0, 0, PI / 2], p: [-0.48, 0.7, 0] }), 'dark'),
    part(T(C(0.17, 0.17, 0.4, 8), { p: [-0.65, 0.92, 0] }), 'dark'),
    part(T(S(0.13, 8, 6), { p: [0, 2.1, 0] }), 'pink'),
  ] },
  clover: { motion: 'sway', h: 1.1, parts: () => [
    ...[0, 1, 2].flatMap((i) => {
      const a = (i / 3) * PI * 2;
      return pair((sd) => part(T(S(0.24, 10, 6), { s: [1, 0.14, 1], p: [Math.cos(a) * 0.32 + Math.cos(a + sd * 0.6) * 0.14, 0.8, Math.sin(a) * 0.32 + Math.sin(a + sd * 0.6) * 0.14] }), 'main'));
    }),
    part(T(C(0.035, 0.04, 0.8, 5), { p: [0, 0.4, 0] }), 'stem'),
    part(T(C(0.03, 0.035, 1.0, 5), { r: [0, 0, -0.25], p: [0.45, 0.5, 0.2] }), 'stem'),
    part(T(S(0.2, 10, 8), { p: [0.58, 1.05, 0.2] }), 'pink'),
  ] },
};

// --- build + cache ----------------------------------------------------------------------------
const built = new Map(); // art → {still: [{role, geo}], ground: [{role, geo}], moving: [{role, anim, at, geo}], motion, h}

function build(art) {
  const spec = SPECS[art] || SPECS.sprout;
  const groups = new Map();
  const moving = new Map();
  for (const p of spec.parts()) {
    if (p.a) {
      const key = `${p.a}|${p.m}`;
      if (!moving.has(key)) moving.set(key, { role: p.m, anim: p.a, at: p.at, geos: [] });
      moving.get(key).geos.push(p.g);
    } else {
      const key = `${p.ground ? 'g' : 's'}|${p.m}`;
      if (!groups.has(key)) groups.set(key, { role: p.m, ground: !!p.ground, geos: [] });
      groups.get(key).geos.push(p.g);
    }
  }
  // All parts are indexed three.js primitives with position/normal/uv, so they merge as-is.
  const merge = (geos) => (geos.length === 1 ? geos[0] : mergeGeometries(geos));
  const out = { still: [], ground: [], moving: [], motion: spec.motion, h: spec.h };
  for (const g of groups.values()) (g.ground ? out.ground : out.still).push({ role: g.role, geo: merge(g.geos) });
  for (const m of moving.values()) out.moving.push({ role: m.role, anim: m.anim, at: m.at, geo: merge(m.geos) });
  built.set(art, out);
  return out;
}

// --- ground decals (never clipped by terrain) -------------------------------------------------
const shadowTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(0,0,0,0.4)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
export const DECAL_LAYER = 1;
const DECAL = { transparent: true, depthWrite: false, depthTest: false };
const SHADOW = new THREE.MeshBasicMaterial({ map: shadowTexture, ...DECAL });
const GEO_SHADOW = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
const GEO_RING = new THREE.RingGeometry(1.15, 1.42, 36).rotateX(-PI / 2);
const GEO_SPARKLE = new THREE.OctahedronGeometry(0.22, 0);

/**
 * A wildlife model for a catalogue entry.
 * @param {{art:string, tint:string, rarity:number, id:string}} entry
 * @param {{known?:boolean, worldScale?:number, rareColor?:string, seed?:number}} o
 *   known = already in the player's field guide (unknown ones get a gold sparkle)
 */
export function createCreatureVisual(entry, { known = true, worldScale = 1, rareColor = '#ffcf33', seed = 0, showRing = true } = {}) {
  const arch = built.get(entry.art) || build(entry.art);
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(GEO_SHADOW, SHADOW);
  shadow.scale.set(2.4, 1, 2.4);
  shadow.renderOrder = -3;
  const ringMat = new THREE.MeshBasicMaterial({ color: entry.rarity >= 3 ? rareColor : entry.tint, opacity: 0.85, ...DECAL });
  const ring = new THREE.Mesh(GEO_RING, ringMat);
  ring.renderOrder = -2;
  shadow.layers.set(DECAL_LAYER);
  ring.layers.set(DECAL_LAYER);
  ring.visible = showRing; // the buddy and released animals have no spawn ring
  root.add(shadow, ring);

  for (const g of arch.ground) root.add(new THREE.Mesh(g.geo, matFor(g.role, entry.tint)));
  const body = new THREE.Group();
  for (const g of arch.still) body.add(new THREE.Mesh(g.geo, matFor(g.role, entry.tint)));
  const parts = [];
  const snowParts = [];
  for (const m of arch.moving) {
    const mesh = new THREE.Mesh(m.geo, matFor(m.role, entry.tint));
    mesh.position.set(...m.at);
    body.add(mesh);
    if (m.anim === 'snow') {
      mesh.visible = false;
      snowParts.push(mesh);
    } else parts.push({ mesh, anim: m.anim });
  }
  root.add(body);

  const spinners = [];
  const floaters = [];
  if (!known) {
    // "New to you": a small gold gem above it. No text needed.
    const gem = new THREE.Mesh(GEO_SPARKLE, matFor('gold', '#ffcf33'));
    gem.position.y = arch.h + 0.7;
    root.add(gem);
    spinners.push(gem);
    floaters.push(gem);
  }
  root.rotation.y = (seed % 628) / 100; // varied facing, stable per spawn
  root.scale.setScalar(worldScale);
  ringMat.userData.baseColor = ringMat.color.clone();
  return {
    root,
    ringMat,
    highlight: [],
    extraMaterials: [ringMat],
    floaters,
    spinners,
    lift: 0.25, // a little above the sampled ground so feet don't sink on slopes
    snowParts,
    creature: { body, parts, motion: arch.motion, phase: (seed % 1000) / 159 },
    state: { near: false, spent: false },
  };
}

/** Idle animation, called every frame. `walking` = roaming animals on the move. */
export function animateCreature(c, t, walking = false) {
  const ph = c.phase;
  const b = c.body;
  switch (walking ? 'walk' : c.motion) {
    case 'walk':
      b.position.y = Math.abs(Math.sin(t * 7 + ph)) * 0.18;
      break;
    case 'hop': {
      const u = (t * 0.45 + ph) % 1;
      b.position.y = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) * 0.6 : 0;
      break;
    }
    case 'bob':
      b.position.y = Math.sin(t * 1.6 + ph) * 0.1;
      b.rotation.z = Math.sin(t * 1.1 + ph) * 0.05;
      break;
    case 'float':
      b.position.set(Math.sin(t * 0.7 + ph) * 1.1, 2.6 + Math.sin(t * 1.9 + ph) * 0.45, Math.cos(t * 0.9 + ph) * 0.9);
      b.rotation.y = Math.sin(t * 0.35 + ph) * 1.6;
      break;
    case 'jump': {
      const u = (t * 0.33 + ph) % 1;
      const on = u < 0.32;
      const k = u / 0.32;
      b.visible = on;
      b.position.set(0, on ? Math.sin(k * Math.PI) * 2.2 : 0, on ? (k - 0.5) * 2.2 : 0);
      b.rotation.x = on ? (k - 0.5) * 2.2 : 0;
      break;
    }
    case 'sway':
      b.rotation.z = Math.sin(t * 1.2 + ph) * 0.05;
      b.rotation.x = Math.cos(t * 0.9 + ph) * 0.035;
      break;
    case 'crawl':
      b.position.z = Math.sin(t * 0.5 + ph) * 0.25;
      break;
    default: // idle: look around now and then
      b.rotation.y = Math.sin(t * 0.35 + ph) * 0.45;
  }
  for (const p of c.parts) {
    const m = p.mesh;
    switch (p.anim) {
      case 'flapL':
        m.rotation.z = -(0.2 + Math.sin(t * 13 + ph) * 0.65);
        break;
      case 'flapR':
        m.rotation.z = 0.2 + Math.sin(t * 13 + ph) * 0.65;
        break;
      case 'flutterL':
        m.rotation.z = -Math.abs(Math.sin(t * 9 + ph)) * 1.1;
        break;
      case 'flutterR':
        m.rotation.z = Math.abs(Math.sin(t * 9 + ph)) * 1.1;
        break;
      case 'tail':
        m.rotation.y = Math.sin(t * 3 + ph) * 0.35;
        break;
      case 'head':
        m.rotation.y = Math.sin(t * 0.6 + ph) * 0.9;
        break;
      case 'graze': {
        const g = Math.max(0, Math.sin(t * 0.4 + ph) - 0.3) / 0.7;
        m.rotation.x = -g * 0.9;
        break;
      }
    }
  }
}

/** Winter: the shared water material (ponds under water birds, fish) turns to ice. */
export function setCreatureWinter(on) {
  const m = matFor('water', '');
  m.color.set(on ? '#b4e2f7' : FIXED.water);
  m.emissive.set(on ? '#2e5f78' : '#000000');
  m.opacity = on ? 0.95 : 0.8;
}

/** Every archetype id (for tests and the debug panel). */
export const ARCHETYPES = Object.keys(SPECS);
