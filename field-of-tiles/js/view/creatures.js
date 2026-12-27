/** Animals and guardians that move on their own. Only looks: the rules live in js/sim. */
import * as THREE from 'three';
import { solid } from './materials.js';
import { animalGeometry } from './animals.js';
import { PlayerModel } from './player.js';


const RUN_SPEED = 4.5, RUN_SECONDS = 3; // freed animals, as in Unity
const NEAR = 5; // steps around the player in which residents are shown
const MAX_RESIDENTS = 14;
const JUMPERS = {
  boat: { jumper: '#0f9f88', cuffs: '#0b7867', diamonds: '#8fe0d0' },
  bus: { jumper: '#ee8a2a', cuffs: '#c46a14', diamonds: '#ffd08f' },
  plane: { jumper: '#cf3f3a', cuffs: '#9f2a27', diamonds: '#ffb0a8' },
};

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

export class Creatures {
  constructor(scene) {
    this.scene = scene;
    this.runners = [];
    this.residents = new Map(); // key -> creature
    this.subject = null;
    this.guardians = [];
  }

  attach(game, place) {
    this.clear();
    this.game = game;
    this.place = place;
    this.radius = game.sphere.radius;
    this.guardians = game.guardians.list.map((g) => {
      const model = new PlayerModel(JUMPERS[g.reward]);
      model.object.matrixAutoUpdate = false;
      this.scene.add(model.object);
      return { guardian: g, model, body: { speed: 0, mode: 'idle', facing: 0, walked: 0 } };
    });
    this.lastTile = -1;
  }

  clear() {
    for (const c of [...this.runners, ...this.residents.values(), this.subject]) if (c) this.scene.remove(c.mesh);
    for (const g of this.guardians) this.scene.remove(g.model.object);
    this.runners = [];
    this.residents.clear();
    this.subject = null;
    this.guardians = [];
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
    this.subject = null;
    if (!subject) return;
    const c = new Creature(this.scene, subject.species.id, 1.25);
    const at = this.place.position(subject.tile);
    c.stand(at, new THREE.Vector3(at.y, at.z, at.x));
    this.subject = c;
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
      const c = this.subject;
      c.scale = Math.min(1, c.scale + dt * 2.5);
      c.hop += dt;
      const look = player.clone().sub(c.up.clone().multiplyScalar(radius));
      if (look.lengthSq() > 1) c.stand(c.up.clone(), c.front.clone().lerp(look.normalize(), 1 - Math.exp(-dt * 3)));
      c.draw(radius, Math.abs(Math.sin(c.hop * Math.PI * 1.2)) * 0.25, 1); // Unity: 0.25 high at 1.2 per second
      c.mesh.visible = visible;
    }
    for (const g of this.guardians) {
      const { object } = g.model;
      const at = this.place.position(g.guardian.tile);
      const near = visible && at.distanceTo(player) < 90;
      object.visible = near;
      if (!near) continue;
      const up = at.clone().normalize();
      const front = player.clone().sub(at);
      front.addScaledVector(up, -front.dot(up)).normalize();
      if (!Number.isFinite(front.x) || front.lengthSq() < 0.5) front.set(up.y, up.z, up.x).cross(up).normalize();
      const ready = !g.guardian.claimed && !g.guardian.left;
      if (ready && Math.random() < dt * 0.6) g.model.celebrate();
      object.matrix.makeBasis(new THREE.Vector3().crossVectors(up, front), up, front).scale(new THREE.Vector3(1.12, 1.12, 1.12)).setPosition(at);
      object.matrixWorldNeedsUpdate = true;
      g.model.update(dt, g.body);
    }
  }
}
