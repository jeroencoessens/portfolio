// The scenery of the photo scene, kind by kind: trees, bushes, grass, flowers, reeds, rocks, boxes… Each is one shape
// with two colours per copy: the vertex attribute `slot` says which part takes which (a tree's crown
// and trunk are one draw call), and vertex colours shade it darker underneath.

import * as THREE from 'three';
import { toon } from '../toon.js';
import { seeded, TAU } from './noise.js';

/** A shape for a scenery kind: a geometry, its colour slot (1 main, 0 second) and a shade by height (0…1 of the part). */
function part(geo, slot, shade) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeBoundingBox();
  const bb = g.boundingBox;
  const pos = g.attributes.position.array;
  const n = pos.length / 3;
  const col = new Float32Array(n * 3);
  const sl = new Float32Array(n).fill(slot);
  const span = bb.max.y - bb.min.y;
  for (let i = 0; i < n; i++) {
    const k = shade(span > 1e-4 ? (pos[i * 3 + 1] - bb.min.y) / span : 1);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  return { pos, col, sl };
}

/** Merge parts into one geometry, with face normals (each triangle has its own vertices: flat shading). */
function combine(...parts) {
  const total = parts.reduce((t, p) => t + p.sl.length, 0);
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const sl = new Float32Array(total);
  let at = 0;
  for (const p of parts) {
    pos.set(p.pos, at * 3);
    col.set(p.col, at * 3);
    sl.set(p.sl, at);
    at += p.sl.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('slot', new THREE.BufferAttribute(sl, 1));
  g.computeVertexNormals();
  return g;
}

/** Several geometries as one (before part()). */
function merge(geos) {
  const parts = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const total = parts.reduce((t, g) => t + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  let at = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, at);
    at += g.attributes.position.array.length;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return out;
}

const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const cone = (r, h, seg) => new THREE.ConeGeometry(r, h, seg);
const cyl = (top, bottom, h, seg) => new THREE.CylinderGeometry(top, bottom, h, seg);
const crownShade = (h) => 0.8 + 0.2 * h; // darker underneath

function treeGeo(detail) {
  return combine(
    part(cyl(0.16, 0.26, 2.8, 7).translate(0, 1.4, 0), 0, (h) => 0.85 + 0.15 * h),
    part(merge([ico(1.75, detail).scale(1, 0.92, 1).translate(0, 3.9, 0), ico(1.15, detail).translate(0.95, 3.2, 0.35), ico(1.05, detail).translate(-0.85, 3.35, -0.45)]), 1, crownShade)
  );
}

// Three tiers of needles on a short trunk; a snowy one has white caps (its second colour).
function pineGeo(seg, snowy = false) {
  const tiers = merge([cone(1.55, 2.3, seg).translate(0, 2.15, 0), cone(1.2, 2.0, seg).translate(0, 3.2, 0), cone(0.85, 1.7, seg).translate(0, 4.15, 0)]);
  const trunk = cyl(0.12, 0.2, 1.3, 6).translate(0, 0.65, 0);
  if (!snowy) return combine(part(trunk, 0, () => 0.9), part(tiers, 1, (h) => 0.78 + 0.22 * h));
  const caps = merge([cone(1.1, 1.25, seg).translate(0, 2.92, 0), cone(0.86, 1.1, seg).translate(0, 3.85, 0), cone(0.6, 0.95, seg).translate(0, 4.72, 0)]);
  return combine(part(trunk, 1, () => 0.55), part(tiers, 1, (h) => 0.78 + 0.22 * h), part(caps, 0, (h) => 0.93 + 0.07 * h));
}

function bareGeo() {
  const rnd = seeded(3);
  const parts = [cyl(0.12, 0.24, 3.4, 6).translate(0, 1.7, 0)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd() * 0.5;
    const y = 1.9 + rnd() * 1.3;
    const len = 1.2 + rnd() * 0.8;
    parts.push(cyl(0.03, 0.08, len, 5).translate(0, len / 2, 0).rotateZ(-0.75 - rnd() * 0.35).rotateY(a).translate(0, y, 0));
  }
  return combine(part(merge(parts), 0, (h) => 0.85 + 0.15 * h));
}

function palmGeo() {
  const trunk = [];
  for (let i = 0; i < 4; i++) trunk.push(cyl(0.17, 0.21, 1.3, 6).translate(0.036 * i * i, 0.65 + i * 1.25, 0));
  const leaves = [];
  for (let i = 0; i < 7; i++) leaves.push(cone(0.32, 2.6, 4).scale(1, 1, 0.25).translate(0, 1.3, 0).rotateZ(-1.9).rotateY((i / 7) * TAU).translate(0.5, 5.1, 0));
  return combine(part(merge(trunk), 0, (h) => 0.85 + 0.15 * h), part(merge(leaves), 1, (h) => 0.8 + 0.2 * h));
}

const bushGeo = () => combine(part(merge([ico(0.9, 1).translate(0, 0.62, 0), ico(0.66, 1).translate(0.62, 0.45, 0.2), ico(0.6, 1).translate(-0.55, 0.42, -0.28)]), 1, (h) => 0.78 + 0.22 * h));

function grassGeo() {
  const rnd = seeded(5);
  const blades = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd();
    const h = 0.35 + rnd() * 0.25;
    blades.push(cone(0.035, h, 3).translate(0, h / 2, 0).rotateZ(0.15 + rnd() * 0.35).rotateY(a).translate(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05));
  }
  return combine(part(merge(blades), 1, (h) => 0.7 + 0.3 * h));
}

