/**
 * The planet surface. All tiles are real geometry, split into chunks so only
 * the visible part is drawn. Tile colours live in a small texture with one
 * pixel per tile, so changing a tile is a single write.
 */
import * as THREE from 'three';
import { Hexasphere } from '../sim/hexasphere.js';
import { hash01 } from '../sim/rng.js';
import { FLAG } from './ground.js';
import { TILES, SKY } from '../config/look.js';
import { uniforms as shared } from './materials.js';

const TEXTURE_WIDTH = 512;

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute float tile;
attribute vec4 local; // position inside the tile (xy), distance from its edge (z), random (w)
uniform sampler2D uTiles;
uniform sampler2D uEarth;
flat varying vec4 vTile;
flat varying vec4 vEarth;
flat varying float vRandom;
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  int id = int( tile + 0.5 );
  ivec2 at = ivec2( id % ${TEXTURE_WIDTH}, id / ${TEXTURE_WIDTH} );
  vTile = texelFetch( uTiles, at, 0 );
  vEarth = texelFetch( uEarth, at, 0 );
  vRandom = local.w;
  vLocal = local.xyz;
  vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
  vWorld = worldPosition.xyz;
  vec3 transformedNormal = normalMatrix * normalize( position );
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #include <shadowmap_vertex>
}
`;

const FRAGMENT = /* glsl */ `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2D uLeaf;
uniform vec3 uFarm;
uniform vec3 uFreed;
uniform vec3 uHaze;
uniform float uHazeAmount;
uniform float uOverview;  // 0 = walking, 1 = looking at the globe
uniform float uCompare;   // 0 = where farms are, 1 = the same area as one block: the Americas
uniform float uTime;
flat varying vec4 vTile;
flat varying vec4 vEarth;
flat varying float vRandom;
varying vec3 vLocal;
varying vec3 vWorld;

