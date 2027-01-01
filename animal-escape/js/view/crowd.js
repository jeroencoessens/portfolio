/** You, the friends that run along, and everybody who lives here already. */
import * as THREE from 'three';
import { hash } from '../sim/random.js';
import { LENGTH } from './bend.js';
import { alongOf, heading, lane } from './route.js';
import { PLACE_SITES } from './sites.js';
import { TOP } from './tiles.js';

const { euclideanModulo: mod } = THREE.MathUtils;
const between = (a, b) => mod(b - a + LENGTH / 2, LENGTH) - LENGTH / 2;
/** How many of those that run along you see. In a parade it is everybody. */
const MOST = 5;
/** Where they run, close behind you: [tiles back, to the side]. */
const BEHIND = [
  [0.74, -0.82], [0.78, 0.82], [1.25, -0.78], [1.21, 0.8], [1.8, 0],
  [2.05, -0.9], [2.1, 0.9], [2.5, -0.8], [2.55, 0.85], [3, 0], [3.3, -0.85], [3.35, 0.85],
];
/** Who waits for a parade stands beside the tile, left and right in turn. */
const BESIDE = 2.15;
/** Where friends live: [place, to the side, in front of it], by family and then by number. */
const SPOTS = [
  [0, 1.7, 3.5], [0, -0.9, 3.9], [0, 3.5, 2.6], [0, -2.3, 4.4],
  [1, -1.5, 3.4], [1, 0.9, 3.5], [2, 2.6, 3.9], [2, -3.4, 3.3],
  [3, 1.6, 3.6], [3, -2.5, 3.2], [4, -1.6, 3.7], [4, 1.9, 3.5],
].map(([i, dx, dz]) => {
  const { x, along, turn } = PLACE_SITES[i], c = Math.cos(turn), s = Math.sin(turn);
  return { x: x + dx * c + dz * s, along: along + dx * s - dz * c, turn };
});
/** An animal looks along +z, so going ahead is half a turn. */
export const facing = (along) => Math.PI - heading(along);

export class Crowd {
  /** @param {import('./herd.js').Herd} herd @param {import('./ground.js').Ground} ground */
  constructor(herd) {
    this.herd = herd;
    this.home = new Map(); // number of the friend -> who stands there
    this.along = [];
    this.tile = 0;
  }

  /**
   * Everybody stands where they belong.
   * @param {{runner:object, tile:number, along:object[], home:object[]}} o friends as the rules describe them
   */
  set({ runner, tile, along, home }, ground) {
    this.herd.clear();
    this.home.clear();
    this.ground = ground;
    this.tile = tile;
    this.me = this.herd.add(runner).put(this.#on(tile));
    this.me.mood = 1.2;
    this.along = [];
    this.follow(along, true);
    for (const one of home) this.settle(one, true);
  }

  /** Nobody is there. */
  leave() {
    this.herd.clear();
    this.home.clear();
    this.along = [];
    this.me = null;
  }

  #on(tile, aside = 0) {
    const along = mod(alongOf(tile), LENGTH);
    return { x: lane(along) + aside, along, h: TOP, turn: facing(along) };
  }

  /** Who runs along. @param {object[]} friends */
  follow(friends, now = false) {
    const wanted = friends.slice(0, MOST), key = (one) => `${one.planet} ${one.n}`;
    this.along = this.along.filter((one) => {
      if (wanted.some((other) => key(other) === key(one.who))) return true;
      if (now) this.herd.remove(one.beast);
      else one.beast.vanish();
      return false;
    });
    for (const who of wanted) {
      if (this.along.some((one) => key(one.who) === key(who))) continue;
      const beast = this.herd.add(who);
      this.along.push({ who, beast, fresh: true });
      if (!now) beast.pop();
    }
    this.along.forEach((one, i) => {
      const [back, aside] = BEHIND[i];
      if (one.fresh) one.beast.put(this.#on(this.tile - back, aside));
      one.fresh = false;
    });
    // Those who run along are not at home.
    for (const [n, { beast, who }] of this.home) beast.shown = this.along.some((one) => key(one.who) === key(who)) ? 0 : 1;
  }

  /** A friend moves in. */
  settle(who, now = false) {
    if (this.home.has(who.n)) return;
    const spot = SPOTS[who.n], beast = this.herd.add(who);
    beast.put({ x: spot.x, along: spot.along, h: this.ground.height(spot.x, spot.along) - 0.02, turn: spot.turn + (hash(who.n, 3) - 0.5) * 1.2 });
    beast.grazes = hash(who.n, 4) < 0.55;
    this.home.set(who.n, { beast, who, near: false });
    if (!now) beast.pop();
  }

  /** Everybody at home goes to stand along the route, for a parade. @param {Map<number, number>} waiting tile -> number of the friend */
  line(waiting) {
    let i = 0;
    for (const [tile, n] of waiting) {
      const { beast } = this.home.get(n), side = tile % 2 ? -1 : 1, { x, along, h } = this.#on(tile);
      beast.put({ x: x + side * BESIDE, along, h: h - 0.25, turn: -side * Math.PI / 2 - heading(along), shown: 0 });
      beast.grazes = false;
      this.herd.motions.wait(0.05 * i++).then(() => beast.pop());
    }
  }
  /** Somebody who waited jumps to the end of the line. */
  async join(n) {
    const one = this.home.get(n), { beast, who } = one, [back, aside] = BEHIND[this.along.length], to = this.#on(this.tile - back, aside);
    this.home.delete(n);
    this.along.push({ who, beast });
    await beast.jump(to, { seconds: 0.5, high: 2, turn: to.turn });
  }

  /**
   * Hop to the next tile, with everybody behind.
   * @param {number} tile @param {{seconds?:number, high?:number, land?:() => void}} [o]
   */
  async hop(tile, { seconds = 0.26, high = 0.95, land } = {}) {
    this.tile = tile;
    const goes = this.along.map(async ({ beast }, i) => {
      const [back, aside] = BEHIND[i];
      await this.herd.motions.wait(0.035 + i * 0.022);
      const to = this.#on(tile - back, aside);
      await beast.jump(to, { seconds: seconds * 0.96, high: high * (0.72 + hash(i, 2) * 0.3), turn: to.turn });
    });
    const to = this.#on(tile);
    await this.me.jump(to, { seconds, high, turn: to.turn, land });
    this.rest = goes;
  }
  /** They all stand still. */
  async still() {
    await Promise.all(this.rest ?? []);
  }

  async cheer() {
    await Promise.all([this.me, ...this.along.map(({ beast }) => beast)].map(async (beast, i) => {
      await this.herd.motions.wait(i * 0.06);
      await beast.cheer(2);
    }));
  }

  /** @param {number} night 0 to 1 @param {(beast:object) => void} greet somebody is glad to see you */
  update(night, greet) {
    const { me } = this;
    if (!me) return;
    for (const one of this.home.values()) {
      const { beast, who } = one, far = between(me.along, beast.along), close = Math.abs(far) < 7.5;
      beast.sleeps = night > 0.75 && !close && hash(who.n, 8) < 0.75;
      // They look at you when you come by.
      if (close) {
        const way = Math.atan2(me.x - beast.x, far * 1);
        const aside = mod(Math.PI - way - beast.turn + Math.PI, Math.PI * 2) - Math.PI;
        beast.looks = Math.max(-0.95, Math.min(0.95, aside));
      } else beast.looks = undefined;
      if (close && !one.near && beast.shown > 0.9) greet(beast);
      one.near = close;
    }
  }
}
