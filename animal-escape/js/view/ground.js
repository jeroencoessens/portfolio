/** The land: a valley with the route in it, hills on both sides, fields, a brook and lakes. */
import * as THREE from 'three';
import { hash } from '../sim/random.js';
import { BEND, LENGTH } from './bend.js';
import { AIR, material, mesh, uniforms } from './materials.js';
import { ramp } from './maths.js';
import { lane } from './route.js';
import { ROUTE, toRoute } from './sites.js';

const ROWS = 100, STEP = LENGTH / ROWS;
/** Columns, from the route to the side. Beyond 40 they only show on a wide screen. */
const ASIDE = [0, 1.15, 2.35, 3.6, 5, 6.7, 8.6, 10.8, 13.2, 16, 19.2, 23, 27.5, 33, 40, 50, 64, 84, 112];
const COLUMNS = [...ASIDE.slice(1).reverse().map((x) => -x), ...ASIDE];
export const WATER_LEVEL = -0.5;
const FIELD = 10; // the size of a field

/** Land where nobody lives yet. */
const PALE = '#d5d3c2';

const { clamp, euclideanModulo: mod, lerp } = THREE.MathUtils;
const soft = (t) => t * t * (3 - 2 * t);

/** Hills that fit in the ring, from 0 to 1. `size` goes a whole number of times into it. */
export function noise(x, along, size, seed) {
  const n = Math.round(LENGTH / size), u = mod(along, LENGTH) / size, v = x / size;
  const i = Math.floor(u), j = Math.floor(v), s = soft(u - i), t = soft(v - j);
  const at = (a, b) => hash(mod(a, n), b, seed);
  return lerp(lerp(at(i, j), at(i + 1, j), s), lerp(at(i, j + 1), at(i + 1, j + 1), s), t);
}

