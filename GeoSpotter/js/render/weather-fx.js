// Falling weather in 3D: rain streaks (heavier in a storm) and drifting snowflakes, in a box
// that follows the player. Cheap: one LineSegments or Points object, updated on the CPU.
// Fog, grey skies and wet or snowy ground come from the map palette (map-style.js).

import * as THREE from 'three';

const R = 75; // half-width of the box around the player (m)
const H = 55; // height of the box (m)

function flakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.8)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export class WeatherFX {
  constructor(scene) {
    this.scene = scene;
    this.kind = null;
    this.obj = null;
    this.t = 0;
  }

  /** 'rain' | 'storm' | 'snow' | anything else (= nothing falling). */
  set(kind) {
    const k = kind === 'rain' || kind === 'storm' || kind === 'snow' ? kind : null;
    if (k === this.kind) return;
    this.kind = k;
    if (this.obj) {
      this.scene.remove(this.obj);
      this.obj.geometry.dispose();
      this.obj.material.dispose();
      this.obj = null;
    }
    if (!k) return;
    if (k === 'snow') {
      const n = 1800;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) pos.set([(Math.random() * 2 - 1) * R, Math.random() * H, (Math.random() * 2 - 1) * R], i * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.obj = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ size: 4 * dpr, sizeAttenuation: false, map: flakeTexture(), transparent: true, depthWrite: false, color: '#ffffff' })
      );
    } else {
      const n = k === 'storm' ? 2400 : 1400;
      const pos = new Float32Array(n * 6); // two points per streak
      for (let i = 0; i < n; i++) {
        const x = (Math.random() * 2 - 1) * R;
        const y = Math.random() * H;
        const z = (Math.random() * 2 - 1) * R;
        pos.set([x, y, z, x, y - 1.3, z], i * 6);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#cfe0ee', transparent: true, opacity: k === 'storm' ? 0.7 : 0.5, depthWrite: false }));
    }
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 5;
    this.scene.add(this.obj);
  }

  /**
   * @param {number} dt
   * @param {{x:number, y:number, z:number}} center  player position in scene metres
   * @param {boolean} visible  hide when zoomed far out (the box would look like a small cloud)
   */
  update(dt, center, visible) {
    if (!this.obj) return;
    this.obj.visible = visible;
    if (!visible) return;
    this.t += dt;
    // The particles live in box coordinates; the object moves with the player.
    this.obj.position.set(center.x, center.y, center.z);
    const a = this.obj.geometry.attributes.position;
    const p = a.array;
    if (this.kind === 'snow') {
      for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= dt * (1.2 + (i % 7) * 0.12);
        p[i] += Math.sin(this.t * 0.8 + i) * dt * 0.6;
        if (p[i + 1] < 0) p[i + 1] += H;
      }
    } else {
      const v = this.kind === 'storm' ? 26 : 19;
      const drift = this.kind === 'storm' ? 6 : 2.5;
      for (let i = 0; i < p.length; i += 6) {
        p[i + 1] -= v * dt;
        p[i] += drift * dt;
        if (p[i + 1] < 0) p[i + 1] += H;
        if (p[i] > R) p[i] -= 2 * R;
        p[i + 3] = p[i] - drift * 0.06;
        p[i + 4] = p[i + 1] - (this.kind === 'storm' ? 1.8 : 1.3);
        p[i + 5] = p[i + 2];
      }
    }
    a.needsUpdate = true;
  }
}
