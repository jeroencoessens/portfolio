// The see-through canvas over a page that film, pouches and canisters are on (ui/rolls/roll-view.js). Measured in frames: a
// frame is 1 wide, (0, 0) is the middle of the screen. It draws only when something moved. It has a WebGL context of its own,
// so whoever opens it has to close it.

import * as THREE from 'three';
import { PITCH } from './layout.js';

const FOV = 30;
/** calm.matches: somebody who'd rather have things stand still. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage {
  /** @param {HTMLElement} holder  the canvas fills it. foot: how much of its bottom has to stay free (pixels): the round X */
  constructor(holder, { foot = 0, onFit = () => {} } = {}) {
    this.holder = holder;
    this.footPx = foot;
    this.onFit = onFit;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shaders work in the screen's own colours
    holder.append(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    this.movers = new Set(); // {update(seconds): boolean (something moved)}
    this.dirty = true;
    this.#fit();
    addEventListener('resize', this.#fitAgain);
    this.last = performance.now();
    this.next = requestAnimationFrame(this.#step);
  }

  #fitAgain = () => {
    this.#fit();
    this.onFit();
  };

  #step = (now) => {
    this.next = requestAnimationFrame(this.#step);
    this.#move(Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    if (this.dirty) this.#draw();
  };

  #move(dt) {
    for (const m of this.movers) if (m.update(dt)) this.dirty = true;
  }

  #draw() {
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
  }

  /** For tests: skip ahead (a page in the background gets few frames). */
  run(seconds) {
    for (let t = 0; t < seconds; t += 1 / 60) this.#move(1 / 60);
    this.#draw();
  }

  #fit() {
    const { clientWidth: w, clientHeight: h } = this.holder;
    this.px = Math.min(w * 0.77, (h * 0.47) / PITCH); // pixels per unit
    this.w = w / this.px;
    this.h = h / this.px;
    this.foot = this.footPx / this.px;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 0, this.h / 2 / Math.tan((FOV * Math.PI) / 360));
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  /** A point on the screen (pixels) in units. */
  at(x, y) {
    const r = this.holder.getBoundingClientRect();
    return { x: (x - r.left - r.width / 2) / this.px, y: (r.top + r.height / 2 - y) / this.px };
  }

  /** Where a height is on the screen: pixels from its top. */
  screenY(y) {
    return this.holder.clientHeight / 2 - y * this.px;
  }

  /** Let go of the graphics card. What's shared between stages (a plane, the grease pencil) is made ready for the next one. */
  close() {
    cancelAnimationFrame(this.next);
    removeEventListener('resize', this.#fitAgain);
    this.movers.clear();
    this.scene.traverse(({ geometry, material }) => {
      geometry?.dispose();
      for (const { value } of Object.values(material?.uniforms || {})) if (value?.isTexture) value.dispose();
      material?.map?.dispose();
      material?.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/** A value that follows another one like a weight on a spring. stiff: how fast; damp: 1 = without swinging. */
export function spring(s, dt, stiff, damp) {
  for (let left = dt; left > 0; left -= 1 / 120) {
    const t = Math.min(left, 1 / 120);
    s.v += ((s.to - s.x) * stiff * stiff - 2 * damp * stiff * s.v) * t;
    s.x += s.v * t;
  }
  if (Math.abs(s.to - s.x) < 1e-4 && Math.abs(s.v) < 1e-3) {
    const moved = s.x !== s.to;
    s.x = s.to;
    s.v = 0;
    return moved;
  }
  return true;
}
