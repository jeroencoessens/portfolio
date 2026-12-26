// Water in the photo scene: a pond (wetland), a lake or the sea, with foam along the shore, deeper blue further
// out, and pale ice in the snow. One grid whose points move to the shore of this encounter. The Unity app's PhotoWater.

import * as THREE from 'three';
import { toon } from '../models/toon.js';
import { TAU } from '../../core/base/maths.js';
import { mix, mul, writeLinear } from '../../core/base/colour.js';
import { perlin, smooth } from '../base/noise.js';

const ROWS = 24; // from the shore out
const COLS = 110; // along it
const SEA_HALF_M = 1400; // the sea reaches this far to each side…
const SEA_REACH_M = 1400; // …and out

export class Water {
  constructor(root) {
    const n = ROWS * (COLS + 1);
    const g = new THREE.BufferGeometry();
    const nrm = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) nrm[i * 3 + 1] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const idx = [];
    for (let r = 0; r + 1 < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const a = r * (COLS + 1) + c;
        const d = a + COLS + 1;
        idx.push(a, d, a + 1, a + 1, d, d + 1);
      }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    root.add(this.mesh);
  }

  /** The surface's height over the ground (scene metres). */
  get height() {
    return this.mesh.position.y;
  }

  /** @param {object} s  the style (core/world/atmosphere.js backdropFor)  @param {import('./layout.js').Layout} l */
  paint(s, l) {
    const m = this.mesh;
    m.visible = !!l.water;
    if (!l.water) return;
    const k = l.scale;
    m.scale.set(k, 1, k);
    m.position.y = 0.025 * k + 0.005; // just above the ground
    const pos = m.geometry.attributes.position.array;
    const col = m.geometry.attributes.color.array;
    const sea = l.water === 'sea';
    const [dx, dz] = l.shore;
    const shallowFoam = mix(s.foam, s.water, 0.55);
    for (let r = 0; r < ROWS; r++) {
      // From the shore out: dense near it (the foam and the shallows), then wider steps.
      const u = r / (ROWS - 1);
      const fromShore = r === 0 ? 0 : r === 1 ? 0.5 : r === 2 ? 1.3 : u ** 2.2 * (sea ? SEA_REACH_M : l.waterRadius) + 1.3;
      for (let c = 0; c <= COLS; c++) {
        const v = c / COLS;
        let x;
        let z;
        if (sea) {
          const along = (0.5 - v) * 2 * SEA_HALF_M; // this way round it faces up, like the lake: then it takes the same light
          const off = l.seaShore(along) + fromShore;
          x = -dz * along + dx * off;
          z = dx * along + dz * off;
        } else {
          const a = v * TAU;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const rimX = l.waterCentre[0] + ca * l.waterRadius;
          const rimZ = l.waterCentre[1] + sa * l.waterRadius;
          const rr = Math.max(0, l.waterRadius + l.wobble(rimX, rimZ) - fromShore);
          x = l.waterCentre[0] + ca * rr;
          z = l.waterCentre[1] + sa * rr;
        }
        const i = r * (COLS + 1) + c;
        pos[i * 3] = x;
        pos[i * 3 + 1] = 0;
        pos[i * 3 + 2] = z;
        let cc = r === 0 ? s.foam : r === 1 ? shallowFoam : mix(s.water, s.waterDeep, smooth(1.3, 26, fromShore));
        if (r >= 2) cc = mul(cc, 0.97 + 0.06 * perlin(x * 0.08, z * 0.08));
        writeLinear(col, i * 3, cc[0], cc[1], cc[2]);
      }
    }
    m.geometry.attributes.position.needsUpdate = true;
    m.geometry.attributes.color.needsUpdate = true;
  }
}
