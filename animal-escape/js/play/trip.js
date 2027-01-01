/**
 * Away from the route: up to where you see all planets, to the sanctuary, and back to planets that are free. Every place
 * says where you go next, until that is the route again.
 */
import { BOARD, FRIENDS, PLACES, PLANT, STEPS } from '../config/economy.js';
import { HERO } from '../config/friends.js';
import { look } from '../config/planets.js';
import { CARDS, HINTS, NOTES, PARADE, PLANETS } from '../config/words.js';
import { HOMES, PLANETS as KNOWN } from '../sim/game.js';
import { Parade } from '../sim/parade.js';
import { Space } from '../ui/space.js';
import { starsOf } from '../ui/stars.js';
import { Walk } from '../ui/walk.js';
import { el } from '../ui/dom.js';
import { LENGTH, SPACING } from '../view/bend.js';
import { EASE } from '../view/motions.js';
import { alongOf } from '../view/route.js';
import { SHED_SITES, YARDS } from '../view/sites.js';
import { feed, lookAtHome, lookAtSomebody } from './feed.js';
import { land, settle } from './planet.js';

const FAR = 9; // so far away you hardly see that it is another planet
const SUNNY = 11; // the tile on top, when you see the day side of a whole planet
const FACES = 4.8; // and so many tiles before that one you see it best
const TOUCH = 60; // pixels
const LAP = BOARD.length, AHEAD = 11; // tiles
const SPACE = 'space', HOME = 'sanctuary', ROUTE = 'route';
/** In a parade you see a bit more: how far the camera goes back. */
const BACK = -0.34;

