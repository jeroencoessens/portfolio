/** The surface: all tiles as geometry, in chunks. Their colours are pixels of a small texture. */
import * as THREE from 'three';
import { Hexasphere } from '../sim/hexasphere.js';
import { KIND } from '../sim/worldgen.js';
import { FLAG } from './ground.js';
import { GLOBE, NOON, SEA, TILES } from '../config/look.js';
import { AIR, LAMPLIGHT, uniforms as shared } from './materials.js';

const TEXTURE_WIDTH = 512;
const RING_SPEED = 14; // units per second

const tint = new THREE.Color();

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
attribute float tile;
attribute vec4 local; // position inside the tile (xy), distance from its edge (z), 1 at the coast (w)
uniform sampler2D uTiles;
uniform sampler2D uEarth;
uniform float uTime;
flat varying vec4 vTile;
flat varying vec4 vEarth;
flat varying float vRandom;
varying vec4 vLocal;
varying vec3 vWorld;
varying float vCloud;

// Soft patches that drift over the planet.
float cloud( vec3 p ) {
  return smoothstep( 0.5, 1.7,
    sin( dot( p, vec3( 0.09, 0.05, -0.07 ) ) + uTime * 0.11 ) +
    sin( dot( p, vec3( -0.05, 0.11, 0.06 ) ) - uTime * 0.08 ) +
    sin( dot( p, vec3( 0.04, -0.06, 0.12 ) ) + uTime * 0.05 ) );
}

