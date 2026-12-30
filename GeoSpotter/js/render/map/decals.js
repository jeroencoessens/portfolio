// Flat marks on the ground (shadows, rings, discs) and light beams. A Decals or a Beams is one draw call, however many it has.

import * as THREE from 'three';
import { ManyMarks } from '../models/many.js';

/** An animal on the map: its feet stay this far out of a slope (metres), and its shadow has this radius, in the model's own units. */
export const LIFT = 0.25;
export const ANIMAL_SHADOW = 1.2;

export const DECAL_LAYER = 1; // drawn before the models (three-layer.js), so those always cover the marks

// Shapes for add(): a soft shadow, a full disc, or a ring (its inner edge, as a share of its size).
const SHADOW = -1;
export const DISC = 0;
// The rim of a ring: from RIM_FROM of its width on, this much darker. A ring with an inner edge from THIN on has none.
const [THIN, RIM_FROM, RIM_DARK] = [0.9, 0.68, 0.72];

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
  // A mark is flat and the relief is not: it gets the depth of a spot a few times its own size nearer, so the slope under it never swallows it, but a
  // hill in front still hides it. Depth in clip space is a + b / w, with w the distance along the view (a metre is length(along) of it).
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
  // Edges are a pixel soft, so thin rings stay smooth at any distance. A ring that isn't thin has a darker rim: gold is as light as grass by day.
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
  float rim = vShape > 0.0 && vShape < ${THIN} ? smoothstep(${RIM_FROM} - px, ${RIM_FROM}, (r - vShape) / (1.0 - vShape)) : 0.0;
  gl_FragColor = vec4(vTone.rgb * (1.0 - ${RIM_DARK} * rim), vTone.a * a);
  #include <colorspace_fragment>
}`,
});

/** add(x, y, z, radius, colour, alpha, SHADOW | DISC | a ring's inner edge) */
export class Decals extends ManyMarks {
  constructor(scene, order = 0) {
    super(scene, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), decalMaterial, { layer: DECAL_LAYER, order });
  }

  shadow(x, y, z, radius) {
    this.add(x, y, z, radius, BLACK, 0.4, SHADOW);
  }
}
const BLACK = new THREE.Color(0);

const beamMaterial = new THREE.ShaderMaterial({
  transparent: true,
  premultipliedAlpha: true, // half glow, half paint: glow alone turns every colour white by day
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
  // Between you and the camera a beam would cut across the view: it fades out as its foot leaves the bottom of the screen.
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

/** add(x, y, z, scale, colour, brightness) */
export class Beams extends ManyMarks {
  constructor(scene) {
    super(scene, new THREE.CylinderGeometry(0.9, 1.6, 26, 16, 1, true).translate(0, 13, 0), beamMaterial, { order: 4 });
  }
}
