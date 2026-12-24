// The lost rolls, each in the foil pouch that keeps film dark and dry. Swipe to look at them; tear one open along its line, and
// the tear follows your finger. The pouch shows the place the roll was lost, never what's on it.

import * as THREE from 'three';
import { DISPLAY, FRAME } from './layout.js';
import { calm, spring } from './stage.js';

const W = 0.98;
const H = 1.5;
const PX = 560; // pixels per unit
const LINE = 0.865; // where it tears (share of the height, from below)
const APART = 1.06; // from one pouch to the next
const BIG = 0.92; // on a phone the ones beside it peek in, so you see there are more
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const VERTEX = /* glsl */ `
varying vec2 vUv;
uniform float torn, dir, gone;
uniform bool strip;
void main() {
  vUv = uv;
  vec3 p = position;
  if (strip) { // what's torn off curls up and over
    float d = max(0.0, dir > 0.0 ? torn - uv.x : uv.x - (1.0 - torn));
    float bend = d * d;
    p.y += bend * 0.3 + gone * (0.7 + uv.x * 0.25);
    p.z += d * 0.32 + bend * 0.35 + gone * 0.5;
    p.x -= dir * bend * 0.16 - dir * gone * 0.9;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D map;
uniform vec2 tilt;
uniform float torn, dir, gone, dim, glint;
uniform bool strip;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
/** How high the foil is: puffed up by the canister in it, wrinkled at its sealed edges. */
float puff(vec2 p) {
  vec2 q = p * 2.0 - 1.0;
  float body = pow(max(0.0, 1.0 - q.x * q.x), 0.6) * pow(max(0.0, 1.0 - pow(abs(q.y), 3.0)), 0.7);
  float edge = smoothstep(0.35, 1.0, abs(q.y));
  return body * 0.55 + (noise(vec2(p.x * 13.0, p.y * 3.5)) - 0.5) * 0.10 * (0.35 + edge) + (noise(p * vec2(6.0, 9.0) + 7.0) - 0.5) * 0.06;
}
void main() {
  float line = ${LINE} + 0.008 * (noise(vec2(vUv.x * 34.0, 1.0)) - 0.5) + 0.005 * (noise(vec2(vUv.x * 120.0, 4.0)) - 0.5);
  if (strip ? vUv.y < line : vUv.y > line) discard;
  float side = min(vUv.x, 1.0 - vUv.x);
  if (abs(vUv.y - ${LINE}) < 0.013 - side * 0.75) discard; // the notches
  vec3 c = texture2D(map, vUv).rgb;
  vec2 e = vec2(0.006, 0.0);
  vec2 n = vec2(puff(vUv + e.xy) - puff(vUv - e.xy), puff(vUv + e.yx) - puff(vUv - e.yx)) / 0.012;
  float light = clamp(0.92 - dot(n, vec2(0.16 + tilt.x * 0.2, -0.13 + tilt.y * 0.2)), 0.35, 1.5);
  float shine = exp(-pow(n.x * 0.55 + n.y * 0.35 + 0.35 + tilt.x * 1.4 - tilt.y * 0.7, 2.0) * 7.0);
  float shine2 = exp(-pow(n.x * 0.5 - n.y * 0.4 - 0.75 + tilt.x * 1.1, 2.0) * 16.0);
  c = c * light + (vec3(1.0, 0.98, 0.94) * shine * 0.34 + vec3(0.8, 0.9, 1.0) * shine2 * 0.2);
  float seal = smoothstep(0.93, 0.945, vUv.y) + smoothstep(0.058, 0.045, vUv.y);
  c *= 1.0 - seal * 0.24 * (0.5 + 0.5 * sin(vUv.y * 1400.0)) * step(0.0, seal);
  c += exp(-pow((vUv.x - glint) * 7.0, 2.0)) * smoothstep(0.05, 0.0, abs(vUv.y - line)); // “here”
  bool open = dir > 0.0 ? vUv.x < torn : vUv.x > 1.0 - torn;
  if (open && abs(vUv.y - line) < 0.009) c = vec3(0.93, 0.94, 0.96); // the torn edge: bare foil
  float alpha = smoothstep(0.0, 0.006, side) * (strip ? 1.0 - gone * gone : 1.0);
  if (!gl_FrontFacing) c = vec3(0.72, 0.75, 0.8) * light;
  gl_FragColor = vec4(c * dim, alpha);
}`;

