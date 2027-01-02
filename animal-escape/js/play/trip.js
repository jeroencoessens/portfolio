/**
 * Away from the route: up to where you see all planets, to the sanctuary, and back to planets that are free. Every place
 * says where you go next, until that is the route again.
 */
import { look } from '../config/planets.js';
import { CARDS, HINTS, PLANETS } from '../config/words.js';
import { HOMES, PLANETS as KNOWN } from '../sim/game.js';
import { Space } from '../ui/space.js';
import { Yard } from '../ui/yard.js';
import { SPACING } from '../view/bend.js';
import { EASE } from '../view/motions.js';
import { alongOf } from '../view/route.js';
import { YARDS } from '../view/sites.js';
import { feed, lookAtHome, lookAtSomebody } from './feed.js';
import { land, settle } from './planet.js';
import { Visit } from './visit.js';

const FAR = 9; // so far away you hardly see that it is another planet
const TOP = 11; // the tile on top, when you see the day side of a whole planet
const FACES = 4.8; // and so many tiles before that one you see it best
const TOUCH = 40; // pixels around a home, from space
const SPACE = 'space', HOME = 'sanctuary', ROUTE = 'route';

export class Trip {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.place = null; // in the picture: HOME, or the number of a planet
    this.away = false;
    this.hurries = false; // you want to see the rest of a meal faster
    this.space = new Space(stage.root);
    this.visit = new Visit(stage);
  }

  /** Everything you can choose from space. */
  get #planets() {
    const { game } = this.stage, { planet } = game.state, { have, all } = game.meadow;
    const sanctuary = { id: HOME, name: PLANETS.sanctuary, state: 'home', have, all, calls: game.calls };
    const planets = Array.from({ length: Math.max(KNOWN, planet + 1) }, (_, id) => ({
      id, name: look(id).name, look: look(id), state: id < planet ? 'free' : id === planet ? 'now' : 'later',
      stars: game.stars(id), best: game.best(id), part: id === planet ? game.progress : 1,
    }));
    return game.sanctuary ? [sanctuary, ...planets] : planets;
  }

  /**
   * Away, until you are back on the route.
   * @param {{to:string, home?:number, planet?:number, back?:string}} next
   */
  async go(next) {
    const { stage } = this, { hud } = stage;
    this.place ??= stage.game.state.planet;
    this.away = true;
    hud.show(false);
    for (let to = next; to.to !== ROUTE;) {
      stage.touched = stage.swiped = null;
      to = to.to === SPACE ? await this.#inSpace(to) : to.to === HOME ? await this.#atHome(to) : await this.#onPlanet(to);
    }
    stage.touched = stage.swiped = null;
    await this.change(stage.game.state.planet);
    await land(stage);
    this.away = false;
    hud.show(true);
  }

  // ── Flying ────────────────────────────────────────────────────────────

  /** Another planet is in the picture. Only when nobody sees it. */
  #put(place) {
    const { stage } = this, { game, world } = stage, { view } = world;
    this.place = place;
    view.spin = 0;
    if (place === HOME) this.#gather();
    else if (place === game.state.planet) settle(stage);
    else this.visit.settle(place);
  }
  /** Up until it is a dot, and from there it is another planet. @param {HOME | number} place @param {number} [seconds] to go up */
  async change(place, seconds = 1.1) {
    if (place === this.place) return;
    const { stage } = this, { view } = stage.world;
    stage.sound.fly();
    view.to({ kind: 'ball', near: FAR }, seconds);
    await stage.wait(seconds);
    this.#put(place);
    view.to({ kind: 'ball', near: FAR }, 0);
    await stage.wait(0.05);
  }
  /** The next planet comes in from the side. @param {number} way 1 = from the right */
  async #slide(place, way) {
    const { stage } = this, { view } = stage.world, aside = view.beyond * way;
    stage.sound.pass();
    view.to({ kind: 'ball', aside: -aside }, 0.34, EASE.in);
    await stage.wait(0.34);
    this.#put(place);
    this.face();
    view.to({ kind: 'ball', aside }, 0);
    await stage.wait(0.03);
    view.to({ kind: 'ball' }, 0.55, EASE.out);
    await stage.wait(0.55);
  }
  /** You see the whole planet: this tile is on top. */
  #turn(tile) {
    const { view } = this.stage.world;
    view.spin = alongOf(tile) - view.along;
  }
  /** The side you like to see: in the sanctuary where most of them live. */
  get #side() {
    if (this.place !== HOME) return TOP;
    const { planet } = this.stage.game.state, parts = Math.min(planet, KNOWN), { along } = YARDS[Math.floor((HOMES * parts) / KNOWN / 2)];
    return Math.min(TOP + 3, along / SPACING + FACES);
  }
  /** The day side of the planet you see. */
  face() {
    this.#turn(this.#side);
  }

  // ── All planets ───────────────────────────────────────────────────────

  /** The first picture of the game. @returns {Promise<object>} where you go */
  async title() {
    this.place = this.stage.game.state.planet;
    this.away = true;
    const where = await this.#inSpace({ title: true });
    this.away = where.to !== ROUTE;
    return where;
  }
  async #inSpace({ title = false }) {
    const { stage, space } = this, { game, world, sound } = stage, { view } = world, planets = this.#planets;
    let chosen = planets.findIndex(({ id }) => id === this.place), wish = chosen, slides = false;
    if (!title) {
      sound.fly();
      if (!view.far) {
        this.face();
        view.to({ kind: 'ball' }, 1.5);
      }
      await stage.wait(0.5);
    }
    /** Planets come by one after another, until it is the one you want. */
    const choose = async (i) => {
      if (!planets[i] || planets[i].state === 'later') return;
      wish = i;
      if (slides || wish === chosen) return;
      slides = true;
      while (wish !== chosen) {
        const way = Math.sign(wish - chosen);
        chosen = wish;
        space.choose(chosen);
        await this.#slide(planets[chosen].id, way);
      }
      slides = false;
      arrived?.();
    };
    let arrived = null;
    stage.swiped = (way) => choose(wish + way);
    return new Promise((done) => {
      const leave = (where) => {
        if (!space.there) return;
        stage.swiped = stage.touched = null;
        sound.tap();
        space.hide();
        const go = () => {
          const { id } = planets[chosen];
          done(where ?? (id === game.state.planet ? { to: ROUTE } : id === HOME ? { to: HOME, back: SPACE } : { to: 'planet', planet: id }));
        };
        if (slides) arrived = go;
        else go();
      };
      // In the sanctuary every home is a place to go to.
      stage.touched = (x, y) => {
        if (planets[chosen].id !== HOME || slides) return false;
        const home = stage.nearest(YARDS.map(({ x: at, along }) => ({ x: at, h: 0.5, along })), x, y, TOUCH);
        if (home === null || !game.family(home)) return false;
        leave({ to: HOME, home, back: SPACE });
        return true;
      };
      space.show(planets, chosen, { title, on: { choose: (i) => { sound.tap(); choose(i); }, go: () => leave(), help: () => stage.guide() } });
    });
  }

  // ── The sanctuary ─────────────────────────────────────────────────────

  /** Who lives in a home now. The next family only moves in when you come back there. */
  #family(home) {
    return this.stage.game.families(home).find(({ planet }) => planet === this.living[home]) ?? null;
  }
  #families() {
    return Array.from({ length: HOMES }, (_, home) => this.#family(home));
  }
  #friends(family) {
    return family && family.members.map((n) => this.stage.game.friend(family.planet, n));
  }
  /** Everybody who lives there already. Who is new comes when you look. */
  #gather() {
    const { world, game } = this.stage, { settled } = game.state;
    this.living = Array.from({ length: HOMES }, (_, home) => game.family(home)?.planet ?? null).map((planet) => (planet !== null && planet < settled ? planet : null));
    const families = this.#families();
    world.enter(families, families.map((family) => this.#friends(family)));
    world.visit(null);
  }
  /** Somebody new in a home, when the family before has all it wants. */
  #moveUp(home) {
    const { game, world } = this.stage, family = game.family(home);
    if (!family || family.planet === this.living[home]) return false;
    this.living[home] = family.planet;
    world.sanctuary.set(this.#families());
    world.sanctuary.residents.settle(home, this.#friends(family));
    return true;
  }

  async #atHome({ home = null, back = ROUTE }) {
    const { stage } = this, { game, hud, settings, world } = stage;
    await this.change(HOME);
    if (game.state.settled < game.state.planet) await this.#arrive();
    else await stage.lesson(HOME);
    let at = home ?? game.hungry[0]?.home ?? 0;
    const { residents } = world.sanctuary;
    this.#moveUp(at);
    hud.sync(game);
    hud.quiet(true);
    stage.learned('sanctuary');
    lookAtHome(stage, at, 1.7);
    await stage.wait(1.1);
    hud.show(true);
    const yard = new Yard(stage.sheets, game, {
      home: at,
      family: (one) => this.#family(one),
      look: (who) => lookAtSomebody(stage, who),
      feed: async (who) => {
        await feed(stage, { home: at, who, family: () => this.#family(at), families: () => this.#families() });
        this.hurries = false;
      },
      hurry: () => (this.hurries = true),
      explain: () => stage.guide({ at: HOME }),
      go: async (to) => {
        at = to;
        stage.sound.pass();
        lookAtHome(stage, at, 1.1);
        await stage.wait(0.35);
        if (this.#moveUp(at)) stage.sound.friend();
      },
      hint: () => (game.meal && !settings.seen.feed ? HINTS.feed : null),
    });
    stage.touched = (x, y) => {
      const one = stage.touching(residents.of(at), x, y);
      if (!one) return false;
      stage.pet(one);
      yard.pick(one.who);
      return true;
    };
    await yard.open();
    hud.show(false);
    hud.quiet(false);
    world.visit(null);
    return { to: back };
  }

  /**
   * Friends of a planet that is free come to live here: the clouds go, and everything gets its colour.
   * @returns {Promise<number | undefined>} the first home with somebody new
   */
  async #arrive() {
    const { stage } = this, { game, world, sound } = stage, { view, particles, sanctuary } = world, { from, treats } = game.arrive();
    stage.save();
    const before = this.living;
    this.living = before.map((planet, home) => game.family(home)?.planet ?? planet);
    const fresh = this.#families().map((family, home) => ({ family, home })).filter(({ family, home }) => family && family.planet !== before[home]);
    const { home: seen = 0 } = fresh[Math.floor(fresh.length / 2)] ?? {};
    this.#turn(YARDS[seen].along / SPACING + FACES);
    view.to({ kind: 'ball' }, 1.5);
    const leave = stage.banner(CARDS.moved.title, from ? CARDS.moved.text : CARDS.moved.first);
    await stage.wait(1.3);
    sanctuary.set(this.#families());
    sound.together();
    for (const { family, home } of fresh) {
      sanctuary.residents.settle(home, this.#friends(family));
      sound.free(home % 5);
      particles.stars({ ...YARDS[home], h: 2 }, 14);
      await stage.wait(Math.max(0.12, 0.9 / fresh.length));
    }
    await stage.wait(1.5);
    leave();
    if (treats) sound.gift();
    await stage.lesson(HOME, { gains: { treats } });
    return fresh[0]?.home;
  }

  /** A planet is free, and everybody goes to live in the sanctuary. You come along. */
  async moveIn() {
    const { stage } = this, { game, sheets } = stage, isFirst = !game.state.settled;
    this.away = true;
    await this.change(HOME, 1.3);
    const home = await this.#arrive();
    if (isFirst || await sheets.moved()) await this.#atHome({ home });
    this.away = false;
  }

  // ── A planet that is free ─────────────────────────────────────────────

  async #onPlanet({ planet }) {
    await this.change(planet);
    await land(this.stage, 2.2);
    await this.visit.stay(planet);
    return { to: SPACE };
  }

  /** Something went wrong: everything is put away, and you are on the route. */
  reset() {
    this.space.hide();
    this.visit.reset();
    this.away = this.hurries = false;
    Object.assign(this.stage, { touched: null, swiped: null });
    const { world, hud } = this.stage;
    hud.quiet(false);
    world.sanctuary?.food.clear();
    this.place = null;
  }
  update() {
    this.visit.update();
  }
}
