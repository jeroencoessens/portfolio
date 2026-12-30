/** One pool of small sprites for dust, sparks, confetti, hearts and smoke. */
import * as THREE from 'three';
import { uniforms } from './materials.js';

const MAX = 700;
/** PUFF is soft too, but does not shine: dust, smoke and water are as light as the hour. */
export const SHAPE = { SOFT: 0, SQUARE: 1, HEART: 2, STAR: 3, PUFF: 4 };

const VERTEX = /* glsl */ `
attribute vec4 tint;
attribute vec3 info; // size, shape, rotation
uniform float scale;
varying vec4 vTint;
varying vec2 vInfo;
void main() {
  vTint = tint;
  vInfo = info.yz;
  vec4 view = modelViewMatrix * vec4( position, 1.0 );
  gl_Position = projectionMatrix * view;
  gl_PointSize = scale * info.x / - view.z;
}
`;
const FRAGMENT = /* glsl */ `
uniform vec3 light;
varying vec4 vTint;
varying vec2 vInfo;

float soft( vec2 p ) {
  return smoothstep( 1.0, 0.35, length( p ) );
}
/** Confetti: a square that tumbles. */
float square( vec2 p ) {
  p.y /= max( 0.15, abs( cos( vInfo.y * 1.7 ) ) );
  return step( max( abs( p.x ), abs( p.y ) ), 0.62 );
}
float heart( vec2 p ) {
  p = p * 1.25 + vec2( 0.0, 0.25 );
  p.x = abs( p.x );
  float d = p.y - sqrt( p.x ) * 0.75;
  return smoothstep( 1.0, 0.85, p.x * p.x + d * d );
}
float star( vec2 p ) {
  p = abs( p );
  return smoothstep( 1.0, 0.7, p.x + p.y + 2.2 * sqrt( p.x * p.y ) );
}

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  p.y = - p.y;
  float c = cos( vInfo.y ), s = sin( vInfo.y );
  vec2 turned = mat2( c, - s, s, c ) * p;
  bool puff = vInfo.x > 3.5;
  float a = puff || vInfo.x < 0.5 ? soft( p )
    : vInfo.x < 1.5 ? square( turned ) : vInfo.x < 2.5 ? heart( p ) : star( turned );
  if ( a * vTint.a < 0.01 ) discard;
  gl_FragColor = vec4( puff ? vTint.rgb * light : vTint.rgb, a * vTint.a );
}
`;

const between = (from, to) => from + Math.random() * (to - from);

export class Particles {
  constructor(scene) {
    this.live = [];
    this.position = new Float32Array(MAX * 3);
    this.color = new Float32Array(MAX * 4);
    this.info = new Float32Array(MAX * 3);
    this.tint = new THREE.Color();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(this.color, 4));
    g.setAttribute('info', new THREE.BufferAttribute(this.info, 3));
    g.setDrawRange(0, 0);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { scale: { value: 1 }, light: uniforms.light },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }

  /**
   * @param {THREE.Vector3} at
   * @param {object} o
   * @param {number} [o.count]
   * @param {string[]} [o.colors]
   * @param {number} [o.size] world units
   * @param {number} [o.life] seconds
   * @param {number} [o.up] speed away from the ground
   * @param {number} [o.out] speed sideways
   * @param {number} [o.gravity] pull back to the ground
   * @param {number} [o.spread] starting distance from `at`
   * @param {number} [o.grow] size change over its life
   * @param {number} [o.drag] how quickly it slows down
   */
  burst(at, {
    count = 8, colors = ['#ffffff'], size = 0.2, life = 0.8, up = 1.5, out = 1, gravity = 0, spread = 0.1, grow = 0,
    alpha = 1, shape = SHAPE.SOFT, drag = 1,
  } = {}) {
    const normal = at.clone().normalize();
    const a = new THREE.Vector3(normal.y, normal.z, normal.x).cross(normal).normalize();
    const b = new THREE.Vector3().crossVectors(normal, a);
    for (let i = 0; i < count && this.live.length < MAX; i++) {
      const angle = between(0, Math.PI * 2), power = Math.sqrt(Math.random());
      const side = a.clone().multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle));
      this.live.push({
        normal, gravity, drag, grow, alpha, shape,
        at: at.clone().addScaledVector(side, spread * power).addScaledVector(normal, between(0, spread * 0.5)),
        speed: side.multiplyScalar(out * power).addScaledVector(normal, up * between(0.6, 1.2)),
        color: colors[Math.floor(Math.random() * colors.length)],
        size: size * between(0.7, 1.3),
        life: life * between(0.7, 1.3),
        age: 0,
        turn: between(0, 6),
        spin: between(-5, 5),
      });
    }
  }

  /** A sprite that flies in an arc. `from` and `to` may move. */
  fly(from, to, { color = '#ffffff', size = 0.3, life = 0.45, arc = 1.2, shape = SHAPE.SOFT, done } = {}) {
    if (this.live.length >= MAX) {
      done?.();
      return;
    }
    this.live.push({
      from, to, arc, done, color, size, life, shape,
      at: from.clone(), normal: from.clone().normalize(), age: 0, turn: 0, spin: 6, grow: -0.3, alpha: 1,
    });
  }

  #move(q, dt) {
    q.turn += q.spin * dt;
    if (q.to) {
      const t = q.age / q.life;
      q.at.lerpVectors(q.from, q.to, THREE.MathUtils.smoothstep(t, 0, 1))
        .addScaledVector(q.normal, Math.sin(t * Math.PI) * q.arc);
    } else {
      q.speed.addScaledVector(q.normal, -q.gravity * dt).multiplyScalar(Math.exp(-dt * q.drag));
      q.at.addScaledVector(q.speed, dt);
    }
  }

  #draw(q, i) {
    const t = q.age / q.life;
    const { r, g, b } = this.tint.set(q.color);
    q.at.toArray(this.position, i * 3);
    this.color.set([r, g, b, q.alpha * Math.min(1, (1 - t) * 2.5)], i * 4);
    this.info.set([q.size * (1 + q.grow * t), q.shape, q.turn], i * 3);
  }

  /** @param {{height:number, ratio:number}} pixels */
  update(dt, camera, { height, ratio }) {
    const finished = [];
    this.live = this.live.filter((q) => {
      q.age += dt;
      if (q.age < q.life) return true;
      if (q.done) finished.push(q.done);
      return false;
    });
    this.live.forEach((q, i) => {
      this.#move(q, dt);
      this.#draw(q, i);
    });
    for (const done of finished) done();
    const { geometry, material } = this.points;
    geometry.setDrawRange(0, this.live.length);
    for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
    material.uniforms.scale.value = camera.projectionMatrix.elements[5] * height * ratio;
  }
}
