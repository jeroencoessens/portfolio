// Many things in a few draw calls. Both classes work the same way: begin(), add() everything that should
// be there, end(). What isn't added again is gone.
//   ManyModels  copies of models (far animals and places, gems): one draw call per kind of model
//   ManyMarks   flat marks on the ground and light beams: one draw call for all of them

import * as THREE from 'three';
import { manyMaterial } from './toon.js';

/** Room for n things: the next power of two, so growing is rare. */
const roomFor = (n) => 2 ** Math.ceil(Math.log2(Math.max(16, n)));

export class ManyModels {
  /** @param {THREE.Object3D} parent */
  constructor(parent) {
    this.parent = parent;
    this.sets = new Map(); // geometry → {mesh, n, matrix, color, phase}
  }

  begin() {
    for (const set of this.sets.values()) set.n = 0;
  }

  /**
   * One copy of a model.
   * @param {THREE.BufferGeometry} geometry  farGeometry(…) in render/models/model-kit.js
   * @param {number} yaw    radians
   * @param {THREE.Color} color  the model's own colour
   * @param {number} phase  where in its idle movement it is (radians)
   */
  add(geometry, x, y, z, yaw, scale, color, phase = 0) {
    let set = this.sets.get(geometry);
    if (!set || set.n === set.room) set = this.#grow(geometry, set);
    const i = set.n++;
    const m = set.matrix;
    const o = i * 16;
    const c = Math.cos(yaw) * scale;
    const s = Math.sin(yaw) * scale;
    m[o] = c;
    m[o + 2] = -s;
    m[o + 5] = scale;
    m[o + 8] = s;
    m[o + 10] = c;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    color.toArray(set.color, i * 3);
    set.phase[i] = phase;
  }

  end() {
    for (const { mesh, n } of this.sets.values()) {
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      for (const a of [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.attributes.phase]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }

  /** A mesh with room for more copies; the ones added so far move over. */
  #grow(geometry, old) {
    const room = roomFor((old?.n || 0) + 1);
    const own = new THREE.BufferGeometry(); // shares the model's data, with its own `phase` per copy
    for (const [name, a] of Object.entries(geometry.attributes)) own.setAttribute(name, a);
    own.setIndex(geometry.index);
    own.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(room), 1));
    const mesh = new THREE.InstancedMesh(own, manyMaterial, room);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
    mesh.frustumCulled = false; // the copies stand all around the player
    for (const a of [mesh.instanceMatrix, mesh.instanceColor, own.attributes.phase]) a.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.array.fill(0);
    const set = { mesh, room, n: old?.n || 0, matrix: mesh.instanceMatrix.array, color: mesh.instanceColor.array, phase: own.attributes.phase.array };
    if (old) {
      for (const k of ['matrix', 'color', 'phase']) set[k].set(old[k]);
      old.mesh.removeFromParent();
      old.mesh.dispose();
    }
    this.parent.add(mesh);
    this.sets.set(geometry, set);
    return set;
  }
}

const STRIDE = 9; // x y z size · r g b alpha · shape

export class ManyMarks {
  /**
   * @param {THREE.Object3D} parent
   * @param {THREE.BufferGeometry} geometry  drawn once per mark, scaled by its size
   * @param {THREE.ShaderMaterial} material  reads the attributes `at` (x y z size), `tone` (colour and alpha) and `shape`
   */
  constructor(parent, geometry, material, { layer = 0, order = 0 } = {}) {
    this.geometry = new THREE.InstancedBufferGeometry();
    for (const [name, a] of Object.entries(geometry.attributes)) this.geometry.setAttribute(name, a);
    this.geometry.setIndex(geometry.index);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.layers.set(layer);
    this.n = 0;
    this.#room(64);
    parent.add(this.mesh);
  }

  begin() {
    this.n = 0;
  }

  /** @param {number} shape  what the material makes of it (render/map/decals.js) */
  add(x, y, z, size, color, alpha, shape = 0) {
    if (this.n === this.room) this.#room(this.room * 2);
    const d = this.data.array;
    const o = this.n++ * STRIDE;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = z;
    d[o + 3] = size;
    d[o + 4] = color.r;
    d[o + 5] = color.g;
    d[o + 6] = color.b;
    d[o + 7] = alpha;
    d[o + 8] = shape;
  }

  end() {
    this.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0, this.n * STRIDE);
    this.data.needsUpdate = true;
  }

  #room(room) {
    const array = new Float32Array(room * STRIDE);
    if (this.data) {
      array.set(this.data.array);
      this.geometry.dispose(); // frees the old buffers; the shared shape is uploaded again
    }
    this.room = room;
    this.data = new THREE.InstancedInterleavedBuffer(array, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('at', new THREE.InterleavedBufferAttribute(this.data, 4, 0));
    this.geometry.setAttribute('tone', new THREE.InterleavedBufferAttribute(this.data, 4, 4));
    this.geometry.setAttribute('shape', new THREE.InterleavedBufferAttribute(this.data, 1, 8));
  }
}
