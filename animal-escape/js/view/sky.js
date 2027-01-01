/** The sky: its colours, sun and moon, mountains far away, stars, and on a cold planet the northern lights. */
import * as THREE from 'three';
import { seeded } from '../sim/random.js';
import { bend } from './bend.js';
import { towards } from './light.js';
import { uniforms } from './materials.js';

const STARS = 900;
/** For things that are infinitely far away. */
const AT_INFINITY = /* glsl */ `
vec4 atInfinity( vec3 direction ) {
  return ( projectionMatrix * mat4( mat3( viewMatrix ) ) * vec4( direction * 100.0, 1.0 ) ).xyww;
}
`;
const DOME = {
  vertexShader: /* glsl */ `
varying vec3 vDirection;
${AT_INFINITY}
void main() {
  vDirection = position;
  gl_Position = atInfinity( position );
}
`,
  fragmentShader: /* glsl */ `
uniform vec3 top, middle, horizon, haze, shine, peak;
uniform vec3 disc;     // where you see the sun, or the moon
uniform float dip;     // how far below you the horizon is
uniform float far;     // 1 when you look at the whole planet
uniform float stars, high, peaked, travelled, aurora, rainbow, time;
uniform float isMoon;
varying vec3 vDirection;

float wave( float x ) { return 0.5 + 0.5 * sin( x ); }
float tooth( float x ) { return 1.0 - abs( fract( x ) * 2.0 - 1.0 ); }
/** Mountains: round or pointed. */
float ridge( float a, float from ) {
  float round = 0.5 * wave( a * 5.0 + from ) + 0.3 * wave( a * 11.0 + from * 2.3 ) + 0.2 * wave( a * 23.0 + from );
  float sharp = 0.55 * tooth( a * 1.3 + from ) + 0.3 * tooth( a * 3.1 + from * 1.7 ) + 0.15 * tooth( a * 7.7 + from );
  return mix( round, sharp, peaked );
}

void main() {
  vec3 d = normalize( vDirection );
  float rise = asin( clamp( d.y, -1.0, 1.0 ) ) + dip; // above the horizon, in radians
  float across = atan( d.x, - d.z );
  vec3 color = mix( horizon, middle, smoothstep( 0.0, 0.20, rise ) );
  color = mix( color, top, smoothstep( 0.14, 0.62, rise ) );
  float sunny = max( dot( d, disc ), 0.0 );
  color += shine * ( 0.30 * pow( sunny, 10.0 ) + 0.22 * pow( sunny, 90.0 ) ) * ( 1.0 - far ) * mix( 1.0, 0.45, isMoon );

  // Northern lights: curtains that wave.
  if ( aurora > 0.0 ) {
    float fold = across * 5.0 + sin( across * 9.0 + time * 0.14 ) * 0.5 + sin( time * 0.07 ) * 0.8;
    float foot = 0.15 + 0.045 * sin( fold * 1.7 ) + 0.02 * sin( fold * 5.0 - time * 0.3 );
    float curtain = smoothstep( foot, foot + 0.02, rise ) * exp( - ( rise - foot ) * 7.5 );
    curtain *= 0.6 + 0.4 * sin( across * 70.0 + sin( fold * 3.0 ) * 5.0 + time * 0.5 );
    color += aurora * curtain * mix( vec3( 0.20, 0.95, 0.60 ), vec3( 0.55, 0.35, 0.95 ), smoothstep( 0.0, 0.25, rise - foot ) );
  }
  if ( rainbow > 0.0 ) {
    float r = length( vec2( across + 0.06, ( rise + 0.10 ) * 1.05 ) );
    float t = ( r - 0.30 ) / 0.055;
    vec3 band = clamp( vec3( 1.5 - abs( t * 3.4 - 3.1 ), 1.4 - abs( t * 3.4 - 1.9 ), 1.5 - abs( t * 3.4 - 0.7 ) ), 0.0, 1.0 );
    color = mix( color, color * 0.55 + band * 0.62, rainbow * 0.75 * smoothstep( 0.0, 0.16, t ) * smoothstep( 1.0, 0.84, t ) );
  }
  // The sun is a warm disc, the moon a pale one with a few seas.
  float near = acos( clamp( dot( d, disc ), -1.0, 1.0 ) );
  float sunDisc = smoothstep( 0.047, 0.043, near ), moonDisc = smoothstep( 0.036, 0.033, near );
  vec3 seas = vec3( 0.95, 0.97, 1.0 ) * ( 1.0 - 0.10 * smoothstep( 0.014, 0.008, length( vec2( d.x - disc.x - 0.008, d.y - disc.y - 0.008 ) ) )
    - 0.08 * smoothstep( 0.010, 0.006, length( vec2( d.x - disc.x + 0.012, d.y - disc.y + 0.006 ) ) ) );
  color = mix( color, mix( mix( vec3( 1.0, 0.97, 0.86 ), shine, 0.25 ), seas, isMoon ), mix( sunDisc, moonDisc, isMoon ) * ( 1.0 - far ) );

  // Mountains, each row closer and darker, and they move along a bit as you go.
  for ( int i = 0; i < 2; i ++ ) {
    float n = float( i );
    float rim = high * ( 1.0 - n * 0.38 ) * ( 0.35 + 0.65 * ridge( across * ( 1.0 + n * 0.6 ) + travelled * ( 0.5 + n ), 1.3 + n * 4.1 ) );
    vec3 rock = mix( peak * ( 0.35 + 0.65 * max( horizon.r, max( horizon.g, horizon.b ) ) ) * mix( vec3( 1.0 ), middle, 0.35 ), haze, 0.62 - n * 0.24 );
    rock = mix( haze, rock, smoothstep( -0.02, rim, rise ) * 0.9 + 0.1 );
    color = mix( color, rock, smoothstep( 0.0022, -0.0022, rise - rim ) * ( 1.0 - smoothstep( 0.0, 0.15, far ) ) );
  }
  // Around the planet there is light too.
  if ( far > 0.0 ) {
    vec3 space = mix( middle, top, smoothstep( 0.1, 1.0, length( d.xy * vec2( 1.2, 1.0 ) ) * 1.4 ) );
    color = mix( color, space, smoothstep( 0.0, 0.6, far ) );
  }
  gl_FragColor = vec4( color, 1.0 );
}
`,
};
const STAR = {
  vertexShader: /* glsl */ `
attribute vec3 color;
attribute float size;
uniform float ratio, time, dip, far;
varying vec3 vColor;
${AT_INFINITY}
void main() {
  float low = asin( clamp( position.y, -1.0, 1.0 ) ) + dip;
  vColor = color * ( 0.72 + 0.28 * sin( time * ( 0.6 + color.g ) + position.x * 90.0 ) ) * max( far, smoothstep( 0.05, 0.28, low ) );
  gl_Position = atInfinity( position );
  gl_PointSize = size * ratio;
}
`,
  fragmentShader: /* glsl */ `
uniform float stars;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4( vColor * smoothstep( 0.5, 0.08, length( gl_PointCoord - 0.5 ) ) * stars, 1.0 );
}
`,
};
/** The air around the planet, from far away. */
const GLOW = {
  vertexShader: /* glsl */ `
varying vec2 vPlace;
void main() {
  vPlace = position.xy;
  vec4 view = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
  view.xy += position.xy * modelMatrix[ 0 ][ 0 ];
  gl_Position = projectionMatrix * view;
}
`,
  fragmentShader: /* glsl */ `
uniform float strength;
uniform vec3 color;
varying vec2 vPlace;
void main() {
  float r = length( vPlace );
  float around = smoothstep( 1.0, 0.0, ( r - 0.56 ) / 0.44 ) * smoothstep( 0.44, 0.58, r );
  gl_FragColor = vec4( color * pow( around, 2.0 ) * strength * ( 0.8 + 0.7 * dot( vPlace, vec2( -0.55, 0.6 ) ) ), 1.0 );
}
`,
};

