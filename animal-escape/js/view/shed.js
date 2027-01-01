/**
 * Inside a shed at night. Nine hatches, a window with the moon, and straw on the floor where everybody gathers that
 * you let out. It is a small scene of its own, drawn instead of the world, with the same materials and light.
 */
import * as THREE from 'three';
import { ICONS } from '../config/icons.js';
import { FARM, WOOD } from '../config/look.js';
import { hash, pick } from '../sim/random.js';
import { beast } from './animals.js';
import { shape } from './bend.js';
import { Copies } from './copies.js';
import { Herd } from './herd.js';
import { material, mesh, uniforms } from './materials.js';
import { EASE } from './motions.js';
import { model } from './shapes.js';
import { signShapes } from './signs.js';

const WIDE = 1.96, HIGH = 1.86, LOW = 1.72;
/** The middle of a hatch. @param {number} i 0 to 8, from the top left */
const hatch = (i) => ({ x: ((i % 3) - 1) * WIDE, y: LOW + (2 - Math.floor(i / 3)) * HIGH });
const HOLE = { wide: 1.5, high: 1.42, deep: 1.5 };
const NIGHT = {
  mist: 0.004, lamps: 1, clouds: 0, focus: 0,
  haze: new THREE.Color('#1c1826'), shine: new THREE.Color('#1c1826'), skylight: new THREE.Color('#8fa6e8'),
};
/** Where somebody stands who just came out. */
const FLOOR = [[1, 2.5], [-0.3, 2.3], [2.1, 2.7], [0.45, 3.7], [1.65, 3.9], [-1.5, 2.1], [-0.5, 3.5]];

