/**
 * Small things in the air: what floats there all the time (pollen, leaves, snow, petals, and fireflies at night), and
 * what flies up when something happens. They lie on the strip like everything else, and the shader bends them too.
 */
import * as THREE from 'three';
import { hash } from '../sim/random.js';
import { BEND, LENGTH } from './bend.js';
import { uniforms } from './materials.js';

const AIR = 150, FLIES = 46, ROOM = 420;
const PLAIN = new THREE.PlaneGeometry(1, 1);

/** Shapes, drawn in the shader: 0 a soft dot, 1 a petal or leaf, 2 a flake, 3 a heart, 4 a star, 5 a drop, 6 a puff. */
const SHAPES = /* glsl */ `
float heartOf( vec2 p ) {
  p = vec2( abs( p.x ), p.y + 0.16 ) * 1.28;
  float a = length( p - vec2( 0.25, 0.28 ) ) - 0.34, b = max( p.x + abs( p.y - 0.02 ) * 0.9 - 0.62, - p.y - 0.62 );
  float low = max( ( p.x * 0.72 - p.y * 0.70 ) - 0.34, p.y - 0.30 );
  return min( a, max( low, - p.y - 0.75 ) );
}
float alphaOf( vec2 p, float shape ) { // p from -1 to 1
  float r = length( p );
  if ( shape < 0.5 ) return pow( max( 0.0, 1.0 - r ), 1.6 );
  if ( shape < 1.5 ) { float w = 0.52 * ( 1.0 - p.y * p.y ); return smoothstep( 0.06, -0.06, abs( p.x ) - w ); }
  if ( shape < 2.5 ) return smoothstep( 1.0, 0.35, r ) * 0.92;
  if ( shape < 3.5 ) return smoothstep( 0.05, -0.05, heartOf( p ) );
  if ( shape < 4.5 ) { float a = atan( p.x, p.y ), n = 0.42 + 0.34 * cos( a * 5.0 ); return smoothstep( 0.08, -0.08, r - n ); }
  if ( shape < 5.5 ) return smoothstep( 0.12, -0.12, length( p * vec2( 1.3, 0.9 ) ) - 0.7 );
  return pow( max( 0.0, 1.0 - r ), 0.9 ) * 0.75;
}
`;
const SHADER = {
  vertexShader: /* glsl */ `
${BEND}
attribute vec3 place;   // on the strip: x, height, along
attribute vec4 look;    // size, turn, shape, how much of it you see
attribute vec4 tint;    // its colour, and how much light it gives by itself
uniform float time;
varying vec2 vCorner;
varying vec4 vTint;
varying float vShape, vShown;
void main() {
  stand( vec3( place.x, place.y, aheadOf( place.z ) ) );
  vec4 view = viewMatrix * vec4( atPlace, 1.0 );
  float c = cos( look.y ), s = sin( look.y );
  vec2 corner = position.xy * 2.0;
  vCorner = corner;
  vShape = look.z;
  // Petals and leaves tumble, so you also see them from the side.
  if ( vShape > 0.5 && vShape < 1.5 ) corner.x *= 0.35 + 0.65 * abs( sin( look.y * 1.7 + time * 1.3 ) );
  view.xy += mat2( c, s, - s, c ) * corner * look.x * 0.5;
  vTint = tint;
  vShown = look.w * smoothstep( 0.6, 2.0, - view.z );
  gl_Position = projectionMatrix * view;
}
`,
  fragmentShader: /* glsl */ `
uniform vec3 sunlight;
varying vec2 vCorner;
varying vec4 vTint;
varying float vShape, vShown;
${SHAPES}
void main() {
  float a = alphaOf( vCorner, vShape ) * vShown;
  if ( a < 0.01 ) discard;
  vec3 color = vTint.rgb * mix( min( sunlight * 1.25, vec3( 1.0 ) ), vec3( 1.0 ), vTint.a );
  if ( vShape > 2.5 && vShape < 4.5 ) color *= 0.92 + 0.14 * vCorner.y;
  gl_FragColor = vec4( color, a );
}
`,
};

class Cloud {
  constructor(count, glowing) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = PLAIN.index;
    g.setAttribute('position', PLAIN.attributes.position);
    const own = (size) => new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage);
    Object.assign(this, { place: own(3), look: own(4), tint: own(4) });
    for (const name of ['place', 'look', 'tint']) g.setAttribute(name, this[name]);
    g.instanceCount = count;
    this.object = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...SHADER, uniforms: { ...uniforms }, transparent: true, depthWrite: false,
      blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.object.frustumCulled = false;
    this.object.renderOrder = glowing ? 8 : 7;
  }
  changed() {
    this.place.needsUpdate = this.look.needsUpdate = this.tint.needsUpdate = true;
  }
}

