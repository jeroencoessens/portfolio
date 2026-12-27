// The photo scene's sky: the sun or the moon, clouds, and stars at night. A scene of its own, drawn before everything else, that travels with the camera.
// The dome's colours are worked out per pixel, with a grain finer than you can see: a gradient on a small picture has too few steps, and gets stripes.

import * as THREE from 'three';
import { hex } from '../../core/base/colour.js';
import { RAD, TAU } from '../../core/base/maths.js';
import { skyOf } from '../../core/world/atmosphere.js';
import { ATMOSPHERE } from '../../data/world/atmosphere.js';
import { seeded } from '../base/noise.js';
import { blob, canvasTexture } from './textures.js';

const R = 160; // the clouds and the stars are this far from the camera

/** Compass direction and height (degrees) → a direction in the scene (north = −z). */
export function direction(azimuth, altitude, out = new THREE.Vector3()) {
  const az = azimuth * RAD;
  const alt = altitude * RAD;
  return out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}

const DOME = {
  side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `
varying vec3 way;
void main() {
  way = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragmentShader: `
uniform vec3 sky, horizon, disc, glow, light; // light: its direction
uniform float skyFrom, size, far, most, flash;
varying vec3 way;
void main() {
  vec3 to = normalize(way);
  vec3 c = mix(horizon, sky, clamp(degrees(asin(to.y)) / skyFrom, 0.0, 1.0));
  float off = degrees(2.0 * asin(min(1.0, distance(to, light) / 2.0)));
  c = mix(c, glow, most * pow(1.0 - min(off / far, 1.0), 3.0));
  if (size > 0.0) c = mix(disc, c, smoothstep(size - 0.15, size + 0.15, off));
  float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
  gl_FragColor = vec4(c * flash + (grain - 0.5) / 255.0, 1.0);
}`,
};

export class PhotoSky {
  constructor() {
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.scene.add(this.root);

    const uniforms = {};
    for (const name of ['sky', 'horizon', 'disc', 'glow', 'light']) uniforms[name] = { value: new THREE.Vector3() };
    for (const name of ['skyFrom', 'size', 'far', 'most', 'flash']) uniforms[name] = { value: 1 };
    this.uniforms = uniforms;
    this.dome = new THREE.Mesh(new THREE.BoxGeometry(R, R, R), new THREE.ShaderMaterial({ ...DOME, uniforms }));
    this.dome.renderOrder = -10;

    this.stars = this.#makeStars();
    this.clouds = new THREE.Group();
    const cloud = canvasTexture(256, 164, (g) => {
      // Puffs with an edge: a soft one looks like the sun's glow. All inside the picture, or it cuts them off straight.
      for (const [x, y, r] of [[54, 112, 42], [100, 78, 56], [152, 90, 54], [206, 114, 38], [128, 116, 44]]) blob(g, x, y, r, [[0, '#fff'], [0.9, '#fff'], [1, '#fff0']]);
      const shade = g.createLinearGradient(0, 60, 0, 160);
      shade.addColorStop(0, '#a4b2ba00');
      shade.addColorStop(1, '#a4b2ba99');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = shade;
      g.fillRect(0, 0, 256, 164);
    });
    this.cloud = { geometry: new THREE.PlaneGeometry(1, 1), material: new THREE.MeshBasicMaterial({ map: cloud, transparent: true, opacity: 0.92, depthWrite: false, fog: false }) };
    this.root.add(this.dome, this.stars, this.clouds);
  }

  #makeStars() {
    const rnd = seeded(42);
    const pos = [];
    for (let i = 0; i < 700; i++) {
      const az = rnd() * TAU;
      const el = Math.asin(0.08 + rnd() * 0.92);
      pos.push(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, -Math.cos(az) * Math.cos(el) * R);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false }));
    stars.renderOrder = -9;
    return stars;
  }

  /**
   * @param {{sun:{azimuth:number, altitude:number}, sunUp:boolean, daylight:string, weather?:string, seed:number}} o
   * @param {object} style  the sky and horizon colours (core/world/atmosphere.js backdropFor)
   */
  paint(o, { sky, horizon, skyFromDeg }) {
    const { stars, clouds, cloudColor, azimuth, altitude, disc, glow, size, far, most } = skyOf(o, horizon, ATMOSPHERE);
    const u = this.uniforms;
    for (const [name, value] of Object.entries({ size, far, most, skyFrom: skyFromDeg })) u[name].value = value;
    for (const [name, colour] of Object.entries({ disc, glow, sky, horizon })) u[name].value.fromArray(hex(colour));
    direction(azimuth, altitude, u.light.value);
    this.stars.visible = stars;
    this.brighten(0);
    this.#paintClouds(clouds, cloudColor, seeded(o.seed + 17));
  }

  #paintClouds(count, color, rnd) {
    this.clouds.clear();
    const { material, geometry } = this.cloud;
    material.color.set(color);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geometry, material);
      m.renderOrder = -8;
      direction(rnd() * 360, 4 + rnd() * 10, m.position).multiplyScalar(R);
      const w = 18 + rnd() * 28;
      m.scale.set(w, w * (0.49 + rnd() * 0.23), 1);
      m.lookAt(0, m.position.y, 0);
      this.clouds.add(m);
    }
  }

  /** flash: lightning, 0…1. */
  brighten(flash) {
    this.uniforms.flash.value = 1 + flash * 0.25;
  }

  update(dt, camera) {
    this.root.position.copy(camera.position);
    this.clouds.rotation.y += dt * 0.004;
  }
}