void main() {
  int flags = int( vTile.a * 255.0 + 0.5 );
  bool land = ( flags & ${FLAG.LAND} ) != 0;
  vec3 color = vTile.rgb;

  if ( uOverview > 0.0 ) {
    vec3 far = vEarth.rgb * 1.12;
    if ( ( flags & ${FLAG.FARM} ) != 0 ) far = uFarm;
    else if ( ( flags & ${FLAG.FREED} ) != 0 ) far = uFreed;
    // Tiles change over one by one, in random order.
    color = mix( color, far, smoothstep( vRandom * 0.7, vRandom * 0.7 + 0.3, uOverview ) );
    bool block = land && ( flags & ${FLAG.AMERICAS} ) != 0;
    vec3 together = block ? uFarm : vEarth.rgb * ( land ? 0.55 : 0.8 );
    color = mix( color, together, step( vRandom * 0.98 + 0.01, uCompare ) );
  }

  if ( ! land ) {
    float wave = sin( dot( vWorld, vec3( 1.1, 0.7, -0.9 ) ) + uTime * 0.9 + vRandom * 6.0 ) * sin( dot( vWorld, vec3( -0.6, 1.3, 0.8 ) ) - uTime * 0.6 );
    color += vec3( 0.03, 0.06, 0.08 ) * smoothstep( 0.25, 0.9, wave ) * ( 1.0 - uOverview );
  } else if ( ( flags & ${FLAG.LEAF} ) != 0 && uOverview < 1.0 ) {
    float a = vRandom * 40.0;
    vec2 uv = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * vLocal.xy * 0.62 + 0.5;
    color *= 1.0 - texture2D( uLeaf, uv ).r * 0.26 * ( 1.0 - uOverview );
  }

  // Thin dark line around every tile. It fades out when tiles get tiny.
  float pixel = max( fwidth( vLocal.z ), 1e-5 );
  float line = 1.0 - smoothstep( 0.010, 0.010 + pixel * 1.3, vLocal.z );
  color = mix( color, vec3( 0.03, 0.06, 0.17 ), line * 0.8 * min( 1.0, 0.16 / pixel ) );

  color *= getShadowMask();

  vec3 toEye = cameraPosition - vWorld;
  float distance = length( toEye );
  float haze = 1.0 - exp( - pow( distance * uHazeAmount, 2.0 ) );
  color = mix( color, uHaze, haze * 0.75 * ( 1.0 - uOverview ) );
  float rim = pow( 1.0 - max( dot( normalize( vWorld ), toEye / distance ), 0.0 ), 3.0 );
  color = mix( color, uHaze, rim * 0.7 * uOverview );
  gl_FragColor = vec4( color, 1.0 );
}
`;

/** The faint leaf print on some tiles. White = leaf. */
function leafTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.rotate(-0.5);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(-104, 12);
  g.bezierCurveTo(-60, -66, 40, -72, 108, -6);
  g.bezierCurveTo(50, 62, -48, 66, -104, 12);
  g.fill();
  g.strokeStyle = '#000';
  g.lineCap = 'round';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-120, 16);
  g.quadraticCurveTo(-10, -4, 92, -5);
  g.stroke();
  g.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const x = -72 + i * 27;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(x, 6 - i * 2);
      g.quadraticCurveTo(x + 16, side * 14, x + 30, side * (46 - Math.abs(i - 2.2) * 7));
      g.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
let leaf;

function tileTexture(data) {
  const height = Math.ceil(data.length / 4 / TEXTURE_WIDTH);
  const padded = new Uint8Array(TEXTURE_WIDTH * height * 4);
  padded.set(data);
  const texture = new THREE.DataTexture(padded, TEXTURE_WIDTH, height, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

export class Planet {
  /** @param {import('./ground.js').Ground} ground */
  constructor(sphere, ground) {
    this.sphere = sphere;
    this.ground = ground;
    this.object = new THREE.Group();
    this.colors = tileTexture(ground.tiles);
    leaf ??= leafTexture();
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      lights: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights]),
    });
    this.uniforms = Object.assign(material.uniforms, {
      uTiles: { value: this.colors },
      uEarth: { value: tileTexture(ground.earth) },
      uLeaf: { value: leaf },
      uFarm: { value: new THREE.Color(TILES.overviewFarm) },
      uFreed: { value: new THREE.Color(TILES.overviewFreed) },
      uHaze: { value: new THREE.Color(SKY.haze) },
      uHazeAmount: { value: SKY.hazeAmount },
      uOverview: { value: 0 },
      uCompare: { value: 0 },
      uTime: shared.time,
    });
    this.material = material;
    this.#build();
  }

  #build() {
    const { sphere } = this;
    const { centers: c, vertices: v, radius } = sphere;
    // Group tiles by the nearest tile of a very coarse planet.
    const coarse = new Hexasphere(4);
    const groups = Array.from({ length: coarse.count }, () => []);
    let guess = 0;
    for (let i = 0; i < sphere.count; i++) {
      guess = coarse.tileAt(c[i * 3], c[i * 3 + 1], c[i * 3 + 2], guess);
      groups[guess].push(i);
    }
    this.chunks = [];
    for (const tiles of groups) {
      if (!tiles.length) continue;
      let vertexCount = 0, indexCount = 0;
      for (const t of tiles) {
        const n = sphere.sides(t);
        vertexCount += n + 1;
        indexCount += n * 3;
      }
      const position = new Float32Array(vertexCount * 3);
      const id = new Float32Array(vertexCount);
      const local = new Int8Array(vertexCount * 4);
      const index = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
      let at = 0, k = 0;
      for (const t of tiles) {
        const sides = sphere.sides(t);
        const random = Math.floor(hash01(t, 2) * 127);
        const first = at;
        // A flat centre: the average of the corners, so tiles are flat like in Unity.
        let x = 0, y = 0, z = 0;
        for (let s = 0; s < sides; s++) {
          const o = t * 18 + s * 3;
          x += v[o]; y += v[o + 1]; z += v[o + 2];
        }
        position.set([(x / sides) * radius, (y / sides) * radius, (z / sides) * radius], at * 3);
        id[at] = t;
        local.set([0, 0, 127, random], at * 4);
        at++;
        for (let s = 0; s < sides; s++) {
          const o = t * 18 + s * 3;
          position[at * 3] = v[o] * radius;
          position[at * 3 + 1] = v[o + 1] * radius;
          position[at * 3 + 2] = v[o + 2] * radius;
          id[at] = t;
          const a = ((s + 0.5) / sides) * Math.PI * 2;
          local.set([Math.cos(a) * 127, Math.sin(a) * 127, 0, random], at * 4);
          at++;
          index[k++] = first;
          index[k++] = first + 1 + s;
          index[k++] = first + 1 + ((s + 1) % sides);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
      geometry.setAttribute('tile', new THREE.BufferAttribute(id, 1));
      geometry.setAttribute('local', new THREE.BufferAttribute(local, 4, true));
      geometry.setIndex(new THREE.BufferAttribute(index, 1));
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      const direction = geometry.boundingSphere.center.clone().normalize();
      this.chunks.push({ mesh, direction, angle: geometry.boundingSphere.radius / radius });
      this.object.add(mesh);
    }
  }

  /** Hide chunks behind the horizon. */
  cull(camera) {
    const distance = camera.position.length();
    const horizon = Math.acos(Math.min(1, this.sphere.radius / distance));
    for (const { mesh, direction, angle } of this.chunks) {
      const d = direction.dot(camera.position) / distance;
      mesh.visible = d > Math.cos(Math.min(Math.PI, horizon + angle + 0.03));
    }
  }

  /** Send changed tile colours to the graphics card. */
  refresh() {
    this.colors.image.data.set(this.ground.tiles);
    this.colors.needsUpdate = true;
  }

  dispose() {
    for (const { mesh } of this.chunks) mesh.geometry.dispose();
    this.colors.dispose();
    this.uniforms.uEarth.value.dispose();
    this.material.dispose();
  }
}
