// Weather in front of the lens in the photo scene: rain streaks or snowflakes that travel with the camera, and a
// storm's lightning (`flash`, which the viewfinder turns into light). Fog and haze are the scene's own fog.
// The Unity app's PhotoWeather.

import * as THREE from 'three';
import { clamp } from '../../core/base/maths.js';
import { mix } from '../../core/base/colour.js';
import { canvasTexture } from './textures.js';
import { repeat, seeded, smooth } from '../base/noise.js';

const DROPS = 600;
const BOX = { w: 16, h: 14, near: 1.2, far: 22 }; // reference metres in front of the camera

/** The drops: upright quads in the camera's own space (−z forward), spread wider with distance, like the view. */
function dropGeometry(width, minLen, maxLen) {
  const rnd = seeded(77);
  const pos = new Float32Array(DROPS * 12);
  const uv = new Float32Array(DROPS * 8);
  const col = new Float32Array(DROPS * 16);
  const idx = [];
  for (let i = 0; i < DROPS; i++) {
    const z = BOX.near + (BOX.far - BOX.near) * rnd() ** 0.7;
    const spread = z / BOX.far;
    const x = (rnd() - 0.5) * BOX.w * (0.25 + spread);
    const y = (rnd() - 0.5) * BOX.h;
    const len = minLen + (maxLen - minLen) * rnd();
    const w = width * (0.7 + rnd() * 0.6) * (0.6 + spread);
    pos.set([x - w, y - len / 2, -z, x + w, y - len / 2, -z, x + w, y + len / 2, -z, x - w, y + len / 2, -z], i * 12);
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    const a = 0.5 + rnd() * 0.5;
    for (let k = 0; k < 4; k++) col.set([1, 1, 1, a], i * 16 + k * 4);
    const v = i * 4;
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** A white picture whose transparency is alpha(u, v). */
const alphaTexture = (w, h, alpha) =>
  canvasTexture(w, h, (g) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) img.data.set([255, 255, 255, Math.round(255 * clamp(alpha((x + 0.5) / w, (y + 0.5) / h)))], (y * w + x) * 4);
    g.putImageData(img, 0, 0);
  });

const look = (geometry, map) => ({ geometry, material: new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, fog: false }) });

export class LensWeather {
  constructor(scene) {
    this.rain = look(dropGeometry(0.016, 0.7, 1.3), alphaTexture(8, 64, (u, v) => (1 - (Math.abs(u - 0.5) * 2) ** 2) * Math.sin(v * Math.PI)));
    this.snow = look(dropGeometry(0.07, 0.07, 0.07), alphaTexture(32, 32, (u, v) => 1 - smooth(0.35, 1, Math.hypot(u - 0.5, v - 0.5) * 2)));
    this.fall = new THREE.Group();
    // Two copies above each other: as one falls out of view, the other follows.
    this.copies = [0, 1].map(() => new THREE.Mesh(this.rain.geometry, this.rain.material));
    for (const m of this.copies) {
      m.frustumCulled = false;
      m.renderOrder = 5;
      this.fall.add(m);
    }
    scene.add(this.fall);
    this.t = 0;
    this.y = 0;
    this.flash = 0; // a storm's lightning right now, 0…1
  }

  /** @param {object} s  the style (core/world/atmosphere.js backdropFor)  @param {number} scale  reference metres → scene metres */
  paint(s, scale) {
    this.fall.visible = s.raining || s.snowing;
    this.scale = scale;
    this.storm = s.storm;
    this.flash = 0;
    this.t = 0;
    this.nextFlash = 2.5;
    if (!this.fall.visible) return;
    const kind = s.snowing ? this.snow : this.rain;
    for (const m of this.copies) Object.assign(m, kind);
    const c = s.snowing ? [1, 1, 1] : [0.85, 0.9, 0.95];
    kind.material.color.setRGB(...(s.night ? mix(c, [0.45, 0.52, 0.7], 0.5) : c), THREE.SRGBColorSpace);
    kind.material.opacity = s.snowing ? 0.9 : s.storm ? 0.42 : 0.3;
    this.speed = s.snowing ? 1.6 : s.storm ? 15 : 11;
    this.drift = s.snowing ? 0.6 : 0;
  }

  update(dt, camera) {
    if (!this.fall.visible) return;
    this.t += dt;
    this.fall.position.copy(camera.position);
    this.fall.quaternion.copy(camera.quaternion);
    this.fall.scale.setScalar(this.scale);
    this.y = repeat(this.y + dt * this.speed, BOX.h);
    this.copies.forEach((m, i) => m.position.set(this.drift * Math.sin(this.t * 0.7), i * BOX.h - this.y, 0));
    if (this.storm && this.t >= this.nextFlash) {
      this.flash = 1;
      this.nextFlash = this.t + 4 + Math.random() * 6;
    }
    this.flash = Math.max(0, this.flash - dt * 3.5);
  }
}
