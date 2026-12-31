/** Positions on the planet from a tile and an offset. */
import * as THREE from 'three';
import { hash01 } from '../sim/rng.js';

const up = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3(), size = new THREE.Vector3();

const SIXTH = Math.PI / 3; // one side of a tile further, in radians

export class Place {
  /** @param {import('../sim/hexasphere.js').Hexasphere} sphere */
  constructor(sphere) {
    this.sphere = sphere;
  }

  /**
   * @param {number} tile
   * @param {{x?:number, y?:number, z?:number, spin?:number, turn?:number, scale?:number}} o
   *   `spin` turns the whole tile, `turn` only the object
   */
  matrix(tile, { x = 0, y = 0, z = 0, spin = 0, turn = 0, scale = 1 } = {}, out = new THREE.Matrix4()) {
    const { centers: c, neighbours, radius } = this.sphere;
    const n = neighbours[tile * 6] * 3;
    up.set(c[tile * 3], c[tile * 3 + 1], c[tile * 3 + 2]);
    // The front of a tile points at its first neighbour.
    front.set(c[n], c[n + 1], c[n + 2]).addScaledVector(up, -front.dot(up)).normalize().applyAxisAngle(up, spin);
    side.crossVectors(up, front);
    const px = side.x * x + front.x * z + up.x * (radius + y);
    const py = side.y * x + front.y * z + up.y * (radius + y);
    const pz = side.z * x + front.z * z + up.z * (radius + y);
    if (turn) {
      front.applyAxisAngle(up, turn);
      side.crossVectors(up, front);
    }
    return out.makeBasis(side, up, front).scale(size.setScalar(scale)).setPosition(px, py, pz);
  }

  position(tile, height = 0, out = new THREE.Vector3()) {
    const { centers: c, radius } = this.sphere;
    return out.set(c[tile * 3], c[tile * 3 + 1], c[tile * 3 + 2]).multiplyScalar(radius + height);
  }

  /**
   * How far a tile is turned, so that its front looks at the camera when north is on top.
   * @param {{corner?:boolean, vary?:boolean}} o corner: the front is a corner of the tile, not a side.
   *   vary: one side to the left or right for some, so they do not all look the same
   */
  spin(tile, { corner = false, vary = true } = {}) {
    const { centers: c, neighbours } = this.sphere;
    const n = neighbours[tile * 6] * 3;
    up.set(c[tile * 3], c[tile * 3 + 1], c[tile * 3 + 2]);
    front.set(c[n], c[n + 1], c[n + 2]);
    front.addScaledVector(up, -front.dot(up)).normalize();
    side.crossVectors(up, front);
    const south = Math.atan2(-side.y, -front.y), start = corner ? SIXTH / 2 : 0;
    const more = vary ? Math.floor(hash01(tile, 6) * 3) - 1 : 0;
    return (Math.round((south - start) / SIXTH) + more) * SIXTH + start;
  }
}