export class Ground {
  /**
   * @param {import('../config/planets.js').LOOKS} looks one, or more: then every part of the planet looks like another
   * @param {number} seed
   * @param {typeof ROUTE} [layout] where the water is, and what has to stay flat
   */
  constructor(looks, seed, layout = ROUTE) {
    this.looks = looks;
    this.seed = seed;
    this.layout = layout;
    this.material = material(['LAND']);
    this.mesh = mesh(this.#land(), this.material, { casts: false });
    this.water = this.#water();
  }

  /** Which of the looks it has there. The border between two is ragged. */
  #part(x, along) {
    const { length } = this.looks;
    if (length === 1) return 0;
    return Math.floor((mod(along + (noise(x, along, 5, this.seed + 8) - 0.5) * 8, LENGTH) / LENGTH) * length);
  }
  #hill({ high, wide, peaked }, x, along) {
    const { seed } = this, up = ramp(toRoute(x, along), 7.5, 30);
    let hill = noise(x, along, wide, seed) * 0.72 + noise(x, along, 16, seed + 1) * 0.28;
    hill = lerp(hill, 1 - Math.abs(hill * 2 - 1), peaked);
    return high * up * (0.3 + hill * 1.05) + high * 0.5 * ramp(Math.abs(x), 40, 110);
  }
  /** Where one look goes over into the next, so do the hills. */
  #hills(x, along) {
    const { looks } = this, { length } = looks;
    if (length === 1) return this.#hill(looks[0].hills, x, along);
    const at = (mod(along, LENGTH) / LENGTH) * length - 0.5, i = Math.floor(at);
    const [a, b] = [i, i + 1].map((n) => this.#hill(looks[mod(n, length)].hills, x, along));
    return lerp(a, b, ramp(at - i, 0.2, 0.8));
  }

  /** How high the ground is. */
  height(x, along) {
    const { seed, layout } = this;
    const fromRoute = toRoute(x, along), fromWater = layout.toWater(x, along), fromPlot = layout.toPlot(x, along);
    let h = this.#hills(x, along);
    h += (noise(x, along, 8, seed + 2) - 0.32) * 1.5 * ramp(fromRoute, 3.4, 11);
    h *= ramp(fromPlot, 0, 5) * ramp(fromWater, 0.6, 13);
    h *= ramp(fromRoute, 2.4, 6);
    // Where the route crosses the brook there is a bridge, so there the water goes on.
    return lerp(-1.5, h, ramp(fromWater, -0.9, 1.1));
  }

  /** The colour where it is cared for, and where it is farmed or empty. */
  #paint(look, x, along, h, slope, fresh, worn) {
    const { seed, layout } = this, [low, middle, high] = look.land;
    const fromRoute = toRoute(x, along), fromWater = layout.toWater(x, along), fromPlot = layout.toPlot(x, along);
    const spots = noise(x, along, 6.4, seed + 3), patches = noise(x, along, 20, seed + 4);
    fresh.set(low).lerp(tint.set(middle), clamp(patches * 1.5 - 0.2 + spots * 0.3, 0, 1));
    fresh.lerp(tint.set(high), clamp(h / (look.hills.high * 0.9), 0, 1) * 0.8 + spots * 0.12);
    if (layout.farmed) {
      // Fields lie in rows, a different crop in every one.
      const i = Math.floor(mod(along, LENGTH) / FIELD), j = Math.floor((x + (i % 2) * 4) / (FIELD * 1.3));
      worn.set(look.crops[Math.floor(hash(i, j, seed + 5) * look.crops.length)]);
      worn.multiplyScalar(Math.floor(mod(along, LENGTH) / STEP) % 2 ? 1 : 0.94);
      const verge = ramp(fromRoute, 8.5, 4.5);
      worn.lerp(tint.set(look.crops[2]).lerp(blend.set(low), 0.35), Math.max(verge, 0.18));
      worn.lerp(blend.copy(fresh), 0.14 + 0.3 * ramp(Math.abs(x), 24, 40));
    } else worn.copy(fresh).lerp(tint.set(PALE), 0.74);
    const steep = ramp(slope, 0.95, 1.7);
    const shore = ramp(fromWater, 1.9, 0.5), path = ramp(fromRoute + (spots - 0.5) * 0.9, layout.path, layout.path - 0.85);
    const yard = ramp(fromPlot, -0.6, -3) * (layout.farmed ? 0.5 : 0.2);
    for (const color of [fresh, worn]) {
      color.lerp(tint.set(look.rock), steep * 0.8);
      color.lerp(tint.set(look.shore), shore);
      color.lerp(tint.set(look.path).multiplyScalar(0.92), Math.max(path, yard));
      if (h < WATER_LEVEL) color.multiplyScalar(0.8);
      color.multiplyScalar(0.965 + spots * 0.07);
    }
  }

  #land() {
    const { seed } = this, place = [];
    for (let r = 0; r <= ROWS; r++) {
      for (const c of COLUMNS) {
        const own = r % ROWS, edge = Math.abs(c), loose = ramp(edge, 4, 9), wide = Math.min(4, edge * 0.16);
        const along = r * STEP + (hash(own, c * 20, seed + 6) - 0.5) * 1.1 * loose;
        const x = lane(along) * (1 - ramp(edge, 8, 32)) + c + (hash(own, c * 20, seed + 7) - 0.5) * wide * loose;
        place.push([x, this.height(x, along), along]);
      }
    }
    const wide = COLUMNS.length, n = ROWS * (wide - 1) * 6;
    const data = { position: [], normal: [], color: [], worn: [], seam: [], region: [] };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), normal = new THREE.Vector3();
    const fresh = new THREE.Color(), worn = new THREE.Color();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < wide - 1; c++) {
        const [p, q, s, t] = [place[r * wide + c], place[r * wide + c + 1], place[(r + 1) * wide + c], place[(r + 1) * wide + c + 1]];
        const faces = (r + c) % 2 ? [[p, q, t], [p, t, s]] : [[p, q, s], [q, t, s]];
        for (const face of faces) {
          const [one, two, three] = face;
          a.set(two[0] - one[0], two[1] - one[1], one[2] - two[2]);
          b.set(three[0] - one[0], three[1] - one[1], one[2] - three[2]);
          normal.crossVectors(a, b).normalize();
          const x = (one[0] + two[0] + three[0]) / 3, h = (one[1] + two[1] + three[1]) / 3, along = (one[2] + two[2] + three[2]) / 3;
          const part = this.#part(x, along);
          this.#paint(this.looks[part], x, along, h, Math.hypot(normal.x, normal.z) / normal.y, fresh, worn);
          for (const [vx, vh, va] of face) {
            data.position.push(vx, vh, -va);
            data.normal.push(normal.x, normal.y, normal.z);
            data.color.push(fresh.r, fresh.g, fresh.b);
            data.worn.push(worn.r, worn.g, worn.b);
            data.seam.push(r * STEP);
            data.region.push(part);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, size] of Object.entries({ position: 3, normal: 3, color: 3, worn: 3, seam: 1, region: 1 })) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size));
    }
    g.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    return g;
  }

  /** Water lies wherever the ground is low enough. */
  #water() {
    const size = 1.6, side = 56, cells = Math.ceil((2 * side) / size), rows = Math.round(LENGTH / size);
    const position = [], seam = [], depth = [];
    const deep = (x, along) => Math.min(1, Math.max(0, (WATER_LEVEL - this.height(x, along)) / 1));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cells; c++) {
        const x = -side + c * size, along = r * size;
        if (this.layout.toWater(x + size / 2, along + size / 2) > size * 1.5) continue;
        const corners = [[x, along], [x + size, along], [x + size, along + size], [x, along + size]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const [vx, va] = corners[i];
          position.push(vx, WATER_LEVEL, -va);
          seam.push(along);
          depth.push(deep(vx, va));
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('seam', new THREE.Float32BufferAttribute(seam, 1));
    g.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
    const [shallow, dark] = this.looks[0].water;
    const object = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...WATER, uniforms: { ...uniforms, shallow: { value: new THREE.Color(shallow) }, dark: { value: new THREE.Color(dark) } },
    }));
    object.frustumCulled = false;
    return object;
  }

  /** @param {number | number[]} progress of the planet, 0 to 1, or of every part of it */
  set fresh(progress) {
    uniforms.fresh.value.forEach((_, i, all) => (all[i] = Array.isArray(progress) ? progress[i] : progress));
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.water.geometry.dispose();
    this.water.material.dispose();
    this.material.main.dispose();
    this.material.depth.dispose();
  }
}
const tint = new THREE.Color(), blend = new THREE.Color();

