/** What everybody who shows something needs: the rules, the world, the screen, and small things they all do. */
import { HINTS } from '../config/words.js';
import { pick } from '../sim/random.js';
import { forget, save, saveSettings } from '../sim/save.js';
import { alongOf, lane } from '../view/route.js';
import { TOP } from '../view/tiles.js';

const IRIS = 0.5; // seconds, as in css/base.css
const TOUCH = 52; // pixels around an animal
const FRIENDS = 12;

export class Stage {
  /** @param {{game, world, hud, sheets, inside, sound, settings:object, root:HTMLElement}} parts */
  constructor(parts) {
    Object.assign(this, parts);
    this.picture = parts.world.renderer.domElement;
    this.taught = null; // the hint you see now
    this.touched = this.swiped = null; // what a touch or a swipe does, when you are not on the route
  }

  // ── Where things are ──────────────────────────────────────────────────

  at(tile, h = TOP) {
    const along = alongOf(tile);
    return { x: lane(along), h, along };
  }
  get me() {
    const { x, h, along } = this.world.crowd.me;
    return { x, h, along };
  }
  /** On the screen, in pixels. What is behind you or beside it ends up at the edge. */
  pixels({ x, h, along }, up = 0) {
    const { innerWidth: wide, innerHeight: high } = window, p = this.world.view.onScreen(x, h, along, up);
    if (p.z > 1) return { x: wide / 2, y: high * 0.8 };
    const inside = (v, most) => Math.max(24, Math.min(most - 24, v));
    return { x: inside(((p.x + 1) / 2) * wide, wide), y: inside(((1 - p.y) / 2) * high, high) };
  }
  get middle() {
    return { x: window.innerWidth / 2, y: window.innerHeight * 0.42 };
  }

  // ── Small things ──────────────────────────────────────────────────────

