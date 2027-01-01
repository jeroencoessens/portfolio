/**
 * Two materials for everything except the planet: `solid` for single objects, `instanced` for props.
 *
 * Props have a "look" per copy:
 * look.x  number of visible pieces: ALL of them, or GONE to hide the main building too
 * look.y  growth of the plants, 0 to 1
 * look.z  0 = dry and dirty, 1 = fresh
 * look.w  size
 */
import * as THREE from 'three';
import { LANTERN } from '../config/look.js';
import { FLOAT, PLANT, PLANTS, Shape } from './models/shapes.js';

export const ALL = 99;
export const GONE = -5;

/** The colours are in gamma space. */
THREE.ColorManagement.enabled = false;

const color = () => ({ value: new THREE.Color(1, 1, 1) });
/** The scene and the sky keep these up to date. */
export const uniforms = {
  time: { value: 0 },
  pulse: { value: 0 }, // time for what only moves to be seen, see motion.js
  player: { value: new THREE.Vector3() },
  sun: { value: new THREE.Vector3(0, 1, 0) }, // where the light comes from: the sun or the moon

  // These change with the hour, see daytime.js
  light: color(), // on the ground, compared with noon
  shine: color(), // of the sun or the moon
  horizon: color(),
  top: color(),
  haze: color(),
  mist: { value: 0 }, // how much haze there is far away
  veil: { value: 0 }, // and close by, 0 to 1
  lamps: { value: 0 }, // how many are on, 0 to 1

  // The light of lamps around the player, see lamps.js
  pools: { value: null },
  poolsAt: { value: new THREE.Matrix4() },

  night: { value: 0 }, // how much darker the other side of the globe is, 0 to 1
};

/** Draw something apart from the world. @param {object} values of some uniforms, only for this */
export function apart(values, draw) {
  const before = Object.keys(values).map((key) => [key, uniforms[key].value]);
  for (const [key, value] of Object.entries(values)) uniforms[key].value = value;
  draw();
  for (const [key, value] of before) uniforms[key].value = value;
}

/** The light of lamps somewhere: of the lantern the player carries, and of everything that stands around. */
export const LAMPLIGHT = /* glsl */ `
uniform vec3 player;
uniform float lamps;
uniform sampler2D pools;
uniform mat4 poolsAt;
vec3 lamplight( vec3 at ) {
  float far = distance( at, player ) / ${LANTERN.reach.toFixed(1)};
  vec3 pool = texture2D( pools, ( poolsAt * vec4( at, 1.0 ) ).xy * 0.5 + 0.5 ).rgb;
  // Many lamps together do not make it day.
  return vec3( ${LANTERN.light} ) * lamps * exp( - far * far ) + 0.62 * ( 1.0 - exp( - 1.6 * pool ) );
}
`;
/** The air has a colour of its own, and hides what is far away. */
export const AIR = /* glsl */ `
uniform vec3 haze;
uniform float mist;
uniform float veil;
vec3 hazy( vec3 color, float far ) {
  float part = far * mist;
  return mix( color, haze, mix( veil, 0.75, 1.0 - exp( - part * part ) ) );
}
`;

