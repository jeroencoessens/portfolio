/** What everybody who shows something needs: the rules, the world, the screen, and small things they all do. */
import { BOARD, FRIENDS } from '../config/economy.js';
import { HINTS } from '../config/words.js';
import { pick } from '../sim/random.js';
import { forget, save, saveSettings } from '../sim/save.js';
import { el } from '../ui/dom.js';
import { guidePage } from '../ui/guide.js';
import { LENGTH } from '../view/bend.js';
import { alongOf, lane } from '../view/route.js';
import { TOP } from '../view/tiles.js';

const IRIS = 0.5; // seconds, as in css/base.css
const TOUCH = { beast: 52, place: 60 }; // pixels around an animal, and around a place
const TOLD = 3; // after so many turns with the same hint you know it
const READS = 4.5; // seconds, for a short answer
const COMPANY = 8; // friends: more never come to the route at once

export class Stage {
  /** @param {{game, world, hud, sheets, inside, sound, settings:object, root:HTMLElement}} parts */
  constructor(parts) {
    Object.assign(this, parts);
    this.picture = parts.world.renderer.domElement;
    this.taught = null; // the hint you see now
    this.answer = null; // or what you read because you touched something
    this.told = {}; // after which turns you saw a hint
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
  /** @param {{x:number, h:number, along:number} | null} place @param {object} [o] as in Hud.float, and `up`: how far above that place */
  say(text, place, { up = 2, ...o } = {}) {
    this.hud.float(text, place ? this.pixels(place, up) : this.middle, o);
  }
  buzz(pattern) {
    if (this.settings.buzz && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern);
  }
  shake(much) {
    if (!this.calm) this.world.view.shake = much;
  }
  /** Large words over the world. @param {string} title @param {string} [text] @returns {() => void} takes them away again */
  banner(title, text = null) {
    const node = el(`div.name${text ? '.tells' : ''}`, {}, el('h1', {}, title), text && el('p', {}, text));
    this.root.append(node);
    return () => {
      node.classList.add('leaves');
      setTimeout(() => node.remove(), 600);
    };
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

  /**
   * @param {HTMLElement} [target] what it is about @param {boolean} [points] or else it only is above it
   * @returns {boolean} whether it is there now
   */
  teach(id, target = null, points = true) {
    if (this.settings.seen[id] || this.taught) return false;
    this.told[id] = (this.told[id] ?? new Set()).add(this.game.state.rolls);
    if (this.told[id].size > TOLD) {
      this.learned(id);
      return false;
    }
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
    this.taught = this.answer = null;
    this.hud.hint(null);
  }
  /**
   * What something is, because you touched it. It goes by itself. @param {HTMLElement | {x:number, y:number}} target
   * @returns {Promise<boolean>} whether nothing else came in between
   */
  async tell(text, target) {
    this.hush();
    const own = (this.answer = {});
    this.hud.hint(text, target);
    await this.wait(READS);
    if (this.answer !== own) return false;
    this.hush();
    return true;
  }
  /**
   * A card with all about something new, the first time. @param {string} id of LESSONS @param {object} [o] as in Sheets.lesson
   * @returns {Promise<boolean>} whether it was there
   */
  async lesson(id, o) {
    const known = `lesson ${id}`; // a hint can have the same name
    if (this.settings.seen[known]) return false;
    await this.sheets.lesson(id, o);
    this.learned(known);
    return true;
  }
  /** "How to play", at the page you need. @param {{at?:string, planet?:number}} [o] */
  guide(o) {
    this.sound.tap();
    return guidePage(this.sheets, this.game, o);
  }

  // ── Who is there ──────────────────────────────────────────────────────

  /** Everybody who can run along, the newest first. */
  get company() {
    const { planet, home, runner } = this.game.state, all = home.map((n) => [planet, n]).reverse();
    for (let p = planet - 1; p >= 0 && all.length < COMPANY; p--) for (let n = FRIENDS.planet - 1; n >= 0; n--) all.push([p, n]);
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
    this.hud.setTruck(truck ? BOARD.length - truck.at : null);
  }

  /**
   * Who you touch. @param {{beast:object, who:object}[]} all @param {number} x @param {number} y in pixels
   * @returns {{beast:object, who:object} | null}
   */
  touching(all, x, y) {
    let best = null, near = TOUCH.beast;
    for (const one of all) {
      if (one.beast.shown < 0.9) continue;
      const { x: bx, h, along, size } = one.beast, p = this.world.view.onScreen(bx, h, along, 0.7 * size);
      if (p.z > 1) continue;
      const far = Math.hypot(((p.x + 1) / 2) * window.innerWidth - x, ((1 - p.y) / 2) * window.innerHeight - y);
      if (far < near) [near, best] = [far, one];
    }
    return best;
  }
  /** Which place you touch. @param {{x:number, h:number, along:number}[]} places @param {number} [most] pixels @returns {number | null} */
  nearest(places, x, y, most = TOUCH.place) {
    const { view } = this.world, { innerWidth: wide, innerHeight: high } = window;
    let best = null, near = most;
    places.forEach((place, i) => {
      const p = view.onScreen(place.x, place.h, place.along);
      // On a whole planet half of them are behind it.
      if (p.z > 1 || (view.far && this.#hidden(place.along))) return;
      const far = Math.hypot(((p.x + 1) / 2) * wide - x, ((1 - p.y) / 2) * high - y);
      if (far < near) [near, best] = [far, i];
    });
    return best;
  }
  #hidden(along) {
    const { focus } = this.world.view.now, d = (((along - focus + LENGTH / 2) % LENGTH) + LENGTH) % LENGTH - LENGTH / 2;
    return Math.abs(d) > LENGTH * 0.2;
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
    return Array.from({ length: FRIENDS.planet }, (_, n) => this.game.friend(this.game.state.planet, n));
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
