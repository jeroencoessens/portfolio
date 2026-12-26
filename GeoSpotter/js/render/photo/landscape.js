// The far landscape of the photo scene, in three rings around you: rolling hills, a mountain range (with snow caps
// in the mountains, and wherever it snows or freezes), and on the urban edge a town whose windows light up at night. Each is
// built once as a unit ring and painted per encounter. The Unity app's PhotoLandscape.

import * as THREE from 'three';
import { toon } from '../models/toon.js';
import { clamp, TAU } from '../../core/base/maths.js';
import { hex, mix, mul, writeLinear } from '../../core/base/colour.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { perlin, seeded } from '../base/noise.js';

// How far out they stand (reference metres).
const HILL_R = 240;
const MOUNTAIN_R = 450;
const SKYLINE_R = 190;
/** …and the camera has to see this far for the highest of them. */
export const FAR_M = 520;

export class Landscape {
  constructor(root) {
    this.material = toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
    const rnd = seeded(7);
    this.hills = this.#ring(root, hillsShape(rnd));
    this.mountains = this.#ring(root, mountainsShape(rnd));
    this.skyline = this.#ring(root, skylineShape(rnd));
  }

  #ring(root, { v, info }) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(v.length), 3));
    g.computeVertexNormals(); // each face has its own vertices: flat shading
    const m = new THREE.Mesh(g, this.material);
    m.frustumCulled = false;
    m.userData.info = new Float32Array(info);
    root.add(m);
    return m;
  }

  /** @param {object} s  the style (core/world/atmosphere.js backdropFor)  @param {import('./layout.js').Layout} l */
  paint(s, l) {
    const k = l.scale;
    const urban = s.biome === 'urban';
    const beach = s.biome === 'beach';
    const mountain = s.biome === 'mountain';
    const H = hex(s.horizon);

    // Hills: rolling, lower on a beach (dunes and a far coast), none in town (the skyline).
    this.hills.visible = !urban;
    const hillH = beach ? 0.5 : s.biome === 'meadow' || s.biome === 'farmland' ? 1.25 : mountain ? 1.8 : s.biome === 'wetland' || s.biome === 'water' ? 0.8 : 1;
    this.hills.scale.set(HILL_R * k, hillH * k, HILL_R * k);
    this.hills.rotation.y = l.hillTurn;
    const hillTop = s.hillNear;
    const hillFoot = mix(s.hillNear, s.grassDark, 0.35);
    const hillHaze = mix(mix(s.hillNear, s.hillFar, 0.4), H, 0.45);
    paintRing(this.hills, (h, id) => {
      let c = mix(hillFoot, hillTop, h);
      if (s.biome === 'farmland' && !s.snowy && id > 0.6) c = mix(c, s.crop, 0.3); // a field here and there
      if (s.snowy) c = mix(s.mountainSnow, hillFoot, 0.15 * (1 - h));
      return mul(mix(c, hillHaze, 0.5), 0.97 + id * 0.06);
    });

    // Mountains: big in the mountains, a far silhouette elsewhere.
    const mh = mountain ? 0.9 : beach ? 0.25 : s.biome === 'forest' ? 0.55 : 0.45;
    this.mountains.scale.set(MOUNTAIN_R * k, mh * k, MOUNTAIN_R * k);
    this.mountains.rotation.y = l.mountainTurn;
    const rock = mix(s.mountainRock, s.hillFar, mountain ? 0.25 : 0.55);
    const haze = mix(rock, H, mountain ? 0.3 : 0.55);
    const snowLine = mountain ? 0.55 : 0.7;
    const snow = mix(s.mountainSnow, H, mountain ? 0.12 : 0.35);
    const foot = mix(s.hillFar, rock, 0.5);
    paintRing(this.mountains, (h, id) => {
      let c = mix(foot, rock, h);
      if (s.snowCaps && h > snowLine - id * 0.08) c = snow;
      return mul(mix(c, haze, 0.35 + 0.2 * (1 - h)), 0.95 + id * 0.1);
    });

    // Town: houses and blocks on the urban edge (windows lit at night: brighter than white, so they glow).
    this.skyline.visible = urban;
    if (urban) {
      this.skyline.scale.set(SKYLINE_R * k, k, SKYLINE_R * k);
      this.skyline.rotation.y = l.hillTurn;
      const walls = s.buildings;
      const glass = mix(hex('#a9cbe0'), H, 0.3);
      const lit = [3.4, 0.78 * 3.4, 0.42 * 3.4];
      const unlit = mix(s.buildings[0], hex(ATMOSPHERE.DARK.INK), 0.5);
      paintRing(this.skyline, (h, id, partId) => {
        if (partId > 1.5) {
          if (!s.night) return mix(glass, walls[Math.floor(id * 997) % walls.length], 0.25);
          return (id * 13) % 1 < 0.55 ? lit : unlit; // most windows lit
        }
        const c = partId > 0.5 ? s.roof : walls[Math.floor(id * 997) % walls.length];
        return mix(c, H, s.night ? 0.1 : 0.25);
      });
    }
  }
}

/** Rewrite a landscape ring's vertex colours from its per-vertex info (height share, facet random, part). */
function paintRing(mesh, colorAt) {
  const info = mesh.userData.info;
  const attr = mesh.geometry.attributes.color;
  const col = attr.array;
  for (let i = 0; i < info.length; i += 3) {
    const c = colorAt(info[i], info[i + 1], info[i + 2]);
    writeLinear(col, i, c[0], c[1], c[2]);
  }
  attr.needsUpdate = true;
}

// --- the shapes: unit rings --------------------------------------------------------------------------

function addTri(v, info, a, b, c, max, id, part) {
  for (const p of [a, b, c]) {
    v.push(p[0], p[1], p[2]);
    info.push(clamp(p[1] / max), id, part);
  }
}

