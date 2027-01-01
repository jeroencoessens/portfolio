/** What everybody who shows something needs: the rules, the world, the screen, and small things they all do. */
import { HINTS } from '../config/words.js';
import { friend } from '../sim/game.js';
import { pick } from '../sim/random.js';
import { forget, save, saveSettings } from '../sim/save.js';
import { alongOf, lane } from '../view/route.js';
import { TOP } from '../view/tiles.js';

const IRIS = 0.5; // seconds, as in css/base.css
const FRIENDS = 12;

export class Stage {
  /** @param {{game, world, hud, sheets, inside, sound, settings:object, root:HTMLElement}} parts */
  constructor(parts) {
    Object.assign(this, parts);
    this.picture = parts.world.renderer.domElement;
    this.taught = null; // the hint you see now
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

  /** @returns {boolean} whether it is there now */
  teach(id, target = null) {
    if (this.settings.seen[id] || this.taught) return false;
    this.point(id, target);
    return true;
  }
  /** Also when you have seen it before. */
  point(id, target) {
    this.taught = id;
    this.hud.hint(HINTS[id], target);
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
    return all.filter(([p, n]) => runner?.[0] !== p || runner[1] !== n).map((who) => friend(...who));
  }
  along(times = this.game.times) {
    return this.company.slice(0, times - 1);
  }
  /** Everybody where they belong, at once. */
  gather() {
    const { game, world } = this, { planet, home, runner, at } = game.state;
    const there = home.filter((n) => runner?.[0] !== planet || runner[1] !== n).map((n) => friend(planet, n));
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

  /** Who can be in the sheds here. @returns {{kind:string, young:boolean}[]} */
  get kinds() {
    return Array.from({ length: FRIENDS }, (_, n) => friend(this.game.state.planet, n));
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
