/**
 * Two materials for everything except the planet:
 * - solid:     single objects such as the player, vehicles and animals
 * - instanced: props drawn by the hundreds, with a small "look" per copy
 *
 * look.x  how many pieces are visible (fences left, building progress). At -5 the main building is gone too
 * look.y  how far the plants have grown, 0 to 1
 * look.z  how fresh they are, 0 = dry brown, 1 = green
 * look.w  overall size
 */
import * as THREE from 'three';
import { PLANT, FLOAT } from './shapes.js';

/** Unity renders this project in gamma space. Doing the same keeps its colours. */
THREE.ColorManagement.enabled = false;

/** Shared by all props. The scene updates `time`. */
export const uniforms = { time: { value: 0 }, player: { value: new THREE.Vector3() } };

const DECLARE = /* glsl */ `
#include <common>
attribute float part;
attribute vec3 anchor;
attribute float sway;
attribute vec4 look;
uniform float time;
uniform vec3 player;
`;
const PLANTS_PER_TILE = 7;
const MOVE = /* glsl */ `
vec3 transformed = vec3( position );
float shown = clamp( 1.0 + look.x / 5.0, 0.0, 1.0 );
if ( part > 0.5 && part < ${PLANT}.0 - 0.5 ) {
  float t = clamp( look.x - part + 1.0, 0.0, 1.0 );
  shown = t + sin( t * 3.14159 ) * 0.25;
} else if ( part > ${PLANT}.0 - 0.5 && part < ${FLOAT}.0 - 0.5 ) {
  float t = clamp( look.y * ${PLANTS_PER_TILE}.0 - ( part - ${PLANT}.0 ), 0.0, 1.0 );
  shown = t + sin( t * 3.14159 ) * 0.25;
}
float gap = distance( ( modelMatrix * instanceMatrix * vec4( anchor, 1.0 ) ).xyz, player );
if ( fract( part ) > 0.1 ) shown *= mix( 0.22, 1.0, smoothstep( 0.5, 1.8, gap ) );
if ( part > ${FLOAT}.0 - 0.5 ) shown = smoothstep( 1.6, 2.6, gap ); // not in the player's face
transformed = anchor + ( transformed - anchor ) * shown;
float phase = instanceMatrix[ 3 ].x * 0.7 + instanceMatrix[ 3 ].z;
if ( part > ${FLOAT}.0 - 0.5 ) {
  float a = time * 1.6 + phase;
  transformed.xz = mat2( cos( a ), -sin( a ), sin( a ), cos( a ) ) * transformed.xz;
  transformed.y += sin( time * 2.6 + phase ) * 0.14;
}
transformed.xz += sway * position.y * 0.05 * vec2( sin( time * 1.4 + phase + position.y ), cos( time * 1.1 + phase ) );
transformed *= look.w;
`;
const COLOR = /* glsl */ `
#include <color_vertex>
if ( part > ${PLANT}.0 - 0.5 && part < ${FLOAT}.0 - 0.5 ) vColor.rgb *= mix( vec3( 0.80, 0.51, 0.24 ), vec3( 0.71, 0.81, 0.25 ), look.z );
`;

function patch(material, withColor) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', DECLARE).replace('#include <begin_vertex>', MOVE);
    if (withColor) shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', COLOR);
  };
  material.customProgramCacheKey = () => `props-${withColor}`;
  return material;
}

export const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
export const instanced = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
const instancedDepth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false);

/** Many copies of one shape. Adding and removing copies is instant. */
export class Batch {
  constructor(geometry, capacity) {
    this.pieces = geometry.userData.pieces || 0;
    this.mesh = new THREE.InstancedMesh(geometry, instanced, capacity);
    this.mesh.customDepthMaterial = instancedDepth;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false; // copies are always around the player
    this.mesh.count = 0;
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    geometry.setAttribute('look', this.look);
    this.capacity = capacity;
    /** Owner of each slot, so slots can be swapped when one is removed. */
    this.owners = [];
  }

  /** @param {{slot:number}} owner receives its slot number */
  add(owner, matrix, look) {
    if (this.owners.length >= this.capacity) return false;
    owner.slot = this.owners.length;
    this.owners.push(owner);
    this.mesh.setMatrixAt(owner.slot, matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.count = this.owners.length;
    this.setLook(owner, look);
    return true;
  }

  setLook(owner, look) {
    this.look.setXYZW(owner.slot, look[0], look[1], look[2], look[3]);
    this.look.needsUpdate = true;
  }

  setMatrix(owner, matrix) {
    this.mesh.setMatrixAt(owner.slot, matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  remove(owner) {
    const last = this.owners.pop();
    if (last !== owner) {
      const a = this.mesh.instanceMatrix.array, l = this.look.array;
      a.copyWithin(owner.slot * 16, last.slot * 16, last.slot * 16 + 16);
      l.copyWithin(owner.slot * 4, last.slot * 4, last.slot * 4 + 4);
      last.slot = owner.slot;
      this.owners[owner.slot] = last;
      this.mesh.instanceMatrix.needsUpdate = true;
      this.look.needsUpdate = true;
    }
    this.mesh.count = this.owners.length;
    owner.slot = -1;
  }
}
