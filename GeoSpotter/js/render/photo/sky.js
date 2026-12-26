// The photo scene's sky: a dome from the horizon's haze up to the zenith, the real sun with its glare, clouds by
// the weather, and stars and a moon at night. It's its own scene, drawn before everything else, and it travels with
// the camera, so it always looks infinitely far away.

import * as THREE from 'three';
import { RAD, TAU } from '../../core/base/maths.js';
import { seeded } from '../base/noise.js';
import { blob, blobTexture, canvasTexture } from './textures.js';

const R = 160; // the dome, the sun and the clouds are this far from the camera
const CLOUDS = { clear: 5, cloudy: 13, rain: 15, storm: 15, snow: 13, fog: 0 };
const MOON_UP_DEG = 38;
const LOW_SUN_DEG = 10; // below this the sun is orange

/** Compass direction and height (degrees) → a direction in the scene (north = −z). */
export function direction(azimuth, altitude, out = new THREE.Vector3()) {
  const az = azimuth * RAD;
  const alt = altitude * RAD;
  return out.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
}

/** A flat picture in the sky. */
const flat = (map, order, extra = {}) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, ...extra }));
  m.renderOrder = order;
  return m;
};

export class PhotoSky {
  constructor() {
    this.scene = new THREE.Scene();
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.canvas = document.createElement('canvas');
    this.canvas.width = 4;
    this.canvas.height = 256;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(R + 20, 32, 16), new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.dome.renderOrder = -10;

    this.sun = flat(
      blobTexture([[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,255,240,1)'], [0.2, 'rgba(255,240,200,0.45)'], [0.55, 'rgba(255,220,170,0.12)'], [1, 'rgba(255,220,170,0)']]),
      -9,
      { blending: THREE.AdditiveBlending }
    );
    this.moon = flat(blobTexture([[0, 'rgba(255,250,232,1)'], [0.45, 'rgba(255,250,232,1)'], [0.62, 'rgba(255,250,232,0.25)'], [1, 'rgba(255,250,232,0)']]), -9);
    this.moon.scale.setScalar(9);
    this.stars = this.#makeStars();
    this.clouds = new THREE.Group();
    this.cloud = flat(
      canvasTexture(256, 164, (g) => {
        // Whole blobs only: one that runs off the picture gives the cloud a straight edge.
        for (const [x, y, r] of [[77, 97, 67], [128, 82, 82], [179, 95, 61], [108, 105, 56], [154, 108, 56]])
          blob(g, x, y, r, [[0, 'rgba(255,255,255,0.95)'], [0.55, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
      }),
      -8
    );
    this.root.add(this.dome, this.sun, this.moon, this.stars, this.clouds);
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
   * @param {{sun:{azimuth:number, altitude:number}, weather?:string, seed:number}} o
   * @param {object} style  the sky and horizon colours (core/world/atmosphere.js backdropFor)
   */
  paint({ sun, weather, seed }, style) {
    const { night } = style;
    this.#paintDome(style);
    this.brighten(0);
    const low = sun.altitude < LOW_SUN_DEG;
    this.sun.visible = sun.altitude > -3;
    direction(sun.azimuth, Math.max(1.5, sun.altitude), this.sun.position).multiplyScalar(R); // just above the horizon at the lowest
    this.sun.material.color.set(low ? '#ffc58a' : '#fff4d6');
    this.sun.scale.setScalar(low ? 58 : 44);
    // Fog and rain hide the stars and the moon: high, across the sky from where the sun went down.
    this.stars.visible = this.moon.visible = night && !['fog', 'rain', 'storm'].includes(weather);
    direction(sun.azimuth + 180, MOON_UP_DEG, this.moon.position).multiplyScalar(R);
    this.moon.lookAt(0, 0, 0);
    this.#paintClouds(night ? 0 : CLOUDS[weather] ?? 6, weather, seeded(seed + 17));
  }

  /** The zenith's colour down to `skyFromDeg` above the horizon, fading into the horizon's (the haze has it too, so the far hills melt in). */
  #paintDome(style) {
    const g = this.canvas.getContext('2d');
    const { height } = this.canvas;
    const grad = g.createLinearGradient(0, 0, 0, height); // the top row = the zenith, the middle = the horizon
    grad.addColorStop(0, style.sky);
    grad.addColorStop((90 - style.skyFromDeg) / 180, style.sky);
    grad.addColorStop(0.5, style.horizon);
    grad.addColorStop(1, style.horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, this.canvas.width, height);
    this.texture.needsUpdate = true;
  }

  /** Clouds low around the horizon: more and greyer in bad weather, none at night or in fog. */
  #paintClouds(count, weather, rnd) {
    this.clouds.clear();
    const grey = weather === 'rain' || weather === 'storm';
    const { material, geometry } = this.cloud;
    material.color.set(grey ? '#aeb8c0' : weather === 'cloudy' || weather === 'snow' ? '#eef2f5' : '#ffffff');
    material.opacity = grey ? 0.95 : 0.85;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geometry, material);
      m.renderOrder = this.cloud.renderOrder;
      direction(rnd() * 360, 2 + rnd() * 16, m.position).multiplyScalar(R);
      const w = 40 + rnd() * 50;
      m.scale.set(w, w * (0.49 + rnd() * 0.23), 1);
      m.lookAt(0, m.position.y, 0);
      this.clouds.add(m);
    }
  }

  /** Lightning lights up the whole sky (0…1). */
  brighten(flash) {
    this.dome.material.color.setScalar(1 + flash * 0.7);
  }

  update(dt, camera) {
    this.root.position.copy(camera.position);
    this.sun.quaternion.copy(camera.quaternion);
    this.clouds.rotation.y += dt * 0.004;
  }
}
