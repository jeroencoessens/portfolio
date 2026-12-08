// Far-away things on the map as simple pins: the low-poly level of detail. ThreeLayer decides
// what is far (beyond LOD.FAR_M from the player); this file only draws it. Every far animal or
// plant is one instance of a round-headed pin, every far place one instance of a diamond-headed
// pin, so hundreds of them cost two draw calls and no per-frame animation.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon } from './toon.js';

/** A pin: a head on a short stem pointing down at the spot, about 1 unit tall. */
function pinGeometry(head) {
  const stem = new THREE.ConeGeometry(0.16, 0.62, 6).rotateX(Math.PI).translate(0, 0.31, 0).toNonIndexed(); // polyhedra aren't indexed
  return mergeGeometries([stem, head.translate(0, 0.78, 0)]);
}

const GEO = {
  spawn: pinGeometry(new THREE.IcosahedronGeometry(0.26, 1)), // round: wildlife
  place: pinGeometry(new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.25, 1)), // a diamond: places
};

export class FarPins {
  /**
   * @param {THREE.Object3D} parent
   * @param {number} capacity  most pins of each kind
   */
  constructor(parent, capacity) {
    this.meshes = {};
    for (const kind of ['spawn', 'place']) {
      // White base, tinted per instance; a little emissive so they read at night.
      const mesh = new THREE.InstancedMesh(GEO[kind], toon('#ffffff', { emissive: '#2a2a2a' }), capacity);
      mesh.count = 0;
      mesh.frustumCulled = false; // spread all around the player
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
      this.meshes[kind] = mesh;
      parent.add(mesh);
    }
    this.obj = new THREE.Object3D();
  }

  /**
   * Draw exactly these pins.
   * @param {Iterable<{kind:'spawn'|'place', x:number, y:number, z:number, size:number, color:THREE.Color}>} pins
   */
  set(pins) {
    const n = { spawn: 0, place: 0 };
    for (const p of pins) {
      const mesh = this.meshes[p.kind];
      const i = n[p.kind];
      if (i >= mesh.instanceMatrix.count) continue;
      this.obj.position.set(p.x, p.y, p.z);
      this.obj.scale.setScalar(p.size);
      this.obj.updateMatrix();
      mesh.setMatrixAt(i, this.obj.matrix);
      mesh.setColorAt(i, p.color);
      n[p.kind] = i + 1;
    }
    for (const [kind, mesh] of Object.entries(this.meshes)) {
      mesh.count = n[kind];
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    }
  }

  /** Pins drawn now (for the debug panel). */
  get count() {
    return this.meshes.spawn.count + this.meshes.place.count;
  }
}
