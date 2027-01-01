/** Everybody who lives in the sanctuary, each family in its own yard. */
import * as THREE from 'three';
import { HOMES } from '../sim/game.js';
import { hash } from '../sim/random.js';
import { WATER_LEVEL } from './ground.js';
import { SANCTUARY, YARDS, YARD_POOLS, inYard } from './sites.js';

const { clamp, euclideanModulo } = THREE.MathUtils;
/** Where they stand when you come: who is grown up behind, and the young ones in front. */
const SPOTS = [[-1.35, 0.5], [1.4, 0.35], [-0.75, 2.35], [1.05, 2.3]];
/** Where the water or the rocks are in the way of that. */
const OTHER_SPOTS = { 15: [[-1.7, 0.6], [0.6, -1.5], [-1.9, 2.5], [-0.3, 2.9]], 17: [[0.5, 0.45], [2, 0.3], [-0.2, 2.75], [1.3, 2.2]] };
/** Who goes into the water, and who only comes to the edge. */
const SWIMS = new Set(['duck', 'duckling', 'goose', 'gosling', 'mink']);
/** What you bring lies here, in front of the flowers, and who eats stands beside it. */
const TABLE = [0.4, 3.5], SEAT = [-0.55, 3.2];
/** How far to the sides and to the front they walk about. */
const ROOM = { aside: 2.5, front: [-0.1, 2.9] };
const GAP = 1.15;

export class Residents {
  /** @param {import('./herd.js').Herd} herd */
  constructor(herd) {
    this.herd = herd;
    this.all = []; // { who, home, beast, rest, busy }
    this.home = null; // the yard you look at
    this.still = null; // and who stays where they are, because you look at them
    this.time = 0;
  }

  of(home) {
    return this.all.filter((one) => one.home === home);
  }
  find({ planet, n }) {
    return this.all.find(({ who }) => who.planet === planet && who.n === n);
  }

  /** This is the yard you look at. @param {number | null} home */
  look(home) {
    this.home = home;
    for (const { who } of this.of(home)) this.herd.meet(who.kind);
  }

  /** @param {(object[] | null)[]} families the friends in every home */
  set(families, ground) {
    this.ground = ground;
    this.all = [];
    this.herd.clear();
    for (let home = 0; home < HOMES; home++) if (families[home]) this.settle(home, families[home], true);
  }

  /** A family lives there now. @param {object[]} friends */
  settle(home, friends, now = false) {
    for (const { beast } of this.of(home)) beast.vanish();
    this.all = this.all.filter((one) => one.home !== home);
    const bySize = [...friends].sort((a, b) => a.young - b.young);
    bySize.forEach((who, i) => {
      const beast = this.herd.add(who, { far: home !== this.home }), one = { who, home, beast, spot: (OTHER_SPOTS[home] ?? SPOTS)[i], rest: 2 + hash(who.n, 2) * 7, busy: false };
      beast.put(this.#place(home, one.spot, who.kind));
      beast.turn = YARDS[home].turn + (hash(who.n, home) - 0.5) * 1.3;
      beast.grazes = hash(who.n, 4) < 0.5;
      this.all.push(one);
      if (now) return;
      beast.shown = 0;
      this.herd.motions.wait(0.1 + i * 0.13).then(() => beast.pop());
    });
  }

  /** A place in the yard, and how high somebody is there. Who does not swim stays out of the water. */
  #place(home, spot, kind = null) {
    const site = YARDS[home], pool = YARD_POOLS.get(home), at = inYard(site, spot);
    let wet = SANCTUARY.toWater(at.x, at.along);
    if (pool && wet < 0.9 && !(SWIMS.has(kind) && wet < -0.2)) {
      const dx = at.x - pool.x, da = at.along - pool.along, far = Math.hypot(dx, da) || 1, out = pool.radius * 1.14 + 0.8;
      at.x = pool.x + (dx / far) * out;
      at.along = pool.along + (da / far) * out;
      wet = 1;
    }
    return { ...at, h: wet < 0 ? WATER_LEVEL - 0.16 : this.ground.height(at.x, at.along) - 0.02 };
  }

  /** Where what you bring lies. */
  table(home) {
    return this.#place(home, TABLE);
  }
  /** And where somebody stands to eat it. */
  seat({ home, who, beast }) {
    return this.#place(home, [SEAT[0] * (0.5 + beast.size * 0.75), SEAT[1]], who.kind);
  }
  /** You brought something: somebody comes for it, and who is in the way goes back to their own spot. */
  async come(one) {
    const { home, beast } = one, { size } = beast, seat = this.seat(one), table = this.table(home);
    await Promise.all(this.of(home).map(({ walks }) => walks));
    for (const other of this.of(home)) {
      if (other !== one && Math.hypot(other.beast.x - seat.x, other.beast.along - seat.along) < GAP * Math.max(1, size)) this.#hop(other, this.#place(home, other.spot, other.who.kind));
    }
    await this.#hop(one, seat);
    await beast.face(Math.atan2(table.x - beast.x, beast.along - table.along), 0.16);
  }
  /** A few hops, and they are there. */
  async #hop(one, to) {
    const { beast } = one, from = { x: beast.x, along: beast.along, h: beast.h }, far = Math.hypot(to.x - from.x, to.along - from.along), n = Math.ceil(far / 1.3);
    if (far < 0.1) return;
    one.busy = true;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      await beast.jump({ x: from.x + (to.x - from.x) * t, along: from.along + (to.along - from.along) * t, h: from.h + (to.h - from.h) * t }, { seconds: 0.2, high: 0.4, turn: Math.atan2(to.x - from.x, from.along - to.along) });
    }
    one.busy = false;
  }

  /** Somebody goes for a little walk, to where nobody is. */
  async #stroll(one) {
    const { home, who, beast } = one, others = this.of(home).filter((other) => other !== one);
    for (let tries = 0; tries < 8; tries++) {
      const [near, far] = ROOM.front, spot = [(Math.random() * 2 - 1) * ROOM.aside, near + Math.random() * (far - near)];
      const to = this.#place(home, spot, who.kind), way = Math.hypot(to.x - beast.x, to.along - beast.along);
      if (way < 0.7 || way > 3.2 || others.some(({ beast: b }) => Math.hypot(b.x - to.x, b.along - to.along) < GAP * Math.max(1, b.size))) continue;
      one.busy = true;
      one.walks = beast.walk(to, { speed: who.young ? 2.1 : 1.35, turn: YARDS[home].turn + (Math.random() - 0.5) * 2 });
      await one.walks;
      one.busy = false;
      return;
    }
  }

  /** @param {number} night 0 to 1 @param {number} yaw which way the camera looks from */
  update(dt, night, yaw) {
    this.time += dt;
    this.all.forEach((one, i) => {
      const { beast, who, home } = one, here = home === this.home;
      beast.sleeps = night > 0.75 && !here && hash(who.n, 8) < 0.7;
      // Now and then they look at you.
      const looks = here && !one.busy && !beast.eats && (one === this.still || Math.sin(this.time * 0.6 + i * 1.9) > 0.1);
      beast.looks = looks ? clamp(euclideanModulo(yaw - beast.turn + Math.PI, Math.PI * 2) - Math.PI, -0.95, 0.95) : undefined;
      if (!here || one.busy || one === this.still || (one.rest -= dt) > 0) return;
      one.rest = 4 + Math.random() * 7;
      this.#stroll(one);
    });
  }
}
