/** The game as a whole: connects the rules (sim), the world (view) and the interface (ui). */
import { OUR_CHANGES, applyChanges, differences, economy, getChanges } from './config/economy.js';
import { ALWAYS } from './config/look.js';
import { Clock } from './sim/clock.js';
import { Game } from './sim/game.js';
import { Hexasphere } from './sim/planet/hexasphere.js';
import { SLOTS, SaveStore } from './sim/save.js';
import { Walker } from './sim/player/walker.js';
import { generateWorld } from './sim/planet/worldgen.js';
import { Compass } from './ui/globe/compass.js';
import { Film } from './ui/film/film.js';
import { Globe } from './ui/globe/globe.js';
import { Haptics } from './ui/device/haptics.js';
import { Hints } from './ui/hud/hints.js';
import { Hud } from './ui/hud/hud.js';
import { Input } from './ui/device/input.js';
import { Labels } from './ui/hud/labels.js';
import { Layout } from './ui/hud/layout.js';
import { News } from './ui/hud/news.js';
import { Panels } from './ui/menus/panels.js';
import { drawPictures } from './ui/kit/pictures.js';
import { Pins } from './ui/globe/pins.js';
import { Reveal } from './ui/globe/reveal.js';
import { readLink } from './ui/menus/lab/share.js';
import { Sound } from './ui/device/sound.js';
import { Start } from './ui/start/start.js';
import { REACH } from './ui/device/tap.js';
import { Trip } from './ui/globe/trip.js';
import { setCalm } from './view/motion.js';
import { Pace } from './view/pace.js';
import { WorldView } from './view/scene.js';

const AUTOSAVE = 10; // seconds
const DEMO = { divisions: 90, seed: 4 }; // behind the title screen when none of the saves can be read

export class App {
  /** @param {HTMLElement} root for the interface @param {HTMLCanvasElement} canvas @param {ImageData} earth */
  constructor(root, canvas, earth) {
    this.root = root;
    this.store = new SaveStore();
    this.settings = this.store.settings();
    /** Inside another page, or opened as a file, a link would not lead others back here. */
    this.embedded = window.top !== window.self || location.protocol === 'file:';
    this.#chooseEconomy();

    this.playing = false;
    this.speed = 1; // a test tool can raise it
    this.slot = 0;
    this.view = new WorldView(canvas, earth);
    this.sound = new Sound();
    this.haptics = new Haptics();
    this.panels = new Panels(this);
    this.hud = new Hud(this);
    this.labels = new Labels(this);
    this.pins = new Pins(this);
    this.globe = new Globe(this);
    this.trip = new Trip(this);
    this.film = new Film(this);
    this.compass = new Compass(this);
    this.reveal = new Reveal(this);
    this.news = new News(this);
    this.hints = new Hints(this);
    this.start = new Start(this);
    this.layout = new Layout(this);
    root.append(this.labels.el, this.hud.el, this.globe.el, this.trip.el, this.film.el);
    this.input = new Input(this, canvas);
    /** Only used with automatic graphics. */
    this.pace = new Pace([
      { apply: () => this.view.setQuality('low'), undo: () => this.view.setQuality('high') },
      { apply: () => this.view.setShadows(false), undo: () => this.view.setShadows(this.settings.shadows) },
    ]);
    this.applySettings();
    this.#listen();
    this.view.resize(window.innerWidth, window.innerHeight);
    this.#open();
  }