const walls = () => model((s) => {
  const top = LOW + 2.5 * HIGH + 0.14, low = LOW - HIGH / 2, side = 1.5 * WIDE;
  // The wall is made of the posts and beams between the hatches, and boards around them.
  for (let i = 0; i <= 3; i++) {
    s.box(WIDE - HOLE.wide, top + 0.06, 0.34, '#8a4a38', { at: [-side + i * WIDE, 0, 0], edge: 0.05, vary: 0.02 });
    s.box(side * 2, HIGH - HOLE.high, 0.3, '#7d4232', { at: [0, low + i * HIGH - (HIGH - HOLE.high) / 2, 0], edge: 0.04, vary: 0.02 });
  }
  for (let i = 0; i < 16; i++) {
    for (const way of [-1, 1]) s.box(0.62, 12, 0.24, i % 2 ? '#713a2e' : '#7c4133', { at: [way * (side + 0.53 + i * 0.64), 0, -0.04], edge: 0.03, vary: 0.03 });
  }
  for (let i = 0; i < 10; i++) s.box(0.6, 6, 0.24, i % 2 ? '#713a2e' : '#7c4133', { at: [-2.84 + i * 0.63, top, -0.06], edge: 0.03, vary: 0.03 });
  // Beams of the roof.
  s.box(26, 0.4, 0.5, WOOD.deep, { at: [0, top + 0.1, 0.25], edge: 0.06 });
  for (const way of [-1, 1]) {
    s.box(0.42, 9, 0.44, WOOD.deep, { at: [way * 5.4, top - 0.2, 0.3], turn: [0, 0, way * 0.86], edge: 0.06 });
    s.box(0.36, 14, 0.4, WOOD.deep, { at: [way * (side + 0.8), 0, 0.3], edge: 0.06 });
  }
  // A round window.
  s.add(new THREE.TorusGeometry(1.02, 0.13, 8, 28), WOOD.dark, { at: [0, top + 1.95, 0.16], vary: 0.02 });
  s.add(new THREE.CylinderGeometry(1, 1, 0.1, 28).rotateX(Math.PI / 2), '#04071a', { at: [0, top + 1.95, 0.08], glow: '#111b45', vary: 0 });
  s.add(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24).rotateX(Math.PI / 2), '#f4f7ff', { at: [0.3, top + 2.2, 0.15], glow: '#f4f7ff', vary: 0 });
  for (const [x, y] of [[-0.5, 0.35], [-0.3, -0.4], [0.5, -0.45], [-0.62, -0.1], [0.05, 0.1]]) s.ball(0.03, '#ffffff', { at: [x, top + 1.95 + y, 0.15], glow: '#ffffff', detail: 0 });
  s.box(0.09, 2.06, 0.1, WOOD.dark, { at: [0, top + 0.92, 0.17], edge: 0.02 });
  s.box(2.06, 0.09, 0.1, WOOD.dark, { at: [0, top + 1.9, 0.17], edge: 0.02 });
  // The floor, with straw.
  s.box(34, 0.4, 16, '#8a6a4c', { at: [0, -0.4, 7], edge: 0.02, vary: 0 });
  s.box(26, 0.62, 0.3, '#6a3529', { at: [0, 0, -0.02], edge: 0.03, vary: 0 });
  for (let i = 0; i < 300; i++) {
    const x = (hash(i, 1) - 0.5) * 14, z = 0.5 + hash(i, 2) ** 1.3 * 9.5;
    s.box(0.3 + hash(i, 3) * 0.5, 0.03, 0.04, ['#e2bd62', '#d4a950', '#efd083'][i % 3], { at: [x, 0.01 + hash(i, 4) * 0.05, z], turn: [0, hash(i, 5) * 3.1, (hash(i, 6) - 0.5) * 0.2], edge: 0.008 });
  }
  for (const [x, z, turn] of [[-4.7, 1.9, 0.3], [-5.3, 4.1, -0.3], [4.8, 1.7, -0.25], [5.2, 4, 0.4]]) {
    s.group({ at: [x, 0, z], turn: [0, turn, 0] }, () => {
      s.box(1.9, 1.05, 1.15, '#dfb95c', { edge: 0.1, vary: 0.05 });
      for (const k of [-0.5, 0.5]) s.box(0.07, 1.08, 1.18, '#a8803c', { at: [k, 0, 0], edge: 0.01 });
    });
  }
  // What you hold: a lantern on the floor.
  s.group({ at: [-2, 0, 3.4] }, () => {
    s.box(0.42, 0.08, 0.42, WOOD.iron, { edge: 0.02 });
    s.box(0.34, 0.42, 0.34, '#ffe6ad', { at: [0, 0.08, 0], edge: 0.05, glow: '#ffc868', vary: 0 });
    s.cone(0.32, 0.22, WOOD.iron, { at: [0, 0.5, 0], sides: 4, turn: [0, Math.PI / 4, 0] });
    s.add(new THREE.TorusGeometry(0.13, 0.02, 6, 14), WOOD.iron, { at: [0, 0.8, 0] });
  });
});
/** What is behind a hatch: a small dark box with straw. */
const inside = () => model((s) => {
  const { wide, high, deep } = HOLE, x = wide / 2 + 0.05;
  s.box(wide + 0.2, high + 0.2, 0.1, '#5a3a34', { at: [0, -high / 2 - 0.1, -deep], edge: 0.01 });
  for (const way of [-1, 1]) s.box(0.1, high + 0.2, deep, '#6b443a', { at: [way * x, -high / 2 - 0.1, -deep / 2], edge: 0.01 });
  s.box(wide + 0.2, 0.1, deep, '#543630', { at: [0, high / 2, -deep / 2], edge: 0.01 });
  s.box(wide + 0.2, 0.12, deep, '#b8924c', { at: [0, -high / 2 - 0.1, -deep / 2], edge: 0.01 });
  for (let i = 0; i < 14; i++) {
    s.box(0.6, 0.06, 0.08, ['#f0cf74', '#e0b552'][i % 2], { at: [(hash(i, 1) - 0.5) * 1, -high / 2 + 0.03 + hash(i, 2) * 0.07, -0.25 - hash(i, 3) * 1.1], turn: [0, hash(i, 4) * 3, (hash(i, 5) - 0.5) * 0.3], edge: 0.01 });
  }
});
/** Hangs on its left side. */
const door = () => model((s) => {
  const { wide, high } = HOLE, w = wide + 0.08, h = high + 0.08;
  for (let i = 0; i < 4; i++) s.box(w / 4 - 0.015, h, 0.11, i % 2 ? '#a9614a' : '#b56b51', { at: [(i + 0.5) * (w / 4), -h / 2, 0], edge: 0.03, vary: 0.02 });
  for (const y of [-h / 2 + 0.14, h / 2 - 0.3]) s.box(w - 0.06, 0.16, 0.07, FARM.trim, { at: [w / 2, y, 0.07], edge: 0.02 });
  s.box(0.14, Math.hypot(w, h) * 0.66, 0.06, FARM.trim, { at: [w * 0.23, -h / 2 + 0.24, 0.07], turn: [0, 0, -0.84], edge: 0.02 });
  // A number, as on everything here.
  s.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 16).rotateX(Math.PI / 2), '#f3c94f', { at: [w * 0.5, h * 0.17, 0.1], vary: 0 });
  s.group({ at: [w * 0.5, h * 0.17, 0.13], turn: [Math.PI / 2, 0, 0] }, () => s.flat(signShapes(ICONS.lock, 0.26), 0.02, '#8a6420'));
  for (const y of [-0.45, 0.4]) s.box(0.3, 0.09, 0.05, WOOD.iron, { at: [0.1, y, 0.1], edge: 0.01 });
});
/** A lamp on a bracket. Nobody likes those. */
const lamp = () => model((s) => {
  s.box(0.16, 0.5, 0.16, WOOD.iron, { at: [0, -0.62, -0.5], edge: 0.03 });
  s.box(0.5, 0.12, 0.3, WOOD.iron, { at: [0, -0.68, -0.45], edge: 0.03 });
  s.add(new THREE.CylinderGeometry(0.5, 0.34, 0.34, 18).rotateX(Math.PI / 2), '#6a7280', { at: [0, 0.06, -0.42] });
  s.add(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 20).rotateX(Math.PI / 2), '#fff0c4', { at: [0, 0.06, -0.25], glow: '#ffdf8a', vary: 0 });
});
function halo(size, color) {
  const object = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'uniform vec3 color; uniform float strength; varying vec2 vUv; void main() { gl_FragColor = vec4( color * strength * pow( max( 0.0, 1.0 - length( vUv ) ), 2.2 ), 1.0 ); }',
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  object.renderOrder = 9;
  return object;
}
/** Moonlight falls through the window. */
function beam() {
  const g = new THREE.BufferGeometry(), top = LOW + 2.5 * HIGH + 2.1;
  const at = [[-0.9, top + 0.9, 0.3], [0.9, top + 0.9, 0.3], [4.2, 0, 5.4], [-1.2, 0, 5.4]];
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 3, 1, 1, 3, 2].flatMap((i) => at[i]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 3, 1, 1, 3, 2].flatMap((i) => [[0, 1], [1, 1], [1, 0], [0, 0]][i]), 2));
  const object = new THREE.Mesh(g, new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec2 vUv; void main() { float a = smoothstep( 0.0, 0.35, vUv.x ) * smoothstep( 1.0, 0.65, vUv.x ) * smoothstep( 0.0, 0.8, vUv.y ); gl_FragColor = vec4( vec3( 0.34, 0.46, 0.86 ) * a * 0.26, 1.0 ); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }));
  object.renderOrder = 8;
  return object;
}

