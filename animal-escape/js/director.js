/** Your buttons, one move at a time: the rules say what happens, and the turn shows it. */
import { BOARD, DEMO } from './config/economy.js';
import { ABOUT, CARDS, NOTES, TILES } from './config/words.js';
import { Turn } from './play/turn.js';
import { buildPlaces, freePlanet, land, settle } from './play/planet.js';
import { Trip } from './play/trip.js';
import { el } from './ui/dom.js';
import { friendsPage, menuPage, todayPage } from './ui/pages.js';

const PAUSE = 0.22; // seconds between two turns when you keep rolling
const SPEED = { plain: 1, keeps: 1.35, fast: 2.2, eats: 3 };
const SIGHT = 12; // so many tiles you can ask about: from the one behind you
const CALM = { hold: 3, leap: 4 }; // rolls: these hints can wait until you know what rolling is

export class Director {
  /** @param {import('./play/stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.turn = new Turn(stage);
    this.trip = stage.trip = new Trip(stage);
    this.busy = true;
    this.keeps = false; // rolls on until you stop it
    this.next = false; // you pressed again during a turn
    this.wish = null; // the page you asked for during a turn
    this.held = false; // the screen is pressed
    this.until = 0;
    stage.pressed = () => this.#pressed();
    stage.world.greet = (beast) => this.#greet(beast);
  }

  /** How fast the world goes. */
  get speed() {
    if (this.trip.hurries) return SPEED.eats;
    if (!this.busy || this.trip.away || this.stage.sheets.busy || this.stage.world.inside) return SPEED.plain;
    return this.held || this.next ? SPEED.fast : this.keeps ? SPEED.keeps : SPEED.plain;
  }

  // ── Moves ─────────────────────────────────────────────────────────────