function flowerGeo() {
  const rnd = seeded(9);
  const stems = [];
  const heads = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + rnd();
    const x = Math.cos(a) * 0.09;
    const z = Math.sin(a) * 0.09;
    const h = 0.24 + rnd() * 0.14;
    stems.push(cyl(0.012, 0.014, h, 3).translate(x, h / 2, z));
    heads.push(ico(0.065).scale(1, 0.6, 1).translate(x, h + 0.02, z));
  }
  return combine(part(merge(stems), 0, () => 1), part(merge(heads), 1, () => 1));
}

const mushroomGeo = () =>
  combine(part(cyl(0.045, 0.06, 0.2, 6).translate(0, 0.1, 0), 0, () => 1), part(new THREE.SphereGeometry(0.16, 8, 4, 0, TAU, 0, Math.PI / 2).scale(1, 0.75, 1).translate(0, 0.19, 0), 1, (h) => 0.85 + 0.15 * h));

function reedGeo() {
  const rnd = seeded(11);
  const reeds = [];
  const heads = [];
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU;
    const d = rnd() * 0.35;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const h = 1.3 + rnd() * 0.7;
    reeds.push(cone(0.03, h, 3).translate(x, h / 2, z));
    if (i < 2) heads.push(cyl(0.038, 0.038, 0.22, 6).translate(x, h * 0.8, z));
  }
  return combine(part(merge(reeds), 1, (h) => 0.75 + 0.25 * h), part(merge(heads), 0, () => 1));
}

function roofGeo() {
  const shape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  return combine(part(new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5), 1, () => 1));
}

/** Every kind: [how its shape is made, how many copies fit]. */
export const KINDS = {
  tree: [() => treeGeo(1), 260],
  treeFar: [() => treeGeo(0), 420],
  pine: [() => pineGeo(8), 260],
  pineFar: [() => pineGeo(5), 420],
  pineSnow: [() => pineGeo(8, true), 260],
  pineSnowFar: [() => pineGeo(5, true), 420],
  bare: [bareGeo, 420],
  palm: [palmGeo, 40],
  bush: [bushGeo, 200],
  rock: [() => combine(part(ico(0.8).scale(1, 0.6, 0.9), 1, (y) => 0.9 + 0.1 * y)), 200],
  grass: [grassGeo, 400],
  flower: [flowerGeo, 400],
  mushroom: [mushroomGeo, 60],
  reed: [reedGeo, 260],
  lily: [() => combine(part(cyl(0.36, 0.36, 0.03, 10), 1, () => 1)), 80],
  ripple: [() => combine(part(cyl(0.5, 0.5, 0.01, 10).scale(2.4, 1, 0.1), 1, () => 1)), 120],
  ring: [() => combine(part(new THREE.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2), 1, () => 1)), 4],
  box: [() => combine(part(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 1, (y) => 0.92 + 0.08 * y)), 200],
  roof: [roofGeo, 4],
  log: [() => combine(part(cyl(0.5, 0.5, 1, 8), 1, () => 1)), 40],
};

/** The scenery material: toon, one program; the vertex `slot` picks the instance's main or second colour. The
 *  geometry is non-indexed with face normals (combine()), so it's flat-shaded (MeshToonMaterial has no flatShading). */
export function sceneryMaterial() {
  const m = toon('#ffffff', { vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 instanceColor2;\nattribute float slot;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = color.rgb * mix(instanceColor2, instanceColor, slot);');
  };
  m.customProgramCacheKey = () => 'photo-scenery';
  return m;
}
