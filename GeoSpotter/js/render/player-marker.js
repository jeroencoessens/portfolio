// You on the map: the avatar (body, head, a cap whose visor points where you face), the range you can
// reach, and how sure the GPS is.

import * as THREE from 'three';
import { DISC } from './decals.js';
import { toon } from './toon.js';

const SKIN = '#ffd8b8';
const RANGE_LINE_M = 0.7;

export class PlayerMarker {
  constructor(scene, cfg) {
    const P = cfg.PLAYER;
    this.baseScale = P.scale * cfg.RENDER.WORLD_SCALE;
    this.root = new THREE.Group();
    this.body = new THREE.Group(); // bobs while walking
    this.root.add(this.body);
    const main = toon(P.bodyColor);
    const accent = toon(P.accentColor);
    const put = (geometry, material, x, y, z) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      this.body.add(m);
    };
    put(new THREE.CapsuleGeometry(0.85, 1.5, 4, 12), main, 0, 1.7, 0);
    put(new THREE.SphereGeometry(0.85, 18, 14), toon(SKIN), 0, 3.55, 0); // head
    put(new THREE.SphereGeometry(0.9, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), main, 0, 3.65, 0); // cap
    put(new THREE.BoxGeometry(1.1, 0.12, 0.9), accent, 0, 3.68, -0.95); // visor
    put(new THREE.BoxGeometry(1.1, 1.2, 0.5), accent, 0, 2, 0.85); // backpack

    // A flat arrow on the ground, pointing where you face.
    const arrow = new THREE.Shape([new THREE.Vector2(0, -3.6), new THREE.Vector2(1.1, -2.2), new THREE.Vector2(-1.1, -2.2)]);
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(arrow).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })
    );
    mesh.position.y = 0.1;
    this.root.add(mesh);
    scene.add(this.root);

    this.rangeM = cfg.PROXIMITY.RADIUS_M;
    this.accuracyM = 0;
    this.moving = false;
    this.colors = { range: new THREE.Color(cfg.COLORS.PLAYER_RANGE_RING), accuracy: new THREE.Color(cfg.COLORS.ACCURACY_CIRCLE) };
  }

  /**
   * @param {{x:number, y:number, z:number}} at  scene metres
   * @param {number|null} headingDeg  clockwise from north
   * @param {number} accuracyM  0 hides the accuracy disc
   */
  place(at, headingDeg, moving, accuracyM) {
    this.root.position.set(at.x, at.y, at.z);
    if (headingDeg !== null) this.root.rotation.y = (-headingDeg * Math.PI) / 180;
    this.moving = moving;
    this.accuracyM = Number.isFinite(accuracyM) ? accuracyM : 0;
  }

  update(t, zoom, decals) {
    const { x, y, z } = this.root.position;
    const k = this.baseScale * zoom;
    this.root.scale.setScalar(k);
    this.body.position.y = this.moving ? Math.abs(Math.sin(t * 9)) * 0.35 : this.body.position.y * 0.85;
    if (this.accuracyM) decals.add(x, y, z, this.accuracyM, this.colors.accuracy, 0.12, DISC);
    decals.add(x, y, z, this.rangeM, this.colors.range, 0.12, DISC);
    decals.add(x, y, z, this.rangeM, this.colors.range, 0.75, 1 - RANGE_LINE_M / this.rangeM);
    decals.shadow(x, y, z, 2.25 * k);
  }
}
