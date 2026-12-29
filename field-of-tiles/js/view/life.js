/** Butterflies and birds. They come back to land you freed. */
import * as THREE from 'three';
import { KIND } from '../sim/worldgen.js';
import { STATE } from '../sim/states.js';
import { hash01 } from '../sim/rng.js';
import { LIFE } from '../config/look.js';
import { uniforms } from './materials.js';

const SIGHT = 9; // steps around the player
const FLOCK = 4;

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
};

const vertexShader = (motion) => /* glsl */ `
attribute vec3 home;   // on the ground
attribute vec3 nature; // moment, speed, size
attribute vec3 tint;
uniform float time;
uniform vec3 player;
varying vec3 vColor;
${motion}
void main() {
  float moment = nature.x * 6.2832, a = time * nature.y + moment;
  vec3 up = normalize( home );
  vec3 east = normalize( cross( vec3( 0.31, 0.95, 0.05 ), up ) );
  mat3 ground = mat3( east, cross( up, east ), up );
  vec3 here = path( a, moment );
  vec3 ahead = path( a + 0.05 * sign( nature.y ), moment ) - here;
  vec3 front = normalize( ground * vec3( ahead.xy, 0.0 ) );
  float angle = lift( moment ), side = position.x;
  vec3 shape = cross( up, front ) * side * cos( angle ) + up * abs( side ) * sin( angle ) + front * position.z;
  float size = nature.z * smoothstep( 36.0, 28.0, distance( home, player ) );
  vColor = tint * ( 1.0 - 0.45 * smoothstep( 0.55, 1.0, length( position ) ) );
  gl_Position = projectionMatrix * viewMatrix * vec4( home + ground * here + shape * size, 1.0 );
}
`;
const fragmentShader = /* glsl */ `
varying vec3 vColor;
void main() {
  gl_FragColor = vec4( vColor, 1.0 );
}
`;

/** Many of one kind, in one drawing. */
class Swarm {
  constructor({ wing, most, motion }) {
    this.most = most;
    this.geometry = new THREE.InstancedBufferGeometry();
    const corners = [], index = [];
    for (const side of [1, -1]) for (const outline of wing) {
      const first = corners.length / 3;
      corners.push(...outline.flatMap(([x, z]) => [x * side, 0, z]));
      for (let i = 2; i < outline.length; i++) index.push(first, first + i - 1, first + i);
    }
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    this.geometry.setIndex(index);
    this.parts = ['home', 'nature', 'tint'].map((name) => {
      const part = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3);
      this.geometry.setAttribute(name, part);
      return part;
    });
    this.mesh = new THREE.Mesh(this.geometry, new THREE.ShaderMaterial({
      vertexShader: vertexShader(motion),
      fragmentShader,
      uniforms: { time: uniforms.time, player: uniforms.player },
      side: THREE.DoubleSide,
    }));
    this.mesh.frustumCulled = false;
    this.clear();
  }

  clear() {
    this.geometry.instanceCount = 0;
  }
  /** @param {THREE.Vector3} home @param {number[]} nature see the shader @param {THREE.Color} tint */
  add(home, nature, tint) {
    if (this.geometry.instanceCount === this.most) return;
    const at = this.geometry.instanceCount++;
    [home.toArray(), nature, tint.toArray()].forEach((values, i) => this.parts[i].array.set(values, at * 3));
  }
  send() {
    for (const part of this.parts) part.needsUpdate = true;
  }
}

export class Life {
  constructor(scene) {
    this.butterflies = new Swarm(KINDS.butterfly);
    this.birds = new Swarm(KINDS.bird);
    this.colors = LIFE.butterflies.map((c) => new THREE.Color(c));
    this.white = new THREE.Color(LIFE.bird);
    this.object = new THREE.Group().add(this.butterflies.mesh, this.birds.mesh);
    scene.add(this.object);
  }

  attach(game, ground, place) {
    Object.assign(this, { game, ground, place });
    this.refresh();
  }
  clear() {
    this.butterflies.clear();
    this.birds.clear();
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
    this.butterflies.send();
    this.birds.send();
  }

  #isAlive(tile) {
    const { game: { state, world }, ground } = this;
    if (world.kind[tile] === KIND.WATER || !ground.healed[tile]) return false;
    return state[tile] !== STATE.FARMED && state[tile] !== STATE.READY;
  }

  /** Always the same ones at the same tile. */
  #settle(tile) {
    const { butterflies, birds, colors, white } = this;
    const chance = (salt) => hash01(tile, salt);
    const home = this.place.position(tile);
    if (chance(11) < KINDS.butterfly.share) {
      butterflies.add(home, [chance(13), 0.7 + chance(14) * 0.6, 0.24], colors[Math.floor(chance(12) * colors.length)]);
    }
    if (chance(15) < KINDS.bird.share) {
      const speed = chance(16) < 0.5 ? -0.55 : 0.55;
      for (let i = 0; i < FLOCK; i++) birds.add(home, [chance(17) + i * 0.045, speed, 0.52 + 0.08 * (i % 3)], white);
    }
  }
}
