/** Animals that move on their own. */
import * as THREE from 'three';
import { animalGeometry } from '../models/animals.js';
import { solid } from '../materials.js';

const RUN = { speed: 4.5, seconds: 3 }; // units per second
const STROLL = { speed: 0.55, seconds: 1.6 };
const HOME = { near: 1.05, far: 1.65 }; // units from the middle of the tile where residents turn around
const NEAR = 5; // steps around the player with residents
const FAR = 25; // steps around the player with guests
const MAX_RESIDENTS = 14;
/** How whoever waits for a photo moves: hops per second, and how high. Without them it stays where it is. */
const WAITS = { subject: [1.2, 0.25], guest: [0.7, 0.12], PLAY: [1.7, 0.45], DRINK: [0, 0], SLEEP: [0, 0] };
const BREATH = 0.03; // how much somebody asleep grows with it
/** Who lives at a building, by style. */
const RESIDENTS = {
  SANCTUARY: ['cow', 'pig', 'chicken'],
  DUCK_POND: ['duck', 'duck', 'duck'],
  MUD_BATH: ['pig', 'pig', 'pig'],
  RESERVE: ['roedeer', 'rabbit'],
  WETLAND: ['mallard', 'mallard'],
  OLD_TREE: ['roedeer', 'rabbit', 'rabbit'],
};

const side = new THREE.Vector3(), size = new THREE.Vector3(), at = new THREE.Vector3();
/** Some direction along the ground. */
const sideways = (up) => new THREE.Vector3(up.y, up.z, up.x);

/** Something on the surface, looking in a direction. */
class Creature {
  constructor(id, position, size = 1) {
    this.id = id;
    this.mesh = new THREE.Mesh(animalGeometry(id), solid);
    this.mesh.castShadow = true;
    this.mesh.matrixAutoUpdate = false;
    this.size = size;
    this.scale = 0;
    this.hop = Math.random() * 6;
    this.up = position.clone().normalize();
    this.front = sideways(this.up);
    this.look(this.front);
  }
  /** @param {string} moment see config/photos.js */
  does(moment) {
    if (moment === this.moment) return;
    this.moment = moment;
    this.mesh.geometry = animalGeometry(this.id, moment);
    this.scale *= 0.8;
  }
  look(direction) {
    this.front.copy(direction).addScaledVector(this.up, -direction.dot(this.up)).normalize();
  }
  turn(angle) {
    this.front.applyAxisAngle(this.up, angle);
  }
  walk(distance, radius) {
    this.up.addScaledVector(this.front, distance / radius).normalize();
    this.look(this.front);
  }
  /** @param {number} height above the ground @param {number} stretch */
  draw(radius, height = 0, stretch = 1) {
    const s = this.size * this.scale;
    this.mesh.matrix.makeBasis(side.crossVectors(this.up, this.front), this.up, this.front)
      .scale(size.set(s, s * stretch, s))
      .setPosition(at.copy(this.up).multiplyScalar(radius + height));
    this.mesh.matrixWorldNeedsUpdate = true;
  }
}

