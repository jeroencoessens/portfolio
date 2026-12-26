// One frame of film, front and back, as a mesh you can tilt. Its shader puts the layers behind each other, turns the negative
// into a positive (develop), and gives it its finish: what happens between the sky and the animal when the light moves.
// The finishes follow `tilt` only, never the clock: a frame that lies still is still.

import * as THREE from 'three';
import { MIRROR } from '../../data/film/film.js';
import { paper } from '../base/paper.js';
import { FRAME } from './layout.js';

const { W, H, WINDOW } = FRAME;

const VERTEX = /* glsl */ `
varying vec2 vUv;
varying float vHeight;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vHeight = world.y;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** Random numbers and smooth noise in a shader; the pouches (pouches.js) have wrinkles from it. */
export const NOISE = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p + 0.0001), f = p - i; // (not fract: on the very border of two cells floor and fract can round differently, which drew hairlines)
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying float vHeight;
uniform sampler2D sky, land, animal, near, words, back;
uniform vec2 tilt;     // −1…1: how far it's turned to the right, and up
uniform float develop; // 0 = a negative, 1 = done
uniform float dim;     // how much light falls through it
uniform float cut;     // nothing of it shows below this height (it's still in its canister)
uniform vec3 ink;      // the darkest colour of its backdrop
uniform int finish, texture_;

#define S(a, b, x) smoothstep(a, b, x)
${NOISE}
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.7)); }
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float box(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

// --- textures taken from nature: x = 0 in the middle of a cell … 1 at its edge, y = the cell's own number ---
vec2 barbs(vec2 p) { // a feather
  p.x += 0.12 * sin(p.y * 0.6);
  float column = floor(p.x);
  float b = (p.y + 0.5 * mod(column, 2.0) + abs(fract(p.x) - 0.5) * 1.5) * 4.0;
  return vec2(abs(fract(b) - 0.5) * 2.0, hash(vec2(column, floor(b))));
}
vec2 fur(vec2 p) {
  p = turn(0.5 + 0.35 * sin(p.x * 0.35 + p.y * 0.25)) * p * vec2(2.3, 0.5);
  float row = floor(p.x);
  p.y += hash(vec2(row, 3.0)) * 7.0;
  return vec2(abs(fract(p.x) - 0.5) * 2.0, hash(vec2(row, floor(p.y))));
}
vec2 facets(vec2 p) { // an insect's eye
  vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  bool a = dot(h.xy, h.xy) < dot(h.zw, h.zw);
  vec2 q = abs(a ? h.xy : h.zw);
  return vec2(max(dot(q, s * 0.5), q.x) * 2.0, hash(a ? c.xy : c.zw + 9.0));
}
vec2 scales(vec2 p) {
  float first = floor(p.y / 0.5) - 1.0;
  for (int k = 0; k < 3; k++) {
    float row = first + float(k);
    float x = p.x + 0.5 * mod(row, 2.0);
    float c = floor(x) + 0.5;
    vec2 d = vec2(x - c, p.y - row * 0.5);
    float l = length(d) / 0.62;
    if (d.y >= 0.0 && l < 1.0) return vec2(l, hash(vec2(c, row)));
  }
  return vec2(1.0, 0.5);
}
vec2 veins(vec2 p) { // a leaf
  vec2 i = floor(p + 0.0001), f = p - i;
  float a = 8.0, b = 8.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y);
    float d = length(g + 0.15 + 0.7 * hash2(i + g) - f);
    if (d < a) { b = a; a = d; id = hash(i + g + 5.0); } else b = min(b, d);
  }
  return vec2(1.0 - S(0.0, 0.32, b - a), id);
}
vec2 rings(vec2 p) { // growth rings, a mushroom, a shell
  float d = length(p - vec2(4.2, 9.5)) * 2.2 + noise(p * 0.9) * 0.9;
  return vec2(abs(fract(d) - 0.5) * 2.0, hash(vec2(floor(d), 2.0)));
}
vec2 natural(vec2 u) {
  if (texture_ == 0) return barbs(u * 0.13);
  if (texture_ == 1) return fur(u * 0.2);
  if (texture_ == 2) return facets(u * 0.2);
  if (texture_ == 3) return scales(u * vec2(0.15, 0.19));
  if (texture_ == 4) return veins(u * 0.13);
  return rings(u * 0.1);
}

vec3 rainbow(float x) { return 0.5 + 0.5 * cos(6.28318 * (x + vec3(0.0, 0.33, 0.67))); }
float bright(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }

/** What lies behind the animal, with the finish in it. */
vec3 finished(vec3 c, vec2 u) {
  float along = dot(u - vec2(50.0, 63.0), vec2(0.8, 0.6)) / 100.0; // across the frame, corner to corner
  float light = dot(tilt, vec2(0.8, -0.6));
  float gloss = exp(-pow((along - light * 0.9) * 4.5, 2.0));
  if (finish == 0) return c + gloss * 0.06;
  if (finish == 1) { // a slide: light shines through it
    float lamp = exp(-dot(u - vec2(50.0 + tilt.x * 34.0, 52.0 - tilt.y * 34.0), u - vec2(50.0 + tilt.x * 34.0, 52.0 - tilt.y * 34.0)) / 1500.0);
    c = mix(vec3(bright(c)), c, 1.22);
    return c * (0.86 + 0.42 * lamp) + gloss * 0.16;
  }
  if (finish == 2) { // autochrome: grains of coloured starch, each lying at its own angle
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      vec2 g = turn(0.4 * float(k + 1)) * u * (0.62 + 0.5 * float(k));
      vec2 id = floor(g);
      vec2 r = hash2(id + float(k) * 31.0);
      float dot_ = S(0.46, 0.22, length(fract(g) - 0.5 - (r - 0.5) * 0.35));
      float lit = pow(max(0.0, cos(6.28318 * r.x + dot(tilt, vec2(cos(r.y * 6.28318), sin(r.y * 6.28318))) * 7.0)), 9.0);
      vec3 grain = r.y < 0.34 ? vec3(1.0, 0.48, 0.16) : r.y < 0.67 ? vec3(0.32, 0.92, 0.42) : vec3(0.62, 0.42, 1.0);
      sum += grain * dot_ * (0.1 + lit * 1.25) * (1.0 - 0.22 * float(k));
    }
    return c * 0.86 + sum * (0.35 + 0.65 * S(0.05, 0.6, bright(c))) + gloss * 0.12;
  }
  vec2 n = natural(u);
  float faces = 6.28318 * n.y;
  float lit = pow(0.5 + 0.5 * cos(faces * 2.0 + dot(tilt, vec2(cos(faces), sin(faces))) * 5.0), 4.0);
  float line = S(0.72, 1.0, n.x);
  if (finish == 3) { // a silver mirror: the picture turns from positive to negative
    float l = bright(c);
    float wave = sin(along * 5.0 - light * 5.5 + n.y * 0.9 + 0.7);
    float positive = S(-0.55, 0.55, wave);
    float silver = mix(1.0 - l, l, positive);
    silver = 0.12 + 0.86 * S(0.08, 0.92, silver) + lit * 0.2 * (1.0 - line);
    silver += pow(max(0.0, 1.0 - abs(wave) * 1.3), 3.0) * 0.32;
    vec3 metal = mix(vec3(0.13, 0.15, 0.2), vec3(0.93, 0.965, 1.0), silver);
    return mix(metal, metal * (0.5 + c), 0.5) + line * (lit - 0.35) * 0.22;
  }
  // spectrum: layers thinner than a soap film
  float thick = along * 1.7 + n.y * 0.42 + n.x * 0.1 - light * 1.5 + tilt.y * 0.4;
  vec3 colour = rainbow(thick);
  colour = mix(colour, vec3(bright(colour)), 0.12);
  float l = bright(c);
  return colour * (0.3 + 0.75 * l) + c * 0.28 + lit * 0.34 * (1.0 - line) + line * 0.14 + gloss * 0.25;
}

vec3 negative(vec3 c) {
  c = 1.0 - c;
  c = mix(vec3(bright(c)), c, 0.7);
  return c * vec3(1.0, 0.56, 0.3) * 0.92 + vec3(0.12, 0.035, 0.0);
}

void main() {
  if (vHeight < cut) discard;
  vec2 u = vec2(vUv.x, 1.0 - vUv.y) * vec2(${W}.0, ${H}.0);
  float aa = fwidth(u.x) + 0.02;
  // The film: it goes on above and below; you look through its holes.
  float alpha = S(-aa, aa, box(vec2(abs(u.x - 50.0) - 44.6, mod(u.y, 18.0) - 9.0), vec2(2.6, 3.7), 1.1));
  if (!gl_FrontFacing) { // its back
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(texture2D(back, vec2(1.0 - vUv.x, vUv.y)).rgb * dim, alpha);
    return;
  }

  float inside = S(aa, -aa, box(u - vec2(${WINDOW.x + WINDOW.w / 2}.0, ${WINDOW.y + WINDOW.h / 2}.0), vec2(${WINDOW.w / 2}.0, ${WINDOW.h / 2}.0), ${WINDOW.r}));
  vec2 shift = vec2(-tilt.x, tilt.y) * 0.01;

  vec3 c = texture2D(sky, vUv + shift * 2.6).rgb;
  vec4 l = texture2D(land, vUv + shift * 1.2);
  c = mix(c, l.rgb / max(l.a, 0.001), l.a);
  c = finished(c, u);

  // The edge of the film.
  vec3 film = vec3(0.083, 0.075, 0.069) + exp(-pow((dot(u - 50.0, vec2(0.8, 0.6)) / 100.0 - dot(tilt, vec2(0.8, -0.6)) * 0.9) * 4.0, 2.0)) * 0.09;
  if (finish == 4) film += rainbow(u.y * 0.02 + tilt.x + tilt.y) * 0.2;
  if (finish == 3) film += 0.1 + 0.16 * sin(u.y * 0.09 + tilt.x * 5.0);
  c = mix(film, c, inside);

  // The animal, a little nearer than its frame: a rare one comes out of it.
  float free = finish >= ${MIRROR} ? 1.0 : inside;
  vec4 a = texture2D(animal, vUv - shift * 0.9);
  float shade = texture2D(animal, vUv - shift * 0.9 + vec2(-0.012, 0.012)).a * (1.0 - a.a) * free;
  c *= 1.0 - shade * (finish >= ${MIRROR} ? 0.28 : 0.16);
  vec3 body = a.rgb / max(a.a, 0.001);
  if (finish == 4) body += (rainbow(bright(body) * 1.3 + (u.x + u.y) * 0.012 - tilt.x * 1.2 + tilt.y) - 0.35) * 0.2;
  c = mix(c, body, a.a * free);
  alpha = max(alpha, a.a * free * S(0.0, 0.4, develop));
  if (alpha < 0.01) discard;

  vec4 g = texture2D(near, vUv - shift * 2.6);
  c = mix(c, g.rgb / max(g.a, 0.001), g.a * inside);
  vec3 picture = c;
  c = mix(c, ink * 0.55, max(S(76.0, 121.0, u.y) * 0.86, S(20.0, 3.0, u.y) * 0.45) * inside); // for the words
  vec4 w = texture2D(words, vUv - shift * 0.5);
  c = mix(c, w.rgb / max(w.a, 0.001), w.a);

  // From negative to positive: it spreads from the middle, in blotches, as a developer does. A negative doesn't tell its name.
  if (develop < 1.0) {
    vec3 n = mix(vec3(0.62, 0.3, 0.13), negative(picture), inside);
    n = mix(n, vec3(0.25, 0.09, 0.03), w.a * (1.0 - inside));
    float d = length((u - vec2(50.0, 58.0)) / vec2(100.0, 126.0)) * 0.95 + noise(u * 0.07) * 0.42 + noise(u * 0.21) * 0.14;
    float k = S(0.0, 0.2, develop * 1.75 - 0.2 - d);
    c = mix(n, c, k) + vec3(1.0, 0.86, 0.62) * k * (1.0 - k) * 1.7;
  }
  gl_FragColor = vec4(c * dim, alpha);
}`;

