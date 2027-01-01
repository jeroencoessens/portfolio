/** Your buttons, one move at a time: the rules say what happens, and the turn shows it. */
import { CARDS, NOTES } from './config/words.js';
import { Turn } from './play/turn.js';
import { buildPlaces, freePlanet, land } from './play/planet.js';
import { el } from './ui/dom.js';

const PAUSE = 0.22; // seconds between two turns when you keep rolling
const TOUCH = 52; // pixels around an animal
const SPEED = { plain: 1, keeps: 1.35, fast: 2.2 };

export class Director {
  /** @param {import('./play/stage.js').Stage} stage */
  constructor(stage) {
    this.stage = stage;
    this.turn = new Turn(stage);
    this.busy = true;
    this.keeps = false; // rolls on until you stop it
    this.next = false; // you pressed again during a turn
    this.held = false; // the screen is pressed
    this.until = 0;
    stage.pressed = () => this.#pressed();
    stage.world.greet = (beast) => this.#greet(beast);
  }

  /** How fast the world goes. */
  get speed() {
    if (!this.busy || this.stage.sheets.busy || this.stage.world.inside) return SPEED.plain;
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
    if ((this.keeps || this.next) && game.canRoll) {
      await stage.wait(this.keeps ? PAUSE : 0.02);
      if ((this.keeps || this.next) && !this.busy) this.#roll();
      return;
    }
    this.next = false;
    if (this.keeps) this.stop();
    this.#teach();
  }
  /** Something went wrong in the picture. The rules are still right, so start from there. */
  #repair(error) {
    console.error(error);
    const { stage } = this, { world, hud, sheets, inside } = stage;
    sheets.open?.close(null);
    if (world.inside) world.shed.close();
    world.inside = false;
    inside.show(false);
    stage.picture.className = '';
    world.motions.finish();
    world.props.pen(0);
    stage.gather();
    stage.sync(true);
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
      if (!stage.sheets.busy) this.next = true;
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
  }

  // ── Pages ─────────────────────────────────────────────────────────────

  /** While a page is open nothing else happens. */
  async #page(show) {
    if (this.busy) return;
    const { stage } = this, { hud } = stage;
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
    this.#teach();
  }
  build() {
    this.#page(() => buildPlaces(this.stage));
  }
  friends() {
    this.#page(async () => {
      const { stage } = this, { game, hud, sheets, world } = stage;
      hud.friendsSeen();
      const who = await sheets.friends(game);
      if (!who) return;
      game.lead(who === 'pip' ? null : who);
      stage.save();
      world.particles.stars(stage.me, 12);
      stage.sound.friend();
      stage.gather();
      world.crowd.me.pop(0.5);
    });
  }
  today() {
    this.#page(async () => {
      const { stage } = this, { game, sheets, sound, hud } = stage;
      game.morning();
      await sheets.today(game, (what, node) => {
        const got = what === 'gift' ? game.takeGift() : game.takeTask(what), box = node.getBoundingClientRect();
        if (!got) return;
        stage.save();
        sound.gift();
        const from = { x: box.right - 40, y: box.top + box.height / 2 };
        for (const name of ['dice', 'hearts']) if (got[name]) hud.gain(name, got[name], from);
      });
    });
  }
  settings() {
    this.#page(async () => {
      const { stage } = this, { game, sheets, sound } = stage;
      const what = await sheets.settings(stage.settings, (name) => stage.change(name));
      if (what === 'dice') {
        game.demo();
        stage.save();
        sound.gift();
        stage.gain('dice', 300);
      } else if (what === 'finish') {
        game.demoFinish();
        stage.sync();
        await freePlanet(stage);
      } else if (what === 'again' && await sheets.sure()) await stage.startOver();
    });
  }
  /** Where is it now? */
  truck() {
    this.#page(async () => {
      const { stage } = this, { truck } = stage.game.state;
      stage.learned('truck');
      if (!truck) return;
      const place = stage.at(truck.at);
      stage.lookAt({ ...place, turn: 0.9 }, 0.9);
      await stage.wait(2);
      stage.follow();
      await stage.wait(0.8);
    });
  }
  /** No dice. */
  #empty() {
    const { stage } = this, { game, sound, hud, sheets, settings } = stage;
    sound.no();
    if (game.done) return this.build();
    // First what there still is for you.
    if (game.ready) return stage.point('today', hud.today);
    if (game.state.places.some((_, i) => game.canBuild(i))) return stage.point('build', hud.build);
    if (settings.seen.empty) return stage.say(NOTES.empty, stage.me);
    this.#page(async () => {
      stage.learned('empty');
      await sheets.card({ picture: sheets.symbol('moon'), title: CARDS.empty.title, text: CARDS.empty.text });
    });
  }

  // ── What you can do next ──────────────────────────────────────────────

  #teach() {
    const { stage } = this, { game, hud } = stage, { state } = game;
    if (stage.taught) return;
    if (!state.rolls) return stage.teach('roll', hud.roll);
    if (state.places.some((_, i) => game.canBuild(i)) && stage.teach('build', hud.build)) return;
    if (state.truck && stage.teach('truck', hud.truck)) return;
    if (game.steps.length > 1 && !state.times && stage.teach('times', hud.times)) return;
    if (game.canLeap && state.rolls > 4) stage.teach('leap', hud.leap);
  }

  // ── The world itself ──────────────────────────────────────────────────

  /** A friend is glad to see you. */
  #greet({ x, h, along, sleeps }) {
    if (sleeps) return;
    this.stage.world.particles.hearts({ x, h: h + 1.5, along }, 2);
  }
  /** You touch the world: an animal nearby likes that, and you read who it is. @returns {boolean} */
  touch(x, y) {
    const { stage } = this, { world, sound } = stage, { crowd, particles } = world;
    if (world.inside || this.busy) return false;
    const all = [{ beast: crowd.me, who: stage.game.runner }, ...crowd.along, ...crowd.home.values()];
    let best = null, near = TOUCH;
    for (const one of all) {
      if (one.beast.shown < 0.9) continue;
      const { x: bx, h, along } = one.beast, p = world.view.onScreen(bx, h, along, 0.7);
      if (p.z > 1) continue;
      const far = Math.hypot(((p.x + 1) / 2) * window.innerWidth - x, ((1 - p.y) / 2) * window.innerHeight - y);
      if (far < near) [near, best] = [far, one];
    }
    if (!best) return false;
    const { beast, who } = best, at = { x: beast.x, h: beast.h, along: beast.along };
    beast.cheer(2, 0.4);
    particles.hearts({ ...at, h: at.h + 1.2 }, 4);
    sound.heart(Math.floor(Math.random() * 5));
    stage.say(who.name, at, { up: 1.9 });
    return true;
  }

  /** @param {number} dt seconds of the world */
  update(dt) {
    const { stage } = this, { game, hud, sound, world } = stage;
    sound.nature(dt, world.inside ? 1 : world.light.now.lamps);
    if ((this.until -= dt) > 0) return;
    this.until = 0.5;
    const came = game.refill();
    if (came && !this.busy && !hud.flying.dice) hud.sync(game);
    hud.tick(game);
  }

  // ── The beginning ─────────────────────────────────────────────────────

  /** After the title: down to your animal. */
  async start() {
    const { stage } = this, { game, hud, sheets, sound, settings } = stage, { state } = game;
    const isNew = !state.rolls, back = isNew ? null : game.welcome();
    stage.save();
    hud.sync(game);
    if (back) hud.set('hearts', state.hearts - back.hearts);
    sound.fly();
    if (isNew && !settings.seen.pip) {
      await land(stage, 2.6);
      await sheets.pip();
      settings.seen.pip = true;
      stage.change();
    } else await land(stage, isNew ? 2.4 : 2.2);
    hud.busy(true);
    hud.show(true);
    try {
      if (back) await this.#welcome(back);
      if (state.waiting) await this.turn.resume(state.waiting);
      if (game.done) await freePlanet(stage);
    } catch (error) {
      this.#repair(error);
    }
    await this.#end();
  }
  async #welcome({ hearts, visits }) {
    const { stage } = this, { sheets, game, sound } = stage, { welcome } = CARDS, held = visits.filter(({ stopped }) => stopped).length;
    const lines = [welcome.visitors, held && welcome.held, visits.length > held && welcome.broken].filter(Boolean);
    const picture = sheets.picture(game.runner);
    const list = el('ul', {}, lines.map((line) => el('li', {}, line)));
    await sheets.card({ picture, title: welcome.title, more: list, gains: { hearts } });
    sound.hearts();
    stage.gain('hearts', hearts);
  }
  /** You come back to the page after some time. */
  async back() {
    if (this.busy) return;
    const back = this.stage.game.welcome();
    this.stage.hud.sync(this.stage.game);
    if (!back) return;
    this.stage.hud.set('hearts', this.stage.game.state.hearts - back.hearts);
    this.stage.sync();
    this.#page(() => this.#welcome(back));
  }
}
