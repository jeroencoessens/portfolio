/** Guardians and farmers. They stand still and look at the player. */
import * as THREE from 'three';
import { uniforms } from './materials.js';
import { Person } from './people.js';
import { PlayerModel } from './player.js';

const NEAR = 90; // units: further away nobody is drawn
const TALL = 1.12; // the same as Wolfer
/** Where on their tile a farmer stands, and how large: at the gate of a farm, or in the garden of a Partner. */
const GATE = { x: 0.6, z: 1.5, size: 1 }, GARDEN = { x: 0.95, z: 0.72, size: 0.85 };
const GUARDIANS = {
  boat: { jumper: '#0f9f88', cuffs: '#0b7867', diamonds: '#8fe0d0' },
  bus: { jumper: '#ee8a2a', cuffs: '#c46a14', diamonds: '#ffd08f' },
  plane: { jumper: '#cf3f3a', cuffs: '#9f2a27', diamonds: '#ffb0a8' },
};
const GUARDIAN = '#3fe0ea'; // the colour of their circle
const { clamp, damp } = THREE.MathUtils;
const STANDING = { speed: 0, mode: 'idle', facing: 0, walked: 0 };

/** The glowing circle around somebody. With a wave: this one waits for you. */
const CIRCLE_SIZE = 2.1;
const CIRCLE = new THREE.CircleGeometry(CIRCLE_SIZE, 48).rotateX(-Math.PI / 2).translate(0, 0.07, 0);
const circle = (color, calls) => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    time: uniforms.pulse,
    color: { value: new THREE.Color(color) },
    calls: { value: calls },
  },
  vertexShader: /* glsl */ `
varying vec2 at;
void main() {
  at = position.xz / ${CIRCLE_SIZE};
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}
`,
  fragmentShader: /* glsl */ `
uniform float time;
uniform vec3 color;
uniform float calls;
varying vec2 at;
void main() {
  float d = length( at );
  float ring = smoothstep( 0.11, 0.04, abs( d - 0.6 ) );
  float halo = smoothstep( 1.0, 0.5, d ) * ( 0.42 + 0.14 * calls * sin( time * 3.2 ) );
  float run = fract( time * 0.55 );
  float wave = smoothstep( 0.09, 0.0, abs( d - mix( 0.6, 0.93, run ) ) ) * ( 1.0 - run ) * calls;
  gl_FragColor = vec4( color, min( 1.0, ring * mix( 0.6, 1.0, calls ) + halo + wave ) );
}
`,
});
const WANTS_TO_TALK = circle('#ffd000', 1), KNOWN = circle('#7ee06a', 0);
const GUARDS = circle(GUARDIAN, 0), HAS_A_GIFT = circle(GUARDIAN, 1);

const up = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3(), scale = new THREE.Vector3();
const spot = new THREE.Vector3(), matrix = new THREE.Matrix4();

/** Stand at a point and look at the player. */
function face(object, at, player, size = 1) {
  up.copy(at).normalize();
  front.copy(player).sub(at);
  front.addScaledVector(up, -front.dot(up));
  if (front.lengthSq() < 1e-6) front.set(up.y, up.z, up.x).cross(up);
  front.normalize();
  object.matrix.makeBasis(side.crossVectors(up, front), up, front)
    .scale(scale.setScalar(Math.max(0.01, TALL * size)))
    .setPosition(at);
  object.matrixWorldNeedsUpdate = true;
}

export class Characters {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.guardians = [];
    /** Who -> { at, size, person, circle }, the last two only nearby. */
    this.farmers = new Map();
  }

  attach(game, place) {
    this.clear();
    this.game = game;
    this.place = place;
    this.guardians = game.guardians.list.map((guardian) => ({ guardian, model: null, circle: null }));
  }

  clear() {
    for (const farmer of this.farmers.values()) this.#hide(farmer);
    this.group.clear();
    this.guardians = [];
    this.farmers.clear();
  }

  #add(object) {
    object.matrixAutoUpdate = false;
    this.group.add(object);
  }

  cheer(who) {
    this.farmers.get(who)?.person?.celebrate();
  }

  #hide(farmer) {
    if (!farmer.person) return;
    this.group.remove(farmer.person.object, farmer.circle);
    farmer.person.dispose();
    farmer.person = null;
  }

  #spot({ tile }) {
    const { game, place } = this, visitor = !game.talks.animals.has(tile);
    const { x, z, size } = game.partners.has(tile) && !visitor ? GARDEN : GATE;
    spot.setFromMatrixPosition(place.matrix(tile, { x, z, spin: place.spin(tile, { vary: visitor }) }, matrix));
    return size;
  }
  #farmer(who) {
    if (!this.farmers.has(who)) {
      this.#spot(who);
      this.farmers.set(who, { at: spot.clone(), size: 0, person: null });
    }
    return this.farmers.get(who);
  }
  /** Where somebody stands, or a point above that. */
  at(who, height = 0) {
    const { at } = this.#farmer(who);
    return at.clone().addScaledVector(up.copy(at).normalize(), height);
  }

  #updateFarmers(dt, player) {
    const { talks } = this.game, { people } = talks;
    for (const who of people) this.#farmer(who);
    for (const [who, farmer] of this.farmers) {
      const stays = people.includes(who), size = stays ? this.#spot(who) : 0;
      farmer.size += clamp(size - farmer.size, -dt * 4, dt * 4);
      if (stays) farmer.at.lerp(spot, damp(0, 1, 5, dt));
      const gone = farmer.size <= 0 && !stays;
      if (gone) this.farmers.delete(who);
      if (gone || farmer.at.distanceTo(player) > NEAR) {
        this.#hide(farmer);
        continue;
      }
      if (!farmer.person) {
        farmer.person = new Person(who.look);
        farmer.circle = new THREE.Mesh(CIRCLE);
        this.#add(farmer.person.object);
        this.#add(farmer.circle);
      }
      const waits = talks.waits(who);
      farmer.circle.material = waits ? WANTS_TO_TALK : KNOWN;
      for (const object of [farmer.person.object, farmer.circle]) face(object, farmer.at, player, farmer.size);
      farmer.person.update(dt, waits);
    }
  }

  #updateGuardians(dt, player) {
    if (!this.game.levels.has('guardians')) return;
    for (const g of this.guardians) {
      const { guardian } = g;
      const at = this.place.position(guardian.tile), near = at.distanceTo(player) < NEAR;
      if (near && !g.model) {
        g.model = new PlayerModel(GUARDIANS[guardian.kind]);
        g.circle = new THREE.Mesh(CIRCLE);
        this.#add(g.model.object);
        this.#add(g.circle);
      }
      if (!g.model) continue;
      g.model.object.visible = near;
      g.circle.visible = near && !guardian.claimed;
      if (!near) continue;
      if (!guardian.claimed && !guardian.left && Math.random() < dt * 0.6) g.model.celebrate();
      g.circle.material = guardian.left ? GUARDS : HAS_A_GIFT;
      for (const object of [g.model.object, g.circle]) face(object, at, player);
      g.model.update(dt, STANDING);
    }
  }

  update(dt, { player, visible }) {
    this.group.visible = visible;
    if (!visible) return;
    this.#updateGuardians(dt, player);
    this.#updateFarmers(dt, player);
  }
}