/** The picture on a pouch: the place, and somebody's shadow. */
function art(place, darkroom) {
  const w = Math.round(W * PX);
  const h = Math.round(H * PX);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = canvas.getContext('2d');
  const l = darkroom.layers({ entry: place.entry, biome: place.biome, daylight: place.daylight, finish: 4, seed: 4 });
  const shadow = l.animal.getContext('2d');
  shadow.globalCompositeOperation = 'source-in';
  shadow.fillStyle = l.ink;
  shadow.fillRect(0, 0, l.animal.width, l.animal.height);
  const wide = (h * 0.86 * FRAME.W) / FRAME.H;
  const lay = (c) => g.drawImage(c, (w - wide) / 2, h * 0.1, wide, h * 0.86);
  g.fillStyle = l.ink;
  g.fillRect(0, 0, w, h);
  g.drawImage(l.sky, 0, 0, l.sky.width, 40, 0, 0, w, h * 0.12);
  for (const c of [l.sky, l.land, l.animal, l.near]) lay(c);

  for (const colour of [l.ink, '#000000']) { // so its name can be read, whatever the colours of the place
    const fade = g.createLinearGradient(0, h * 0.56, 0, h * 0.84);
    fade.addColorStop(0, `${colour}00`);
    fade.addColorStop(1, colour === l.ink ? `${colour}f2` : `${colour}66`);
    g.fillStyle = fade;
    g.fillRect(0, h * 0.56, w, h);
  }
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  let size = 88;
  let rows;
  do {
    g.font = `800 ${size}px ${DISPLAY}`;
    const words = place.name.toUpperCase().split(' ');
    rows = [''];
    for (const word of words) {
      const longer = `${rows.at(-1)} ${word}`.trim();
      if (g.measureText(longer).width < w * 0.84 || !rows.at(-1)) rows[rows.length - 1] = longer;
      else rows.push(word);
    }
    size -= 4;
  } while ((rows.length > 2 || rows.some((r) => g.measureText(r).width > w * 0.84)) && size > 40);
  size += 4;
  rows.forEach((row, i) => g.fillText(row, w / 2, h * 0.895 - (rows.length - 1 - i) * size * 0.88));
  g.font = '700 21px system-ui, sans-serif';
  g.letterSpacing = '3px';
  g.fillText('5 FRAMES · FOUND FILM', w / 2, h * 0.925);

  // Where to tear.
  const y = h * (1 - LINE);
  g.fillStyle = l.ink;
  g.fillRect(0, 0, w, y);
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = 3;
  g.setLineDash([13, 11]);
  g.beginPath();
  g.moveTo(26, y);
  g.lineTo(w - 26, y);
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '800 26px system-ui, sans-serif';
  g.letterSpacing = '4px';
  g.fillText('TEAR HERE', w / 2, y - 26);
  return canvas;
}

export class Pouches {
  /**
   * @param {{stage:object, darkroom:object, sound:object, places:object[], on:{look:Function, open:Function, refuse:Function}}} o
   *   places: CONFIG.ROLLS.PLACES, each with its `entry` (the animal on the pouch) · on.look(place): this one is in front ·
   *   open(place): it's torn open · refuse(): you tried, but it's locked
   */
  constructor({ stage, darkroom, sound, places, on }) {
    Object.assign(this, { stage, sound, places, on });
    this.locked = false; // you have no roll: you can look, not open
    this.group = new THREE.Group();
    this.sheet = new THREE.PlaneGeometry(W, H, 40, 48);
    this.row = { x: 0, v: 0, to: 0 };
    this.light = { x: 1, v: 0, to: 1 };
    this.tilt = { x: { x: 0, v: 0, to: 0 }, y: { x: 0, v: 0, to: 0 } };
    this.darkroom = darkroom;
    this.bags = places.map((place) => ({ place, bag: null }));
    stage.scene.add(this.group);
    stage.movers.add(this);
    this.show();
  }