// A band of facets round the ring: each column from the foot (radius 1, a little under the ground) up
// to its crest (pulled in to `top` of the radius, so the slopes face the middle).
function band(heights, max, columns, rnd, top, rows) {
  const v = [];
  const info = [];
  const at = (c, row) => {
    const a = (c / columns) * TAU;
    const r = 1 + (top - 1) * row;
    const y = row <= 0 ? -2 : heights[c] * row;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  for (let c = 0; c < columns; c++)
    for (let k = 0; k + 1 < rows.length; k++) {
      const a = at(c, rows[k]);
      const b = at(c + 1, rows[k]);
      const cc = at(c + 1, rows[k + 1]);
      const d = at(c, rows[k + 1]);
      const f1 = rnd();
      const f2 = rnd();
      addTri(v, info, a, cc, b, max, f1, 0);
      addTri(v, info, a, d, cc, max, f2, 0);
    }
  return { v, info };
}

function hillsShape(rnd) {
  const cols = 120;
  const h = new Float32Array(cols + 1);
  const p1 = rnd() * 10;
  const p2 = rnd() * 10;
  const p3 = rnd() * 10;
  let max = 0;
  for (let c = 0; c <= cols; c++) {
    const a = (c / cols) * TAU;
    let y = 7 + 4.5 * Math.sin(a * 3 + p1) + 3 * Math.sin(a * 7 + p2) + 1.6 * Math.sin(a * 13 + p3);
    y = Math.max(2, y + 2.5 * (perlin(c * 0.21, p1) - 0.5));
    h[c] = y;
    max = Math.max(max, y);
  }
  h[cols] = h[0];
  return band(h, max, cols, rnd, 0.94, [0, 0.45, 0.8, 1]);
}

function mountainsShape(rnd) {
  const cols = 110;
  const h = new Float32Array(cols + 1);
  const peaks = [];
  for (let i = 0; i < 24; i++) peaks.push([rnd(), 26 + rnd() * rnd() * 56, 0.02 + rnd() * 0.04]);
  let max = 0;
  for (let c = 0; c <= cols; c++) {
    const u = c / cols;
    let y = 10;
    for (const [at, ph, w] of peaks) {
      let d = Math.abs(u - at) % 1;
      d = Math.min(d, 1 - d);
      y = Math.max(y, ph * (1 - d / w));
    }
    y += 2.5 * (perlin(c * 0.37, 3.3) - 0.5);
    h[c] = y;
    max = Math.max(max, y);
  }
  h[cols] = h[0];
  return band(h, max, cols, rnd, 0.9, [0, 0.4, 0.75, 1]);
}

// Houses and blocks round a unit ring: walls facing the middle, flat or pitched roofs, windows.
function skylineShape(rnd) {
  const v = [];
  const info = [];
  const P = (ang, r, y) => [Math.sin(ang) * r, y, Math.cos(ang) * r];
  const quad = (a, b, c, d, id, part) => {
    addTri(v, info, a, c, b, 30, id, part);
    addTri(v, info, a, d, c, 30, id, part);
  };
  let a = 0;
  while (a < TAU - 0.05) {
    const w = 0.03 + rnd() * 0.05;
    const depth = 0.03 + rnd() * 0.04;
    const tall = rnd() < 0.3;
    const h = tall ? 14 + rnd() * 16 : 6 + rnd() * 6;
    const r0 = 1 + (rnd() - 0.5) * 0.12;
    const r1 = r0 + depth;
    const id = rnd();
    const pitched = !tall && rnd() < 0.7;
    const a0 = a;
    const a1 = a + w;
    const f0 = P(a0, r0, -1);
    const f1 = P(a1, r0, -1);
    const f2 = P(a1, r0, h);
    const f3 = P(a0, r0, h);
    const b0 = P(a0, r1, -1);
    const b1 = P(a1, r1, -1);
    const b2 = P(a1, r1, h);
    const b3 = P(a0, r1, h);
    quad(f0, f1, f2, f3, id, 0); // the front, facing the middle
    // Windows just in front of the wall (each its own random, so some are lit at night).
    const width = (a1 - a0) * SKYLINE_R;
    const columns = Math.max(1, Math.floor((width - 1.2) / 2.6));
    const floors = Math.max(1, Math.floor((h - 1.5) / 3));
    const cw = 1.1 / SKYLINE_R;
    const step = (a1 - a0) / (columns + 1);
    const rw = r0 - 0.0012;
    for (let f = 0; f < floors; f++)
      for (let c = 0; c < columns; c++) {
        const am = a0 + step * (c + 1);
        const y0 = 1.6 + f * 3;
        const y1 = y0 + 1.5;
        const wid = (id * 31 + f * 7.3 + c * 3.1) % 1;
        quad(P(am - cw / 2, rw, y0), P(am + cw / 2, rw, y0), P(am + cw / 2, rw, y1), P(am - cw / 2, rw, y1), wid, 2);
      }
    quad(f0, f3, b3, b0, id, 0); // the sides
    quad(f1, b1, b2, f2, id, 0);
    if (pitched) {
      const ridge = h + 3.5;
      const rf = P(a0, (r0 + r1) / 2, ridge);
      const rb = P(a1, (r0 + r1) / 2, ridge);
      quad(f3, f2, rb, rf, id, 1);
      quad(b2, b3, rf, rb, id, 1);
      addTri(v, info, f3, rf, b3, 30, id, 1);
      addTri(v, info, f2, b2, rb, 30, id, 1);
    } else quad(f3, f2, b2, b3, id, 1); // a flat roof
    a += w + rnd() * 0.025;
  }
  return { v, info };
}