/** What floats in the air of a planet: [shape, size, colours, how fast it falls, how it blows, how much you see]. */
const FLOATS = {
  pollen: { shape: 0, size: [0.08, 0.16], colors: ['#fff6cf', '#ffffff'], fall: -0.05, wind: 0.5, shown: 0.75, count: 90 },
  leaves: { shape: 1, size: [0.26, 0.42], colors: ['#e07b34', '#d9492f', '#f0b53f', '#b5552b'], fall: 0.55, wind: 1.1, shown: 1, count: 70 },
  snow: { shape: 2, size: [0.09, 0.2], colors: ['#ffffff', '#eef5ff'], fall: 0.8, wind: 0.5, shown: 0.95, count: 150 },
  petals: { shape: 1, size: [0.17, 0.27], colors: ['#ffb3cd', '#fff0f4', '#ff8fb0'], fall: 0.42, wind: 0.95, shown: 1, count: 70 },
};
const BOX = { x: 15, h: 11, along: 34 };
const mod = THREE.MathUtils.euclideanModulo;

export class Particles {
  constructor() {
    this.group = new THREE.Group();
    this.air = new Cloud(AIR, false);
    this.flies = new Cloud(FLIES, true);
    this.bursts = new Cloud(ROOM, false);
    this.live = [];
    this.color = new THREE.Color();
    this.group.add(this.air.object, this.bursts.object, this.flies.object);
    this.floats = FLOATS.pollen;
    this.extra = null;
    this.time = 0;
    for (let i = 0; i < FLIES; i++) this.flies.tint.setXYZW(i, 1, 0.86, 0.42, 1);
    for (let i = 0; i < ROOM; i++) this.bursts.look.setW(i, 0);
  }

  /** @param {'pollen' | 'leaves' | 'snow' | 'petals'} air */
  set look({ air }) {
    this.floats = FLOATS[air];
  }

  /** Petals as well, when a planet is free. @param {string[] | null} colors */
  set petalsToo(colors) {
    this.extra = colors && { ...FLOATS.petals, colors };
  }

  /**
   * Something flies up.
   * @param {{x:number, h:number, along:number}} from
   * @param {{count?:number, shape?:number, colors?:string[], size?:number[], speed?:number, up?:number, falls?:number,
   *   seconds?:number, wide?:number, glow?:number, turn?:number, drag?:number}} o
   */
  burst({ x, h, along }, {
    count = 12, shape = 0, colors = ['#ffffff'], size = [0.2, 0.34], speed = 2.4, up = 3, falls = 7, seconds = 0.9, wide = 0.3,
    glow = 0.25, turn = 3, drag = 1.2,
  } = {}) {
    for (let i = 0; i < count; i++) {
      if (this.live.length >= ROOM) this.live.shift();
      const a = Math.random() * Math.PI * 2, out = Math.sqrt(Math.random());
      const { r, g, b } = this.color.set(colors[i % colors.length]);
      this.live.push({
        x: x + Math.cos(a) * out * wide, h: h + Math.random() * 0.2, along: along + Math.sin(a) * out * wide,
        vx: Math.cos(a) * out * speed, vh: up * (0.55 + Math.random() * 0.6), va: Math.sin(a) * out * speed,
        size: size[0] + Math.random() * (size[1] - size[0]), shape, r, g, b, glow, falls, drag,
        angle: shape === 3 ? (Math.random() - 0.5) * 0.7 : Math.random() * 6.28, turn: (Math.random() - 0.5) * turn,
        t: 0, seconds: seconds * (0.7 + Math.random() * 0.6),
      });
    }
  }

