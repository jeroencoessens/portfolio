/**
 * The materials: painted wood in soft light. All of them bend over the planet, move in the wind, fade into the haze
 * far away, and take the light of the lanterns at night. They are the Lambert material of three.js with parts of its
 * shaders replaced.
 *
 * LAND    the ground, which bends at every corner. Everything else stays stiff and only stands on it
 * MANY    copies, each with a `look`: how far it has popped up (0 to 1), how light it is, its moment in the wind
 * AIRY    a cloud
 * PIECES  a building that appears piece by piece: `part` is the step at which a piece comes, `built` how far it is
 * BEAST   animals: `part` says which bone a corner hangs on, and `gait` and `mood` how the bones are turned. Their `look`
 *         has a tone instead of the wind, and 4 more for who wears a wreath
 */
import * as THREE from 'three';
import { BEND, LENGTH, SPACING, bend } from './bend.js';
import { LANE, LANTERNS } from './route.js';
import { NIGHT_SIDE, TONES } from '../config/look.js';
import { LOOKS } from '../config/planets.js';

/** The colours are the ones you see, so mixing them is simple. */
THREE.ColorManagement.enabled = false;

/** How strong the lanterns are, and the light around you. */
export const LANTERNLIGHT = [0.95, 0.28];
const color = (value) => ({ value: new THREE.Color(value) });
export const uniforms = {
  ...bend,
  time: { value: 0 },
  fresh: { value: LOOKS.map(() => 0) }, // 0 = farmland, 1 = land that is cared for, for every part of a planet
  haze: color('#ffffff'), // the air far away
  shine: color('#ffffff'), // and what it gets from the sun
  skylight: color('#ffffff'), // on edges
  mist: { value: 0.01 },
  lamps: { value: 0 }, // how many lanterns are on, 0 to 1
  clouds: { value: 0.14 }, // how dark their shadows are
  toSun: { value: new THREE.Vector3(0, 1, 0) }, // as the camera sees it
  me: { value: new THREE.Vector3() }, // where you are on the strip: fireflies light you up
  lanternlight: { value: new THREE.Vector2(...LANTERNLIGHT) },
  sunlight: color('#ffffff'), // all light together, for what is not painted wood: water, smoke
  sky: color('#ffffff'), // what water mirrors
};

