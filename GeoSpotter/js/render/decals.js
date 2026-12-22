// Flat marks on the ground (shadows, rings, ripples, the range around you) and the light beams over
// rescue places. All marks together are one draw call, all beams another (render/many.js).
//
// Marks are flat and the 3D relief isn't: they're compared with the ground as if they were a few times their own
// size nearer to you, so the slope they lie on never swallows them, but a hill in front hides them. They sit on
// their own layer, which ThreeLayer draws first, so the models drawn after always cover them.

import * as THREE from 'three';
import { ManyMarks } from './many.js';

export const DECAL_LAYER = 1;

/** Shapes for add(): a soft shadow, a full disc, or a ring (the inner edge as a share of its size). */
export const SHADOW = -1;
export const DISC = 0;

const VERTEX = /* glsl */ `
attribute vec4 at;
attribute vec4 tone;
attribute float shape;
varying vec2 vAt;
varying vec4 vTone;
varying float vShape;
void main() {
  vAt = position.xz;
  vTone = tone;
  vShape = shape;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at.xyz + position * at.w, 1.0);
  // Depth in clip space is a + b / w, with w the distance along the view in map units.
  vec3 depth = vec3(projectionMatrix[0][2], projectionMatrix[1][2], projectionMatrix[2][2]);
  vec3 along = vec3(projectionMatrix[0][3], projectionMatrix[1][3], projectionMatrix[2][3]);
  float a = dot(depth, along) / dot(along, along);
  float b = projectionMatrix[3][2] - a * projectionMatrix[3][3];
  float nearer = gl_Position.w - 3.0 * at.w * length(along);
  gl_Position.z = nearer > 0.0 ? max(a + b / nearer, -1.0) * gl_Position.w : -gl_Position.w;
}`;

const decalMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: VERTEX,
  // Edges are drawn a pixel soft, so thin rings stay smooth at any distance.
  fragmentShader: /* glsl */ `
varying vec2 vAt;
varying vec4 vTone;
varying float vShape;
void main() {
  float r = length(vAt);
  float px = fwidth(r);
  float a = vShape < 0.0 ? max(0.0, 1.0 - r) : 1.0 - smoothstep(1.0 - px, 1.0, r);
  if (vShape > 0.0) a *= smoothstep(vShape - px, vShape, r);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vTone.rgb, vTone.a * a);
  #include <colorspace_fragment>
}`,
});

/** Marks on the ground: add(x, y, z, radius, colour, alpha, SHADOW | DISC | inner edge). */
export class Decals extends ManyMarks {
  constructor(scene, order = 0) {
    super(scene, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), decalMaterial, { layer: DECAL_LAYER, order });
  }

  shadow(x, y, z, radius, strength = 0.45) {
    this.add(x, y, z, radius, BLACK, strength, SHADOW);
  }
}
const BLACK = new THREE.Color(0);

const beamMaterial = new THREE.ShaderMaterial({
  transparent: true,
  premultipliedAlpha: true, // half glow, half paint: pure glow turns every colour white by day
  depthWrite: false,
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
attribute vec4 at;
attribute vec4 tone;
varying float vUp;
varying vec4 vTone;
void main() {
  vUp = uv.y;
  vTone = tone;
  // A beam between you and the camera would cut across the view: it fades out as its foot leaves the bottom.
  vec4 foot = projectionMatrix * modelViewMatrix * vec4(at.xyz, 1.0);
  vTone.a *= foot.w > 0.0 ? smoothstep(-1.05, -0.8, foot.y / foot.w) : 0.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at.xyz + position * at.w, 1.0);
}`,
  fragmentShader: /* glsl */ `
varying float vUp;
varying vec4 vTone;
void main() {
  float a = vTone.a * mix(0.06, 0.62, smoothstep(0.06, 0.24, vUp)) * (1.0 - smoothstep(0.2, 1.0, vUp)); // brightest just above the model
  gl_FragColor = vec4(vTone.rgb, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.5);
}`,
});

/** Light beams: add(x, y, z, scale, colour, brightness). About 26 × the scale tall. */
export class Beams extends ManyMarks {
  constructor(scene) {
    super(scene, new THREE.CylinderGeometry(0.9, 1.6, 26, 16, 1, true).translate(0, 13, 0), beamMaterial, { order: 4 });
  }
}
