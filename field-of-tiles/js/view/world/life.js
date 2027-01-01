/** Butterflies and birds by day, and fireflies at night. They come back to land you freed. */
import * as THREE from 'three';
import { KIND } from '../../sim/planet/worldgen.js';
import { STATE } from '../../sim/planet/states.js';
import { hash01 } from '../../sim/planet/rng.js';
import { LIFE } from '../../config/look.js';
import { ADD, AXES, Copies, ROUND, SQUARE } from '../copies.js';
import { uniforms } from '../materials.js';

const SIGHT = 9; // steps around the player
const FLOCK = 4, CLOUD = 3; // birds and fireflies stay together

/**
 * share   how many of the freed tiles have them
 * wing    outlines of the right wing: to the side, to the front
 * motion  path: where it is, to the east, the north and up. lift: the angle of its wings.
 */
const KINDS = {
  butterfly: {
    share: 0.45,
    most: 120,
    wing: [
      [[0, 0.1], [0.25, 0.75], [0.7, 0.95], [1, 0.7], [0.85, 0.2], [0.4, 0]],
      [[0, 0], [0.45, 0], [0.75, -0.25], [0.65, -0.7], [0.3, -0.75], [0.05, -0.35]],
    ],
    motion: /* glsl */ `
vec3 path( float a, float moment ) {
  return vec3( cos( a ) * 1.2, sin( a * 1.7 + moment ) * 1.2, 1.0 + 0.5 * sin( a * 2.3 ) );
}
float lift( float moment ) { return 0.6 + 0.8 * sin( time * 17.0 + moment ); }
`,
  },
  bird: {
    share: 0.03,
    most: 32,
    wing: [
      [[0, 0.35], [0.45, 0.3], [1, -0.2], [0.45, 0], [0, -0.15]],
      [[0, 0.6], [0.09, 0.3], [0.07, -0.3], [0.16, -0.65], [0, -0.55]],
    ],
    motion: /* glsl */ `
vec3 path( float a, float moment ) {
  float circle = 4.5 + sin( moment * 3.0 );
  return vec3( cos( a ) * circle, sin( a ) * circle, 6.5 + sin( moment * 5.0 ) + 0.4 * sin( a * 2.0 ) );
}
float lift( float moment ) {
  float gliding = smoothstep( 0.2, 0.6, sin( time * 0.7 + moment ) );
  return mix( 0.15 + 0.55 * sin( time * 9.0 + moment ), 0.2, gliding );
}
`,
  },
  firefly: { share: 0.5, most: 450 },
};

const PARTS = { home: 3, nature: 3, tint: 3 }; // home: on the ground. nature: moment, speed, size
const HEAD = /* glsl */ `
attribute vec3 home;
attribute vec3 nature;
attribute vec3 tint;
uniform float time;
uniform float lamps;
${AXES}
`;
const wings = (motion) => /* glsl */ `
${HEAD}
uniform vec3 player;
uniform vec3 light;
varying vec3 vColor;
${motion}
void main() {
  float moment = nature.x * 6.2832, a = time * nature.y + moment;
  mat3 ground = axesAt( home );
  vec3 up = ground[ 2 ], here = path( a, moment );
  vec3 ahead = path( a + 0.05 * sign( nature.y ), moment ) - here;
  vec3 front = normalize( ground * vec3( ahead.xy, 0.0 ) );
  float angle = lift( moment ), side = position.x;
  vec3 shape = cross( up, front ) * side * cos( angle ) + up * abs( side ) * sin( angle ) + front * position.z;
  float awake = smoothstep( 0.8, 0.3, lamps );
  float size = nature.z * awake * smoothstep( 36.0, 28.0, distance( home, player ) );
  vColor = tint * light * ( 1.0 - 0.45 * smoothstep( 0.55, 1.0, length( position ) ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( home + ground * here + shape * size, 1.0 );
}
`;
const COLORED = /* glsl */ `
varying vec3 vColor;
void main() {
  gl_FragColor = vec4( vColor, 1.0 );
}
`;
const FIREFLIES = /* glsl */ `
${HEAD}
varying vec2 vAt;
varying vec3 vTint;
void main() {
  float moment = nature.x * 6.2832, a = time * nature.y + moment;
  vec3 here = vec3( 1.5 * sin( a ), 1.5 * cos( a * 1.3 + moment * 3.0 ), 0.9 + 0.5 * sin( a * 1.9 ) );
  float blink = max( 0.0, sin( a * 3.1 + moment * 7.0 ) );
  vAt = position.xy;
  vTint = tint * blink * blink * smoothstep( 0.5, 1.0, lamps );
  vec4 view = viewMatrix * vec4( home + axesAt( home ) * here, 1.0 );
  view.xy += position.xy * nature.z;
  gl_Position = projectionMatrix * view;
}
`;

