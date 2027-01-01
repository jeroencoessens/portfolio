/** The glow around lamps, when they are on. */
import * as THREE from 'three';
import { BEND, LENGTH, SPACING } from './bend.js';
import { uniforms } from './materials.js';
import { NIGHT_SIDE } from '../config/look.js';

const scale = { value: 800 };
/** @param {number} pixels high the screen is, times the zoom of the camera */
export const setHaloScale = (pixels) => (scale.value = pixels);

const SHADER = {
  vertexShader: /* glsl */ `
${BEND}
attribute vec3 root;
attribute vec2 info; // size, and the step at which it comes
uniform float built, scale, lamps, time;
varying float vOn;
void main() {
  stand( vec3( root.x, root.y, aheadOf( - root.z ) ) );
  vec4 view = viewMatrix * vec4( atPlace + bent( position ) * big, 1.0 );
  float tile = mod( - root.z, ${LENGTH.toFixed(1)} ) / ${SPACING.toFixed(1)};
  float dark = bend.w * smoothstep( ${NIGHT_SIDE[0].toFixed(1)}, ${NIGHT_SIDE[1].toFixed(1)}, tile ) * smoothstep( ${NIGHT_SIDE[3].toFixed(1)}, ${NIGHT_SIDE[2].toFixed(1)}, tile );
  vOn = max( lamps * ( 1.0 - bend.w ), dark ) * step( info.y - 0.3, built ) * ( 0.94 + 0.06 * sin( time * 2.3 + root.z * 3.0 + position.x * 5.0 ) );
  gl_PointSize = vOn > 0.01 ? scale * info.x * 1.9 / - view.z : 0.0;
  // As much closer as it is wide: then it is not half inside its lamp, and the ground does not cut it off.
  view.xyz *= 1.0 - min( 0.5, ( 0.25 + info.x * 0.9 ) / max( 1.0, length( view.xyz ) ) );
  gl_Position = projectionMatrix * view;
}
`,
  fragmentShader: /* glsl */ `
varying float vOn;
void main() {
  float r = length( gl_PointCoord - 0.5 ) * 2.0;
  float light = pow( max( 0.0, 1.0 - r ), 2.6 );
  gl_FragColor = vec4( vec3( 1.0, 0.66, 0.30 ) * light * vOn * 0.62, 1.0 );
}
`,
};

export class Halos {
  /**
   * @param {{at:number[], size:number, part:number}[]} lamps of a model
   * @param {{x:number, h?:number, along:number, turn:number} | {x:number, h?:number, along:number, turn:number}[]} sites
   * @param {{value:number}} [built]
   */
  constructor(lamps, sites, built = { value: 99 }) {
    this.lamps = lamps;
    const all = [sites].flat(), count = all.length * lamps.length, g = new THREE.BufferGeometry();
    for (const [name, n] of Object.entries({ position: 3, root: 3, info: 2 })) g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(count * n), n));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      ...SHADER, uniforms: { ...uniforms, built, scale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    all.forEach((site, i) => this.put(i, site));
  }
  /** The lamps of one of the sites are there now. */
  put(i, { x, h = 0, along, turn }) {
    const { position, root, info } = this.points.geometry.attributes, c = Math.cos(turn), s = Math.sin(turn);
    this.lamps.forEach(({ at: [ax, ay, az], size, part }, k) => {
      const n = i * this.lamps.length + k;
      position.setXYZ(n, ax * c + az * s, ay, -ax * s + az * c);
      root.setXYZ(n, x, h, -along);
      info.setXY(n, size, part);
    });
    position.needsUpdate = root.needsUpdate = info.needsUpdate = true;
  }
  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
