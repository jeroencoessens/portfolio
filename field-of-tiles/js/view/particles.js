/** One pool of small sprites for dust, sparks, confetti, hearts and smoke. */
import * as THREE from 'three';

const MAX = 700;
export const SHAPE = { SOFT: 0, SQUARE: 1, HEART: 2, STAR: 3 };

export class Particles {
  constructor(scene) {
    this.live = [];
    this.position = new Float32Array(MAX * 3);
    this.color = new Float32Array(MAX * 4);
    this.info = new Float32Array(MAX * 3); // size, shape, rotation
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(this.color, 4));
    g.setAttribute('info', new THREE.BufferAttribute(this.info, 3));
    g.setDrawRange(0, 0);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { scale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec4 tint; attribute vec3 info; uniform float scale; varying vec4 vTint; varying vec2 vInfo;
        void main() { vTint = tint; vInfo = info.yz; vec4 v = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * v; gl_PointSize = scale * info.x / - v.z; }`,
      fragmentShader: /* glsl */ `
        varying vec4 vTint; varying vec2 vInfo;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = - p.y;
          float a;
          if ( vInfo.x < 0.5 ) a = smoothstep( 1.0, 0.35, length( p ) );
          else {
            float c = cos( vInfo.y ), s = sin( vInfo.y );
            if ( vInfo.x < 1.5 ) { p = mat2( c, - s, s, c ) * p; p.y /= max( 0.15, abs( cos( vInfo.y * 1.7 ) ) ); a = step( max( abs( p.x ), abs( p.y ) ), 0.62 ); }
            else if ( vInfo.x < 2.5 ) { p = p * 1.25 + vec2( 0.0, 0.25 ); p.x = abs( p.x ); float d = p.y - sqrt( p.x ) * 0.75; a = smoothstep( 1.0, 0.85, p.x * p.x + d * d ); }
            else { p = mat2( c, - s, s, c ) * p; float k = abs( p.x ) + abs( p.y ) + 2.2 * sqrt( abs( p.x * p.y ) ); a = smoothstep( 1.0, 0.7, k ); }
          }
          if ( a * vTint.a < 0.01 ) discard;
          gl_FragColor = vec4( vTint.rgb, a * vTint.a );
        }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this.tint = new THREE.Color();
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
   */
  burst(at, { count = 8, colors = ['#ffffff'], size = 0.2, life = 0.8, up = 1.5, out = 1, gravity = 0, spread = 0.1, grow = 0, alpha = 1, shape = SHAPE.SOFT, drag = 1 } = {}) {
    const normal = at.clone().normalize();
    const a = new THREE.Vector3(normal.y, normal.z, normal.x).cross(normal).normalize();
    const b = new THREE.Vector3().crossVectors(normal, a);
    for (let i = 0; i < count && this.live.length < MAX; i++) {
      const angle = Math.random() * Math.PI * 2, power = Math.sqrt(Math.random());
      const side = a.clone().multiplyScalar(Math.cos(angle)).addScaledVector(b, Math.sin(angle));
      this.live.push({
        p: at.clone().addScaledVector(side, spread * power).addScaledVector(normal, spread * Math.random() * 0.5),
        v: side.multiplyScalar(out * power).addScaledVector(normal, up * (0.6 + Math.random() * 0.6)),
        normal, gravity, drag, grow, alpha, shape,
        size: size * (0.7 + Math.random() * 0.6), age: 0, life: life * (0.7 + Math.random() * 0.6),
        color: colors[Math.floor(Math.random() * colors.length)], turn: Math.random() * 6, spin: (Math.random() - 0.5) * 10,
      });
    }
  }

  /** A sprite that flies from one point to another in an arc. `from` and `to` may move. */
  fly(from, to, { color = '#ffffff', size = 0.3, life = 0.45, arc = 1.2, shape = SHAPE.SOFT, done } = {}) {
    if (this.live.length >= MAX) return done?.();
    this.live.push({ from, to, arc, done, p: from.clone(), v: new THREE.Vector3(), normal: from.clone().normalize(), gravity: 0, drag: 0, grow: -0.3, alpha: 1, shape, size, age: 0, life, color, turn: 0, spin: 6 });
  }

  update(dt, camera, pixels) {
    let n = 0;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const q = this.live[i];
      q.age += dt;
      if (q.age >= q.life) {
        this.live[i] = this.live[this.live.length - 1];
        this.live.pop();
        q.done?.();
        continue;
      }
      if (q.to) {
        const t = q.age / q.life;
        q.p.lerpVectors(q.from, q.to, t * t * (3 - 2 * t)).addScaledVector(q.normal, Math.sin(t * Math.PI) * q.arc);
        q.turn += q.spin * dt;
        continue;
      }
      q.v.addScaledVector(q.normal, -q.gravity * dt).multiplyScalar(Math.exp(-dt * q.drag));
      q.p.addScaledVector(q.v, dt);
      q.turn += q.spin * dt;
    }
    for (const q of this.live) {
      const t = q.age / q.life;
      q.p.toArray(this.position, n * 3);
      this.tint.set(q.color);
      this.color.set([this.tint.r, this.tint.g, this.tint.b, q.alpha * Math.min(1, (1 - t) * 2.5)], n * 4);
      this.info.set([q.size * (1 + q.grow * t), q.shape, q.turn], n * 3);
      n++;
    }
    const g = this.points.geometry;
    g.setDrawRange(0, n);
    for (const a of Object.values(g.attributes)) a.needsUpdate = true;
    this.points.material.uniforms.scale.value = camera.projectionMatrix.elements[5] * pixels.height * 0.5 * pixels.ratio * 2;
  }
}
