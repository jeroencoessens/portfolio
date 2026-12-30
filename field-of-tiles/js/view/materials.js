/**
 * Two materials for everything except the planet: `solid` for single objects, `instanced` for props.
 *
 * Props have a "look" per copy:
 * look.x  number of visible pieces: ALL of them, or GONE to hide the main building too
 * look.y  growth of the plants, 0 to 1
 * look.z  0 = dry, 1 = fresh
 * look.w  size
 */
import * as THREE from 'three';
import { FLOAT, PLANT, PLANTS } from './shapes.js';

export const ALL = 99;
export const GONE = -5;

/** The colours are in gamma space. */
THREE.ColorManagement.enabled = false;

/** The scene and the sky keep these up to date. `sun`: the direction it shines from. */
export const uniforms = {
  time: { value: 0 },
  pulse: { value: 0 }, // time for what only moves to be seen, see motion.js
  player: { value: new THREE.Vector3() },
  sun: { value: new THREE.Vector3(0, 1, 0) },
};

const DECLARE = /* glsl */ `
#include <common>
attribute float part;
attribute vec3 anchor;
attribute float sway;
attribute vec4 look;
uniform float time;
uniform vec3 player;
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
const COLOR = /* glsl */ `
#include <color_vertex>
if ( isPlant() ) vColor.rgb *= mix( vec3( 0.80, 0.51, 0.24 ), vec3( 0.71, 0.81, 0.25 ), look.z );
`;

function patch(material, withColor) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', DECLARE)
      .replace('#include <begin_vertex>', MOVE);
    if (withColor) shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', COLOR);
  };
  material.customProgramCacheKey = () => `props-${withColor}`;
  return material;
}

export const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
export const instanced = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
const instancedDepth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false);

/** Many copies of one shape. An owner is any object with a `slot`: the number of its copy. */
export class Batch {
  constructor(geometry, capacity, { shadow = true } = {}) {
    this.pieces = geometry.userData.pieces || 0;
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