  wait(seconds) {
    return this.world.motions.wait(seconds);
  }
  /** Hearts or dice, from a place in the world to where they are counted. */
  gain(name, amount, place = null) {
    this.hud.gain(name, amount, place ? this.pixels(place, 1.3) : this.middle);
  }
  /** @param {{sign?:string | number, large?:boolean, up?:number}} [o] */
  say(text, place, { up = 2, ...o } = {}) {
    this.hud.float(text, place ? this.pixels(place, up) : this.middle, o);
  }
  buzz(pattern) {
    if (this.settings.buzz && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
  }
  shake(much) {
    if (!this.calm) this.world.view.shake = much;
  }
  save() {
    if (this.over) return;
    this.game.state.away = this.game.now();
    save(this.game.state);
  }
  /** A new game, with all the hints. The page saves once more when it closes, and then it must not keep the old one. */
  startOver() {
    this.over = true;
    this.settings.seen = {};
    saveSettings(this.settings);
    forget();
    location.reload();
    return new Promise(() => {}); // nothing comes after this
  }

  // ── Hints, each until you did it once ─────────────────────────────────

  /** @param {HTMLElement} [target] what it is about @param {boolean} [points] or else it only is above it @returns {boolean} whether it is there now */
  teach(id, target = null, points = true) {
    if (this.settings.seen[id] || this.taught) return false;
    this.point(id, target, points);
    return true;
  }
  /** Also when you have seen it before. */
  point(id, target, points = true) {
    this.taught = id;
    this.hud.hint(HINTS[id], target, points);
  }
  /** You know it now. */
  learned(id) {
    if (this.taught === id) {
      this.taught = null;
      this.hud.hint(null);
    }
    if (this.settings.seen[id]) return;
    this.settings.seen[id] = true;
    saveSettings(this.settings);
  }
  /** It comes back later. */
  hush() {
    this.taught = null;
    this.hud.hint(null);
  }

  // ── Who is there ──────────────────────────────────────────────────────

  /** Everybody who can run along, the newest first. */
  get company() {
    const { planet, home, runner } = this.game.state, all = home.map((n) => [planet, n]).reverse();
    for (let p = planet - 1; p >= 0 && all.length < 7; p--) for (let n = FRIENDS - 1; n >= 0; n--) all.push([p, n]);
    return all.filter(([p, n]) => runner?.[0] !== p || runner[1] !== n).map((who) => this.game.friend(...who));
  }
  along(times = this.game.times) {
    return this.company.slice(0, times - 1);
  }
  /** Everybody where they belong, at once. */
  gather() {
    const { game, world } = this, { planet, home, runner, at } = game.state;
    const there = home.filter((n) => runner?.[0] !== planet || runner[1] !== n).map((n) => game.friend(planet, n));
    world.crowd.set({ runner: game.runner, tile: at, along: this.along(), home: there }, world.ground);
  }
  /** The world as it is in the game. */
  sync(now = false) {
    const { game, world } = this;
    world.set(game.state, game.progress, now);
    world.rainbow = Number(game.state.rainbow);
    const { truck } = game.state;
    if (now) world.props.driveTo(truck ? alongOf(truck.at) : null);
    this.hud.setTruck(truck ? 40 - truck.at : null);
  }

  /**
   * Who you touch. @param {{beast:object, who:object}[]} all @param {number} x @param {number} y in pixels
   * @returns {{beast:object, who:object} | null}
   */
  touching(all, x, y) {
    let best = null, near = TOUCH;
    for (const one of all) {
      if (one.beast.shown < 0.9) continue;
      const { x: bx, h, along, size } = one.beast, p = this.world.view.onScreen(bx, h, along, 0.7 * size);
      if (p.z > 1) continue;
      const far = Math.hypot(((p.x + 1) / 2) * window.innerWidth - x, ((1 - p.y) / 2) * window.innerHeight - y);
      if (far < near) [near, best] = [far, one];
    }
    return best;
  }
  /** Somebody likes that, and you read who it is. */
  pet({ beast, who }) {
    const at = { x: beast.x, h: beast.h, along: beast.along };
    beast.cheer(2, 0.4);
    this.world.particles.hearts({ ...at, h: at.h + 1.2 }, 4);
    this.sound.heart(Math.floor(Math.random() * 5));
    this.say(who.name, at, { up: 1.9 });
  }
  /** You touch the world: an animal nearby likes that. @returns {boolean} whether there was one */
  greet(x, y) {
    const { crowd } = this.world, one = this.touching([{ beast: crowd.me, who: this.game.runner }, ...crowd.along, ...crowd.home.values()], x, y);
    if (one) this.pet(one);
    return Boolean(one);
  }

  /** Who can be in the sheds here. @returns {{kind:string, young:boolean}[]} */
  get kinds() {
    return Array.from({ length: FRIENDS }, (_, n) => this.game.friend(this.game.state.planet, n));
  }

  /**
   * Animals jump out, and away over the land.
   * @param {{x:number, h?:number, along:number, turn:number}} from `turn`: which way is out
   */
  async burst({ x, h = 0.1, along, turn }, count, { gap = 0.12, kinds = this.kinds } = {}) {
    const { herd, particles, ground } = this.world;
    await Promise.all(Array.from({ length: count }, async (_, i) => {
      await this.wait(i * gap);
      const one = herd.add(pick(kinds, Math.random)).put({ x, h, along, turn });
      one.mood = 1.8;
      let way = turn + (((i * 0.618) % 1) - 0.5) * 2.1;
      if (i % 2 === 0) particles.hearts({ x, h: h + 1, along }, 2);
      for (let k = 0; k < 6; k++) {
        const far = k ? 2.1 : 2.8, to = { x: one.x + Math.sin(way) * far, along: one.along - Math.cos(way) * far };
        to.h = Math.max(0, ground.height(to.x, to.along));
        await one.jump(to, { seconds: 0.25, high: k ? 0.75 : 1.2, turn: way });
        way += (Math.random() - 0.5) * 0.6;
      }
      await one.vanish(0.35);
    }));
  }

  /** The picture closes to a dot, or opens again. */
  async close() {
    const { classList } = this.picture;
    classList.add('moves');
    void this.picture.offsetWidth;
    classList.add('shut');
    await this.wait(IRIS);
  }
  async open() {
    const { classList } = this.picture;
    classList.remove('shut');
    await this.wait(IRIS);
    classList.remove('moves');
  }

  /** The camera looks at something there. @param {{x:number, along:number, turn?:number, high?:number}} site */
  lookAt(site, seconds = 1, { near = 1, turn = 0 } = {}) {
    this.world.view.to({ kind: 'site', site: { turn: 0, high: 1.5, ...site }, near, turn }, seconds);
  }
  follow(seconds = 0.9) {
    this.world.view.to({ kind: 'follow' }, seconds);
  }
}