export class Shed {
  /** @param {import('./motions.js').Motions} motions */
  constructor(motions) {
    this.motions = motions;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1a1420');
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 80);
    this.sun = new THREE.DirectionalLight('#a9bcff', 2.1);
    this.sun.position.set(-5, 13, 12);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.002;
    this.sun.shadow.normalBias = 0.03;
    this.shade = new THREE.HemisphereLight('#6f78c0', '#5a3c34', 1.7);
    this.scene.add(this.sun, this.shade, mesh(walls(), material(['RIM'])), beam());

    const many = material(['MANY', 'RIM']), put = (geometry, count) => {
      const copies = new Copies(geometry, many, count);
      for (let i = 0; i < count; i++) copies.show(i, 1);
      this.scene.add(copies.object);
      return copies;
    };
    this.insides = put(inside(), 9);
    this.doors = put(door(), 9);
    this.lamps = put(lamp(), 3);
    this.halos = Array.from({ length: 3 }, () => halo(7, '#ff8a4a'));
    this.lantern = halo(6, '#ff9c42');
    this.lantern.position.set(-2, 0.4, 3.6);
    this.lantern.material.uniforms.strength.value = 0.42;
    this.scene.add(...this.halos, this.lantern);
    this.herd = new Herd(motions);
    this.scene.add(this.herd.group);
    this.time = 0;
    this.fits = new Map();
    this.reset();
    this.resize(1);
  }

  /** So large that everybody fits behind a hatch. */
  #fit(kind) {
    if (!this.fits.has(kind)) {
      const g = beast(kind);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      this.fits.set(kind, Math.min(0.95, 1.24 / (max.y - min.y), 1.3 / (max.x - min.x)));
    }
    return this.fits.get(kind);
  }
  #add(who, place) {
    const one = this.herd.add(who);
    one.size = this.#fit(who.kind) * (who.young ? 0.78 : 1);
    return one.put(place);
  }

  reset() {
    this.herd.clear();
    this.out = 0;
    this.lit = 0;
    this.alarm = 0;
    this.open = Array(9).fill(0);
    for (let i = 0; i < 9; i++) {
      this.#swing(i, 0);
      this.insides.put(i, { ...this.#strip(hatch(i)) });
      this.insides.light(i, 0.3);
    }
    for (let i = 0; i < 3; i++) {
      this.lamps.show(i, 0);
      this.halos[i].material.uniforms.strength.value = 0;
    }
  }
  #strip = ({ x, y, z = 0 }) => ({ x, h: y, along: -z });
  #swing(i, open) {
    const { x, y } = hatch(i);
    this.open[i] = open;
    this.doors.put(i, { x: x - HOLE.wide / 2 - 0.04, h: y, along: -0.2, turn: -open * 2.05 });
  }

  /**
   * @param {{me:object, along:object[], kinds:{kind:string, young:boolean}[], opened:{door:number, found:string}[]}} o
   *   kinds: who can be behind the hatches
   */
  enter({ me, along, kinds, opened }) {
    this.reset();
    this.kinds = kinds;
    this.me = this.#add(me, { x: -1.15, along: -4.7, h: 0.02, turn: Math.PI - 0.35 });
    this.friends = along.slice(0, 3).map((who, i) =>
      this.#add(who, { x: [0.3, 1.5, -2.1][i], along: [-5.5, -5.9, -6][i], h: 0.02, turn: Math.PI + [0.1, 0.35, -0.3][i] }));
    for (const { door, found } of opened) this.show(door, found, true);
  }

  /** What is behind a hatch. It waits until you have seen it. */
  async show(door, found, now = false) {
    const { x, y } = hatch(door);
    const animal = found === 'animal' ? this.#add(pick(this.kinds, Math.random), { x, h: y - HOLE.high / 2 + 0.03, along: 0.75, turn: 0 }) : null;
    const n = this.lit;
    if (!animal) {
      this.lit++;
      this.lamps.put(n, this.#strip({ x, y }));
      this.lamps.show(n, 1);
      this.halos[n].position.set(x, y + 0.06, 0.5);
    }
    if (now) {
      this.#swing(door, 1);
      this.insides.light(door, 1.5);
      if (animal) animal.put(this.#spot());
      else this.halos[n].material.uniforms.strength.value = 0.5;
      return;
    }
    await this.motions.run(0.34, (t) => {
      this.#swing(door, t);
      this.insides.light(door, 0.3 + t * (animal ? 1.3 : 0.9));
    }, EASE.back);
    if (animal) {
      animal.mood = 1.6;
      await this.motions.wait(0.14);
      const spot = this.#spot();
      // Out, and down on the straw.
      await animal.jump({ x: x * 0.92 + spot.x * 0.08, along: -1.1, h: y - 0.25 }, { seconds: 0.26, high: 0.35 });
      await animal.jump(spot, { seconds: 0.36, high: 0.5, turn: (hash(door, 3) - 0.5) * 0.9 });
      animal.cheer(1, 0.4);
      for (const one of [this.me, ...this.friends]) one.cheer(1, 0.35);
    } else {
      this.alarm = 1;
      await this.motions.run(0.3, (t) => (this.halos[n].material.uniforms.strength.value = t * 0.95), EASE.out);
    }
  }
  #spot() {
    const [x, z] = FLOOR[this.out % FLOOR.length], more = Math.floor(this.out / FLOOR.length);
    this.out++;
    return { x: x + more * 0.5, along: -z - more * 0.8, h: 0.02 };
  }

  /** Everybody runs, past you. */
  async leave() {
    const all = [...this.herd.all];
    await Promise.all(all.map(async (one, i) => {
      await this.motions.wait(0.1 + hash(i, 2) * 0.14);
      for (let k = 0; k < 4; k++) await one.jump({ x: one.x * 1.12, along: one.along - 2.6 }, { seconds: 0.2, high: 0.5, turn: 0 });
    }));
  }

  resize(aspect) {
    const { camera } = this, tall = aspect < 0.9, tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const away = Math.max((WIDE * 3 + 0.5) / (2 * tan * aspect), (HIGH * 3 + (tall ? 2.6 : 3.4)) / (2 * tan));
    camera.aspect = aspect;
    camera.position.set(0, tall ? 5.2 : 4.6, away + 0.4);
    camera.lookAt(0, tall ? 3.15 : 2.85, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  /** Where the hatches are on the screen. @returns {{left:number, top:number, width:number, height:number}[]} parts of the screen */
  get places() {
    return Array.from({ length: 9 }, (_, i) => {
      const { x, y } = hatch(i), { wide, high } = HOLE;
      const a = new THREE.Vector3(x - wide / 2, y + high / 2, 0.15).project(this.camera), b = new THREE.Vector3(x + wide / 2, y - high / 2, 0.15).project(this.camera);
      return { left: (a.x + 1) / 2, top: (1 - a.y) / 2, width: (b.x - a.x) / 2, height: (a.y - b.y) / 2 };
    });
  }

  update(dt) {
    this.time += dt;
    uniforms.time.value += dt;
    this.herd.update(dt, true);
    const { time } = this, flicker = 0.94 + 0.06 * Math.sin(time * 9) * Math.sin(time * 5.3);
    this.alarm = Math.max(0, this.alarm - dt * 0.9);
    const red = Math.min(1, this.lit * 0.22 + this.alarm * 0.5);
    this.shade.color.set('#6f78c0').lerp(warn.set('#e07a5a'), red);
    this.sun.intensity = 2.1 - red * 0.6;
    this.lantern.material.uniforms.strength.value = 0.42 * flicker;
    for (const [name, value] of Object.entries(NIGHT)) {
      if (value.isColor) uniforms[name].value.copy(value);
      else uniforms[name].value = value;
    }
    uniforms.me.value.set(-1.6, 0.9, -3.4);
    uniforms.lanternlight.value.set(0, 1.05 * flicker);
    shape(0);
  }
  /** The world gets its own light back. */
  close() {
    uniforms.lanternlight.value.set(0.95, 0.28);
    this.herd.clear();
  }

  render(renderer) {
    renderer.render(this.scene, this.camera);
  }
}
const warn = new THREE.Color();