  #listen() {
    this.root.addEventListener('click', (e) => {
      if (!e.target.closest('button')) return;
      this.sound.tap();
      this.haptics.tap();
    });
    window.addEventListener('resize', () => {
      this.view.resize(window.innerWidth, window.innerHeight);
      this.layout.update();
      this.film.resize();
    });
    window.addEventListener('hashchange', () => readLink(location.hash) && location.reload());
    document.addEventListener('visibilitychange', () => this.save());
    window.addEventListener('pagehide', () => this.save());
  }

  /** A reload carries on where you were: handy while you edit the numbers. */
  #open() {
    const { rig } = this.view;
    const slot = this.fromLink ? null : this.store.playing;
    this.store.playing = null; // so a save that does not open can never lock you out
    if (slot === null || !this.resume(slot)) this.toMenu();
    rig.cover(rig.covered, true);
  }

  // ── Planets and saves ─────────────────────────────────────────────────

  /**
   * @param {{divisions:number, seed:number, thresholds?:object, start?:object}} planet
   * @param {object} [saved] a game to go on with
   */
  loadPlanet({ divisions, seed, thresholds = economy.world, start }, saved) {
    if (this.sphere?.divisions !== divisions) this.sphere = new Hexasphere(divisions);
    this.world = generateWorld(this.sphere, seed, thresholds);
    this.view.setWorld(this.sphere, this.world);
    this.startAt(start, saved);
  }

  /**
   * Show a game on this planet. It only runs while `playing` is true.
   * @param {{lat:number, lon:number}} [start] where to begin
   */
  startAt(start, saved) {
    const { sphere, world } = this;
    const home = saved?.tutorial?.home;
    const game = this.game = new Game({ sphere, world, econ: economy, clock: new Clock(), start, home });
    if (saved) game.load(saved);
    this.walker = new Walker(game, saved ? game.here : game.tutorial.home);
    if (saved?.walker) this.walker.load(saved.walker);
    this.walker.northUp = this.settings.north;
    for (const part of [this.view, this.compass, this.trip]) part.attach(game);
  }

  #enter() {
    const { game, hud, labels, pins, reveal, news, hints, sound, haptics } = this;
    this.start.hide();
    this.film.close({ play: true });
    this.panels.close({ keepFocus: true });
    for (const part of [hud, labels, pins, reveal, news, hints, sound, haptics]) part.attach(game);
    game.on('levelup', ({ partner, quiet }) => !quiet && this.#showReach(partner));
    this.playing = this.view.inside = true;
    this.speed = 1;
    this.sinceSave = 0;
    this.globe.leave();
    document.activeElement?.blur?.();
  }

  begin(slot, planet) {
    this.loadPlanet(planet);
    this.slot = slot;
    this.#enter();
    this.save();
  }

  /** @returns {boolean} false when there is nothing to resume */
  resume(slot) {
    const save = this.store.read(slot);
    if (!save?.data) return false;
    this.loadPlanet(save.data, save.data);
    this.slot = slot;
    this.#enter();
    return true;
  }

  save() {
    if (!this.playing) return;
    this.sinceSave = 0;
    this.game.walker = this.walker;
    this.store.write(this.slot, this.game);
    this.store.playing = this.slot;
  }

  toMenu() {
    this.save();
    if (this.playing) this.view.rig.closer = 1; // the whole planet again
    this.playing = this.view.inside = false;
    this.store.playing = null;
    this.film.close({ play: true });
    this.panels.close({ keepFocus: true });
    this.reveal.close();
    const saves = Array.from({ length: SLOTS }, (_, i) => this.store.read(i)).filter(Boolean);
    const [latest] = saves.filter((s) => s.data).sort((a, b) => b.savedAt - a.savedAt);
    if (latest) this.loadPlanet(latest.data, latest.data);
    else if (saves.length) this.loadPlanet(DEMO);
    this.view.rig.globe = true;
    this.globe.compare(false);
    this.globe.showPins(true);
    this.start.show(!saves.length); // the first time you go straight to the planet you will play on
  }

  // ── Settings ──────────────────────────────────────────────────────────

  saveSettings() {
    this.store.saveSettings(this.settings);
  }
  applySettings() {
    const { sound, vibration, motion, shadows, north, quality, time } = this.settings;
    this.sound.on = sound;
    this.haptics.on = vibration;
    setCalm(!motion);
    this.view.setShadows(shadows);
    this.view.setQuality(quality === 'low' ? 'low' : 'high');
    this.view.daytime.always = ALWAYS[time] ?? null;
    if (this.walker) this.walker.northUp = north;
    this.pace.restart();
    this.saveSettings();
  }

  /** The numbers of a link, your own, or the standard ones. */
  #chooseEconomy() {
    this.fromLink = readLink(location.hash);
    const own = this.settings.economy;
    applyChanges(this.fromLink?.changes ?? own ?? OUR_CHANGES);
    this.keepEconomy();
    // opening someone's link must not cost you your own numbers
    if (own && JSON.stringify(own) !== JSON.stringify(this.settings.economy)) this.settings.ownEconomy = own;
  }
  /** Remember the numbers in use. The standard ones are not stored, so an edit of economy.js reaches everyone. */
  keepEconomy() {
    const changes = getChanges();
    this.settings.economy = differences(changes) ? changes : null;
    this.saveSettings();
  }
  /** Stop using the numbers of a link, or your own. */
  useEconomy(changes = OUR_CHANGES) {
    applyChanges(changes);
    delete this.settings.ownEconomy;
    this.fromLink = null;
    this.keepEconomy();
  }

  // ── What you can do ───────────────────────────────────────────────────

  /** @param {string} id of a button, see situation.js */
  act(id) {
    const { game, walker, panels } = this;
    if (!this.playing) return;
    const actions = {
      photo: () => game.wildlife.photograph(),
      meet: () => this.meet(game.wild.waiting(walker.tile)?.tile),
      talk: () => this.talk(game.talks.near(walker.tile)),
      guardian: () => game.guardians.claim(game.guardians.readyAt(walker.tile)),
      liberate: () => game.farms.liberate(game.farms.payable()),
      build: () => panels.open('build'),
      activism: () => panels.open('activism'),
    };
    actions[id]();
  }

  /** Photograph the animal in a wild place. */
  meet(tile) {
    if (this.game.wild.photograph(tile)) this.compass.stop(tile);
  }

  canTalk(who) {
    return !this.walker.flying && this.trip.steps(who.tile) <= REACH + 0.5;
  }
  /** Talk with somebody, also when you did before. To whom is further away you go first. */
  talk(who) {
    if (!who) return;
    if (!this.canTalk(who)) return this.trip.goTo(who.tile);
    const { hud, panels, view, walker } = this;
    walker.auto = false;
    if (!walker.moving) walker.lookAt(view.characters.at(who).normalize().toArray());
    hud.notes.drop('message'); // it said who wants to talk
    panels.open('talk', { id: who.id });
  }

  autoWalk() {
    const { game, walker } = this;
    if (walker.auto) walker.auto = false;
    else walker.startAuto();
    if (walker.auto) game.emit('autowalk');
  }
  fly() {
    const { walker } = this;
    if (!this.game.vehicles.has('plane')) return;
    walker.flying = !walker.flying;
    walker.auto = false;
  }

  /** A Partner grew: step back for a moment, to see how far your influence reaches now. */
  #showReach({ reach }) {
    if (this.panels.name) return;
    const { spacing, radius } = this.sphere;
    const stay = Math.min(1.5, 0.5 + 0.25 * reach); // as in Unity
    this.view.rig.lookAround((reach + 0.5) * spacing * radius, Math.max(stay, this.reveal.wait));
  }

  // ── Every frame ───────────────────────────────────────────────────────

  #play(dt) {
    const { game, globe, input, trip, walker } = this;
    input.update(dt);
    const want = globe.open || trip.open ? { x: 0, y: 0 } : input.read();
    for (let i = 0; i < this.speed; i++) {
      walker.update(dt, want);
      game.update(dt, {
        tile: walker.tile,
        touching: walker.touching(),
        flying: walker.flying,
        moving: walker.moving,
        auto: walker.auto,
        light: this.view.daytime.forPhotos,
      });
    }
    game.clock.ahead += (this.speed - 1) * dt * 1000; // nature keeps up with the test tool
    trip.update(dt);
    this.sinceSave += dt;
    if (this.sinceSave > AUTOSAVE) this.save();
  }

  frame(dt) {
    const { film, globe, hud, panels, playing, view } = this;
    if (film.open) { // it covers the world, which waits
      film.update(dt);
      return drawPictures();
    }
    if (playing && !panels.content?.pauses) this.#play(dt);
    if (playing && !globe.open) this.sound.night(dt, view.daytime.light.lamps);
    if (panels.name) view.rig.shake = 0; // the world keeps still behind a menu
    view.update(dt, this.walker, playing ? this.compass.read(dt) : {});
    hud.el.classList.toggle('away', !playing);
    hud.el.classList.toggle('globe', globe.open);
    this.pins.update();
    globe.update();
    drawPictures();
    if (playing) for (const part of [hud, this.labels, panels, this.reveal, this.news, this.hints]) part.update(dt);
    else this.start.update();
  }
}