export class Sky {
  constructor(scene) {
    const value = (v) => ({ value: v });
    this.uniforms = {
      top: value(new THREE.Color()), middle: value(new THREE.Color()), horizon: value(new THREE.Color()),
      peak: value(new THREE.Color()), disc: value(new THREE.Vector3(0, 0, -1)), dip: value(0.3), far: value(0),
      stars: value(0), high: value(0.1), peaked: value(0), travelled: value(0), aurora: value(0), rainbow: value(0),
      isMoon: value(0), ratio: value(1), haze: uniforms.haze, shine: uniforms.shine, time: uniforms.time,
    };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
      ...DOME, uniforms: this.uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false,
    }));
    this.dome.renderOrder = -10;
    this.stars = this.#stars();
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      ...GLOW, uniforms: { strength: value(0), color: value(new THREE.Color('#8fc0ff')) },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.glow.renderOrder = -8;
    for (const object of [this.dome, this.stars, this.glow]) object.frustumCulled = false;
    scene.add(this.dome, this.stars, this.glow);
  }

  #stars() {
    const random = seeded(12), d = new THREE.Vector3(), position = [], color = [], size = [];
    for (let i = 0; i < STARS; i++) {
      do d.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1); while (d.length() > 1);
      position.push(...d.normalize().toArray());
      const warm = random(), light = 0.4 + random() ** 3 * 0.6;
      color.push(light, light * (0.9 + warm * 0.08), light * (1 - warm * 0.2));
      size.push(1.3 + random() ** 6 * 3);
    }
    const g = new THREE.BufferGeometry();
    for (const [name, [list, n]] of Object.entries({ position: [position, 3], color: [color, 3], size: [size, 1] })) {
      g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    }
    const points = new THREE.Points(g, new THREE.ShaderMaterial({
      ...STAR, uniforms: this.uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    }));
    points.renderOrder = -9;
    return points;
  }

  set look({ id, peaks }) {
    const { peak, high, peaked } = this.uniforms;
    peak.value.set(peaks.color);
    high.value = peaks.high;
    peaked.value = peaks.peaked;
    this.cold = id === 'frost';
  }

  /** @param {{light:import('./light.js').Light, camera:THREE.Camera, ball:number, focus:number, ratio:number}} o */
  update({ light: { now }, camera, ball, focus, ratio }) {
    const u = this.uniforms;
    for (const name of ['top', 'middle', 'horizon']) u[name].value.copy(now[name]);
    // How far below the eye the land disappears.
    const radius = 1 / bend.bend.value.x;
    u.dip.value = Math.acos(Math.min(1, radius / (radius + Math.max(0, camera.position.y))));
    towards([now.disc[0], now.disc[1] - THREE.MathUtils.radToDeg(u.dip.value)], u.disc.value);
    u.isMoon.value = THREE.MathUtils.smoothstep(now.stars, 0.45, 0.6);
    u.stars.value = now.stars;
    u.far.value = ball;
    u.travelled.value = focus * 0.0016;
    u.aurora.value = this.cold ? Math.max(0, now.stars * 1.4 - 0.4) * 0.5 * (1 - ball) : 0;
    u.ratio.value = ratio;
    this.stars.visible = now.stars > 0.01;
    this.glow.visible = ball > 0.3;
    this.glow.position.set(0, -radius, 0);
    this.glow.scale.setScalar(radius * 1.9);
    this.glow.material.uniforms.strength.value = Math.max(0, ball - 0.3) * 0.62;
  }
}
