/**
 * The sanctuary: a planet of its own, where everybody lives who is free. Every part of it looks like the planet its
 * families come from. Until that one is free it is pale, and lies under clouds.
 */
import * as THREE from 'three';
import { FLOWERS, FRIENDS } from '../config/economy.js';
import { LOOKS } from '../config/planets.js';
import { HOMES } from '../sim/game.js';
import { hash } from '../sim/random.js';
import { LENGTH, toWorld } from './bend.js';
import { Copies } from './copies.js';
import { Food } from './food.js';
import { Ground } from './ground.js';
import { Halos } from './halos.js';
import { Homes } from './homes.js';
import { material } from './materials.js';
import { ramp } from './maths.js';
import { Plants } from './plants.js';
import { LAMP_POSTS, cloud, lantern } from './props.js';
import { Residents } from './residents.js';
import { lane } from './route.js';
import { SANCTUARY, bedsOf } from './sites.js';

const SEED = 41;
const PARTS = LOOKS.length, LONG = LENGTH / PARTS, EACH = HOMES / PARTS;
/** How green a part is when its families move in. The rest comes with the flowers. */
const FIRST = 0.34;
const CLOUDS = 5; // for every part
export const partOf = (home) => Math.floor(home / EACH);
const spot = new THREE.Vector3();

export class Sanctuary {
  /** @param {import('./herd.js').Herd} herd */
  constructor(herd) {
    this.group = new THREE.Group();
    this.ground = new Ground(LOOKS, SEED, SANCTUARY);
    this.plants = LOOKS.map((look, part) => new Plants(look, this.ground, SEED + part, {
      from: part * LONG, long: LONG, parts: 2, yards: Array.from({ length: EACH }, (_, i) => ({ home: part * EACH + i, beds: bedsOf(part * EACH + i) })),
    }));
    this.homes = new Homes(this.group);
    this.residents = new Residents(herd);
    this.food = new Food();
    const many = material(['MANY', 'RIM']), air = material(['MANY', 'AIRY'], {}, { transparent: true, opacity: 0.94 });
    const post = lantern(), lanterns = new Copies(post, many, LAMP_POSTS.length);
    LAMP_POSTS.forEach((at, i) => {
      lanterns.put(i, { h: 0, ...at });
      lanterns.show(i, 1);
    });
    this.sky = Array.from({ length: PARTS * CLOUDS }, (_, i) => {
      const along = (i + 0.5) * (LONG / CLOUDS), side = i % 2 ? -1 : 1;
      return { n: i, x: lane(along) + side * (3 + hash(i, 1) * 9), h: 5.5 + hash(i, 2) * 3, along, turn: hash(i, 3) - 0.5, size: 1.3 + hash(i, 4) * 0.7, part: Math.floor(i / CLOUDS) };
    });
    this.clouds = new Copies(cloud(), air, this.sky.length, { casts: false, takes: false });
    this.group.add(this.ground.mesh, this.ground.water, lanterns.object, new Halos(post.userData.lamps, LAMP_POSTS).points, this.clouds.object, this.food.group,
      ...this.plants.map(({ group }) => group));
    this.fresh = LOOKS.map(() => 0);
    this.goal = LOOKS.map(() => 0);
    this.time = 0;
  }

  /** @param {({flowers:number} | null)[]} families the one in every home, as the rules describe it */
  set(families, now = false) {
    const flowers = families.map((family) => family?.flowers ?? 0);
    this.plants.forEach((plants, part) => {
      const own = families.slice(part * EACH, (part + 1) * EACH), there = own.some(Boolean);
      const grown = own.reduce((all, family) => all + (family?.flowers ?? 0), 0) / (EACH * FRIENDS.family * FLOWERS);
      this.goal[part] = there ? FIRST + (1 - FIRST) * grown : 0;
      plants.set({ progress: there ? this.goal[part] : -2, meadows: flowers }, now);
    });
    if (now) this.fresh = [...this.goal];
    this.homes.set(families, now);
  }

  /** @param {{focus:number, night:number, yaw:number, eye:THREE.Vector3}} o what you look at, how dark it is, from which side you look, and where from */
  update(dt, { focus, night, yaw, eye }) {
    this.time += dt;
    this.fresh = this.fresh.map((much, part) => THREE.MathUtils.damp(much, this.goal[part], 1.6, dt));
    // Once somebody lives there it is never as pale as where nobody does.
    this.ground.fresh = this.fresh.map((much) => Math.min(1, much * 1.9));
    for (const plants of this.plants) plants.update(dt, focus);
    this.homes.update(dt);
    this.residents.update(dt, night, yaw);
    const hazy = this.sky.filter(({ part }) => this.fresh[part] < 0.25);
    hazy.forEach((one, i) => {
      const x = one.x + Math.sin(this.time * 0.12 + one.n * 2) * 1.6, far = toWorld(x, one.h, one.along, spot).distanceTo(eye);
      this.clouds.put(i, { ...one, x, h: one.h + Math.sin(this.time * 0.3 + one.n) * 0.25 });
      this.clouds.show(i, (1 - this.fresh[one.part] * 4) * ramp(far, 26, 40)); // not in front of the camera
    });
    this.clouds.object.count = hazy.length;
  }
}
