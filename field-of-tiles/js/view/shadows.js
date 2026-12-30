/**
 * The shadows around the player. The picture they are drawn on lies still on the ground, and only slants towards the
 * light. If it turned with the sun, the edges of all shadows would crawl the whole day.
 */
import * as THREE from 'three';

const REACH = 34; // units from the player to the sides of the picture
const HIGH = 30, LOW = 6; // units above and below the ground under the player that fit in
const WALK = 5; // units you walk before the picture comes along, as that moves every edge a little

const top = new THREE.Vector3(), side = new THREE.Vector3(), lean = new THREE.Vector3();

export class Shadows {
  /** @param {THREE.DirectionalLight} light */
  constructor({ shadow }) {
    const { camera } = shadow, aim = shadow.updateMatrices;
    shadow.mapSize.set(2048, 2048);
    shadow.bias = -0.0015;
    shadow.normalBias = 0.03;
    Object.assign(camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 0, far: HIGH + LOW });
    this.camera = camera;
    this.middle = new THREE.Vector3();
    this.toPicture = new THREE.Matrix4(); // turns a direction in the world
    this.slant = new THREE.Matrix4();
    /** For three.js the light hangs straight above the ground. */
    this.above = { matrixWorld: new THREE.Matrix4(), target: { matrixWorld: new THREE.Matrix4() } };
    shadow.updateMatrices = () => {
      camera.updateProjectionMatrix();
      camera.projectionMatrix.multiply(this.slant);
      aim.call(shadow, this.above);
    };
  }

  /** All in the world: where the player is, which way is up and ahead there, and where the light comes from. */
  update(player, up, ahead, toLight) {
    const { above, camera, middle, slant, toPicture } = this;
    if (middle.distanceTo(player) > WALK) {
      middle.copy(player);
      camera.up.copy(ahead);
      above.target.matrixWorld.setPosition(middle);
      above.matrixWorld.setPosition(top.copy(middle).addScaledVector(up, HIGH));
      toPicture.makeBasis(side.crossVectors(ahead, up), ahead, up).transpose();
    }
    const { x, y, z } = lean.copy(toLight).transformDirection(toPicture);
    slant.set(1, 0, -x / z, (-x / z) * HIGH, 0, 1, -y / z, (-y / z) * HIGH, 0, 0, 1, 0, 0, 0, 0, 1);
  }
}