/** Both wings, flat on the ground. */
function wingShape(outlines) {
  const corners = [], index = [];
  for (const side of [1, -1]) for (const outline of outlines) {
    const first = corners.length / 3;
    corners.push(...outline.flatMap(([x, z]) => [x * side, 0, z]));
    for (let i = 2; i < outline.length; i++) index.push(first, first + i - 1, first + i);
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
    .setIndex(index);
}
const winged = ({ wing, most, motion }) => new Copies(wingShape(wing), most, PARTS, {
  vertexShader: wings(motion), fragmentShader: COLORED, uniforms, side: THREE.DoubleSide,
});

export class Life {
  constructor(scene) {
    this.butterflies = winged(KINDS.butterfly);
    this.birds = winged(KINDS.bird);
    this.fireflies = new Copies(SQUARE, KINDS.firefly.most, PARTS, {
      ...ADD, vertexShader: FIREFLIES, fragmentShader: ROUND, uniforms,
    });
    this.all = [this.butterflies, this.birds, this.fireflies];
    const colors = (...list) => list.map((color) => new THREE.Color(color).toArray());
    this.colors = colors(...LIFE.butterflies);
    [this.white, this.shine] = colors(LIFE.bird, LIFE.firefly);
    this.object = new THREE.Group().add(...this.all.map(({ mesh }) => mesh));
    scene.add(this.object);
  }

  attach(game, ground, place) {
    Object.assign(this, { game, ground, place });
    this.refresh();
  }
  clear() {
    for (const copies of this.all) copies.clear();
  }
  /** Look again who lives nearby. */
  refresh() {
    this.tile = -1;
  }

  update(tile) {
    if (tile === this.tile) return;
    this.tile = tile;
    this.clear();
    for (const t of [tile, ...this.game.sphere.within(tile, SIGHT)]) if (this.#isAlive(t)) this.#settle(t);
    for (const copies of this.all) copies.send();
  }

  #isAlive(tile) {
    const { game: { state, world }, ground } = this;
    if (world.kind[tile] === KIND.WATER || !ground.healed[tile]) return false;
    return state[tile] !== STATE.FARMED && state[tile] !== STATE.READY;
  }

  /** Always the same ones at the same tile. */
  #settle(tile) {
    const { butterflies, birds, fireflies, colors, white, shine } = this;
    const chance = (salt) => hash01(tile, salt);
    const home = this.place.position(tile).toArray();
    if (chance(11) < KINDS.butterfly.share) {
      butterflies.add(home, [chance(13), 0.7 + chance(14) * 0.6, 0.24], colors[Math.floor(chance(12) * colors.length)]);
    }
    if (chance(15) < KINDS.bird.share) {
      const speed = chance(16) < 0.5 ? -0.55 : 0.55;
      for (let i = 0; i < FLOCK; i++) birds.add(home, [chance(17) + i * 0.045, speed, 0.52 + 0.08 * (i % 3)], white);
    }
    if (chance(18) < KINDS.firefly.share) {
      for (let i = 0; i < CLOUD; i++) fireflies.add(home, [chance(19 + i), 0.25 + chance(23 + i) * 0.2, 0.3], shine);
    }
  }
}