const plane = new THREE.PlaneGeometry(1, (H / W) * 1.002); // a hair taller than it is, or light shines through where two frames meet
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
blank.needsUpdate = true;

function texture(canvas) {
  if (!canvas) return blank;
  const t = new THREE.CanvasTexture(canvas);
  t.premultiplyAlpha = true;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}

/** A canvas that will be drawn over: keep what's on it now. */
export const copyOf = (canvas) => paper(canvas.width, canvas.height, (g) => g.drawImage(canvas, 0, 0));

/** What hangs on the strip: `group` is it, in the scene. */
class Film {
  /** How much light falls through it. */
  set dim(v) {
    this.uniforms.dim.value = v;
  }
  /** Nothing of it shows below this height: it's still in its canister. */
  set cut(height) {
    this.uniforms.cut.value = height;
  }
  dispose() {
    this.group.removeFromParent();
    this.material.dispose();
    for (const { value } of Object.values(this.uniforms)) if (value?.isTexture && value !== blank) value.dispose();
  }
}

/** Film without a picture: the leader you pull it by (its tongue is cut narrow), and the end. */
export class Blank extends Film {
  constructor(height, tongue = 0) {
    super();
    const canvas = paper(W, height * W, (g) => {
      g.fillStyle = '#9e4d21';
      g.beginPath();
      g.moveTo(0, height * W);
      g.lineTo(0, tongue ? 5 : 0);
      if (tongue) {
        g.quadraticCurveTo(0, 0, 5, 0);
        g.lineTo(50, 0);
        g.quadraticCurveTo(55, 0, 55, 5);
        g.lineTo(55, tongue * W - 14);
        g.quadraticCurveTo(56, tongue * W, 76, tongue * W);
      }
      g.lineTo(W, tongue * W);
      g.lineTo(W, height * W);
      g.fill();
      g.globalCompositeOperation = 'destination-out';
      for (let y = height * W - 9; y > 6; y -= 18)
        for (const x of [5.4, 94.6]) {
          g.beginPath();
          g.roundRect(x - 2.6, y - 3.7, 5.2, 7.4, 1.1);
          g.fill();
        }
    }, 5);
    this.uniforms = { map: { value: texture(canvas) }, dim: { value: 1 }, cut: { value: -1e6 } };
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying float vHeight; uniform sampler2D map; uniform float dim, cut;
        void main() { if (vHeight < cut) discard; vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb / max(c.a, 0.001) * dim, c.a); }`,
      uniforms: this.uniforms, transparent: true,
    });
    this.group = new THREE.Mesh(new THREE.PlaneGeometry(1, height), this.material);
  }

  dispose() {
    super.dispose();
    this.group.geometry.dispose();
  }
}

export class Frame extends Film {
  /**
   * @param {{sky:HTMLCanvasElement, land:HTMLCanvasElement, animal:HTMLCanvasElement, near:HTMLCanvasElement,
   *          words:HTMLCanvasElement, back?:() => HTMLCanvasElement, ink:string, finish:number, texture:number}} o
   *   back: draws it, the first time you turn the frame over
   */
  constructor(o) {
    super();
    this.drawBack = o.back;
    this.uniforms = {
      ...Object.fromEntries(['sky', 'land', 'animal', 'near', 'words'].map((k) => [k, { value: texture(o[k]) }])),
      back: { value: blank },
      tilt: { value: new THREE.Vector2() },
      develop: { value: 1 },
      dim: { value: 1 },
      cut: { value: -1e6 },
      ink: { value: new THREE.Color().setStyle(o.ink, THREE.LinearSRGBColorSpace) }, // the shader works in the screen's own colours
      finish: { value: o.finish },
      texture_: { value: o.texture },
    };
    this.material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, transparent: true, side: THREE.DoubleSide });
    this.group = new THREE.Group().add(new THREE.Mesh(plane, this.material)); // a group, so what lies on it (a ring) goes along
  }

  set tilt([x, y]) {
    this.uniforms.tilt.value.set(x, y);
  }
  set develop(v) {
    this.uniforms.develop.value = v;
  }

  needBack() {
    if (this.uniforms.back.value === blank && this.drawBack) this.uniforms.back.value = texture(this.drawBack());
  }

  /** What's on its back changed: draw it again, if you've seen it already. */
  renewBack() {
    const { back } = this.uniforms;
    if (back.value === blank) return;
    back.value.dispose();
    back.value = blank;
    this.needBack();
  }
}

/** All frames are gone: what they share leaves the graphics card too, or it would keep a stage that's closed in memory. */
export function clearFrames() {
  plane.dispose();
  blank.dispose();
}
