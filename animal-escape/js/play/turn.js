/** Shows what happened in a turn: one method for every kind of event of the rules, each until the next may begin. */
import { BOARD, FRIENDS, TRUCK } from '../config/economy.js';
import { CARDS, SURPRISES } from '../config/words.js';
import { el, icon, short } from '../ui/dom.js';
import { EASE } from '../view/motions.js';
import { alongOf, heading, lane } from '../view/route.js';
import { HOME_SITE } from '../view/sites.js';
import { visitShed } from './shed.js';

const LAP = BOARD.length, NEAR = 12; // tiles: from there you hear the truck
const { max, min } = Math;
/** Who sits in the pen with you: [to the side, ahead]. */
const INMATES = [[-1.05, 0.95], [1.05, 0.8], [1, -0.95]];

export class Turn {
  /** @param {import('./stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.driving = null;
    this.quick = false; // while rolling on: no looking around
  }

  async show(events) {
    for (const event of events) await this[event.type](event);
  }

  // ── Dice and running ──────────────────────────────────────────────────

  async #throw(dice, ahead, aside) {
    const { world, sound, me } = this.stage;
    sound.throw();
    await world.dice.throw(dice, me, {
      ahead, aside,
      touch: (hard) => {
        sound.clack(hard);
        if (hard > 0.8) this.stage.shake(0.1);
      },
    });
  }
  async dice({ dice, double }) {
    const { stage } = this, { world, sound } = stage;
    // At home they stay under the gate, where you can see them.
    const { h, along } = stage.me, [ahead, aside] = world.crowd.tile ? [6.2, 2.6] : [3.5, 1.2];
    await this.#throw(dice, ahead, aside);
    stage.say(String(dice[0] + dice[1]), { x: lane(along + ahead), h, along: along + ahead }, { large: true, up: 2.6 });
    if (double) {
      sound.double();
      await world.dice.cheer();
    } else await stage.wait(0.16);
    world.dice.leave();
  }

  async leap() {
    this.leaping = true;
    this.stage.sound.leap();
  }

  async run({ steps }) {
    const { stage } = this, { world, sound } = stage, { crowd, tiles } = world, n = steps.length;
    const leaping = this.leaping && !steps.some(({ truck }) => truck);
    this.leaping = false;
    if (leaping) await this.#fly(steps);
    else {
      const seconds = max(0.165, 0.265 - n * 0.008);
      for (const [i, step] of steps.entries()) {
        const last = i === n - 1;
        if (step.truck) await this.#stopTruck(step);
        await crowd.hop(step.tile, {
          seconds: last ? seconds * 1.35 : seconds, high: last ? 1.7 : 0.95,
          land: () => {
            tiles.press(step.tile, last ? 1.7 : 1);
            sound.hop(i);
            if (last) this.#land(step.tile);
          },
        });
        if (step.found || step.treats) this.#take(step);
        if (step.home) await this.#home(step.home, steps.slice(i + 1));
      }
    }
  }
  #land(tile) {
    const { stage } = this;
    stage.sound.land();
    stage.world.particles.dust(stage.at(tile));
    stage.shake(0.12);
    stage.buzz(15);
  }
  #take({ tile, found, treats }) {
    const { stage } = this;
    stage.world.props.take(tile);
    if (found) stage.gain('hearts', found, stage.at(tile));
    if (treats) stage.gain('treats', treats, stage.at(tile));
  }
  /** One leap over all of it. */
  async #fly(steps) {
    const { stage } = this, { crowd, tiles, particles } = stage.world, n = steps.length, last = steps[n - 1];
    const seconds = 0.5 + n * 0.035;
    steps.forEach((step, i) => (step.found || step.treats) && stage.wait((seconds * (i + 1)) / n).then(() => this.#take(step)));
    await crowd.hop(last.tile, {
      seconds, high: 2.4 + n * 0.28,
      land: () => {
        tiles.press(last.tile, 2.6);
        particles.stars(stage.at(last.tile), 10);
        this.#land(last.tile);
      },
    });
    const home = steps.find((step) => step.home);
    if (home) await this.#home(home.home, steps.slice(steps.indexOf(home) + 1));
  }

  async #home({ exact, hearts }, rest) {
    const { stage } = this, { world, sound, game } = stage, { crowd, particles, props, look } = world, place = stage.at(0);
    sound.home();
    particles.petals({ ...place, h: 2.6 }, look.flower, 26);
    particles.stars(place, exact ? 18 : 8);
    stage.gain('hearts', hearts, place);
    // New things along the route, also those that you take in this turn.
    const taken = (name) => rest.filter((step) => step[name]).map(({ tile }) => tile);
    props.lay([...game.state.found, ...taken('found')], [...game.state.fruit, ...taken('treats')]);
    if (!exact) return stage.wait(0.18);
    await crowd.cheer();
  }