export class Creatures {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.clear();
  }

  attach(game, place) {
    this.clear();
    this.game = game;
    this.place = place;
    this.radius = game.sphere.radius;
  }

  clear() {
    this.group.clear();
    this.runners = [];
    /** By "tile:number:id". */
    this.residents = new Map();
    /** Tile -> the animal in a wild place. */
    this.guests = new Map();
    this.subject = null;
    this.refresh();
  }

  /** Look again who lives nearby. */
  refresh() {
    this.tile = -1;
  }

  #add(tile, id, size) {
    const creature = new Creature(id, this.place.position(tile), size);
    this.group.add(creature.mesh);
    return creature;
  }
  #remove(creature) {
    this.group.remove(creature.mesh);
  }

  /** Freed animals run off in all directions. */
  release(tile, animal, amount) {
    const start = Math.random() * 6;
    for (let i = 0; i < amount; i++) {
      const c = this.#add(tile, animal, 0.72);
      c.turn(start + (i / amount) * Math.PI * 2);
      c.walk(0.4, this.radius);
      c.left = RUN.seconds + Math.random() * 0.6;
      this.runners.push(c);
    }
  }

  /** The animal that waits for its photo, or null. */
  setSubject(subject) {
    if (this.subject) this.#remove(this.subject);
    this.subject = subject && this.#add(subject.tile, subject.species.id, 1.25);
  }
  subjectPosition(height = 0) {
    return this.subject ? this.subject.up.clone().multiplyScalar(this.radius + height) : null;
  }

  /** Match a map with what should be in it. */
  #match(map, wanted, make) {
    for (const [key, creature] of map) {
      if (wanted.has(key)) continue;
      this.#remove(creature);
      map.delete(key);
    }
    for (const [key, [tile, id]] of wanted) if (!map.has(key)) map.set(key, make(tile, id));
  }

  #findResidents(tile) {
    const { game } = this;
    const wanted = new Map();
    for (const t of [tile, ...game.sphere.within(tile, NEAR)]) {
      if (wanted.size >= MAX_RESIDENTS) break;
      const ids = game.partners.get(t)?.residents.slice(-4) ?? RESIDENTS[game.buildings.styleAt(t)] ?? [];
      ids.forEach((id, i) => wanted.set(`${t}:${i}:${id}`, [t, id]));
    }
    this.#match(this.residents, wanted, (t, id) => {
      const c = this.#add(t, id, 0.55);
      c.home = c.up.clone();
      c.turn(Math.random() * 6);
      c.walk(1.2, this.radius);
      c.pause = Math.random() * 3;
      return c;
    });
  }

  #findGuests(tile) {
    const { sphere, wild } = this.game;
    const wanted = new Map();
    for (const { tile: t, guest } of wild.places.values()) {
      if (guest && (this.guests.has(t) || sphere.steps(tile, t) <= FAR)) wanted.set(t, [t, guest.id]);
    }
    this.#match(this.guests, wanted, (t, id) => this.#add(t, id, 1.25));
  }

  #run(c, dt) {
    c.left -= dt;
    if (c.left <= 0) {
      this.#remove(c);
      return false;
    }
    c.hop += dt * 13;
    c.walk(RUN.speed * dt * Math.min(1, 0.4 + c.left / RUN.seconds), this.radius);
    c.scale = Math.min(1, c.left * 2.5);
    c.draw(this.radius, Math.abs(Math.sin(c.hop)) * 0.35, 1 + Math.sin(c.hop * 2) * 0.08);
    return true;
  }

  /** Residents walk a little and stand still a little. */
  #stroll(c, dt) {
    c.scale = Math.min(1, c.scale + dt * 3);
    c.pause -= dt;
    const strolling = c.pause < 0;
    if (c.pause < -STROLL.seconds) {
      c.pause = 1 + Math.random() * 4;
      c.turn((Math.random() - 0.5) * 2.4);
    }
    if (strolling) {
      const away = at.copy(c.up).sub(c.home), distance = away.length() * this.radius, leaving = away.dot(c.front) > 0;
      if (leaving ? distance > HOME.far : distance < HOME.near) c.turn(dt * 6);
      c.walk(STROLL.speed * dt, this.radius);
      c.hop += dt * 9;
    }
    c.draw(this.radius, strolling ? Math.abs(Math.sin(c.hop)) * 0.06 : 0);
  }

  /** Whoever waits for a photo looks at you, unless it is busy. */
  #pose(c, dt, player, moment, usual) {
    c.does(moment);
    const [hops, height] = WAITS[moment] ?? WAITS[usual], fresh = c.scale === 0;
    c.scale = Math.min(1, c.scale + dt * 2.5);
    c.hop += dt;
    const toPlayer = at.copy(player).addScaledVector(c.up, -this.radius), turning = fresh ? 1 : hops && dt * 3;
    if (toPlayer.lengthSq() > 1) c.look(toPlayer.normalize().lerp(c.front, Math.exp(-turning)));
    const breath = moment === 'SLEEP' ? 1 + Math.sin(c.hop * 2) * BREATH : 1;
    c.draw(this.radius, Math.abs(Math.sin(c.hop * Math.PI * hops)) * height, breath);
  }

  /** @param {{tile:number, player:THREE.Vector3, visible:boolean}} o */
  update(dt, { tile, player, visible }) {
    this.group.visible = visible;
    if (tile !== this.tile) {
      this.tile = tile;
      this.#findResidents(tile);
    }
    this.#findGuests(tile);
    this.runners = this.runners.filter((c) => this.#run(c, dt));
    for (const c of this.residents.values()) this.#stroll(c, dt);
    const { wild, wildlife } = this.game;
    for (const [t, c] of this.guests) this.#pose(c, dt, player, wild.moment(wild.places.get(t)), 'guest');
    if (this.subject) this.#pose(this.subject, dt, player, wildlife.subject?.moment, 'subject');
  }
}
