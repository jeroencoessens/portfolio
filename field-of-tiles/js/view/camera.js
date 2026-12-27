/**
 * Follows the player at the Unity camera angle, zooms out smoothly, and turns
 * into a globe view you can spin.
 */
import * as THREE from 'three';

const CLOSEST = 7;
const FURTHEST = 75;
const DEFAULT_DISTANCE = 13.6; // the Unity offset (0, 11.34, -6.16) plus a little air
const MOST_NORTH = 1.35; // radians, the globe view stays off the poles

/** Some people get sick from camera movement. Then the view jumps instead of gliding. */
const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const { clamp, degToRad, radToDeg, smoothstep } = THREE.MathUtils;

/** The direction to the north pole along the surface. */
function northAt(direction) {
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(direction, -direction.y);
  return north.lengthSq() > 1e-6 ? north.normalize() : new THREE.Vector3(0, 0, 1);
}

export class CameraRig {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.5, 6000);
    this.distance = DEFAULT_DISTANCE;
    this.wanted = DEFAULT_DISTANCE;
    /** 0 = with the player, 1 = globe. `globe` is where it is heading. */
    this.blend = 1;
    this.globe = true;
    /** The spot in the middle of the globe view, in radians. North is always up there. */
    this.lat = 0.4;
    this.lon = 0.25;
    this.facing = null;
    this.spinSpeed = new THREE.Vector2();
    this.idleSpin = 0;
    this.shake = 0;
    /** Pixels covered by menus, so the player stays in the visible part. */
    this.covered = { left: 0, right: 0, bottom: 0 };
    this.coveredNow = { left: 0, right: 0, bottom: 0 };
    this.size = new THREE.Vector2(1, 1);
  }

  /** @param {number} factor above 1 zooms out, below 1 zooms in */
  zoom(factor) {
    if (this.globe) {
      if (factor < 1) this.globe = false;
      return;
    }
    this.wanted = Math.max(CLOSEST, this.wanted * factor);
    if (this.wanted > FURTHEST) {
      this.wanted = FURTHEST * 0.55; // coming back lands at a comfortable height
      this.globe = true;
    }
  }

  /** Turn the globe with a finger or the mouse. */
  drag(dx, dy) {
    const k = 1.4 / Math.min(this.size.x, this.size.y);
    this.facing = null;
    this.spinSpeed.set(-dx * k * 20, dy * k * 20);
    this.lon -= dx * k;
    this.lat = clamp(this.lat + dy * k, -MOST_NORTH, MOST_NORTH);
  }

  /** Turn the globe until this place, in degrees, is in the middle. */
  face(lat, lon) {
    this.facing = [clamp(degToRad(lat), -1.1, 1.1), degToRad(lon)];
    this.spinSpeed.set(0, 0);
  }

  resize(width, height) {
    this.size.set(width, height);
  }

  #turnGlobe(dt, up) {
    if (this.blend === 0) {
      // Start above the player.
      this.lat = clamp(Math.asin(clamp(up.y, -1, 1)), -1.1, 1.1);
      this.lon = Math.atan2(up.x, up.z);
      if (!this.globe) this.facing = null;
    }
    this.lon += (this.spinSpeed.x + (calm?.matches ? 0 : this.idleSpin)) * dt;
    this.lat = clamp(this.lat + this.spinSpeed.y * dt, -MOST_NORTH, MOST_NORTH);
    this.spinSpeed.multiplyScalar(Math.exp(-dt * 5));
    if (this.facing) {
      const k = calm?.matches ? 1 : 1 - Math.exp(-dt * 2.6);
      const [lat, lon] = this.facing;
      this.lat += (lat - this.lat) * k;
      this.lon += Math.atan2(Math.sin(lon - this.lon), Math.cos(lon - this.lon)) * k; // the shortest way
    }
  }

  /**
   * @param {number} dt
   * @param {{up:number[], forward:number[]}} player
   * @param {number} radius of the planet
   */
  update(dt, player, radius) {
    const { camera } = this;
    const width = Math.max(1, this.size.x), height = Math.max(1, this.size.y);
    const cover = this.coveredNow;
    for (const side in cover) cover[side] += (this.covered[side] - cover[side]) * (1 - Math.exp(-dt * 10));
    const freeWidth = Math.max(80, width - cover.left - cover.right), freeHeight = Math.max(80, height - cover.bottom);
    const aspect = Math.max(0.3, freeWidth / (height - cover.bottom * 0.6));
    const up = new THREE.Vector3(...player.up);
    const forward = new THREE.Vector3(...player.forward);

    this.#turnGlobe(dt, up);
    this.distance += (this.wanted - this.distance) * (1 - Math.exp(-dt * 9));
    this.blend = clamp(this.blend + (this.globe ? dt : -dt) / (calm?.matches ? 0.01 : 1.5), 0, 1);
    const e = smooth(this.blend);

    // Close: behind and above the player.
    const t = Math.log(this.distance / CLOSEST) / Math.log(FURTHEST / CLOSEST);
    const pitch = degToRad(this.distance < DEFAULT_DISTANCE
      ? lerp(38, 58, (this.distance - CLOSEST) / (DEFAULT_DISTANCE - CLOSEST))
      : lerp(58, 78, (this.distance - DEFAULT_DISTANCE) / (FURTHEST - DEFAULT_DISTANCE)));
    const focus = up.clone().multiplyScalar(radius + lerp(1.5, 0.4, t));
    const near = focus.clone()
      .addScaledVector(up, Math.sin(pitch) * this.distance)
      .addScaledVector(forward, -Math.cos(pitch) * this.distance);
    const tanNear = clamp(0.66 / aspect, 0.56, 1.25);

    // Far: the whole globe, as large as fits in the part that is not covered.
    const far = new THREE.Vector3(Math.sin(this.lon) * Math.cos(this.lat), Math.sin(this.lat), Math.cos(this.lon) * Math.cos(this.lat));
    const tanFar = 0.34;
    const farDistance = radius / Math.sin(Math.atan((tanFar * 0.86 * Math.min(freeWidth, freeHeight)) / height));

    // Between the two, height changes evenly on a logarithmic scale and the
    // camera slowly turns until north is up.
    const from = near.clone().normalize();
    const north = northAt(from);
    const heading = Math.atan2(north.clone().cross(forward).dot(from), north.dot(forward));
    const direction = from.clone().applyQuaternion(new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(from, far), e));
    const heightNow = Math.exp(lerp(Math.log(near.length() - radius), Math.log(farDistance - radius), e));
    camera.position.copy(direction).multiplyScalar(radius + heightNow);
    camera.up.copy(northAt(direction)).applyAxisAngle(direction, heading * (1 - e));
    camera.lookAt(focus.multiplyScalar(1 - e));

    if (calm?.matches) this.shake = 0;
    if (this.shake > 0.001) {
      camera.position.addScaledVector(forward.cross(up), (Math.random() - 0.5) * this.shake).addScaledVector(up, (Math.random() - 0.5) * this.shake);
      this.shake *= Math.exp(-dt * 9);
    }
    camera.aspect = width / height;
    camera.fov = radToDeg(2 * Math.atan(lerp(tanNear, tanFar, e)));
    camera.near = lerp(0.5, 20, e);
    camera.far = farDistance + radius * 6;
    if (cover.left + cover.right + cover.bottom > 1) camera.setViewOffset(width, height, (cover.right - cover.left) / 2, cover.bottom / 2, width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    /** How much of the globe view is active, for everything that fades with it. */
    this.overview = smoothstep(this.blend, 0.25, 0.8);
  }
}