const OWN_TONES = TONES.map((tone) => `vec3( ${tone.map((n) => n.toFixed(2)).join(', ')} )`).join(', ');
const HEAD = /* glsl */ `
#include <common>
${BEND}
uniform float time;
attribute vec3 glow;
attribute float sway;
varying vec3 vGlow;
varying vec3 vStrip;
#if defined( PIECES ) || defined( BEAST )
  attribute float part;
  attribute vec3 pivot;
#endif
#ifdef PIECES
  uniform float built;
#endif
#ifdef LAND
  attribute float seam;
  attribute vec3 worn;
  attribute float region;
  uniform float fresh[ ${LOOKS.length} ];
#endif
#if defined( MANY ) || defined( BEAST )
  attribute vec4 look;
#endif
#ifdef MANY
  attribute float tinted;
  attribute vec3 tone;
#endif
#ifdef BEAST
  const vec3 TONES[ ${TONES.length} ] = vec3[ ${TONES.length} ]( ${OWN_TONES} );
  attribute vec4 neck; // where the head turns, and how high the hips are
  attribute vec4 gait; // walking, hopping, nodding, stretching
  attribute vec4 mood; // blinking, ears or wings, tail, looking aside
#endif

float popUp( float t ) { return t + sin( t * 3.14159 ) * 0.28; }
mat4 ownMatrix() {
  #ifdef USE_INSTANCING
    return modelMatrix * instanceMatrix;
  #else
    return modelMatrix;
  #endif
}
void findPlace() {
  #ifdef LAND
    // As the land rolls up, what lies further to the side than the poles comes together there.
    float most = 1.5708 / bend.y, aside = clamp( position.x, - most, most );
    float high = position.y * mix( 1.0, smoothstep( 1.0, 0.7, abs( aside ) / most ), bend.w );
    stand( vec3( aside, high, aheadOf( seam ) - position.z - seam ) );
  #else
    vec4 root = ownMatrix()[ 3 ];
    stand( vec3( root.x, root.y, aheadOf( - root.z ) ) );
  #endif
}

#ifdef BEAST
  vec3 turnX( vec3 v, float a ) { float s = sin( a ), c = cos( a ); return vec3( v.x, v.y * c - v.z * s, v.y * s + v.z * c ); }
  vec3 turnY( vec3 v, float a ) { float s = sin( a ), c = cos( a ); return vec3( v.x * c + v.z * s, v.y, v.z * c - v.x * s ); }
  vec3 turnZ( vec3 v, float a ) { float s = sin( a ), c = cos( a ); return vec3( v.x * c - v.y * s, v.x * s + v.y * c, v.z ); }
  bool isPart( float n ) { return abs( part - n ) < 0.5; }
  /** Moves a corner with its bone, or turns a direction when here is 0. */
  vec3 onBone( vec3 v, float here ) {
    vec3 p = pivot * here;
    float lies = look.w * here;
    if ( part > 1.5 && part < 5.5 ) {
      float front = part < 3.5 ? 1.0 : - 1.0, one = isPart( 2.0 ) || isPart( 4.0 ) ? 1.0 : - 1.0;
      v = p + turnX( v - p, gait.x * one * front - gait.y * front );
      v.y *= 1.0 - 0.85 * lies;
      return v;
    }
    if ( isPart( 6.0 ) ) v = p + turnX( turnY( v - p, mood.z ), gait.y * 0.5 );
    if ( part > 9.5 && part < 11.5 ) v = p + turnZ( v - p, ( part < 10.5 ? 1.0 : - 1.0 ) * mood.y );
    if ( isPart( 12.0 ) ) v = p + ( v - p ) * mix( 1.0, step( 3.5, look.z ), here ); // not everybody wears a wreath
    if ( isPart( 7.0 ) || isPart( 8.0 ) ) v = p + turnX( v - p, - mood.y );
    if ( isPart( 9.0 ) ) v.y = mix( v.y, p.y, 0.92 * mood.x * here );
    if ( isPart( 1.0 ) || isPart( 12.0 ) || ( part > 6.5 && part < 9.5 ) ) {
      vec3 n = neck.xyz * here;
      v = n + turnY( turnX( v - n, gait.z ), mood.w );
    }
    v.y -= neck.w * 0.85 * lies;
    return v;
  }
#endif
`;
const NORMAL = /* glsl */ `
#include <beginnormal_vertex>
#ifdef BEAST
  objectNormal = onBone( objectNormal, 0.0 );
#endif
findPlace();
`;
const TURN_NORMAL = /* glsl */ `
#ifdef LAND
  vec3 transformedNormal = mat3( viewMatrix ) * bent( objectNormal );
#else
  vec3 transformedNormal = mat3( viewMatrix ) * bent( normalize( mat3( ownMatrix() ) * objectNormal ) );
#endif
`;
const MOVE = /* glsl */ `
findPlace();
vec3 transformed = position;
float phase = 0.0;
#ifdef PIECES
  float shown = popUp( clamp( built - part + 1.0, 0.0, 1.0 ) );
  transformed = pivot + ( transformed - pivot ) * shown;
#endif
#ifdef BEAST
  transformed = onBone( transformed, 1.0 );
  transformed *= vec3( 1.0 / sqrt( 1.0 + gait.w ), 1.0 + gait.w, 1.0 / sqrt( 1.0 + gait.w ) ) * popUp( look.x );
#endif
#ifdef MANY
  phase = look.z;
  transformed *= popUp( look.x ) * step( abs( ownMatrix()[ 3 ].x ) * bend.y, 1.3 );
#endif
transformed.xz += sway * max( position.y, 0.0 ) * 0.06
  * vec2( sin( time * 1.5 + phase + position.y * 1.3 ), cos( time * 1.15 + phase ) );
`;
const PROJECT = /* glsl */ `
#ifdef LAND
  vec3 inWorld = atPlace;
  vStrip = vec3( position.x, position.y, - position.z );
#else
  vec3 stiff = mat3( ownMatrix() ) * transformed, rootOf = ownMatrix()[ 3 ].xyz;
  vec3 inWorld = atPlace + bent( stiff ) * big;
  vStrip = vec3( rootOf.x + stiff.x, rootOf.y + stiff.y, - rootOf.z - stiff.z );
#endif
vec4 mvPosition = viewMatrix * vec4( inWorld, 1.0 );
gl_Position = projectionMatrix * mvPosition;
vGlow = glow;
`;
const PLACE_IN_WORLD = 'vec4 worldPosition = vec4( inWorld, 1.0 );';
const PAINT = /* glsl */ `
#include <color_vertex>
#ifdef LAND
  vColor.rgb = mix( worn, vColor.rgb, fresh[ int( region + 0.5 ) ] );
#endif
#ifdef MANY
  vColor.rgb *= look.y * mix( vec3( 1.0 ), tone, tinted );
#endif
#ifdef BEAST
  vColor.rgb *= look.y * TONES[ int( mod( look.z + 0.5, ${TONES.length.toFixed(1)} ) ) ];
#endif
`;

