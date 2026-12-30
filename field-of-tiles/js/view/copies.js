/** Many copies of one small shape in one drawing, each with its own numbers for the shader. */
import * as THREE from 'three';

/** For everything that always faces the camera. */
export const SQUARE = new THREE.PlaneGeometry(2, 2);

export class Copies {
  /**
   * @param {THREE.BufferGeometry} shape
   * @param {number} most
   * @param {Object<string, number>} parts by the name of the attribute: how many numbers it has
   * @param {object} material options of a ShaderMaterial
   */
  constructor(shape, most, parts, material) {
    this.most = most;
    this.geometry = new THREE.InstancedBufferGeometry();
    this.geometry.setIndex(shape.index).setAttribute('position', shape.attributes.position);
    this.parts = Object.entries(parts).map(([name, size]) => {
      const part = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size);
      this.geometry.setAttribute(name, part);
      return part;
    });
    this.mesh = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial(material));
    this.mesh.frustumCulled = false;
    this.clear();
  }

  get count() {
    return this.geometry.instanceCount;
  }
  clear() {
    this.geometry.instanceCount = 0;
  }
  /** @param {...number[]} values in the order of the parts */
  add(...values) {
    if (this.count === this.most) return;
    const at = this.geometry.instanceCount++;
    values.forEach((numbers, i) => this.parts[i].array.set(numbers, at * this.parts[i].itemSize));
  }
  /** Show what was added. */
  send() {
    for (const part of this.parts) part.needsUpdate = true;
  }
}

/** For the shaders: to the east, to the north and up, somewhere on the planet. */
export const AXES = /* glsl */ `
mat3 axesAt( vec3 at ) {
  vec3 up = normalize( at ), east = normalize( cross( vec3( 0.31, 0.95, 0.05 ), up ) ); // so the poles have an east too
  return mat3( east, cross( up, east ), up );
}
`;

/** Light that adds up. */
export const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

/** A small round light: bright in the middle, with a soft edge. For copies of SQUARE. */
export const ROUND = /* glsl */ `
varying vec2 vAt;
varying vec3 vTint;
void main() {
  float edge = max( 0.0, 1.0 - length( vAt ) );
  gl_FragColor = vec4( vTint * ( 0.45 * edge * edge + pow( edge, 7.0 ) ), 1.0 );
}
`;