const WATER = {
  vertexShader: /* glsl */ `
${BEND}
attribute float seam;
attribute float depth;
varying vec3 vGlow;
varying vec3 vStrip;
varying vec3 vView;
varying vec3 vUp;
varying float vDepth;
void main() {
  float most = 1.5708 / bend.y;
  stand( vec3( clamp( position.x, - most, most ), position.y, aheadOf( seam ) - position.z - seam ) );
  vStrip = vec3( position.x, position.y, - position.z );
  vGlow = vec3( 0.0 );
  vDepth = depth;
  vUp = mat3( viewMatrix ) * atUp;
  vec4 view = viewMatrix * vec4( atPlace, 1.0 );
  vView = - view.xyz;
  gl_Position = projectionMatrix * view;
}
`,
  fragmentShader: /* glsl */ `
#include <common>
${AIR}
uniform vec3 shallow;
uniform vec3 dark;
uniform vec3 sky;
varying vec3 vView;
varying vec3 vUp;
varying float vDepth;
void main() {
  vec2 p = vec2( vStrip.x, vStrip.z );
  float a = sin( p.x * 1.7 + time * 0.9 + sin( p.y * 1.1 - time * 0.4 ) * 1.3 );
  float b = sin( p.y * 2.1 - time * 0.7 + sin( p.x * 0.9 + time * 0.3 ) * 1.5 );
  vec3 color = mix( shallow, dark, smoothstep( 0.0, 1.0, vDepth ) );
  float grazing = 1.0 - clamp( dot( normalize( vUp ), normalize( vView ) ), 0.0, 1.0 );
  color *= sunlight;
  color = mix( color, sky, 0.18 + 0.5 * pow( grazing, 2.5 ) );
  color += ( 0.05 + 0.20 * pow( grazing, 2.0 ) ) * smoothstep( 0.62, 0.95, a * b ) * shine;
  float edge = vDepth + 0.05 * sin( time * 1.2 + p.x * 2.0 + p.y * 1.4 );
  color = mix( color, vec3( 1.0 ) * sunlight, 0.6 * smoothstep( 0.16, 0.05, edge ) );
  float night = nightSide( vStrip.z ), on = max( lamps * ( 1.0 - bend.w ), night );
  color = color * mix( vec3( 1.0 ), vec3( 0.34, 0.47, 0.80 ), night ) + byLanterns( vStrip, on ) * 0.35;
  gl_FragColor = vec4( inAir( color, vView ), 1.0 );
}
`,
};
