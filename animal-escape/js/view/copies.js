/** Many copies of one model. Each has its own place, and a `look`: how far it popped up, how light it is, its wind. */
import * as THREE from 'three';
import { hash } from '../sim/random.js';
import { mesh } from './materials.js';

const pose = new THREE.Object3D(), tone = new THREE.Color();

export class Copies {
  /** @param {{main:THREE.Material, depth:THREE.Material}} material of the kind MANY or BEAST */
  constructor(geometry, material, count, { casts = true, takes = true } = {}) {
    const plain = mesh(geometry, material, { casts, takes });
    const object = new THREE.InstancedMesh(geometry, material.main, count);
    object.customDepthMaterial = plain.customDepthMaterial;
    object.castShadow = casts;
    object.receiveShadow = takes;
    object.frustumCulled = false;
    this.object = object;
    this.count = count;
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    this.tone = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    for (let i = 0; i < count; i++) this.look.setXYZW(i, 0, 1, hash(i, 7) * 6.28, 0);
    /** Only the first so many have a shadow. */
    this.shaded = Infinity;
    object.onBeforeShadow = () => {
      this.drawn = object.count;
      object.count = Math.min(object.count, this.shaded);
    };
    object.onAfterShadow = () => (object.count = this.drawn);
    geometry.setAttribute('look', this.look);
    geometry.setAttribute('tone', this.tone);
  }

  /** @param {{x:number, h:number, along:number, turn?:number, size?:number | number[], tilt?:number, color?:string}} o */
  put(i, { x, h, along, turn = 0, size = 1, tilt = 0, color = null }) {
    pose.position.set(x, h, -along);
    pose.rotation.set(tilt, turn, 0, 'YXZ');
    if (typeof size === 'number') pose.scale.setScalar(size);
    else pose.scale.set(...size);
    pose.updateMatrix();
    this.object.setMatrixAt(i, pose.matrix);
    this.object.instanceMatrix.needsUpdate = true;
    if (color) {
      tone.set(color).toArray(this.tone.array, i * 3);
      this.tone.needsUpdate = true;
    }
    return this;
  }
  /** @param {number} shown 0 = not there, 1 = all of it */
  show(i, shown) {
    this.look.setX(i, shown);
    this.look.needsUpdate = true;
  }
  light(i, much) {
    this.look.setY(i, much);
    this.look.needsUpdate = true;
  }

  dispose() {
    this.object.geometry.dispose();
    this.object.dispose();
  }
}