  // ── Where you land ────────────────────────────────────────────────────

  async meadow({ tile, hearts, before, grown }) {
    const { stage } = this, { world, sound, game } = stage, place = stage.at(tile);
    world.plants.set({ progress: game.progress, meadows: game.state.meadows });
    if (grown > before) {
      world.particles.petals(place, world.look.flower, 20);
      sound.grow();
    }
    stage.gain('hearts', hearts, place);
    await stage.wait(0.42);
  }

  async watch({ watch, full, hearts }) {
    const { stage } = this, { world, sound } = stage;
    sound.watch();
    if (full) stage.gain('hearts', hearts, stage.me);
    else this.#guard(watch);
    world.particles.stars(stage.me, 9);
    await stage.wait(0.55);
  }
  #guard(watch) {
    const { stage } = this;
    stage.world.props.watching = watch;
    stage.hud.watching(watch, stage.game.mostWatch);
  }

  async mud({ dice }) {
    const { stage } = this, { world, sound } = stage, { crowd, particles } = world;
    sound.mud();
    stage.gain('dice', dice, stage.me);
    for (const one of [crowd.me, ...crowd.along.map(({ beast }) => beast)]) {
      particles.splash({ x: one.x, h: one.h, along: one.along });
      one.cheer(2, 0.45);
    }
    await stage.wait(0.3);
    particles.splash(stage.me);
    await stage.wait(0.45);
  }

  async shed({ tile }) {
    await this.driving;
    await this.show(await visitShed(this.stage, tile));
  }

  async pen({ tile }) {
    const { stage } = this, { world, sound, hud, game } = stage, { props, dice, motions, herd, crowd } = world;
    const { x, h, along } = stage.at(tile), way = heading(along);
    const inmates = INMATES.map(([aside, ahead], i) => {
      const one = herd.add(stage.kinds[(i * 5 + game.state.rolls) % FRIENDS.planet]).put({ x: x + aside + Math.tan(way) * ahead, h, along: along + ahead, turn: (i - 1) * 0.7 });
      one.pop(0.3);
      return one;
    });
    sound.caught();
    stage.shake(0.35);
    stage.buzz([30, 40, 60]);
    await motions.run(0.42, (t) => props.pen(t, tile), EASE.back);
    hud.face('pen');
    let result = null;
    while (!result?.events) {
      hud.setTries(game.state.waiting.tries);
      stage.teach('pen', hud.roll);
      await stage.pressed();
      result = game.tryPen();
      stage.save();
      stage.learned('pen');
      hud.setTries(result.tries);
      await this.#throw(result.dice, 7.4);
      if (result.out) {
        sound.double();
        await dice.cheer();
      } else {
        sound.no();
        await stage.wait(0.45);
      }
      dice.leave();
    }
    hud.setTries(null);
    hud.face('die');
    sound.free(result.out ? 4 : 1);
    await motions.run(0.34, (t) => props.pen(1, tile, t), EASE.out);
    for (const one of inmates) herd.remove(one);
    if (result.out) {
      crowd.cheer();
      stage.burst({ x, h, along: along + 2, turn: Math.PI - way }, 5, { gap: 0.09 });
    } else stage.say(CARDS.pen.stays, stage.me);
    await stage.wait(0.5);
    motions.run(0.5, (t) => props.pen(1 - t, tile, 1));
    await this.show(result.events);
  }

  // ── Who you meet ──────────────────────────────────────────────────────

  async surprise({ id, hearts, dice, watch, meadows }) {
    const { stage } = this, { world, sheets, sound, game } = stage, words = SURPRISES[id];
    sound.surprise();
    stage.buzz(20);
    world.particles.stars(stage.me, 12);
    await stage.wait(0.25);
    const picture = words.who ? sheets.picture({ kind: words.who }) : sheets.symbol(words.icon);
    const text = id === 'school' && !watch ? words.full : words.text;
    if (id === 'well') return this.#well({ picture, title: words.title, text });
    await sheets.card({ picture, title: words.title, text, gains: { hearts, dice } });
    if (hearts) stage.gain('hearts', hearts);
    if (dice) {
      sound.dice();
      stage.gain('dice', dice);
    }
    if (watch) {
      sound.watch();
      this.#guard(watch);
    }
    if (id === 'party') await this.#party();
    if (id === 'rainbow') world.rainbow = 1;
    if (meadows) {
      world.plants.set({ progress: game.progress, meadows: game.state.meadows });
      for (const { tile } of meadows) {
        world.particles.petals(stage.at(tile), world.look.flower, 14);
        sound.heart(tile);
        await stage.wait(0.14);
      }
    }
    await stage.wait(0.3);
  }
  /** Your friends come to the route, and dance. */
  async #party() {
    const { stage } = this, { world } = stage, { herd, particles, crowd, look } = world, { along } = stage.me;
    crowd.cheer();
    stage.sound.together();
    const guests = stage.company.slice(0, 8).map((who, i) => {
      const side = i % 2 ? 1 : -1, there = along - 1.2 + Math.floor(i / 2) * 1.5, x = lane(there) + side * (2.7 + (i % 3) * 0.35);
      const one = herd.add(who).put({ x, h: 0, along: there, turn: -side * 1.1, shown: 0 });
      stage.wait(0.05 * i).then(() => {
        one.pop(0.3);
        return one.cheer(5, 0.42);
      }).then(() => one.vanish(0.3));
      return one;
    });
    for (let i = 0; i < guests.length; i += 3) particles.petals({ x: guests[i].x, h: 1.5, along: guests[i].along }, look.flower, 12);
    await stage.wait(1.4);
  }
  async #well({ picture, title, text }) {
    const { stage } = this, { sheets, game, sound } = stage;
    const { wishes } = game;
    const buttons = [
      { icon: 'die', text: `+${short(wishes.dice)}`, gold: true, value: 'dice' },
      { icon: 'heart', tone: 'red', text: `+${short(wishes.hearts)}`, gold: true, value: 'hearts' },
    ];
    let wish = null;
    while (!wish) wish = await sheets.card({ picture, title, text, buttons });
    const { hearts, dice } = game.wish(wish);
    stage.save();
    sound.gift();
    if (hearts) stage.gain('hearts', hearts);
    if (dice) stage.gain('dice', dice);
    await stage.wait(0.5);
  }
  /** After a reload: what was waiting for you. */
  async resume({ kind }) {
    const tile = this.stage.game.state.at, { well } = SURPRISES;
    if (kind === 'shed') return this.shed({ tile });
    if (kind === 'pen') return this.pen({ tile });
    return this.#well({ picture: this.stage.sheets.symbol(well.icon), title: well.title, text: well.text });
  }

  // ── Everybody you free ────────────────────────────────────────────────

  async out({ animals, hearts }) {
    const { stage } = this;
    if (!animals) return;
    stage.say(`+${animals}`, stage.me, { sign: 'paw', large: true, up: 3 });
    stage.sound.hearts();
    await stage.wait(0.35);
    stage.gain('hearts', hearts, stage.me);
    await stage.wait(0.55);
  }

  async friend({ who, together, dice, opens }) {
    const { stage } = this, { sheets, sound, hud, game, world } = stage, [planet, n] = who, one = game.friend(planet, n);
    const { home } = game.state;
    sound.friend();
    stage.buzz([15, 50, 15]);
    const family = Array.from({ length: FRIENDS.family }, (_, i) => game.friend(planet, one.family * FRIENDS.family + i));
    await sheets.friend(one, family, planet === game.state.planet ? home.slice(0, home.indexOf(n) + 1) : [], game.reunion);
    if (planet === game.state.planet) world.crowd.settle(one);
    hud.friendsNew();
    if (together) {
      sound.together();
      await sheets.together(family, dice);
      stage.gain('dice', dice);
      await stage.wait(0.3);
    }
    if (opens) {
      sound.gift();
      const more = el('div.more', {}, icon('paw'), el('b', {}, `×${opens}`));
      if (!await stage.lesson('along', { n: opens })) await sheets.card({ picture: more, title: CARDS.times.title, text: CARDS.times.text(opens) });
    }
  }

  async gift({ dice }) {
    const { stage } = this;
    stage.sound.gift();
    stage.say(`+${dice}`, null, { sign: 'gift' });
    stage.gain('dice', dice);
    await stage.wait(0.5);
  }

  async again() {
    this.stage.hud.face('again');
    await this.stage.wait(0.1);
  }

  // ── The truck ─────────────────────────────────────────────────────────

  async truck({ at }) {
    const { stage } = this, { world, sound, hud } = stage, along = alongOf(at);
    sound.truck();
    world.props.driveTo(along);
    world.props.openTruck(0);
    hud.setTruck(LAP - at);
    if (!this.quick) {
      stage.lookAt({ x: lane(along), along, turn: 0.9 }, 0.9);
      await stage.wait(1.9);
      stage.follow(0.8);
      await stage.wait(0.75);
    } else await stage.wait(0.3);
  }

  async drive({ from, to }) {
    const { stage } = this, { world, hud, sound, game } = stage, a = alongOf(from), b = alongOf(to), near = from - game.state.at < NEAR;
    hud.setTruck(to < LAP ? LAP - to : 0);
    this.driving = world.motions.run(0.9, (t) => world.props.driveTo(a + (b - a) * t), EASE.calm);
    if (near) sound.truck();
    await stage.wait(near && !this.quick ? 0.5 : 0.05);
  }

  /** You are in front of it. Whoever is in it gets out. */
  async #stopTruck({ tile, truck: { animals, hearts, exact } }) {
    const { stage } = this, { world, sound, hud } = stage, { props, motions, particles } = world;
    await this.driving;
    const along = alongOf(tile), way = heading(along), back = along - 2.7;
    sound.brake();
    stage.shake(0.3);
    stage.buzz([20, 30, 40]);
    particles.dust(stage.at(tile));
    await motions.run(0.3, (t) => props.openTruck(t), EASE.back);
    sound.free(3);
    stage.burst({ x: lane(back), h: 1, along: back, turn: -way }, min(6, animals), { gap: 0.1 });
    await stage.wait(0.4);
    stage.say(`+${animals}`, stage.at(tile), { sign: 'paw', large: true, up: 3 });
    stage.gain('hearts', hearts, stage.at(tile));
    await stage.wait(exact ? 0.7 : 0.45);
    hud.setTruck(null);
    stage.learned('truck');
    // And it drives on, empty.
    motions.run(1.1, (t) => props.driveTo(along + 30 * t * t)).then(() => props.driveTo(null));
    await stage.wait(0.28);
  }

  /** It gets to your home. */
  async visit({ stopped, hearts, watch, place }) {
    const { stage } = this, { world, sound, hud, sheets, game } = stage, { props, motions, particles } = world, home = HOME_SITE.along;
    if (stopped) props.stand((watch ?? 0) + 1);
    stage.lookAt({ x: lane(0), along: home + 0.6, from: 1.15, high: 1.3 }, 0.9, { near: 1.12 });
    await this.driving;
    sound.brake();
    await stage.wait(0.5);
    if (stopped) {
      await motions.run(0.3, (t) => props.openTruck(t), EASE.back);
      stage.burst({ x: lane(-2.7), h: 1, along: home - 2.7, turn: 0 }, TRUCK.animals);
      sound.watch();
      if (watch !== undefined) this.#guard(watch);
      await stage.wait(0.9);
      await sheets.card({ picture: sheets.symbol('lantern'), title: CARDS.held.title, text: CARDS.held.text, gains: { hearts } });
      stage.gain('hearts', hearts);
      // It goes back, empty.
      sound.truck();
      hud.setTruck(null);
      await motions.run(1.1, (t) => props.driveTo(home - 16 * t * t));
    } else {
      const site = world.places.sites[place];
      stage.lookAt(site, 1);
      await stage.wait(0.9);
      sound.broken();
      stage.shake(0.3);
      stage.buzz([60, 40, 60]);
      particles.puff({ x: site.x, h: 1, along: site.along }, 16);
      world.places.set(game.state.places, game.state.broken);
      await stage.wait(1);
      await sheets.card({ picture: sheets.symbol('build'), title: CARDS.broken.title, text: CARDS.broken.text });
    }
    hud.setTruck(null);
    props.driveTo(null);
    stage.follow();
    await stage.wait(0.7);
    props.stand(0);
  }
}