const [dusk, dark, dawn, day] = NIGHT_SIDE.map((tile) => tile.toFixed(1));
/** From far away one side of the planet is dark. */
export const NIGHT = /* glsl */ `
float nightSide( float along ) {
  float tile = mod( along, ${LENGTH.toFixed(1)} ) / ${SPACING.toFixed(1)};
  return bend.w * smoothstep( ${dusk}, ${dark}, tile ) * smoothstep( ${day}, ${dawn}, tile );
}
`;
/** What the air and the lanterns do to a colour. Water uses it too. */
export const AIR = /* glsl */ `
uniform vec4 bend;
uniform float time;
uniform vec3 haze;
uniform vec3 shine;
uniform vec3 skylight;
uniform float mist;
uniform float lamps;
uniform float clouds;
uniform vec3 toSun;
uniform vec3 me;
uniform vec2 lanternlight;
uniform vec3 sunlight;
varying vec3 vGlow;
varying vec3 vStrip;
${LANE}
${NIGHT}
vec3 byLanterns( vec3 at, float on ) {
  float n = floor( ( at.z - ${LANTERNS.first.toFixed(1)} ) / ${LANTERNS.every.toFixed(1)} + 0.5 );
  float along = ${LANTERNS.first.toFixed(1)} + n * ${LANTERNS.every.toFixed(1)};
  float aside = mod( n, 2.0 ) < 0.5 ? ${LANTERNS.aside.toFixed(2)} : - ${LANTERNS.aside.toFixed(2)};
  vec3 away = at - vec3( lane( along ) + aside, ${LANTERNS.high.toFixed(2)}, along );
  vec3 near = at - me;
  return vec3( 1.0, 0.60, 0.24 ) * on * ( lanternlight.x * exp( - dot( away, away ) * 0.085 ) + lanternlight.y * exp( - dot( near, near ) * 0.10 ) * ( 1.0 - bend.w ) );
}
/** Shadows of clouds that drift over the land. They fit in the ring. */
float cloudy( vec3 at ) {
  float a = at.z * ${((2 * Math.PI) / LENGTH).toFixed(6)};
  float c = sin( at.x * 0.10 + time * 0.050 + sin( a * 2.0 ) * 1.4 ) * sin( a * 3.0 - time * 0.035 + sin( at.x * 0.06 ) * 1.7 );
  return clouds * smoothstep( 0.18, 0.62, c );
}
vec3 inAir( vec3 color, vec3 view ) {
  float part = length( view ) * mist * ( 1.0 - bend.w );
  float sunny = pow( max( dot( - normalize( view ), toSun ), 0.0 ), 5.0 );
  return mix( color, mix( haze, shine, sunny * 0.55 ), 1.0 - exp( - part * part ) );
}
`;
const LIT = /* glsl */ `
#include <emissivemap_fragment>
float dark = nightSide( vStrip.z ), on = max( lamps * ( 1.0 - bend.w ), dark );
if ( on > 0.0 ) {
  float shines = max( vGlow.r, max( vGlow.g, vGlow.b ) );
  totalEmissiveRadiance += ( vGlow * on + diffuseColor.rgb * byLanterns( vStrip, on ) * ( 1.0 - shines * on ) );
  diffuseColor.rgb *= 1.0 - shines * on * 0.8;
}
`;
const OUT = /* glsl */ `
vec3 lightOfLamps = totalEmissiveRadiance;
outgoingLight = ( outgoingLight - lightOfLamps ) * ( 1.0 - cloudy( vStrip ) ) * mix( vec3( 1.0 ), vec3( 0.24, 0.30, 0.56 ), dark ) + lightOfLamps;
#ifdef RIM
  float edge = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );
  outgoingLight += skylight * edge * 0.22 * ( 1.0 - dark );
#endif
#ifdef AIRY
  outgoingLight = mix( outgoingLight, diffuseColor.rgb * sunlight * 1.75, 0.62 ); // light goes through a cloud
#endif
outgoingLight = mix( vec3( dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) ) ), outgoingLight, 1.14 );
vec3 over = max( outgoingLight - 0.74, 0.0 );
outgoingLight = min( outgoingLight, 0.74 ) + 0.26 * ( 1.0 - exp( - over * 3.2 ) ); // nothing burns out
outgoingLight = inAir( outgoingLight, vViewPosition );
#include <opaque_fragment>
`;