  /** All of them whole again. */
  show() {
    this.group.visible = true;
    this.fall = { x: 0, v: 0, to: 0 };
    this.torn = 0;
    this.dir = 1;
    this.gone = 0;
    this.opening = false;
    this.grip = null;
    this.idle = 0;
    this.stage.dirty = true;
  }

  /** As big as fits between these heights, and in the middle of them. */
  fit({ top, bottom }) {
    this.group.position.y = (top + bottom) / 2;
    this.group.scale.setScalar(Math.min(BIG, (top - bottom) / H));
    this.stage.dirty = true;
  }

  get current() {
    return clamp(Math.round(this.row.x), 0, this.places.length - 1);
  }

  #make(b) {
    const map = new THREE.CanvasTexture(art(b.place, this.darkroom));
    map.anisotropy = 4;
    b.bag = new THREE.Group();
    for (const strip of [false, true]) {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, side: THREE.DoubleSide,
        uniforms: { map: { value: map }, tilt: { value: new THREE.Vector2() }, torn: { value: 0 }, dir: { value: 1 }, gone: { value: 0 }, dim: { value: 1 }, glint: { value: -1 }, strip: { value: strip } },
      });
      const mesh = new THREE.Mesh(this.sheet, material);
      mesh.renderOrder = strip ? 11 : 10;
      b.bag.add(mesh);
    }
    this.group.add(b.bag);
  }

  // --- what the finger does ------------------------------------------------------------------------------------------------

  /** A point on the screen (pixels), measured on the pouch in front. */
  #at(x, y) {
    const p = this.stage.at(x, y);
    const { position, scale } = this.group;
    return { x: p.x / scale.x, y: (p.y - position.y) / scale.x };
  }

  down(x, y) {
    const p = this.#at(x, y);
    this.held = true;
    this.speed = 0;
    const line = H * (LINE - 0.5);
    const close = Math.abs(p.y - line) < 0.24 && Math.abs(p.x) < W / 2 + 0.12;
    this.grip = !this.opening && !this.locked && (close || this.torn) ? { x: p.x, from: this.torn } : null;
  }

  move(dx, dy, dt, x, y) {
    if (this.opening) return;
    const p = this.#at(x, y);
    if (this.grip) {
      if (!this.torn && Math.abs(p.x - this.grip.x) > 0.02) this.dir = Math.sign(p.x - this.grip.x);
      const edge = this.dir > 0 ? p.x + W / 2 : W / 2 - p.x; // how far the finger is across
      const to = clamp(Math.max(this.torn, edge / W), 0, 1);
      if (Math.abs(p.x - this.grip.x) > 0.02) {
        this.sound.tear(clamp((to - this.torn) / Math.max(dt, 0.008) / 3, 0, 1));
        this.torn = to;
      }
      if (this.torn > 0.94) this.#open();
      return;
    }
    this.row.x -= dx / this.stage.px / APART;
    this.speed += (-dx / this.stage.px / APART / Math.max(dt, 0.004) - this.speed) * 0.4;
    this.tilt.x.to = clamp(this.tilt.x.to + dx / 160, -0.8, 0.8);
  }

  up() {
    if (!this.held) return;
    this.held = false;
    this.tilt.x.to = this.tilt.y.to = 0;
    if (this.grip) {
      if (this.torn > 0.55) this.#open();
      this.grip = null;
      return;
    }
    this.row.v = this.speed;
    this.choose(Math.round(this.row.x + clamp(this.speed * 0.18, -1, 1)));
  }

  /** A tap on the one in front tears it (for who can't swipe); on another one brings it to the front. */
  tap(x) {
    if (this.opening) return;
    const step = Math.round(this.#at(x, 0).x / APART);
    if (step) return this.choose(this.current + step);
    this.tear();
  }

  choose(i) {
    this.row.to = clamp(i, 0, this.places.length - 1);
    this.on.look(this.places[this.row.to]);
  }

  /** Tears by itself. */
  tear() {
    if (this.locked) return this.on.refuse();
    this.auto = true;
  }

  hover(x, y) {
    if (this.held) return;
    this.tilt.x.to = clamp(x, -1, 1) * 0.6;
    this.tilt.y.to = clamp(y, -1, 1) * 0.6;
  }

  #open() {
    if (this.opening) return;
    this.opening = true;
    this.auto = false;
    this.sound.open();
    this.on.open(this.places[this.current]);
  }

  // --- every frame of the screen -------------------------------------------------------------------------------------------

  update(dt) {
    if (!this.group.visible) return false;
    const missing = this.bags.map((b, i) => ({ b, d: Math.abs(i - this.row.x) })).filter(({ b }) => !b.bag).sort((a, b) => a.d - b.d)[0];
    if (missing) this.#make(missing.b);
    let moved = !!missing || this.held;
    if (!this.held) moved = spring(this.row, dt, 11, 0.9) || moved;
    for (const axis of [this.tilt.x, this.tilt.y]) moved = spring(axis, dt, 9, 0.5) || moved;
    if (this.auto) {
      const before = this.torn;
      this.torn = Math.min(1, this.torn + dt * 2.1);
      this.sound.tear((this.torn - before) / dt / 3);
      if (this.torn >= 1) this.#open();
      moved = true;
    }
    this.light.to = this.locked ? 0.5 : 1;
    moved = spring(this.light, dt, 9, 1) || moved;
    if (this.opening) {
      this.torn = Math.min(1, this.torn + dt * 4);
      this.gone = Math.min(1, this.gone + dt * 1.7);
      this.fall.to = this.gone > 0.28 ? -this.stage.h * 1.15 : 0;
      spring(this.fall, dt, 5.5, 1);
      if (this.fall.x < -this.stage.h) this.group.visible = false;
      moved = true;
    }
    // Nobody touched it for a while: a light runs along the line, a few times.
    this.idle = this.held || this.torn || this.locked || calm.matches ? 0 : this.idle + dt;
    const glint = this.idle > 2.2 && this.idle < 15 ? ((this.idle - 2.2) % 3.4) * 1.5 - 0.3 : -1;
    moved = moved || (glint > -0.5 && glint < 1.6);
    this.bags.forEach(({ bag }, i) => {
      if (!bag) return;
      const off = i - this.row.x;
      const near = Math.abs(off) < 0.5;
      const others = this.opening && !near ? this.gone : 0;
      bag.visible = Math.abs(off) < 2.6 && others < 1;
      bag.position.set(off * APART + Math.sign(off) * others * 2, this.opening && near ? this.fall.x : 0, -Math.min(1.4, Math.abs(off)) * 0.55);
      bag.rotation.set(near ? -this.tilt.y.x * 0.2 : 0, clamp(-off * 0.36, -0.7, 0.7) + (near ? this.tilt.x.x * 0.35 : 0), 0);
      for (const { material } of bag.children) {
        const u = material.uniforms;
        u.tilt.value.set(this.tilt.x.x * (near ? 1 : 0.3) - off * 0.4, this.tilt.y.x);
        u.torn.value = near ? this.torn : 0;
        u.dir.value = this.dir;
        u.gone.value = near ? this.gone : 0;
        u.glint.value = near ? glint : -1;
        u.dim.value = (1 - Math.min(0.62, Math.abs(off) * 0.55)) * (1 - others) * this.light.x;
      }
    });
    return moved;
  }
}