void main() {
  int id = int( tile + 0.5 );
  ivec2 at = ivec2( id % ${TEXTURE_WIDTH}, id / ${TEXTURE_WIDTH} );
  vTile = texelFetch( uTiles, at, 0 );
  vEarth = texelFetch( uEarth, at, 0 );
  vRandom = rand( vec2( at ) );
  vLocal = local;
  vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
  vWorld = worldPosition.xyz;
  vCloud = cloud( vWorld );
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
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSand;
uniform float uOverview;  // 0 = walking, 1 = looking at the globe
uniform float uCompare;   // 0 = where farms are, 1 = the same area as one block: the Americas
uniform vec2 uFarmland;   // how much would be farmed: of the red land at the start, and of the rest. Below 0: as it is
uniform float uTime;
uniform vec3 uSun;        // where the light comes from
uniform vec3 uLight;      // of this hour on the ground where the player is, compared with noon
uniform vec3 uShine;      // of the sun or the moon there
uniform vec3 uHorizon;
uniform vec3 uTop;
uniform float uNight;     // 1 = the globe has a dark side
uniform vec3 uNightLight;
uniform vec3 uDusk;
uniform vec3 uAir;
uniform vec3 uSunColor;
uniform vec4 uRing;       // a ring of light: its middle and its size
uniform vec4 uRingColor;  // and how strong
flat varying vec4 vTile;
flat varying vec4 vEarth;
flat varying float vRandom;
varying vec4 vLocal;
varying vec3 vWorld;
varying float vCloud;
${LAMPLIGHT}${AIR}
/** From far away: the colours of the Earth, deeper than on the ground, with every farm in bright red. */
vec3 fromFar( vec3 color, int flags, bool land ) {
  vec3 earth = pow( vEarth.rgb, vec3( 1.8 ) );
  bool farm = ( flags & ${FLAG.FARM} ) != 0, freed = ( flags & ${FLAG.FREED} ) != 0;
  if ( uFarmland.x >= 0.0 && land && ( flags & ${FLAG.BARREN} ) == 0 ) {
    bool red = farm || freed;
    farm = vRandom < ( red ? uFarmland.x : uFarmland.y );
    freed = red && ! farm;
  }
  vec3 far = farm ? uFarm : freed ? uFreed : earth;
  // Tiles change over one by one, in random order.
  color = mix( color, far, smoothstep( vRandom * 0.7, vRandom * 0.7 + 0.3, uOverview ) );
  bool block = land && ( flags & ${FLAG.AMERICAS} ) != 0;
  vec3 together = block ? uFarm : earth * ( land ? 0.6 : 0.85 );
  return mix( color, together, step( vRandom * 0.98 + 0.01, uCompare ) );
}

/** Lighter towards the coast, with foam that comes and goes. Out at sea, waves light up. */
vec3 sea( vec3 color, float close ) {
  float light = smoothstep( 0.2, 0.9,
    sin( dot( vWorld, vec3( 0.8, 0.5, -0.7 ) ) + uTime * 0.7 ) *
    sin( dot( vWorld, vec3( -0.4, 0.9, 0.6 ) ) - uTime * 0.5 ) );
  float bend = 0.8 * sin( dot( vWorld, vec3( 0.9, 0.4, 0.8 ) ) );
  float crest = smoothstep( 0.86, 1.0, sin( dot( vWorld, vec3( 1.0, 1.7, -0.4 ) ) + bend - uTime * 0.7 ) );
  color += ( vec3( 0.01, 0.03, 0.06 ) + vec3( 0.06, 0.12, 0.14 ) * crest ) * light * close;
  color = mix( color, uShallow, vLocal.w * vLocal.w * 0.55 * close );
  float foam = 0.90 + 0.05 * sin( uTime * 1.3 + dot( vWorld, vec3( 0.5, 0.8, 0.6 ) ) );
  return mix( color, uFoam, smoothstep( foam, foam + 0.03, vLocal.w ) * 0.55 * close );
}

/** The land goes on around the yard of a farm. */
vec3 yard( vec3 color, float close ) {
  float bend = 0.02 * sin( atan( vLocal.y, vLocal.x ) * 5.0 + vRandom * 40.0 );
  return mix( color, vEarth.rgb, smoothstep( 0.73, 0.78, length( vLocal.xy ) + bend ) * close );
}

vec3 ground( vec3 color, int flags, float close ) {
  bool farm = ( flags & ${FLAG.FARM} ) != 0;
  if ( farm ) color = yard( color, close );
  if ( ( flags & ${FLAG.LEAF} ) != 0 ) {
    float a = vRandom * 40.0;
    vec2 uv = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * vLocal.xy * 0.62 + 0.5;
    color *= 1.0 - texture2D( uLeaf, uv ).r * 0.12 * close;
  }
  float beach = farm ? 0.0 : smoothstep( 0.78, 0.84, vLocal.w );
  return mix( color, max( color, uSand ), beach * 0.7 * close );
}

/** The edges of a tile slope down a little: light on one side, dark on the other. */
float bevel( vec3 up ) {
  vec3 px = dFdx( vWorld ), py = dFdy( vWorld );
  vec3 slope = cross( py, up ) * dFdx( vLocal.z ) + cross( up, px ) * dFdy( vLocal.z );
  slope *= sign( dot( px, cross( py, up ) ) );
  return - dot( normalize( slope + up * 1e-6 ), uSun ) * smoothstep( 0.07, 0.02, vLocal.z );
}

/** A thin line around every tile, a darker shade of its own colour. It fades out when tiles get tiny. */
vec3 outline( vec3 color, bool land ) {
  float pixel = max( fwidth( vLocal.z ), 1e-5 );
  float line = 1.0 - smoothstep( 0.010, 0.010 + pixel * 1.3, vLocal.z );
  return color * mix( vec3( 1.0 ), vec3( 0.34, 0.40, 0.52 ), line * ( land ? 1.0 : 0.3 ) * min( 1.0, 0.16 / pixel ) );
}

/** What falls on the ground around the player. Farms you can win over shine a little themselves at night. */
vec3 lightHere( int flags ) {
  vec3 light = lamps > 0.0 ? uLight + lamplight( vWorld ) : uLight;
  return ( flags & ${FLAG.FARM} ) != 0 ? mix( light, vec3( 1.0 ), 0.25 * lamps ) : light;
}

/** The globe has a day side and a night side, with a warm line in between. */
vec3 lightOnGlobe( vec3 up ) {
  float height = dot( up, uSun ), low = ( height - 0.03 ) * 9.0;
  vec3 day = vec3( 0.84 + 0.3 * smoothstep( -0.2, 0.9, height ) );
  vec3 light = mix( uNightLight, day, smoothstep( -0.2, 0.16, height ) ) + uDusk * exp( - low * low );
  return mix( day, light, uNight );
}

/** How the waves tilt the water. Small ones only show close by: further away they would flicker. */
const vec4 WAVES[ 5 ] = vec4[ 5 ]( // from top to top, and how steep
  vec4( 0.9, 0.5, -0.6, 0.05 ), vec4( -1.1, 1.6, 0.9, 0.032 ), vec4( 1.9, -0.7, 2.2, 0.024 ),
  vec4( -2.1, -3.4, 2.4, 0.015 ), vec4( 4.7, 1.2, 3.9, 0.011 )
);
vec3 waves( vec3 up ) {
  float far = distance( cameraPosition, vWorld );
  vec3 at = vWorld + 0.9 * sin( vWorld.yzx * 0.7 + uTime * 0.35 ), tilt = vec3( 0.0 ); // bent, so they form no pattern
  for ( int i = 0; i < 5; i++ ) {
    vec4 wave = WAVES[ i ];
    float shown = smoothstep( 170.0, 40.0, far * length( wave.xyz ) );
    tilt += wave.xyz * wave.w * shown * cos( dot( at, wave.xyz ) + uTime * ( 0.8 + 0.35 * float( i ) ) );
  }
  return normalize( up + tilt - up * dot( tilt, up ) );
}

/** The sky in the water, and the sun or the moon on its waves. */
vec3 mirror( vec3 color, vec3 up, vec3 toEye ) {
  vec3 slope = waves( up ), away = reflect( - toEye, slope );
  vec3 sky = mix( uHorizon, uTop, smoothstep( 0.0, 0.8, dot( away, up ) ) );
  color = mix( color, sky, 0.16 + 0.6 * pow( 1.0 - max( dot( toEye, slope ), 0.0 ), 3.0 ) );
  float glare = max( dot( away, uSun ), 0.0 );
  return color + uShine * ( 0.2 * pow( glare, 18.0 ) + 0.55 * smoothstep( 0.987, 0.997, glare ) );
}

vec3 ring() {
  float behind = uRing.w - distance( vWorld, uRing.xyz );
  return uRingColor.rgb * uRingColor.a * smoothstep( 0.0, 0.3, behind ) * exp( - max( behind, 0.0 ) );
}

/** The air glows around the globe. */
vec3 air( vec3 color, vec3 up, vec3 toEye, float close ) {
  float rim = pow( 1.0 - max( dot( up, toEye ), 0.0 ), 3.0 );
  color = mix( color, hazy( color, distance( cameraPosition, vWorld ) ), close );
  return mix( color, uAir * lightOnGlobe( up ), rim * 0.7 * uOverview );
}

void main() {
  int flags = int( vTile.a * 255.0 + 0.5 );
  bool land = ( flags & ${FLAG.LAND} ) != 0;
  float close = 1.0 - uOverview;
  vec3 up = normalize( vWorld ), toEye = normalize( cameraPosition - vWorld );

  vec3 color = vTile.rgb;
  if ( uOverview > 0.0 ) color = fromFar( color, flags, land );
  if ( close > 0.0 ) {
    color = land ? ground( color, flags, close ) : sea( color, close );
    if ( land ) color *= 1.0 + bevel( up ) * 0.28 * close;
  }
  color = outline( color, land );
  color *= getShadowMask() * ( 1.0 - vCloud * 0.14 * close );
  color *= mix( lightHere( flags ), lightOnGlobe( up ), uOverview );
  if ( ! land ) {
    if ( close > 0.0 ) color = mix( color, mirror( color, up, toEye ), close );
    color += uSunColor * 0.16 * uOverview * pow( max( dot( reflect( - uSun, up ), toEye ), 0.0 ), 9.0 );
  }
  gl_FragColor = vec4( air( color + ring(), up, toEye, close ), 1.0 );
}
`;

/** The leaf print on some tiles. */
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
      uShallow: { value: new THREE.Color(SEA.shallow) },
      uFoam: { value: new THREE.Color(SEA.foam) },
      uSand: { value: new THREE.Color(SEA.sand) },
      uAir: { value: new THREE.Color(NOON.haze) },
      uNightLight: { value: new THREE.Color(GLOBE.night) },
      uDusk: { value: new THREE.Color(GLOBE.dusk) },
      uSunColor: { value: new THREE.Color(NOON.sun) },
      uNight: shared.night,
      uOverview: { value: 0 },
      uCompare: { value: 0 },
      uFarmland: { value: new THREE.Vector2(-1, 0) },
      uTime: shared.time,
      uSun: shared.sun,
      uLight: shared.light,
      uShine: shared.shine,
      uHorizon: shared.horizon,
      uTop: shared.top,
      haze: shared.haze,
      mist: shared.mist,
      veil: shared.veil,
      player: shared.player,
      lamps: shared.lamps,
      pools: shared.pools,
      poolsAt: shared.poolsAt,
      uRing: { value: new THREE.Vector4(0, 0, 0, -1) },
      uRingColor: { value: new THREE.Vector4() },
    });
    this.material = material;
    this.#build();
  }

  /** Is corner k of a tile where land and water meet? */
  #atCoast(tile, k) {
    const { sphere, ground: { world: { kind } } } = this;
    const wet = (t) => kind[t] === KIND.WATER;
    const [a, b] = [k, (k + 1) % sphere.sides(tile)].map((i) => sphere.neighbours[tile * 6 + i]);
    return wet(a) !== wet(tile) || wet(b) !== wet(tile);
  }

  #build() {
    const { sphere } = this;
    const { centers: c, vertices: v, radius } = sphere;
    // By the nearest tile of a very coarse planet.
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
        const first = at;
        // The average of the corners, so tiles are flat.
        let x = 0, y = 0, z = 0;
        for (let s = 0; s < sides; s++) {
          const o = t * 18 + s * 3;
          x += v[o]; y += v[o + 1]; z += v[o + 2];
        }
        position.set([(x / sides) * radius, (y / sides) * radius, (z / sides) * radius], at * 3);
        id[at] = t;
        local.set([0, 0, 127, 0], at * 4);
        at++;
        for (let s = 0; s < sides; s++) {
          const o = t * 18 + s * 3;
          position[at * 3] = v[o] * radius;
          position[at * 3 + 1] = v[o + 1] * radius;
          position[at * 3 + 2] = v[o + 2] * radius;
          id[at] = t;
          const a = ((s + 0.5) / sides) * Math.PI * 2;
          local.set([Math.cos(a) * 127, Math.sin(a) * 127, 0, this.#atCoast(t, s) ? 127 : 0], at * 4);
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

  /**
   * A ring of light that runs over the ground.
   * @param {THREE.Vector3} from
   * @param {string} color
   * @param {number} reach units
   * @param {number} [strength] 0 to 1
   */
  ring(from, color, reach, strength = 1) {
    const { r, g, b } = tint.set(color).multiplyScalar(strength);
    this.uniforms.uRing.value.set(from.x, from.y, from.z, 0);
    this.uniforms.uRingColor.value.set(r, g, b, 1);
    this.reach = reach;
  }
  #moveRing(dt) {
    const { value: ring } = this.uniforms.uRing;
    if (ring.w < 0) return;
    ring.w += dt * RING_SPEED;
    this.uniforms.uRingColor.value.w = Math.max(0, 1 - ring.w / this.reach);
    if (ring.w > this.reach) ring.w = -1;
  }

  update(dt, camera) {
    this.#moveRing(dt);
    this.cull(camera);
    this.#refresh();
  }

  /** Send changed tile colours to the graphics card. */
  #refresh() {
    if (!this.ground.changed) return;
    this.ground.changed = false;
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