const replace = (code, parts) =>
  Object.entries(parts).reduce((all, [part, by]) => all.replace(`#include <${part}>`, by), code);

function patch(material, kinds, own, lit) {
  material.defines = { ...material.defines, ...Object.fromEntries(kinds.map((kind) => [kind, ''])) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, own);
    shader.vertexShader = replace(shader.vertexShader, {
      common: HEAD, beginnormal_vertex: NORMAL, defaultnormal_vertex: TURN_NORMAL, begin_vertex: MOVE,
      project_vertex: PROJECT, worldpos_vertex: PLACE_IN_WORLD, color_vertex: PAINT,
    });
    if (lit) {
      shader.fragmentShader = replace(shader.fragmentShader, {
        common: `#include <common>\n${AIR}`, emissivemap_fragment: LIT, opaque_fragment: OUT,
      });
    }
  };
  material.customProgramCacheKey = () => `${material.type} ${kinds.join(' ')}`;
  return material;
}

/**
 * A material and the one for its shadows.
 * @param {string[]} kinds LAND, MANY, PIECES, BEAST, and RIM for a soft light along the edges
 * @param {object} [own] uniforms of its own, like `built`
 * @param {object} [options] of three.js
 */
export function material(kinds, own = {}, options = {}) {
  const main = patch(new THREE.MeshLambertMaterial({ vertexColors: true, ...options }), kinds, own, true);
  const depth = patch(
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: options.side ?? THREE.FrontSide }),
    kinds.filter((kind) => kind !== 'RIM'), own, false,
  );
  return { main, depth };
}

/** Put a model in the world with one of those. */
export function mesh(geometry, { main, depth }, { casts = true, takes = true } = {}) {
  const object = new THREE.Mesh(geometry, main);
  object.customDepthMaterial = depth;
  object.castShadow = casts;
  object.receiveShadow = takes;
  object.frustumCulled = false; // three.js does not know where the bend puts it
  return object;
}
