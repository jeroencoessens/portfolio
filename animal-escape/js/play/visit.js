/** On a planet that is free: you walk about, say hello, and go on a parade whenever you like. */
import { BOARD, FRIENDS, PARADE as RULES, PLACES, PLANT, STEPS } from '../config/economy.js';
import { HERO } from '../config/friends.js';
import { look } from '../config/planets.js';
import { NOTES, PARADE, PLANETS } from '../config/words.js';
import { Parade } from '../sim/parade.js';
import { el } from '../ui/dom.js';
import { gainsOf, prizesOf, starsOf } from '../ui/parts.js';
import { Walk } from '../ui/walk.js';
import { EASE } from '../view/motions.js';
import { SHED_SITES } from '../view/sites.js';

const LAP = BOARD.length, AHEAD = 11; // tiles: so far you can walk at once
/** In a parade you see a bit more: how far the camera goes back. */
const BACK = -0.34;

export class Visit {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.walk = new Walk(stage.root, { picture: (who) => stage.sheets.picture(who), pixels: (place, up) => stage.pixels(place, up) });
    this.goal = null; // the tile you are walking to
  }

  // ── How it looks ──────────────────────────────────────────────────────

  /** As you left it: everything stands, every meadow flowers, and nothing is closed any more. */
  settle(planet) {
    const { world } = this.stage;
    world.setPlanet(planet);
    world.set({ places: PLACES.map(() => STEPS.length), broken: [], meadows: BOARD.map(() => PLANT.most), watch: 3, found: [], fruit: [] }, 1, true);
    world.rainbow = 0;
    world.props.driveTo(null);
    SHED_SITES.forEach((_, i) => world.props.openShed(i, 1));
    this.#stand(planet);
  }
  /** Who lives there. When one of them runs in front, Pip takes their place. */
  #locals(planet) {
    const { game } = this.stage, { runner } = game.state;
    const leads = (n) => runner?.[0] === planet && runner[1] === n;
    return Array.from({ length: FRIENDS.planet }, (_, n) => (leads(n) ? { ...HERO, planet, n, young: false } : game.friend(planet, n)));
  }
  #stand(planet) {
    const { stage } = this, { world, game } = stage;
    this.fresh = true; // everybody is where they live
    world.crowd.set({ runner: game.runner, tile: 0, along: [], home: this.#locals(planet) }, world.ground);
    world.view.runner = { ...stage.me };
    world.view.jump(stage.me.along);
  }
  /** The camera goes a bit back, or comes again. */
  #back(close, seconds = 0.8) {
    const { view, motions } = this.stage.world, from = view.close;
    motions.run(seconds, (t) => (view.close = from + (close - from) * t), EASE.calm);
  }

  // ── Walking about ─────────────────────────────────────────────────────

  /** Until you want to go back to all planets. */
  async stay(planet) {
    const { stage, walk } = this, { game, sound } = stage;
    for (let what = null; what !== 'away';) {
      if (what === 'parade') {
        await stage.lesson('parade', { n: RULES.throws, more: prizesOf(game, planet) });
        const steps = await this.#parade(planet);
        what = steps ? await this.#result(planet, steps) : null;
        continue;
      }
      what = await new Promise((done) => {
        walk.show({ name: look(planet).name, stars: game.stars(planet), best: game.best(planet) },
          { back: () => done('away'), start: () => done('parade'), help: () => stage.guide({ at: 'parade', planet }) });
        stage.touched = (x, y) => this.#touch(x, y);
        stage.teach('walk', walk.start, false);
      });
      stage.touched = this.goal = null;
      stage.hush();
      sound.tap();
      await this.walking;
    }
    walk.hide();
    this.#back(0);
  }
  /** You touch somebody, or the path: then you walk there. */
  #touch(x, y) {
    const { stage } = this, { tile } = stage.world.crowd;
    if (stage.greet(x, y)) return true;
    const ahead = stage.nearest(Array.from({ length: AHEAD }, (_, i) => stage.at((tile + i + 1) % LAP)), x, y);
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
    const { stage, walk } = this, { world, sound } = stage, { crowd, dice, particles } = world;
    const parade = new Parade(), friends = this.#locals(planet);
    let stopped = false;
    const stop = new Promise((done) => walk.run(parade.throws, { back: () => { stopped = true; sound.tap(); done(null); } }));
    await this.#line(planet, parade);
    while (!parade.over && !stopped) {
      const options = await this.#throw(parade);
      const chosen = walk.choose(options.map((one) => ({ ...one, who: friends[one.friend], place: stage.at(one.tile) })), parade.size);
      stage.teach('far', walk.options, false);
      const choice = await Promise.race([stop, chosen]);
      dice.leave();
      if (choice === null) break;
      stage.learned('far');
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
  /** Everybody goes back to where it begins. You only see that when they are there already. */
  async #line(planet, parade) {
    const { stage, fresh } = this, { crowd } = stage.world;
    if (!fresh) {
      await stage.close();
      this.#stand(planet);
    }
    crowd.line(parade.waiting);
    this.fresh = false;
    this.#back(BACK);
    if (!fresh) await stage.open();
    stage.sound.together();
    await stage.wait(fresh ? 0.9 : 0.4);
  }
  /** @returns {Promise<object[]>} where you can go, and with which dice */
  async #throw(parade) {
    const { stage, walk } = this, { world, sound, me } = stage, { crowd } = world, { dice, double, options } = parade.throw();
    sound.throw();
    await world.dice.throw(dice, me, { ahead: crowd.tile ? 6.2 : 3.5, aside: crowd.tile ? 2.6 : 1.2, touch: (hard) => sound.clack(hard) });
    if (double) {
      sound.double();
      stage.say(NOTES.again, me, { up: 2.6 });
      world.dice.cheer();
    }
    walk.set(parade.throws);
    const [low, high] = [...dice].sort((a, b) => a - b), which = [[low], [high], [low, high]];
    return options.map((one, i) => ({ ...one, dice: which[double && i ? 2 : i] }));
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
          if (!tile) sound.home();
          if (walk.count(steps)) {
            sound.gift();
            particles.stars(stage.at(tile), 20);
          }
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
  /** How it went, and what you want now. @returns {Promise<'parade' | 'away' | null>} nothing: just walk about */
  #result(planet, steps) {
    const { stage } = this, { game, sheets, sound } = stage, { stars, fresh, better, best, treats, dice } = game.paraded(planet, steps), have = game.stars(planet);
    stage.save();
    sound.finished();
    // What you got now, and then what the next star brings.
    const got = fresh > 0 && el('div.gains', {}, gainsOf({ treats, dice }));
    const next = have < RULES.stars.length && el('p.brings', {}, PARADE.next(RULES.stars[have]), gainsOf(game.prize(planet, have)));
    return sheets.card({
      picture: starsOf(stars, fresh), title: PARADE.steps(steps), text: better ? PARADE.better : PARADE.best(best), more: [got, next], kind: 'result', closes: true,
      buttons: [{ icon: 'planet', text: PLANETS.back, value: 'away' }, { icon: 'again', text: PARADE.again, gold: true, value: 'parade' }],
    });
  }

  /** Something went wrong: nothing of this is there any more. */
  reset() {
    this.walk.hide();
    this.goal = null;
    this.stage.world.view.close = 0;
  }
  update() {
    this.walk.place();
  }
}
