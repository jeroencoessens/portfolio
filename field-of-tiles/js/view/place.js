/** Positions on the planet from a tile and an offset. */
import * as THREE from 'three';
import { hash01 } from '../sim/planet/rng.js';

const up = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3();
const at = new THREE.Vector3(), size = new THREE.Vector3();
const SIXTH = Math.PI / 3; // one side of a tile further, in radians

export class Place {
  /** @param {import('../sim/planet/hexasphere.js').Hexasphere} sphere */
  constructor(sphere) {
    this.sphere = sphere;
  }

  /** Stand on a tile. Its front points at the first neighbour. @param {number} [spin] turns it, in radians */
  #stand(tile, spin = 0) {
    const { centers, neighbours } = this.sphere;
    up.fromArray(centers, tile * 3);
    front.fromArray(centers, neighbours[tile * 6] * 3).addScaledVector(up, -front.dot(up)).normalize();
    side.crossVectors(up, front.applyAxisAngle(up, spin));
  }

  /**
   * @param {number} tile
   * @param {{x?:number, z?:number, spin?:number, scale?:number}} o `spin` turns the whole tile
   */
  matrix(tile, { x = 0, z = 0, spin = 0, scale = 1 } = {}, out = new THREE.Matrix4()) {
    this.#stand(tile, spin);
    at.copy(up).multiplyScalar(this.sphere.radius).addScaledVector(side, x).addScaledVector(front, z);
    return out.makeBasis(side, up, front).scale(size.setScalar(scale)).setPosition(at);
  }

  position(tile, height = 0) {
    const { centers, radius } = this.sphere;
    return new THREE.Vector3().fromArray(centers, tile * 3).multiplyScalar(radius + height);
  }

  /**
   * How far a tile is turned, so that its front looks at the camera when north is on top.
   * @param {{corner?:boolean, vary?:boolean}} o corner: the front is a corner of the tile, not a side.
   *   vary: one side to the left or right for some, so they do not all look the same
   */
  spin(tile, { corner = false, vary = true } = {}) {
    this.#stand(tile);
    const south = Math.atan2(-side.y, -front.y), start = corner ? SIXTH / 2 : 0;
    const more = vary ? Math.floor(hash01(tile, 6) * 3) - 1 : 0;
    return (Math.round((south - start) / SIXTH) + more) * SIXTH + start;
  }
}
