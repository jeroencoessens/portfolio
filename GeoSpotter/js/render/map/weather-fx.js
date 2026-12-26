// Falling weather on the map: rain streaks (heavier in a storm) and drifting snowflakes, in a box that
// follows you (data/world/atmosphere.js FALLING). The GPU moves them, so they cost one draw call and no work per
// frame. Fog, grey skies and wet or snowy ground come from the map's palette.

import * as THREE from 'three';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';

const { WIDE, HIGH: H, COLOR, RAIN, SNOW } = ATMOSPHERE.FALLING;
const R = WIDE / 2;
/** A number as GLSL wants it: 55 → 55.0 */
const glsl = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

const rnd = () => Math.random() * 2 - 1;

export class WeatherFX {
  constructor(scene) {
    this.scene = scene;
    this.kind = null;
    this.obj = null;
    this.time = { value: 0 };
  }

  /** 'rain' | 'storm' | 'snow' | anything else (= nothing falling). */
  set(weather) {
    const kind = weather === 'snow' || RAIN[weather] ? weather : null;
    if (kind === this.kind) return;
    this.kind = kind;
    this.obj?.removeFromParent();
    this.obj?.geometry.dispose();
    this.obj?.material.dispose();
    this.obj = kind ? (kind === 'snow' ? this.#snow() : this.#rain(RAIN[kind])) : null;
    if (!this.obj) return;
    this.obj.frustumCulled = false;
    this.obj.renderOrder = 5;
    this.scene.add(this.obj);
  }

  #material(vertexShader, fragmentShader, uniforms) {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader, fragmentShader, uniforms: { uTime: this.time, ...uniforms } });
  }

  #rain({ DROPS: n, OPACITY, SPEED, DRIFT, STREAK }) {
    const position = new Float32Array(n * 6); // two ends per streak, starting at the same spot
    const end = new Float32Array(n * 2); // 0 = its head, 1 = its tail
    for (let i = 0; i < n; i++) {
      const at = [rnd() * R, Math.random() * H, rnd() * R];
      position.set([...at, ...at], i * 6);
      end[i * 2 + 1] = 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('end', new THREE.BufferAttribute(end, 1));
    const vertex = /* glsl */ `
attribute float end;
uniform float uTime;
uniform vec3 uFall; // speed, drift, streak length
void main() {
  vec3 p = position;
  p.x = mod(p.x + uFall.y * uTime + ${glsl(R)}, ${glsl(WIDE)}) - ${glsl(R)} - end * uFall.y * 0.06;
  p.y = mod(p.y - uFall.x * uTime, ${glsl(H)}) - end * uFall.z;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
    const fragment = /* glsl */ `
uniform vec4 uColor;
void main() {
  gl_FragColor = uColor;
  #include <colorspace_fragment>
}`;
    const { r, g, b } = new THREE.Color(COLOR);
    return new THREE.LineSegments(geo, this.#material(vertex, fragment, { uFall: { value: new THREE.Vector3(SPEED, DRIFT, STREAK) }, uColor: { value: new THREE.Vector4(r, g, b, OPACITY) } }));
  }

  #snow() {
    const position = Float32Array.from({ length: SNOW.FLAKES * 3 }, (_, i) => (i % 3 === 1 ? Math.random() * H : rnd() * R));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    const vertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
void main() {
  vec3 p = position;
  float own = fract(p.x * 7.31 + p.z * 3.17); // each flake a little different
  p.y = mod(p.y - uTime * (${glsl(SNOW.SPEED)} + own * ${glsl(SNOW.SPEED_MORE)}), ${glsl(H)});
  p.x += sin(uTime * 0.8 + own * 40.0) * ${glsl(SNOW.SWAY)};
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize;
}`;
    const fragment = /* glsl */ `
void main() {
  gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0 - smoothstep(0.4, 1.0, length(gl_PointCoord - 0.5) * 2.0));
}`;
    return new THREE.Points(geo, this.#material(vertex, fragment, { uSize: { value: SNOW.SIZE * Math.min(window.devicePixelRatio || 1, 2) } }));
  }

  /**
   * @param {THREE.Vector3} center  where you are in the scene
   * @param {boolean} visible  hidden when zoomed far out (the box would look like a small cloud)
   */
  update(dt, center, visible) {
    if (!this.obj) return;
    this.time.value += dt;
    this.obj.visible = visible;
    this.obj.position.copy(center);
  }
}
