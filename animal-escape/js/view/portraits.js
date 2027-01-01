/** Pictures of the animals for the cards, taken once with the same models and light as in the world. */
import * as THREE from 'three';
import { TONES, toneOf } from '../config/look.js';
import { KINDS, beast, sizeOf } from './animals.js';
import { shape } from './bend.js';
import { Copies } from './copies.js';
import { material, uniforms } from './materials.js';

const SIZE = 224;
/** Nothing of the world around it: no haze, no lanterns, no shadows of clouds. */
const STILL = { mist: 0, lamps: 0, clouds: 0, focus: 0, time: 0 };

export class Portraits {
  /** @param {THREE.WebGLRenderer} renderer */
  constructor(renderer) {
    this.renderer = renderer;
    this.pictures = new Map();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
    const sun = new THREE.DirectionalLight('#fff0d2', 3.3);
    sun.position.set(-3, 5, 6);
    this.scene.add(sun, new THREE.HemisphereLight('#c6d2f0', '#c9ad82', 2.1));
    this.material = material(['BEAST', 'RIM']);
    this.target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: THREE.LinearSRGBColorSpace });
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = SIZE;
  }

  #key = ({ kind, young = false, n, crowned = false }) => `${kind} ${young} ${toneOf(n)} ${crowned}`;
  has(who) {
    return this.pictures.has(this.#key(who));
  }
  /** @param {{kind:string, young?:boolean, n?:number}} who @returns {string} the address of a picture with a clear background */
  of(who) {
    const key = this.#key(who);
    if (!this.pictures.has(key)) this.pictures.set(key, this.#take(who));
    return this.pictures.get(key);
  }

  #take({ kind, young = false, n, crowned = false }) {
    const geometry = beast(kind).clone(), copies = new Copies(geometry, this.material, 1, { casts: false, takes: false });
    const own = (...list) => new THREE.InstancedBufferAttribute(new Float32Array(list), 4), { neck, hip } = KINDS[kind];
    geometry.setAttribute('gait', own(0, 0, 0, 0));
    geometry.setAttribute('mood', own(0, 0, 0, 0.1));
    geometry.setAttribute('neck', own(...neck, hip));
    const size = sizeOf(kind, young);
    copies.put(0, { x: 0, h: 0, along: 0, turn: -0.42, size });
    copies.look.setXYZW(0, 1, 1, toneOf(n) + (crowned ? TONES.length : 0), 0);
    this.scene.add(copies.object);
    // The head in the middle, and as large as it fits.
    const { tall } = geometry.userData, high = tall * size;
    const middle = new THREE.Vector3(...neck).multiplyScalar(size).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.42);
    const top = high + (crowned ? 0.1 : 0) * size, wide = Math.max(0.62 * high, 0.55);
    const look = new THREE.Vector3(middle.x * 0.8, top - wide * 0.86, middle.z * 0.5);
    this.camera.position.set(look.x - 0.4, look.y + 0.5, look.z + (wide * 2.15) / (2 * Math.tan(THREE.MathUtils.degToRad(11))));
    this.camera.lookAt(look);
    this.camera.updateMatrixWorld();

    const { renderer } = this, before = Object.fromEntries(Object.keys(STILL).map((name) => [name, uniforms[name].value]));
    const ball = uniforms.bend.value.w, { autoClear } = renderer, clear = renderer.getClearAlpha();
    const shadows = renderer.shadowMap.enabled;
    for (const [name, value] of Object.entries(STILL)) uniforms[name].value = value;
    const skylight = uniforms.skylight.value.clone();
    uniforms.skylight.value.set('#bcd4f0');
    shape(0);
    renderer.shadowMap.enabled = false;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const pixels = new Uint8Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(this.target, 0, 0, SIZE, SIZE, pixels);
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(clear);
    renderer.autoClear = autoClear;
    renderer.shadowMap.enabled = shadows;
    for (const [name, value] of Object.entries(before)) uniforms[name].value = value;
    uniforms.skylight.value.copy(skylight);
    shape(ball);
    this.scene.remove(copies.object);
    copies.dispose();

    const context = this.canvas.getContext('2d'), image = context.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) image.data.set(pixels.subarray(y * SIZE * 4, (y + 1) * SIZE * 4), (SIZE - 1 - y) * SIZE * 4);
    context.putImageData(image, 0, 0);
    return this.canvas.toDataURL('image/png');
  }
}