  async #do(move) {
    if (this.busy) return;
    const { stage } = this;
    this.#begin();
    const events = move();
    stage.save();
    try {
      if (events) await this.turn.show(events);
    } catch (error) {
      this.#repair(error);
    }
    await this.#end();
  }
  #begin() {
    this.busy = true;
    this.next = false;
    this.stage.hush();
    this.stage.hud.busy(true);
    this.turn.quick = this.keeps;
  }
  async #end() {
    const { stage } = this, { game, hud, world } = stage;
    stage.sync();
    hud.sync(game);
    world.crowd.follow(stage.along());
    this.busy = false;
    hud.busy(false);
    if (this.wish) return this.wish();
    if ((this.keeps || this.next) && game.canRoll) {
      await stage.wait(this.keeps ? PAUSE : 0.02);
      if ((this.keeps || this.next) && !this.busy) this.#roll();
      return;
    }
    this.next = false;
    if (this.keeps) this.stop();
    if (this.missed) return this.#missed();
    this.#teach();
  }
  /** Something went wrong in the picture. The rules are still right, so start from there. */
  #repair(error) {
    console.error(error);
    const { stage } = this, { game, world, hud, sheets, inside } = stage;
    game.drop();
    stage.save();
    this.#forget();
    sheets.open?.close(null);
    if (world.inside) world.shed.close();
    world.inside = false;
    inside.show(false);
    stage.picture.className = '';
    world.motions.finish();
    this.trip.reset();
    settle(stage);
    world.props.pen(0);
    stage.follow(0);
    hud.setTries(null);
    hud.show(true);
  }

  #roll() {
    const { game, hud } = this.stage;
    this.#do(() => {
      if (!game.state.again) hud.pay('dice', game.times);
      hud.face('die');
      this.stage.learned('roll');
      return game.roll();
    });
  }

  /** The big button. */
  roll() {
    const { stage } = this, { game } = stage;
    if (this.waits) return this.#answer();
    if (this.keeps) return this.stop();
    if (this.busy) {
      if (stage.sheets.busy) return;
      this.next = true;
      this.#forget();
      return;
    }
    stage.sound.tap();
    if (game.canRoll) return this.#roll();
    this.#empty();
  }
  hold() {
    const { stage } = this;
    if (this.keeps) return;
    if (!stage.game.canRoll && !this.busy) return this.roll();
    stage.learned('hold');
    this.keeps = true;
    stage.sheets.quick = true;
    stage.hud.rolling(true);
    stage.buzz(25);
    if (this.waits) this.#answer();
    else if (!this.busy) this.#roll();
  }
  stop() {
    const { stage } = this;
    this.keeps = this.next = false;
    this.turn.quick = false;
    stage.sheets.quick = false;
    stage.hud.rolling(false);
  }

  /** The pen waits for this button. */
  #pressed() {
    if (this.keeps) return this.stage.wait(0.5);
    this.next = false;
    return new Promise((done) => (this.waits = done));
  }
  #answer() {
    const { waits } = this;
    this.waits = null;
    waits();
  }

  leap() {
    this.stage.learned('leap');
    this.#do(() => this.stage.game.leap());
  }
  /** One more friend along, and after the last one you run alone again. */
  times() {
    const { stage } = this, { game, hud, sound, world } = stage, { steps, state } = game;
    stage.learned('times');
    sound.tap();
    let i = Math.min(state.times, steps.length - 1) + 1;
    if (i >= steps.length || steps[i].times > state.dice) i = 0;
    game.setTimes(i);
    stage.save();
    hud.sync(game);
    world.crowd.follow(stage.along());
    this.#tell(ABOUT.times(game.times), hud.times);
  }

  // ── Pages ─────────────────────────────────────────────────────────────

  /** While a page is open nothing else happens. @param {() => Promise} show @param {HTMLElement} [node] the button you pressed */
  async #page(show, node) {
    const { stage } = this, { hud } = stage;
    if (this.busy) return this.#later(show, node);
    this.#forget();
    this.#begin();
    stage.sound.tap();
    try {
      await show();
    } catch (error) {
      this.#repair(error);
    }
    this.busy = false;
    hud.busy(false);
    hud.sync(stage.game);
    if (this.wish) return this.wish();
    if (this.missed) return this.#missed();
    this.#teach();
  }
  /** You ask for it during a turn: then it comes right after that. */
  #later(show, node) {
    const { sheets, sound, hud } = this.stage;
    if (this.trip.away || sheets.busy) return;
    sound.tap();
    this.stop();
    this.wish = () => this.#page(show, node);
    hud.ask(node ?? null);
  }
  #forget() {
    this.wish = null;
    this.stage.hud.ask(null);
  }
  build() {
    this.#page(() => buildPlaces(this.stage), this.stage.hud.build);
  }
  friends() {
    const { stage } = this, { game, hud, sheets, world } = stage;
    this.#page(async () => {
      hud.friendsSeen();
      stage.learned('gift');
      const who = await friendsPage(sheets, game);
      if (!who) return;
      game.lead(who === 'pip' ? null : who);
      stage.save();
      world.particles.stars(stage.me, 12);
      stage.sound.friend();
      stage.gather();
      world.crowd.me.pop(0.5);
    }, hud.friends);
  }
  today() {
    const { stage } = this, { game, sheets, sound, hud } = stage;
    this.#page(async () => {
      game.morning();
      await todayPage(sheets, game, (what, node) => {
        const got = what === 'gift' ? game.takeGift() : game.takeTask(what), box = node.getBoundingClientRect();
        if (!got) return;
        stage.save();
        sound.gift();
        const from = { x: box.right - 40, y: box.top + box.height / 2 };
        for (const name of ['dice', 'hearts']) if (got[name]) hud.gain(name, got[name], from);
      });
    }, hud.today);
  }
  menu() {
    const { stage } = this, { game, sheets, sound, hud } = stage;
    this.#page(async () => {
      const what = await menuPage(sheets, stage.settings, () => stage.change());
      if (what === 'guide') await stage.guide();
      else if (what === 'dice') {
        game.demo();
        stage.save();
        sound.gift();
        stage.gain('dice', DEMO.dice);
      } else if (what === 'finish') {
        game.demoFinish();
        stage.sync();
        await freePlanet(stage);
      } else if (what === 'again' && await sheets.sure()) await stage.startOver();
    }, hud.menu);
  }
  /** Up to where you see all planets. */
  planets() {
    this.stage.learned('planets');
    this.#page(() => this.trip.go({ to: 'space' }), this.stage.hud.planets);
  }
  /** Straight to whoever wants something. */
  sanctuary() {
    this.stage.learned('treats');
    this.#page(() => this.trip.go({ to: 'sanctuary' }), this.stage.hud.treats);
  }
  /** Where is it now? */
  truck() {
    const { stage } = this;
    this.#page(async () => {
      const { truck } = stage.game.state;
      stage.learned('truck');
      if (!truck) return;
      const place = stage.at(truck.at);
      stage.lookAt({ ...place, turn: 0.9 }, 0.9);
      await stage.wait(2);
      stage.follow();
      await stage.wait(0.8);
    }, stage.hud.truck);
  }
  /** No dice. */
  #empty() {
    const { stage } = this, { game, sound, hud, sheets, settings } = stage;
    sound.no();
    if (game.done) return this.build();
    // First what there still is for you.
    if (game.ready) return stage.point('today', hud.today);
    if (game.state.places.some((_, i) => game.canBuild(i))) return stage.point('build', hud.build);
    if (game.meal) return stage.point('treats', hud.treats);
    // And a parade takes no dice.
    const { title, text, free, walk } = CARDS.empty;
    if (!game.sanctuary && settings.seen.empty) return stage.say(NOTES.empty, stage.me);
    this.#page(async () => {
      stage.learned('empty');
      const buttons = game.sanctuary ? [{ text: walk, icon: 'planet', gold: true, value: 'space' }, { icon: 'check', value: null }] : undefined;
      const where = await sheets.card({ picture: sheets.symbol('moon'), title, text: game.sanctuary ? free : text, buttons });
      if (where === 'space') await this.trip.go({ to: where });
    });
  }

  // ── What you can do next ──────────────────────────────────────────────

  /** One hint after every turn, for the first thing you do not know yet. */
  #teach() {
    const { stage } = this, { game, hud, settings } = stage, { state } = game;
    if (stage.taught) return;
    if (!state.rolls) return stage.teach('roll', hud.roll);
    if (state.places.some((_, i) => game.canBuild(i)) && stage.teach('build', hud.build)) return;
    if (state.truck && stage.teach('truck', hud.truck)) return;
    if (game.steps.length > 1 && !state.times && stage.teach('times', hud.times)) return;
    if (state.rolls > CALM.hold && game.canRoll && stage.teach('hold', hud.roll)) return;
    if (state.rolls > CALM.leap && game.canLeap && stage.teach('leap', hud.leap)) return;
    if (state.gifts && stage.teach('gift', hud.friends)) return;
    if (!game.sanctuary) return;
    if (!state.settled && stage.teach('sanctuary', hud.treats)) return;
    if (game.meal && stage.teach('treats', hud.treats)) return;
    if (settings.seen.treats) stage.teach('planets', hud.planets);
  }

  /** You touched something: a short answer, and after that there may be a hint again. */
  async #tell(text, target) {
    if (await this.stage.tell(text, target) && !this.busy) this.#teach();
  }
  /** What is this counter? @param {'hearts' | 'watch'} what @param {HTMLElement} node */
  about(what, node) {
    if (this.busy) return;
    this.stage.sound.tap();
    this.#tell(ABOUT[what], node);
  }

  // ── The world itself ──────────────────────────────────────────────────

  /** A friend is glad to see you. */
  #greet({ x, h, along, sleeps }) {
    if (sleeps) return;
    this.stage.world.particles.hearts({ x, h: h + 1.5, along }, 2);
  }
  /** You touch the world. @returns {boolean} whether there was something */
  touch(x, y) {
    const { stage } = this;
    if (stage.touched) return stage.touched(x, y);
    if (stage.world.inside || this.busy) return false;
    return stage.greet(x, y) || this.#ask(x, y);
  }
  /** What happens on that tile? */
  #ask(x, y) {
    const { stage } = this, { crowd, tiles } = stage.world, around = Array.from({ length: SIGHT }, (_, i) => (crowd.tile - 1 + i + BOARD.length) % BOARD.length);
    const i = stage.nearest(around.map((tile) => stage.at(tile)), x, y);
    if (i === null) return false;
    const tile = around[i], { name, text } = TILES[BOARD[tile]];
    tiles.press(tile);
    stage.sound.tap();
    this.#tell([el('b', {}, name), el('span', {}, text)], stage.pixels(stage.at(tile), 0.5));
    return true;
  }
  /** And this is a swipe over a whole planet. @param {number} way 1 = to the next one */
  swipe(way) {
    this.stage.swiped?.(way);
  }

  /** @param {number} dt seconds of the world */
  update(dt) {
    const { stage } = this, { game, hud, sound, world } = stage;
    sound.nature(dt, world.inside ? 1 : world.light.now.lamps);
    this.trip.update();
    if (this.wish && (this.waits || world.inside)) this.#forget(); // that was for right after this move
    if ((this.until -= dt) > 0) return;
    this.until = 0.5;
    const came = game.refill();
    if (came && !this.busy && !hud.flying.dice) hud.sync(game);
    hud.tick(game);
  }

  // ── The beginning ─────────────────────────────────────────────────────

  /** The title, and then to where you want to go. @param {() => void} begun */
  async open(begun) {
    const { stage } = this, { game, hud, sheets, sound, settings } = stage, { state } = game;
    const where = await this.trip.title();
    begun();
    const isNew = !state.rolls, back = isNew ? null : game.welcome();
    stage.save();
    hud.sync(game);
    if (back) this.#before(back);
    try {
      if (where.to !== 'route') await this.trip.go(where);
      else {
        sound.fly();
        await land(stage, isNew ? 2.6 : 2.2);
        if (isNew && !settings.seen.pip) {
          await sheets.pip();
          settings.seen.pip = true;
          stage.change();
        }
      }
      hud.busy(true);
      hud.show(true);
      if (back) await this.#welcome(back);
      if (state.waiting) await this.turn.resume(state.waiting);
      if (game.done) await freePlanet(stage);
    } catch (error) {
      this.#repair(error);
    }
    await this.#end();
  }
  /** The counters show what you had: the rest is still to come. Unless you gave it away already. */
  #before({ hearts, treats }) {
    const { hud, game } = this.stage;
    hud.set('hearts', Math.max(0, game.state.hearts - hearts));
    hud.set('treats', Math.max(0, game.state.treats - treats));
  }
  async #welcome({ hearts, treats, visits }) {
    const { stage } = this, { sheets, game, sound } = stage, { welcome } = CARDS, held = visits.filter(({ stopped }) => stopped).length;
    const lines = [welcome.visitors, held && welcome.held, visits.length > held && welcome.broken].filter(Boolean);
    const picture = sheets.picture(game.runner);
    const list = el('ul', {}, lines.map((line) => el('li', {}, line)));
    await sheets.card({ picture, title: welcome.title, more: list, gains: { hearts, treats } });
    sound.hearts();
    stage.gain('hearts', hearts);
    stage.gain('treats', treats);
  }
  /** You come back to the page after some time. */
  back() {
    const { stage } = this, back = stage.game.welcome();
    stage.save();
    if (!back) return;
    this.missed = back;
    if (!this.busy) this.#missed();
  }
  /** What happened while you were away, as soon as there is time for it. */
  #missed() {
    const { missed, stage } = this, { hud, game } = stage;
    this.missed = null;
    hud.sync(game);
    this.#before(missed);
    stage.sync();
    this.#page(() => this.#welcome(missed));
  }
}
