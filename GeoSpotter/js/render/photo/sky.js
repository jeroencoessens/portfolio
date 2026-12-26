// The photo scene's sky: from the horizon's haze up to the zenith, with the real sun in it, or the moon; clouds by the weather, and stars at
// night. It's its own scene, drawn before everything else, and it travels with the camera, so it always looks infinitely far away.
//
// The dome's colours are worked out for every dot on the screen, with a grain finer than you can see. Painted on a small picture first, and the
// glow added on top of it, the sky round the sun had stripes, coloured squares and a green rim.

import * as THREE from 'three';
import { hex, mixHex } from '../../core/base/colour.js';
import { RAD, TAU } from '../../core/base/maths.js';
import { seeded } from '../base/noise.js';
import { blob, canvasTexture } from './textures.js';

const R = 160; // the clouds and the stars are this far from the camera
const CLOUDS = { clear: 10, cloudy: 26, rain: 30, storm: 30, snow: 26, fog: 0 };
const OVERCAST = ['rain', 'storm', 'snow', 'fog']; // no stars and no moon
const MOON_UP_DEG = 38;
const LOW_SUN_DEG = 10; // below this the sun is orange

// What shines in it: the colour of its disc and of its glow, how big the disc is and how far it glows (degrees from its middle), and how
// much of the sky's own colour that takes away.
const SUN = { disc: '#fffdf0', glow: '#fff5d6', size: 1.5, far: 26, most: 0.85 };
const LIGHTS = {
  sun: SUN,
  low: { ...SUN, glow: '#ffd4a3', size: 2, far: 38, most: 0.9 },
  veiled: { ...SUN, glow: null, size: 0, far: 36, most: 0.6 }, // behind the clouds it's only a lighter place: the horizon's own colour, halfway to white
  moon: { ...SUN, size: 0.9, far: 5, most: 0.35 },
  none: { ...SUN, size: 0, most: 0 },
};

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
uniform vec3 sky, horizon, disc, glow, light; // light: which way it is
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
      // Puffs with an edge, darker below: a soft one looks like the sun's glow, where the sun isn't. Whole ones: what runs off the picture is cut off straight.
      for (const [x, y, r] of [[54, 112, 42], [100, 78, 56], [152, 90, 54], [206, 114, 38], [128, 116, 44]]) blob(g, x, y, r, [[0, '#fff'], [0.9, '#fff'], [1, '#fff0']]);
      const shade = g.createLinearGradient(0, 60, 0, 160);
      shade.addColorStop(0, '#a4b2ba00');
      shade.addColorStop(1, '#a4b2ba99');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = shade;
      g.fillRect(0, 0, 256, 164);
    });
    this.cloud = { geometry: new THREE.PlaneGeometry(1, 1), material: new THREE.MeshBasicMaterial({ map: cloud, transparent: true, depthWrite: false, fog: false }) };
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
   * @param {{sun:{azimuth:number, altitude:number}, sunUp:boolean, weather?:string, seed:number}} o
   * @param {object} style  the sky and horizon colours (core/world/atmosphere.js backdropFor)
   */
  paint({ sun, sunUp, weather, seed }, { night, sky, horizon, skyFromDeg }) {
    const covered = OVERCAST.includes(weather);
    this.stars.visible = night && !covered;
    const shines = night ? (covered ? 'none' : 'moon') : covered || weather === 'cloudy' ? 'veiled' : sun.altitude < LOW_SUN_DEG ? 'low' : 'sun';
    const { disc, glow, ...numbers } = LIGHTS[shines];
    for (const [name, value] of Object.entries({ ...numbers, skyFrom: skyFromDeg })) this.uniforms[name].value = value;
    for (const [name, colour] of Object.entries({ disc, glow: glow ?? mixHex(horizon, '#ffffff', 0.5), sky, horizon })) this.uniforms[name].value.fromArray(hex(colour));
    if (!sunUp && !night) this.uniforms.size.value = 0; // it's under: only its glow is left
    // The sun just above the horizon at the lowest; the moon high, across the sky from where the sun went down.
    if (night) direction(sun.azimuth + 180, MOON_UP_DEG, this.uniforms.light.value);
    else direction(sun.azimuth, Math.max(1.5, sun.altitude), this.uniforms.light.value);
    this.brighten(0);
    this.#paintClouds(night ? 0 : CLOUDS[weather] ?? CLOUDS.clear, weather, horizon, seeded(seed + 17));
  }

  /** Clouds low around the horizon, with some of its colour: more and greyer in bad weather, none at night or in fog. */
  #paintClouds(count, weather, horizon, rnd) {
    this.clouds.clear();
    const grey = weather === 'rain' || weather === 'storm';
    const { material, geometry } = this.cloud;
    material.color.set(mixHex(grey ? '#aeb8c0' : weather === 'cloudy' || weather === 'snow' ? '#eef2f5' : '#ffffff', horizon, 0.4));
    material.opacity = 0.92;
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

  /** Lightning lights up the whole sky (0…1). */
  brighten(flash) {
    this.uniforms.flash.value = 1 + flash * 0.25;
  }

  update(dt, camera) {
    this.root.position.copy(camera.position);
    this.clouds.rotation.y += dt * 0.004;
  }
}
