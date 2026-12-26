// The ground of the photo scene: one wide disc, dense near the subject and sparse toward the horizon, painted
// through its vertex colours: grass patches, leaf litter, a park's mowing stripes and gravel path, meadow
// flowers, crop rows, scree, paving, sand, and the wet edge of a shore. The Unity app's PhotoGround.

import * as THREE from 'three';
import { toon } from '../models/toon.js';
import { TAU } from '../../core/base/maths.js';
import { mix, mul, writeLinear } from '../../core/base/colour.js';
import { perlin, repeat, smooth } from '../base/noise.js';

const EDGE_M = 1100; // reference metres to its edge (the haze ends it before that)
const RINGS = 96;
const SEGMENTS = 120;

export class Ground {
  constructor(root) {
    const n = 1 + RINGS * SEGMENTS;
    const pos = new Float32Array(n * 3);
    const nrm = new Float32Array(n * 3);
    this.noise = new Float32Array(n * 3);
    let v = 1;
    nrm[1] = 1;
    for (let k = 1; k <= RINGS; k++) {
      const u = k / RINGS;
      const r = EDGE_M * u * u * u + 0.4 * k; // dense near the subject, sparse toward the horizon
      for (let s = 0; s < SEGMENTS; s++, v++) {
        const a = ((s + (k % 2) * 0.5) * TAU) / SEGMENTS; // staggered rings: no radial seams
        pos[v * 3] = Math.cos(a) * r;
        pos[v * 3 + 2] = Math.sin(a) * r;
        nrm[v * 3 + 1] = 1;
      }
    }
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3];
      const z = pos[i * 3 + 2];
      this.noise[i * 3] = 0.72 * perlin(x / 10 + 37.1, z / 10 + 11.3) + 0.28 * perlin(x / 3.4 + 3.7, z / 3.4 + 71.9);
      this.noise[i * 3 + 1] = perlin(x / 5.3 + 91.3, z / 5.3 + 5.1);
      this.noise[i * 3 + 2] = perlin(x / 0.9 + 13.7, z / 0.9 + 47.9);
    }
    const idx = [];
    for (let s = 0; s < SEGMENTS; s++) idx.push(0, 1 + ((s + 1) % SEGMENTS), 1 + s); // counter-clockwise from above
    for (let k = 1; k < RINGS; k++) {
      const inner = 1 + (k - 1) * SEGMENTS;
      const outer = 1 + k * SEGMENTS;
      for (let s = 0; s < SEGMENTS; s++) {
        const s1 = (s + 1) % SEGMENTS;
        idx.push(inner + s, inner + s1, outer + s1, inner + s, outer + s1, outer + s);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true }));
    this.mesh.frustumCulled = false;
    root.add(this.mesh);
  }

  /** @param {object} s  the style (core/world/atmosphere.js backdropFor)  @param {import('./layout.js').Layout} l */
  paint(s, l) {
    const k = l.scale;
    this.mesh.scale.set(k, 1, k);
    this.mesh.position.y = -0.02 * k; // a hair lower than what lies flat on it: the puddle under a duck came out striped
    const pos = this.mesh.geometry.attributes.position.array;
    const colAttr = this.mesh.geometry.attributes.color;
    const col = colAttr.array;
    const N = this.noise;
    const [rx, rz] = l.rows;
    const flowers = s.flowers;
    const dark = mix(s.grassDark, s.grassLight, 0.15);
    const shore = s.biome === 'beach' || s.biome === 'water' ? mul(s.sandDark, 0.92) : mul(s.soil, 0.92);
    const c = [0, 0, 0];
    const into = (a, b, t) => {
      c[0] = a[0] + (b[0] - a[0]) * t;
      c[1] = a[1] + (b[1] - a[1]) * t;
      c[2] = a[2] + (b[2] - a[2]) * t;
    };
    const toward = (b, t) => into(c, b, t);
    const scale = (f) => {
      c[0] *= f;
      c[1] *= f;
      c[2] *= f;
    };
    const sand = [0, 0, 0];
    const n = col.length / 3;
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3];
      const z = pos[i * 3 + 2];
      const nx = N[i * 3];
      const ny = N[i * 3 + 1];
      const nz = N[i * 3 + 2];
      const r = Math.hypot(x, z);
      into(dark, s.grassLight, smooth(0.3, 0.72, nx));
      toward(s.grassDry, smooth(0.6, 0.8, ny) * 0.5);
      // Close by, lighter and darker speckles, so the ground in front of the lens reads as grass.
      if (r < 40 && !s.snowy) scale(1 + (nz - 0.5) * 0.18 * smooth(40, 8, r));
      const across = x * rx + z * rz;
      const along = x * rz - z * rx;
      switch (s.biome) {
        case 'forest':
          toward(s.litter, smooth(0.56, 0.76, ny) * 0.6);
          break;
        case 'park': {
          if (r < 70 && !s.snowy) scale(repeat(across / 5, 1) < 0.5 ? 1.05 : 0.95); // mowing stripes
          const p = l.path(x, z);
          if (p < 2.4) toward(s.gravel, smooth(2.4, 1.4, p));
          break;
        }
        case 'meadow':
          toward(s.grassDry, smooth(0.5, 0.8, ny) * 0.5);
          // Specks of flowers further off; close by they'd be stains, and real flowers stand there.
          if (flowers.length && nz > 1 - 0.09 * s.flowerDensity && r > 20) toward(flowers[Math.floor(ny * 97) % flowers.length], 0.85);
          break;
        case 'farmland':
          if (r > 20) {
            const crop = (Math.floor(along / 34) + 1000) % 3 !== 0;
            if (crop) {
              const row = repeat(across / 2.2, 1);
              const t = row < 0.55 ? 1 : 0.25;
              const f = [s.cropDark[0] + (s.crop[0] - s.cropDark[0]) * t, s.cropDark[1] + (s.crop[1] - s.cropDark[1]) * t, s.cropDark[2] + (s.crop[2] - s.cropDark[2]) * t];
              toward(f, smooth(20, 26, r));
            }
          }
          break;
        case 'mountain':
          toward(s.rock, smooth(0.5, 0.7, ny) * 0.8);
          break;
        case 'urban':
          if (r > 12 && (repeat(across / 14, 1) < 0.12 || repeat(along / 14, 1) < 0.12)) toward(s.paving, 0.85);
          break;
        case 'beach': {
          const t = smooth(0.25, 0.75, nx);
          const rip = 1 + Math.sin(across * 1.7 + ny * 4) * 0.025; // ripples
          for (let j = 0; j < 3; j++) sand[j] = (s.sandDark[j] + (s.sand[j] - s.sandDark[j]) * t) * rip;
          const dune = smooth(30, 60, l.land(x, z)) * smooth(0.45, 0.65, ny);
          const keep = dune * 0.8;
          for (let j = 0; j < 3; j++) c[j] = sand[j] + (c[j] - sand[j]) * keep;
          break;
        }
      }
      // Along any shore: wet sand or mud.
      if (l.water) {
        const d = l.land(x, z);
        if (d < 3.5) toward(shore, smooth(3.5, 0.5, d));
      }
      scale(0.96 + nz * 0.08); // a fine speckle
      writeLinear(col, i * 3, c[0], c[1], c[2]);
    }
    colAttr.needsUpdate = true;
  }
}
