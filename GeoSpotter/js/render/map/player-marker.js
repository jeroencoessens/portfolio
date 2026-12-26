// You on the map: the avatar (MARKS.explorer in data/models/models.js), the range you can reach, and how sure the GPS is.

import * as THREE from 'three';
import { CONFIG } from '../../config.js';
import { DISC } from './decals.js';
import { MARKS } from '../models/model-kit.js';
import { Model } from '../models/model.js';

const RANGE_LINE_M = 0.7;
const SHADOW = 2.25; // its radius, in the model's own units

export class PlayerMarker {
  constructor(scene) {
    this.baseScale = CONFIG.PLAYER.scale * CONFIG.RENDER.WORLD_SCALE;
    const { root, body } = new Model(MARKS.explorer, { tint: CONFIG.PLAYER.bodyColor });
    Object.assign(this, { root, body });
    scene.add(root);

    this.rangeM = CONFIG.PROXIMITY.RADIUS_M;
    this.accuracyM = 0;
    this.moving = false;
    this.colors = { range: new THREE.Color(CONFIG.COLORS.PLAYER_RANGE_RING), accuracy: new THREE.Color(CONFIG.COLORS.ACCURACY_CIRCLE) };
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
    this.body.position.y = this.moving ? Math.abs(Math.sin(t * 9)) * 0.35 : this.body.position.y * 0.85; // it bobs while you walk
    if (this.accuracyM) decals.add(x, y, z, this.accuracyM, this.colors.accuracy, 0.12, DISC);
    decals.add(x, y, z, this.rangeM, this.colors.range, 0.12, DISC);
    decals.add(x, y, z, this.rangeM, this.colors.range, 0.75, 1 - RANGE_LINE_M / this.rangeM);
    decals.shadow(x, y, z, SHADOW * k);
  }
}