const GLOW = /* glsl */ `
#include <common>
uniform vec3 player;
uniform float lamps;
attribute vec3 glow;
varying vec3 vGlow; // the light it gives itself
varying vec3 vAt;
`;
const DECLARE = /* glsl */ `
attribute float part;
attribute vec3 anchor;
attribute float sway;
attribute vec4 look;
uniform float time;
bool isPlant() { return part > ${PLANT}.0 - 0.5 && part < ${FLOAT}.0 - 0.5; }
bool isFloating() { return part > ${FLOAT}.0 - 0.5; }
float popUp( float t ) { return t + sin( t * 3.14159 ) * 0.25; }
`;
const MOVE = /* glsl */ `
vec3 transformed = vec3( position );
float gap = distance( ( modelMatrix * instanceMatrix * vec4( anchor, 1.0 ) ).xyz, player );
float phase = instanceMatrix[ 3 ].x * 0.7 + instanceMatrix[ 3 ].z;

float shown = clamp( 1.0 - look.x / ${GONE}.0, 0.0, 1.0 );
if ( isFloating() ) shown = smoothstep( 1.6, 2.6, gap ); // not in the player's face
else if ( isPlant() ) shown = popUp( clamp( look.y * ${PLANTS}.0 - ( part - ${PLANT}.0 ), 0.0, 1.0 ) );
else if ( part > 0.5 ) shown = popUp( clamp( look.x - part + 1.0, 0.0, 1.0 ) );
if ( fract( part ) > 0.1 ) shown *= mix( 0.22, 1.0, smoothstep( 0.5, 1.8, gap ) );
transformed = anchor + ( transformed - anchor ) * shown;

if ( isFloating() ) {
  float a = time * 1.6 + phase;
  transformed.xz = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * transformed.xz;
  transformed.y += sin( time * 2.6 + phase ) * 0.14;
}
vec2 wind = vec2( sin( time * 1.4 + phase + position.y ), cos( time * 1.1 + phase ) );
transformed.xz += sway * position.y * 0.05 * wind;
transformed *= vec3( look.w, look.w * look.w, look.w ); // flatter when small, taller when large
`;
/** Lights go on one after the other. */
const LIGHT_UP = /* glsl */ `
float turn = 0.8 * rand( vec2( phase, dot( anchor, vec3( 3.1, 1.7, 5.3 ) ) ) );
vGlow = glow * smoothstep( turn, turn + 0.2, lamps );
vAt = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
`;
const SINGLE = /* glsl */ `
#include <begin_vertex>
vGlow = glow * lamps;
vAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
`;
const COLOR = /* glsl */ `
#include <color_vertex>
vColor.rgb *= isPlant() ? mix( vec3( 0.80, 0.51, 0.24 ), vec3( 0.71, 0.81, 0.25 ), look.z )
  : mix( vec3( 0.88, 0.74, 0.60 ), vec3( 1.0 ), look.z );
`;
const SHINING = {
  common: /* glsl */ `
#include <common>
${LAMPLIGHT}${AIR}
varying vec3 vGlow;
varying vec3 vAt;
`,
  opaque_fragment: /* glsl */ `
outgoingLight = hazy( outgoingLight, length( vViewPosition ) );
#include <opaque_fragment>
`,
  emissivemap_fragment: /* glsl */ `
#include <emissivemap_fragment>
if ( lamps > 0.0 ) {
  diffuseColor.rgb *= 1.0 - max( vGlow.r, max( vGlow.g, vGlow.b ) );
  totalEmissiveRadiance += vGlow + diffuseColor.rgb * lamplight( vAt );
}
`,
};

/** Replace parts of the shaders of three.js, by their names. */
function patch(material, name, vertex, fragment = {}) {
  const replace = (code, parts) => Object.entries(parts).reduce((all, [part, by]) =>
    all.replace(`#include <${part}>`, by), code);
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = replace(shader.vertexShader, vertex);
    shader.fragmentShader = replace(shader.fragmentShader, fragment);
  };
  material.customProgramCacheKey = () => name;
  return material;
}

/** A material for single objects. @param {object} [o] options of three.js */
export const single = (o = { vertexColors: true }) =>
  patch(new THREE.MeshLambertMaterial(o), 'single', { common: GLOW, begin_vertex: SINGLE }, SHINING);
export const solid = single();
export const instanced = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'props', {
  common: GLOW + DECLARE, begin_vertex: MOVE + LIGHT_UP, color_vertex: COLOR,
}, SHINING);
const instancedDepth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'props-shadow', {
  common: GLOW + DECLARE, begin_vertex: MOVE,
});

/** One piece of something larger. @param {(s:Shape) => void} draw @param {THREE.Object3D} parent */
export function part(draw, parent, at = [0, 0, 0]) {
  const shape = new Shape();
  draw(shape);
  const mesh = new THREE.Mesh(shape.build(), solid);
  mesh.castShadow = true;
  mesh.position.set(...at);
  parent.add(mesh);
  return mesh;
}

/** Many copies of one shape. An owner is any object with a `slot`: the number of its copy. */
export class Batch {
  constructor(geometry, capacity, { shadow = true } = {}) {
    this.pieces = geometry.userData.pieces || 0;
    this.lamps = geometry.userData.lamps;
    this.mesh = new THREE.InstancedMesh(geometry, instanced, capacity);
    this.mesh.customDepthMaterial = instancedDepth;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; // copies are always around the player
    this.mesh.count = 0;
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    geometry.setAttribute('look', this.look);
    /** Owner of each slot. Removing a copy moves the last one into its slot. */
    this.owners = [];
  }

  /** Send the copies in use to the graphics card. */
  #send(attribute) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, this.owners.length * attribute.itemSize);
    attribute.needsUpdate = true;
  }

  add(owner, matrix, look) {
    owner.slot = this.owners.length;
    this.owners.push(owner);
    this.mesh.count = this.owners.length;
    this.mesh.setMatrixAt(owner.slot, matrix);
    this.#send(this.mesh.instanceMatrix);
    this.setLook(owner, look);
  }

  setLook(owner, look) {
    this.look.setXYZW(owner.slot, ...look);
    this.#send(this.look);
  }

  remove(owner) {
    const last = this.owners.pop();
    if (last !== owner) {
      for (const attribute of [this.mesh.instanceMatrix, this.look]) {
        const { array, itemSize } = attribute;
        array.copyWithin(owner.slot * itemSize, last.slot * itemSize, (last.slot + 1) * itemSize);
        this.#send(attribute);
      }
      last.slot = owner.slot;
      this.owners[owner.slot] = last;
    }
    this.mesh.count = this.owners.length;
    owner.slot = -1;
  }
}