  /** @param {{dt:number, focus:number, x:number, night:number, ball:number}} o */
  update(dt, { focus, x, night, ball }) {
    this.time += dt;
    const { time, air, flies, bursts, floats } = this, near = 1 - ball;
    // What floats there. Each has its place in a box that goes along with you, and comes back in on the other side.
    for (let i = 0; i < AIR; i++) {
      const own = i % 3 === 0 && this.extra ? this.extra : floats, [a, b] = own.size;
      const r1 = hash(i, 1), r2 = hash(i, 2), r3 = hash(i, 3), r4 = hash(i, 4);
      const h = mod(r2 * BOX.h - time * own.fall * (0.7 + r4 * 0.6), BOX.h);
      const px = mod(r1 * BOX.x * 2 + time * own.wind * (0.5 + r3) + Math.sin(time * 0.7 + i) * 0.7 - x, BOX.x * 2) - BOX.x + x;
      const pa = mod(r3 * BOX.along + Math.sin(time * 0.5 + i * 1.7) * 0.8 - focus + 6, BOX.along) - 6 + focus;
      const edge = Math.min(1, h / 1.2, (BOX.h - h) / 2, (BOX.x - Math.abs(px - x)) / 3, (pa - focus + 6) / 3, (BOX.along - 6 - pa + focus) / 6);
      air.place.setXYZ(i, px, h + 0.1, mod(pa, LENGTH));
      const shown = i < (this.extra ? AIR : own.count) ? Math.max(0, edge) * own.shown * near * (own.shape === 0 ? 1 - night : 1) : 0;
      air.look.setXYZW(i, a + r4 * (b - a), i + time * (r1 - 0.5) * 2, own.shape, shown);
      const { r, g, b: blue } = this.color.set(own.colors[i % own.colors.length]);
      air.tint.setXYZW(i, r, g, blue, own.shape === 0 ? 0.6 : 0.12);
    }
    air.changed();
    flies.object.visible = night * near > 0.01 && floats.shape !== 2;
    if (flies.object.visible) {
      for (let i = 0; i < FLIES; i++) {
        const r1 = hash(i, 5), r2 = hash(i, 6), r3 = hash(i, 7);
        const px = mod(r1 * 22 + Math.sin(time * 0.5 + i) * 1.6 - x, 22) - 11 + x, pa = mod(r2 * 30 + Math.sin(time * 0.37 + i * 2) * 1.6 - focus + 4, 30) - 4 + focus;
        flies.place.setXYZ(i, px, 0.5 + r3 * 2.2 + Math.sin(time * 0.9 + i * 3) * 0.4, mod(pa, LENGTH));
        const on = Math.max(0, Math.sin(time * (0.8 + r3) + i * 2.4)) ** 2;
        flies.look.setXYZW(i, 0.34, 0, 0, on * night * near * Math.min(1, (11 - Math.abs(px - x)) / 3));
      }
      flies.changed();
    }
    this.live = this.live.filter((one) => (one.t += dt / one.seconds) < 1);
    const { live } = this;
    bursts.object.geometry.instanceCount = live.length;
    live.forEach((one, i) => {
      const slow = Math.exp(-one.drag * dt);
      one.vx *= slow;
      one.va *= slow;
      one.vh = one.vh * slow - one.falls * dt;
      one.x += one.vx * dt;
      one.along += one.va * dt;
      one.h = Math.max(0.06, one.h + one.vh * dt);
      one.angle += one.turn * dt;
      bursts.place.setXYZ(i, one.x, one.h, mod(one.along, LENGTH));
      bursts.look.setXYZW(i, one.size * Math.min(1, one.t * 9), one.angle, one.shape, 1 - one.t ** 3);
      bursts.tint.setXYZW(i, one.r, one.g, one.b, one.glow);
    });
    if (live.length) bursts.changed();
  }

  // ── What flies up where ─────────────────────────────────────────────

  dust(at) {
    this.burst(at, { count: 7, shape: 6, colors: ['#f1e0bd', '#e0caa0'], size: [0.25, 0.5], speed: 2.2, up: 0.9, falls: 1, seconds: 0.5, glow: 0 });
  }
  hearts(at, count = 7) {
    this.burst(at, { count, shape: 3, colors: ['#f0574a', '#f98a72', '#ffb3a0'], size: [0.34, 0.6], speed: 1.9, up: 3.4, falls: 2.6, seconds: 1.15, wide: 0.5, glow: 0.7 });
  }
  stars(at, count = 14, colors = ['#ffd65c', '#fff2b8', '#ffb34d']) {
    this.burst(at, { count, shape: 4, colors, size: [0.28, 0.5], speed: 3.6, up: 4.4, falls: 8, seconds: 0.95, glow: 0.85, turn: 7 });
  }
  petals(at, colors, count = 16) {
    this.burst(at, { count, shape: 1, colors, size: [0.2, 0.34], speed: 2.6, up: 3.6, falls: 4, seconds: 1.3, wide: 0.9, glow: 0.2, turn: 6 });
  }
  splash(at, colors = ['#7a5238', '#94664a']) {
    this.burst(at, { count: 22, shape: 5, colors, size: [0.14, 0.34], speed: 3.4, up: 4.8, falls: 13, seconds: 0.75, wide: 0.7, glow: 0 });
  }
  leavesUp(at, colors, count = 14) {
    this.petals(at, colors, count);
  }
  puff(at, count = 12) {
    this.burst(at, { count, shape: 6, colors: ['#ffffff', '#f3ead6'], size: [0.6, 1.2], speed: 2.6, up: 1.6, falls: 0.6, seconds: 0.8, wide: 1, glow: 0.1 });
  }
}