export class Trip {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.place = null; // in the picture: HOME, or the number of a planet
    this.away = false;
    this.space = new Space(stage.root);
    this.walk = new Walk(stage.root, { picture: (who) => stage.sheets.picture(who), pixels: (place, up) => stage.pixels(place, up) });
  }

  /** Everything you can choose from space. */
  get #planets() {
    const { game } = this.stage, { planet } = game.state, { have, all } = game.meadow;
    const sanctuary = { id: HOME, name: PLANETS.sanctuary, state: 'home', have, all, calls: game.calls };
    return [
      ...(game.sanctuary ? [sanctuary] : []),
      ...Array.from({ length: Math.max(KNOWN, planet + 1) }, (_, id) => ({
        id, name: look(id).name, look: look(id), state: id < planet ? 'free' : id === planet ? 'now' : 'later', stars: game.stars(id), best: game.best(id), part: id === planet ? game.progress : 1,
      })),
    ];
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
    await this.#change(stage.game.state.planet);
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
    else this.#settle(place);
  }
  /** Up until it is a dot, and from there it is another planet. */
  async #change(place, seconds = 1.1) {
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
    if (this.place !== HOME) return SUNNY;
    const { planet } = this.stage.game.state, parts = Math.min(planet, KNOWN), { along } = YARDS[Math.floor((HOMES * parts) / KNOWN / 2)];
    return Math.min(SUNNY + 3, along / SPACING + FACES);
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
        const home = this.#nearest(YARDS.map(({ x: at, along }) => ({ x: at, h: 0.5, along })), x, y, 40);
        if (home === null || !game.family(home)) return false;
        leave({ to: HOME, home, back: SPACE });
        return true;
      };
      space.show(planets, chosen, { title, on: { choose: (i) => { sound.tap(); choose(i); }, go: () => leave() } });
    });
  }
  /** What you touch, out of places in the world. @returns {number | null} */
  #nearest(places, x, y, most = TOUCH) {
    const { view } = this.stage.world, { innerWidth: wide, innerHeight: high } = window;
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
    const { focus } = this.stage.world.view.now, d = (((along - focus + LENGTH / 2) % LENGTH) + LENGTH) % LENGTH - LENGTH / 2;
    return Math.abs(d) > LENGTH * 0.2;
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
    const { stage } = this, { game, hud, sheets, settings, world } = stage;
    await this.#change(HOME);
    if (game.state.settled < game.state.planet) await this.#arrive();
    let at = home ?? game.hungry[0]?.home ?? 0;
    const { residents } = world.sanctuary;
    this.#moveUp(at);
    hud.sync(game);
    hud.quiet(true);
    stage.learned('sanctuary');
    lookAtHome(stage, at, 1.7);
    await stage.wait(1.1);
    hud.show(true);
    await sheets.yard(game, {
      home: at,
      family: (one) => this.#family(one),
      look: (who) => lookAtSomebody(stage, who),
      feed: (who) => feed(stage, { home: at, who, family: () => this.#family(at), families: () => this.#families() }),
      go: async (to) => {
        at = to;
        stage.sound.pass();
        lookAtHome(stage, at, 1.1);
        await stage.wait(0.35);
        if (this.#moveUp(at)) stage.sound.friend();
      },
      hint: () => (game.meal && !settings.seen.feed ? HINTS.feed : null),
      bind: (pick) => {
        stage.touched = (x, y) => {
          const one = stage.touching(residents.of(at), x, y);
          if (!one) return false;
          stage.pet(one);
          pick(one.who);
          return true;
        };
      },
    });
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
    const { stage } = this, { game, world, sound, root } = stage, { view, particles, sanctuary } = world, { from, treats } = game.arrive();
    stage.save();
    const before = this.living;
    this.living = before.map((planet, home) => game.family(home)?.planet ?? planet);
    const fresh = this.#families().map((family, home) => ({ family, home })).filter(({ family, home }) => family && family.planet !== before[home]);
    const { home: seen = 0 } = fresh[Math.floor(fresh.length / 2)] ?? {}, name = el('div.name.tells', {}, el('h1', {}, CARDS.moved.title), el('p', {}, from ? CARDS.moved.text : CARDS.moved.first));
    this.#turn(YARDS[seen].along / SPACING + FACES);
    view.to({ kind: 'ball' }, 1.5);
    root.append(name);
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
    name.classList.add('leaves');
    setTimeout(() => name.remove(), 600);
    if (treats) {
      sound.gift();
      await stage.sheets.card({ picture: stage.sheets.symbol('apple'), title: CARDS.basket.title, text: CARDS.basket.text, gains: { treats } });
    }
    return fresh[0]?.home;
  }

  /** A planet is free, and everybody goes to live in the sanctuary. You come along. */
  async moveIn() {
    const { stage } = this, { game, sheets } = stage, isFirst = !game.state.settled;
    this.away = true;
    await this.#change(HOME, 1.3);
    const home = await this.#arrive();
    if (isFirst || await sheets.moved(game.meal)) await this.#atHome({ home });
    this.place = null; // the next planet comes by itself
    this.away = false;
  }

  // ── A planet that is free ─────────────────────────────────────────────

  /** Who lives there. When one of them runs in front, Pip takes their place. */
  #locals(planet) {
    const { game } = this.stage, { runner } = game.state;
    return Array.from({ length: FRIENDS.planet }, (_, n) => (runner?.[0] === planet && runner[1] === n ? { ...HERO, planet, n, young: false } : game.friend(planet, n)));
  }
  /** As you left it: everything stands, every meadow flowers, and nothing is closed any more. */
  #settle(planet) {
    const { stage } = this, { world } = stage;
    world.setPlanet(planet);
    world.set({ places: PLACES.map(() => STEPS.length), broken: [], meadows: BOARD.map(() => PLANT.most), watch: 3, found: [], fruit: [] }, 1, true);
    world.rainbow = 0;
    world.props.driveTo(null);
    SHED_SITES.forEach((_, i) => world.props.openShed(i, 1));
    this.#stand(planet);
  }
  #stand(planet) {
    const { world, game } = this.stage;
    this.fresh = true; // everybody is where they live
    world.crowd.set({ runner: game.runner, tile: 0, along: [], home: this.#locals(planet) }, world.ground);
    world.view.runner = { ...this.stage.me };
    world.view.jump(this.stage.me.along);
  }

  async #onPlanet({ planet }) {
    const { stage, walk } = this, { game, world, sheets } = stage;
    await this.#change(planet);
    await land(stage, 2.2);
    for (let what = null; what !== SPACE;) {
      if (what === 'parade') {
        const steps = await this.#parade(planet);
        what = steps ? await this.#result(planet, steps) : null;
      } else {
        what = await new Promise((done) => {
          walk.show({ name: look(planet).name, stars: game.stars(planet), best: game.best(planet) }, { back: () => done(SPACE), start: () => done('parade') });
          stage.touched = (x, y) => this.#touch(x, y);
          stage.teach('walk', walk.start, false);
        });
        stage.touched = this.goal = null;
        stage.hush();
        stage.sound.tap();
        await this.walking;
      }
    }
    walk.hide();
    this.#back(0);
    return { to: SPACE };
  }
  /** How it went, and what you want now. @returns {Promise<'parade' | 'space' | null>} nothing: just walk about */
  #result(planet, steps) {
    const { game, sheets, sound } = this.stage, { stars, fresh, better, best, treats, dice } = game.paraded(planet, steps);
    this.stage.save();
    sound.finished();
    return sheets.card({
      picture: starsOf(stars, fresh), title: PARADE.steps(steps), text: better ? PARADE.better : PARADE.best(best), gains: { treats, dice }, kind: 'result', closes: true,
      buttons: [{ icon: 'planet', text: PLANETS.back, value: SPACE }, { icon: 'again', text: PARADE.again, gold: true, value: 'parade' }],
    });
  }
  /** The camera goes a bit back, or comes again. */
  #back(close, seconds = 0.8) {
    const { view, motions } = this.stage.world, from = view.close;
    motions.run(seconds, (t) => (view.close = from + (close - from) * t), EASE.calm);
  }

  /** You touch somebody, or the path: then you walk there. */
  #touch(x, y) {
    const { stage } = this, { world } = stage, { crowd } = world, { tile } = crowd;
    if (stage.greet(x, y)) return true;
    const ahead = this.#nearest(Array.from({ length: AHEAD }, (_, i) => stage.at((tile + i + 1) % LAP)), x, y);
    if (ahead === null) return false;
    stage.learned('walk');
    this.goal = (tile + ahead + 1) % LAP;
    this.walking ??= this.#stroll().finally(() => (this.walking = null));
    return true;
  }
  async #stroll() {
    const { stage } = this, { crowd, tiles } = stage.world;
    this.fresh = false;
    for (let i = 0; this.goal !== null && crowd.tile !== this.goal; i++) {
      const next = (crowd.tile + 1) % LAP, last = next === this.goal;
      await crowd.hop(next, { seconds: 0.27, high: last ? 1.2 : 0.9, land: () => { tiles.press(next); stage.sound.hop(i); } });
      if (next === 0) stage.sound.home();
    }
  }

  // ── A parade ──────────────────────────────────────────────────────────

  /** @returns {Promise<number>} how many steps together */
  async #parade(planet) {
    const { stage, walk } = this, { world, sound } = stage, { crowd, dice: toss, particles } = world;
    const parade = new Parade(), friends = this.#locals(planet), { fresh } = this;
    let stopped = false;
    const stop = new Promise((done) => walk.run(parade.throws, { back: () => { stopped = true; sound.tap(); done(null); } }));
    // Everybody goes back to where it begins. You only see that when they are there already.
    if (!fresh) {
      await stage.close();
      this.#stand(planet);
    }
    crowd.line(parade.waiting);
    this.fresh = false;
    this.#back(BACK);
    if (!fresh) await stage.open();
    sound.together();
    await stage.wait(fresh ? 0.9 : 0.4);
    while (!parade.over && !stopped) {
      const { dice, double, options } = parade.throw(), { me } = stage;
      sound.throw();
      await toss.throw(dice, me, { ahead: crowd.tile ? 6.2 : 3.5, aside: crowd.tile ? 2.6 : 1.2, touch: (hard) => sound.clack(hard) });
      if (double) {
        sound.double();
        stage.say(NOTES.again, me, { up: 2.6 });
        toss.cheer();
      }
      walk.set(parade.throws);
      const [low, high] = [...dice].sort((a, b) => a - b), which = [[low], [high], [low, high]];
      const chosen = walk.choose(options.map((one, i) => ({ ...one, who: friends[one.friend], dice: which[double && i ? 2 : i], place: stage.at(one.tile) })));
      stage.teach('far', walk.options, false);
      const choice = await Promise.race([stop, chosen]);
      if (choice !== null) stage.learned('far');
      toss.leave();
      if (choice === null) break;
      await this.#move(parade, parade.go(choice), friends);
      walk.set(parade.throws);
    }
    walk.stop();
    stage.hush();
    if (!parade.steps) {
      this.#back(0);
      return 0;
    }
    await crowd.still();
    particles.petals({ ...stage.me, h: 2.4 }, world.look.flower, 30);
    await crowd.cheer();
    return parade.steps;
  }
  async #move(parade, { run, friend, again }, friends) {
    const { stage, walk } = this, { world, sound } = stage, { crowd, tiles, particles } = world, n = run.length;
    const seconds = Math.max(0.17, 0.27 - n * 0.008);
    for (const [i, { tile, steps }] of run.entries()) {
      const last = i === n - 1;
      await crowd.hop(tile, {
        seconds: last ? seconds * 1.3 : seconds, high: last ? 1.6 : 0.95,
        land: () => {
          tiles.press(tile, last ? 1.6 : 1);
          sound.hop(i);
          walk.count(steps);
          if (!tile) sound.home();
          if (last) particles.petals(stage.at(tile), world.look.flower, 6 + parade.size * 2);
        },
      });
    }
    if (friend !== undefined) {
      sound.friend();
      particles.hearts(stage.at(run.at(-1).tile, 1.6), 5);
      stage.say(friends[friend].name, stage.me, { up: 2.8 });
      await crowd.join(friend);
    }
    if (again) {
      sound.surprise();
      particles.stars(stage.me, 14);
      stage.say(NOTES.again, stage.me, { sign: 'butterfly', up: 2.6 });
      await stage.wait(0.4);
    }
  }

  /** Something went wrong: everything is put away, and you are on the route. */
  reset() {
    this.space.hide();
    this.walk.hide();
    this.away = false;
    this.goal = null;
    Object.assign(this.stage, { touched: null, swiped: null });
    const { world, hud } = this.stage;
    world.view.close = 0;
    hud.quiet(false);
    world.sanctuary?.food.clear();
    this.place = null;
  }
  update() {
    this.walk.place();
  }
}
