/** Animals, guardians and farmers that move on their own. Only looks: the rules live in js/sim. */
import * as THREE from 'three';
import { solid, uniforms } from './materials.js';
import { animalGeometry } from './animals.js';
import { PlayerModel } from './player.js';
import { Person } from './people.js';
import { hash01 } from '../sim/rng.js';

const RUN_SPEED = 4.5, RUN_SECONDS = 3; // freed animals, as in Unity
const NEAR = 5; // steps around the player in which residents are shown
const MAX_RESIDENTS = 14;
const PEOPLE = 90; // from here you see guardians and farmers
const SIZE = new THREE.Vector3();
const TALL = new THREE.Vector3(1.12, 1.12, 1.12); // people are a bit larger than life, like Wolfer
const JUMPERS = {
  boat: { jumper: '#0f9f88', cuffs: '#0b7867', diamonds: '#8fe0d0' },
  bus: { jumper: '#ee8a2a', cuffs: '#c46a14', diamonds: '#ffd08f' },
  plane: { jumper: '#cf3f3a', cuffs: '#9f2a27', diamonds: '#ffb0a8' },
};

/** The glowing circle on the ground around people. In gold, with a wave that runs outward, it says: come and talk. */
const CIRCLE = new THREE.CircleGeometry(2.1, 48).rotateX(-Math.PI / 2).translate(0, 0.07, 0);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const glow = (color, calls) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { time: calm ? { value: 0 } : uniforms.time, color: { value: new THREE.Color(color) }, calls: { value: calls } },
  vertexShader: `varying vec2 at; void main() { at = position.xz / 2.1; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: `
    uniform float time; uniform vec3 color; uniform float calls; varying vec2 at;
    void main() {
      float d = length( at );
      float ring = smoothstep( 0.11, 0.04, abs( d - 0.6 ) );
      float halo = smoothstep( 1.0, 0.5, d ) * ( 0.42 + 0.14 * calls * sin( time * 3.2 ) );
      float run = fract( time * 0.55 );
      float wave = smoothstep( 0.09, 0.0, abs( d - mix( 0.6, 0.93, run ) ) ) * ( 1.0 - run ) * calls;
      gl_FragColor = vec4( color, min( 1.0, ring * mix( 0.6, 1.0, calls ) + halo + wave ) );
    }`,
});
const WANTS_TO_TALK = glow('#ffd000', 1), KNOWN = glow('#7ee06a', 0);

/** Something standing at a point of the planet, looking in a direction. */
class Creature {
  constructor(scene, id, size = 1) {
    this.mesh = new THREE.Mesh(animalGeometry(id), solid);
    this.mesh.castShadow = true;
    this.mesh.matrixAutoUpdate = false;
    this.size = size;
    this.scale = 0;
    this.hop = Math.random() * 6;
    this.up = new THREE.Vector3();
    this.front = new THREE.Vector3();
    scene.add(this.mesh);
  }
  stand(direction, front) {
    this.up.copy(direction).normalize();
    this.front.copy(front).addScaledVector(this.up, -front.dot(this.up)).normalize();
  }
  /** Move along the surface. */
  walk(distance, radius) {
    this.up.addScaledVector(this.front, distance / radius).normalize();
    this.front.addScaledVector(this.up, -this.front.dot(this.up)).normalize();
  }
  turn(angle) {
    this.front.applyAxisAngle(this.up, angle);
  }
  draw(radius, height = 0, stretch = 1) {
    const side = new THREE.Vector3().crossVectors(this.up, this.front);
    const s = this.size * this.scale;
    this.mesh.matrix.makeBasis(side, this.up, this.front).scale(new THREE.Vector3(s, s * stretch, s)).setPosition(this.up.clone().multiplyScalar(radius + height));
    this.mesh.matrixWorldNeedsUpdate = true;
  }
}

/** Where a farmer stands: in front of the farm, at the edge of the tile. */
export const doorstep = (place, tile, height = 0) => new THREE.Vector3().setFromMatrixPosition(place.matrix(tile, { x: 0.6, y: height, z: 1.55, spin: Math.floor(hash01(tile, 6) * 6) * (Math.PI / 3) }));

/** The axes of someone at a point of the planet who looks at the player. */
function facing(at, player) {
  const up = at.clone().normalize();
  const front = player.clone().sub(at);
  front.addScaledVector(up, -front.dot(up)).normalize();
  if (!Number.isFinite(front.x) || front.lengthSq() < 0.5) front.set(up.y, up.z, up.x).cross(up).normalize();
  return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, front), up, front).scale(TALL).setPosition(at);
}

export class Creatures {
  constructor(scene) {
    this.scene = scene;
    this.runners = [];
    this.residents = new Map(); // key -> creature
    this.subject = null;
    this.guests = new Map(); // tile -> the animal that moved in there
    this.guardians = [];
    this.farmers = new Map(); // who -> { at, size, person, circle }, the last two only while you are near
  }

  attach(game, place) {
    this.clear();
    this.game = game;
    this.place = place;
    this.radius = game.sphere.radius;
    this.guardians = game.guardians.list.map((guardian) => ({ guardian, model: null, body: { speed: 0, mode: 'idle', facing: 0, walked: 0 } }));
    this.lastTile = -1;
  }

  clear() {
    for (const c of [...this.runners, ...this.residents.values(), ...this.guests.values(), this.subject]) if (c) this.scene.remove(c.mesh);
    for (const { model } of this.guardians) if (model) this.scene.remove(model.object);
    for (const f of this.farmers.values()) this.#hide(f);
    this.runners = [];
    this.residents.clear();
    this.guests.clear();
    this.subject = null;
    this.guardians = [];
    this.farmers.clear();
  }

  /** Freed farm animals run off in all directions. */
  release(tile, animal, amount) {
    const at = this.place.position(tile);
    const start = Math.random() * 6;
    for (let i = 0; i < amount; i++) {
      const c = new Creature(this.scene, animal, 0.72);
      const front = new THREE.Vector3(at.y, at.z, at.x).applyAxisAngle(at.clone().normalize(), start + (i / amount) * Math.PI * 2);
      c.stand(at, front);
      c.walk(0.4, this.radius);
      c.left = RUN_SECONDS + Math.random() * 0.6;
      c.scale = 1;
      this.runners.push(c);
    }
  }

  /** An animal that waits for its photo, or null. */
  setSubject(subject) {
    if (this.subject) this.scene.remove(this.subject.mesh);
    this.subject = subject && this.#poser(subject.tile, subject.species.id);
  }

  #poser(tile, id) {
    const c = new Creature(this.scene, id, 1.25);
    const at = this.place.position(tile);
    c.stand(at, new THREE.Vector3(at.y, at.z, at.x));
    return c;
  }

  /** Animals that moved into the wild places around the player. */
  #settle(tile) {
    const { sphere, wild: { places } } = this.game;
    for (const [t, c] of this.guests) {
      if (places.get(t)?.guest) continue;
      this.scene.remove(c.mesh);
      this.guests.delete(t);
    }
    for (const { tile: t, guest } of places.values()) {
      if (!guest || this.guests.has(t) || sphere.angleBetween(tile, t) > sphere.spacing * 25) continue;
      this.guests.set(t, this.#poser(t, guest.id));
    }
  }

  #hide(farmer) {
    if (!farmer.person) return;
    this.scene.remove(farmer.person.object, farmer.circle);
    farmer.person.dispose();
    farmer.person = null;
  }

  /** Farmers close to you. Who wants to talk, waves. */
  #meet(dt, player, visible) {
    const { people } = this.game.talks;
    for (const who of people) if (!this.farmers.has(who)) this.farmers.set(who, { at: doorstep(this.place, who.tile), size: 0, person: null });
    for (const [who, f] of this.farmers) {
      const stays = people.includes(who);
      f.size = stays ? Math.min(1, f.size + dt * 4) : f.size - dt * 4;
      if (f.size <= 0 && !stays) {
        this.#hide(f);
        this.farmers.delete(who);
        continue;
      }
      if (!visible || f.at.distanceTo(player) > PEOPLE) {
        this.#hide(f);
        continue;
      }
      if (!f.person) {
        f.person = new Person(who.look);
        f.circle = new THREE.Mesh(CIRCLE);
        for (const o of [f.person.object, f.circle]) {
          o.matrixAutoUpdate = false;
          this.scene.add(o);
        }
      }
      f.circle.material = who.done ? KNOWN : WANTS_TO_TALK;
      f.person.object.matrix.copy(facing(f.at, player)).scale(SIZE.setScalar(Math.max(0.01, f.size)));
      f.circle.matrix.copy(f.person.object.matrix);
      f.person.object.matrixWorldNeedsUpdate = f.circle.matrixWorldNeedsUpdate = true;
      f.person.update(dt, !who.done);
    }
  }
  cheer(who) {
    this.farmers.get(who)?.person?.celebrate();
  }

  /** Someone waiting for a photo hops with joy and looks at you. */
  #pose(c, dt, player, speed, height) {
    const { radius } = this;
    c.scale = Math.min(1, c.scale + dt * 2.5);
    c.hop += dt;
    const look = player.clone().sub(c.up.clone().multiplyScalar(radius));
    if (look.lengthSq() > 1) c.stand(c.up.clone(), c.front.clone().lerp(look.normalize(), 1 - Math.exp(-dt * 3)));
    c.draw(radius, Math.abs(Math.sin(c.hop * Math.PI * speed)) * height, 1);
  }

  /** Where the photo subject stands, for the label and for tapping. */
  subjectPosition(height = 0) {
    return this.subject ? this.subject.up.clone().multiplyScalar(this.radius + height) : null;
  }

  /** Animals living at partners and sanctuaries near the player. */
  #populate(tile) {
    const { game } = this;
    const wanted = new Map();
    for (const t of [tile, ...game.sphere.within(tile, NEAR)]) {
      if (wanted.size >= MAX_RESIDENTS) break;
      const partner = game.partners.get(t);
      if (partner) partner.residents.slice(-4).forEach((id, i) => wanted.set(`${t}:${i}:${id}`, [t, id]));
      else if (game.typeAt(t) === 'SANCTUARY') ['cow', 'pig', 'chicken'].forEach((id, i) => wanted.set(`${t}:${i}:${id}`, [t, id]));
      else if (game.typeAt(t) === 'RESERVE') ['roedeer', 'rabbit'].forEach((id, i) => wanted.set(`${t}:${i}:${id}`, [t, id]));
    }
    for (const [key, c] of this.residents) {
      if (wanted.has(key)) continue;
      this.scene.remove(c.mesh);
      this.residents.delete(key);
    }
    for (const [key, [t, id]] of wanted) {
      if (this.residents.has(key)) continue;
      const c = new Creature(this.scene, id, 0.55);
      const at = this.place.position(t);
      c.home = at.clone().normalize();
      const front = new THREE.Vector3(at.y, at.z, at.x).applyAxisAngle(c.home, Math.random() * 6);
      c.stand(at, front);
      c.walk(1.2, this.radius);
      c.pause = Math.random() * 3;
      this.residents.set(key, c);
    }
  }

  update(dt, { tile, player, visible }) {
    const { radius } = this;
    if (tile !== this.lastTile) {
      this.lastTile = tile;
      this.#populate(tile);
    }
    this.runners = this.runners.filter((c) => {
      c.left -= dt;
      if (c.left <= 0) {
        this.scene.remove(c.mesh);
        return false;
      }
      c.hop += dt * 13;
      c.walk(RUN_SPEED * dt * Math.min(1, 0.4 + c.left / RUN_SECONDS), radius);
      c.scale = Math.min(1, c.left * 2.5);
      c.draw(radius, Math.abs(Math.sin(c.hop)) * 0.35, 1 + Math.sin(c.hop * 2) * 0.08);
      return true;
    });
    for (const c of this.residents.values()) {
      c.scale = Math.min(1, c.scale + dt * 3);
      c.pause -= dt;
      const strolling = c.pause < 0;
      if (c.pause < -1.6) {
        c.pause = 1 + Math.random() * 4;
        c.turn((Math.random() - 0.5) * 2.4);
      }
      if (strolling) {
        // Stay on the tile: turn back when too far out.
        const away = c.up.clone().sub(c.home);
        const distance = away.length() * radius;
        if (distance > 1.65 && away.dot(c.front) > 0) c.turn(dt * 6);
        else if (distance < 1.05 && away.dot(c.front) < 0) c.turn(dt * 5);
        c.walk(0.55 * dt, radius);
        c.hop += dt * 9;
      }
      c.draw(radius, strolling ? Math.abs(Math.sin(c.hop)) * 0.06 : 0);
      c.mesh.visible = visible;
    }
    if (this.subject) {
      this.#pose(this.subject, dt, player, 1.2, 0.25); // Unity: 0.25 high at 1.2 per second
      this.subject.mesh.visible = visible;
    }
    this.#settle(tile);
    for (const c of this.guests.values()) {
      this.#pose(c, dt, player, 0.7, 0.12); // calmer: it lives here
      c.mesh.visible = visible;
    }
    for (const g of this.guardians) {
      const at = this.place.position(g.guardian.tile);
      const near = visible && at.distanceTo(player) < PEOPLE;
      if (g.model) g.model.object.visible = near;
      if (!near) continue;
      if (!g.model) {
        g.model = new PlayerModel(JUMPERS[g.guardian.kind]);
        g.model.object.matrixAutoUpdate = false;
        this.scene.add(g.model.object);
      }
      const { object } = g.model;
      const ready = !g.guardian.claimed && !g.guardian.left;
      if (ready && Math.random() < dt * 0.6) g.model.celebrate();
      object.matrix.copy(facing(at, player));
      object.matrixWorldNeedsUpdate = true;
      g.model.update(dt, g.body);
    }
    this.#meet(dt, player, visible);
  }
}
