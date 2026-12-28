/** Starts the game and connects the rules (js/sim), the world (js/view) and the interface (js/ui). */
import { Hexasphere } from './sim/hexasphere.js';
import { generateWorld } from './sim/worldgen.js';
import { Game } from './sim/game.js';
import { Walker } from './sim/walker.js';
import { SaveStore } from './sim/save.js';
import { Clock } from './sim/clock.js';
import { STATE } from './sim/states.js';
import { OUR_CHANGES, applyChanges, differences, economy, getChanges } from './config/economy.js';
import { WorldView } from './view/scene.js';
import { doorstep } from './view/creatures.js';
import { Pace } from './view/pace.js';
import { Hud } from './ui/hud.js';
import { Labels } from './ui/labels.js';
import { Pins } from './ui/pins.js';
import { Hints } from './ui/hints.js';
import { Panels } from './ui/panels.js';
import { Start } from './ui/start.js';
import { Sound } from './ui/sound.js';
import { Input } from './ui/input.js';
import { readLink } from './ui/share.js';
import { amount, button, h, show } from './ui/dom.js';

/** Phones, with the same queries as in style.css. Upright, a menu comes from below instead of at the side. */
const UPRIGHT = matchMedia('(max-width: 719px) and (orientation: portrait)');
const LOW = matchMedia('(max-height: 520px) and (orientation: landscape)');
const PORTRAIT = matchMedia('(orientation: portrait)'); // also tablets: the title screen is below the globe
const AUTOSAVE = 10; // seconds
const TAP_REACH = 6; // steps away from the player that can still be tapped
const DEMO_SEED = 4; // the planet behind the title screen when none of the saves can be read
const TURNING = -0.05; // the globe on the title screen, in radians per second
const WALK = 30, VISIT = 12; // steps: up to here an arrow shows the way to one of your places, or to somebody. Further away you fly there
const FLIGHT = 2.4; // seconds
const LONG = 30 * 60; // seconds away after which you first see what happened

async function loadEarth() {
  const image = new Image();
  // Not image.decode(): that waits forever while the page is in a background tab.
  await new Promise((done, fail) => {
    image.onload = done;
    image.onerror = () => fail(new Error('assets/earth.jpg is missing'));
    image.src = 'assets/earth.jpg';
  });
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0);
  return g.getImageData(0, 0, canvas.width, canvas.height);
}

class App {
  constructor(root, canvas, earth) {
    this.root = root;
    this.store = new SaveStore();
    this.settings = this.store.settings();
    /** Inside another page, or opened as a file, a link would not lead others back here. */
    this.embedded = window.top !== window.self || location.protocol === 'file:';
    this.fromLink = readLink(location.hash);
    const own = this.settings.economy;
    applyChanges(this.fromLink?.changes ?? own ?? OUR_CHANGES);
    this.keepEconomy();
    // Opening someone's link must not cost you your own numbers.
    if (own && JSON.stringify(own) !== JSON.stringify(this.settings.economy)) this.settings.ownEconomy = own;

    this.playing = false;
    this.speed = 1;
    this.slot = 0;
    this.view = new WorldView(canvas, earth);
    this.sound = new Sound();
    this.panels = new Panels(this);
    this.hud = new Hud(this);
    this.labels = new Labels(this);
    this.pins = new Pins(this);
    this.hints = new Hints(this);
    this.anywhere = button('Go anywhere', { tone: 'light', icon: 'travel', onclick: () => this.panels.open('travel') });
    this.back = h('div.backto', { hidden: true }, button('Back to Wolfer', { tone: 'light', onclick: () => this.globe(false) }), this.anywhere);
    root.append(this.labels.el, this.pins.el, this.hud.el, this.back);
    this.input = new Input(this, canvas);
    this.start = new Start(this);
    /** Only used with automatic graphics. */
    this.pace = new Pace([
      { apply: () => this.view.setQuality('low'), undo: () => this.view.setQuality('high') },
      { apply: () => this.view.setShadows(false), undo: () => this.view.setShadows(this.settings.shadows) },
    ]);
    this.applySettings();
    root.addEventListener('click', (e) => e.target.closest('button') && this.sound.tap());
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('hashchange', () => readLink(location.hash) && location.reload());
    for (const [target, type] of [[document, 'visibilitychange'], [window, 'pagehide']]) target.addEventListener(type, () => this.save());
    this.view.resize(window.innerWidth, window.innerHeight);
    // A reload carries on where you were: handy while you edit the numbers.
    const slot = this.fromLink ? null : this.store.playing;
    this.store.playing = null; // so a save that does not open can never lock you out
    if (slot === null || !this.resume(slot)) this.toMenu();
    Object.assign(this.view.rig.coveredNow, this.view.rig.covered); // start in place, without sliding
  }

  // ── Planets and saves ─────────────────────────────────────────────────

  /** @param {{divisions:number, seed:number, thresholds?:object, start?:object}} planet @param {object} [saved] a game to go on with */
  loadPlanet({ divisions, seed, thresholds = economy.world, start }, saved) {
    if (this.sphere?.divisions !== divisions) this.sphere = new Hexasphere(divisions);
    this.world = generateWorld(this.sphere, seed, thresholds);
    this.view.setWorld(this.sphere, this.world);
    this.startAt(start, saved);
  }

  /** Show a game on this planet. It only runs while `playing` is true. @param {{lat:number, lon:number}} [start] where to begin */
  startAt(start, saved) {
    const { sphere, world } = this;
    const game = this.game = new Game({ sphere, world, econ: economy, clock: new Clock(), start });
    if (saved) game.load(saved);
    this.walker = new Walker(game, saved ? game.here : game.tutorial.home);
    if (saved?.walker) this.walker.load(saved.walker);
    this.view.attach(game);
    this.markTimer = 0;
    this.guide = -1; // a tile the arrow leads to
    this.trip = null; // { tile, left } while flying there
  }

  #enter() {
    const { game } = this;
    this.start.hide();
    this.panels.close({ keepFocus: true });
    for (const part of [this.hud, this.labels, this.pins, this.hints, this.sound]) part.attach(game);
    game.on('levelup', ({ partner, quiet }) => !quiet && this.game === game && this.#showReach(partner));
    game.on('today', (e) => this.game === game && this.#greet(e));
    this.playing = true;
    this.speed = 1;
    this.sinceSave = 0;
    this.globe(false);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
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
    this.playing = false;
    this.store.playing = null;
    this.panels.close({ keepFocus: true });
    this.hints.closeReveal();
    const saves = [0, 1, 2].map((i) => this.store.read(i)).filter(Boolean).sort((a, b) => b.savedAt - a.savedAt);
    const data = saves.find((s) => s.data)?.data;
    if (data) this.loadPlanet(data, data);
    else if (saves.length) this.loadPlanet({ divisions: 90, seed: DEMO_SEED });
    this.view.rig.globe = true;
    this.compare(false);
    this.start.show(!saves.length); // the first time you go straight to the planet you will play on
  }

  // ── Settings ──────────────────────────────────────────────────────────

  saveSettings() {
    this.store.saveSettings(this.settings);
  }
  applySettings() {
    this.sound.on = this.settings.sound;
    this.view.setShadows(this.settings.shadows);
    this.view.setQuality(this.settings.quality === 'low' ? 'low' : 'high');
    this.pace.restart();
    this.saveSettings();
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

  // ── Actions ───────────────────────────────────────────────────────────

  act(id) {
    const { game, walker } = this;
    if (!this.playing) return;
    if (id === 'photo') game.wildlife.photograph();
    else if (id === 'meet') this.meet(game.wild.waiting(walker.tile)?.tile);
    else if (id === 'talk') this.talk(game.talks.near(walker.tile));
    else if (id === 'guardian') game.guardians.claim(game.guardians.readyAt(walker.tile));
    else if (id === 'liberate') this.liberate('now');
    else this.panels.open(id); // build, board
  }
  liberate(how) {
    const { game } = this;
    game.liberate(how === 'now' ? game.payable() : game.readyNear(), how);
  }
  /** Photograph the animal in a wild place. */
  meet(tile) {
    if (this.game.wild.photograph(tile) && this.guide === tile) this.guide = -1;
  }
  /** Talk with a farmer, or show the way first. Who you met before tells it again. */
  talk(who) {
    const { sphere, walker } = this;
    if (!who) return;
    if (walker.flying || sphere.angleBetween(walker.tile, who.tile) > sphere.spacing * (TAP_REACH + 0.5)) {
      this.guide = who.tile;
      return;
    }
    walker.auto = false;
    this.hud.notes.querySelector('.note:not(.tip)')?.remove(); // it said who wants to talk
    this.panels.open('talk', { id: who.id });
  }
  visit(tile) {
    this.goTo(tile, VISIT);
  }
  /** Show the way to a tile, or fly there when it is far. */
  goTo(tile, walk = WALK) {
    const { sphere, walker, view: { rig } } = this;
    this.panels.close({ keepFocus: true });
    this.globe(false);
    walker.flying = walker.auto = false;
    if (sphere.angleBetween(walker.tile, tile) < sphere.spacing * walk) {
      this.guide = tile;
      return;
    }
    rig.globe = true;
    rig.face(...sphere.latLon(tile));
    this.trip = { tile, left: FLIGHT };
  }
  #travel(dt) {
    if (!this.trip || (this.trip.left -= dt) > 0) return;
    const { game, walker, trip: { tile } } = this;
    this.trip = null;
    walker.place(game.nearest(tile, (t) => t !== tile && game.isOpen(t), 4) ?? tile);
    this.guide = tile; // the last steps
    this.globe(false);
  }
  autoWalk() {
    if (this.walker.auto) this.walker.auto = false;
    else this.walker.startAuto();
  }
  fly() {
    if (!this.game.vehicles.has('plane')) return;
    this.walker.flying = !this.walker.flying;
    this.walker.auto = false;
  }

  /** @param {boolean} on @param {{quiet?:boolean}} o quiet = without opening the data panel */
  globe(on = !this.view.rig.globe, { quiet = false } = {}) {
    const { rig } = this.view;
    rig.globe = on;
    if (!on) {
      this.compare(false);
      this.hints.closeReveal();
      if (this.panels.name === 'data') this.panels.close();
    } else if (!quiet && this.panels.name !== 'data') this.panels.open('data');
  }
  /** Show all farmland as one block. It covers about as much as North and South America. */
  compare(on) {
    const { rig } = this.view;
    this.view.compareWanted = on ? 1 : 0;
    if (on) rig.face(8, -84);
    else if (this.playing) rig.face(...this.sphere.latLon(this.walker.tile));
    rig.idleSpin = on || this.playing || this.start.choosing ? 0 : TURNING;
  }
  zoom(factor) {
    const { rig } = this.view;
    if (!this.playing) return;
    const before = rig.globe;
    rig.zoom(factor);
    if (rig.globe !== before) this.globe(rig.globe, { quiet: true });
  }

  /** Back after a while, or on a new day: see what happened. A short break only gets a message. */
  #greet({ isNew, seconds, gain }) {
    const { panels, hints, view, game } = this;
    const free = !panels.name && !hints.reveal && !view.rig.globe;
    if (free && this.settings.greet && (seconds >= LONG || (isNew && game.days.count > 1))) {
      this.hud.notes.replaceChildren(); // the menu tells it all
      panels.open('today');
    } else if (Object.keys(gain).length) this.hud.note(['While you were away ', ...Object.entries(gain).map(([type, n]) => amount(type, n, { sign: true }))], { icon: 'today', seconds: 6 });
  }

  /** A Partner grew: step back for a moment, to see how far your influence reaches now. */
  #showReach({ reach }) {
    if (this.panels.name) return;
    const { spacing, radius } = this.sphere;
    const stay = Math.min(1.5, 0.5 + 0.25 * reach); // as in Unity
    this.view.rig.lookAround((reach + 0.5) * spacing * radius, Math.max(stay, this.hints.revealIn));
  }

  /** A tap on the world: animals first, then the tile itself. */
  tap(x, y) {
    const { game, view, walker } = this;
    if (!this.playing) this.start.tap(x, y);
    if (!this.playing || view.rig.globe) return;
    const person = walker.flying ? null : this.#personAt(x, y);
    if (person) return this.talk(person);
    const tile = view.pick(x, y);
    if (tile < 0) return;
    const { sphere } = game;
    const steps = Math.round(sphere.angleBetween(tile, walker.tile) / sphere.spacing);
    const { subject } = game.wildlife;
    if (subject && (tile === subject.tile || sphere.neighboursOf(subject.tile).includes(tile))) return this.act('photo');
    if (steps > TAP_REACH || walker.flying) return;
    if (game.wild.places.get(tile)?.guest) return this.meet(tile);
    const who = game.talks.people.find((p) => p.tile === tile);
    if (who) return this.talk(who);
    const guardian = game.guardians.readyAt(tile);
    if (guardian && tile === guardian.tile) game.guardians.claim(guardian);
    else if (game.state[tile] === STATE.READY) game.liberate([tile]);
    else if (game.state[tile] === STATE.FARMED) game.work(tile);
  }

  /** The farmer you tap on. They are taller than their tile, so this looks at the screen instead of the ground. */
  #personAt(x, y) {
    const { game, view, sphere, walker } = this;
    return game.talks.people.find(({ tile }) => {
      if (sphere.angleBetween(tile, walker.tile) > sphere.spacing * (TAP_REACH + 0.5)) return false;
      const [feet, head] = [0, 2.7].map((height) => view.project(doorstep(view.place, tile, height)));
      return feet.visible && Math.hypot(x - (feet.x + head.x) / 2, y - (feet.y + head.y) / 2) < Math.hypot(feet.x - head.x, feet.y - head.y) * 0.6;
    });
  }

  /** @returns {boolean} true when the key did something */
  key(code) {
    if (code === 'Escape') {
      if (this.panels.name) this.panels.close();
      else if (this.view.rig.globe && this.playing) this.globe(false);
      else if (this.playing) this.panels.open('settings');
      return true;
    }
    const { game } = this;
    if (!this.playing) return false;
    const main = this.hud.current?.find((b) => b.key !== 'P' && b.key !== 'G' && !b.disabled) ?? this.hud.current?.[0];
    const run = {
      KeyE: () => main && this.act(main.id), Space: () => main && this.act(main.id), Enter: () => main && this.act(main.id),
      KeyB: () => (this.#has('build') ? this.act('build') : this.hints.wildLand(true)), KeyT: () => this.#has('board') && this.act('board'), KeyG: () => this.#has('talk') && this.act('talk'), KeyP: () => this.act(this.#has('meet') ? 'meet' : 'photo'), KeyN: () => game.days.count && this.panels.toggle('today'),
      KeyQ: () => this.autoWalk(), KeyF: () => this.fly(), KeyM: () => this.globe(), KeyV: () => game.tutorial.done && this.panels.toggle('travel'), KeyL: () => this.panels.toggle('lab'),
      KeyC: () => this.panels.toggle('codex'), KeyR: () => this.panels.toggle('rescued'), KeyH: () => this.panels.toggle('shop'), Help: () => this.panels.toggle('help'),
      Equal: () => this.zoom(0.8), Minus: () => this.zoom(1.25),
    }[code];
    run?.();
    return Boolean(run);
  }
  #has(id) {
    return this.hud.current?.some((b) => b.id === id);
  }

  async copy(text, control) {
    const label = control.querySelector('span');
    const before = label.dataset.text ?? label.textContent;
    label.dataset.text = before;
    try {
      await navigator.clipboard.writeText(text);
      label.textContent = 'Copied';
    } catch {
      // Clipboard blocked: show the text so it can be copied by hand.
      const area = h('textarea', { rows: 4, readonly: true, 'aria-label': 'Copy this text' });
      area.value = text;
      control.closest('.row, .inside')?.after(area);
      area.select();
      label.textContent = 'Press Ctrl or ⌘ + C';
    }
    setTimeout(() => { label.textContent = before; }, 2500);
  }

  // ── Test tools ────────────────────────────────────────────────────────

  travel(region) {
    const { game } = this;
    const from = game.sphere.tileAtLatLon(region.lat, region.lon);
    this.walker.place(game.nearest(from, (t) => game.isOpen(t), 60) ?? from);
    this.walker.flying = false;
  }
  /** As if you closed the game for a while. */
  skip(hours) {
    this.game.clock.skip(hours);
    this.panels.close({ keepFocus: true });
  }
  finishFarms() {
    const { game } = this;
    for (const t of [this.walker.tile, ...game.sphere.within(this.walker.tile, 12)]) {
      for (let i = 0; i < 200 && game.canChange(t); i++) game.work(t);
    }
  }

  // ── Every frame ───────────────────────────────────────────────────────

  resize() {
    this.view.resize(window.innerWidth, window.innerHeight);
    this.layout();
  }

  /** Keep the player, or the globe, in the part of the screen that nothing covers. */
  layout() {
    const wide = !UPRIGHT.matches, low = LOW.matches;
    const covered = { left: 0, right: 0, bottom: 0 };
    const panel = this.panels.el, card = this.hints.reveal, menu = this.start.el;
    const beside = this.panels.content?.brief && this.panels.name !== 'talk' && window.innerWidth >= 1200; // a small pop-up fits next to everything else, but you want to see who you talk with
    if (panel && wide && !beside) covered.right = panel.offsetWidth + 12;
    this.root.style.setProperty('--covered', `${covered.right}px`); // moves the goal, the card and the buttons aside
    if (card) card.hidden = Boolean(panel) && (low || !wide); // a small screen shows one of the two
    if (panel && !wide) covered.bottom = panel.offsetHeight * 0.92;
    else if (card && wide && low) covered.left = card.offsetLeft + card.offsetWidth;
    else if (card) covered.bottom = card.offsetHeight * 0.9;
    else if (menu.isConnected && !PORTRAIT.matches) covered.left = menu.offsetLeft + menu.offsetWidth;
    else if (menu.isConnected) covered.bottom = Math.min(0.7 * window.innerHeight, window.innerHeight - (menu.firstElementChild?.offsetTop ?? 0));
    Object.assign(this.view.rig.covered, covered);
    this.input.keepClear(!panel ? {} : wide ? { right: covered.right } : { bottom: panel.offsetHeight });
    const free = window.innerWidth - covered.right;
    this.cramped = Boolean(panel) && (!wide || free < 480); // a menu leaves little of the world
    this.wide = wide;
    const { classList } = this.hud.el;
    classList.toggle('open', Boolean(panel));
    classList.toggle('tight', free < 900);
    classList.toggle('cramped', this.cramped);
  }

  /** Tiles the ground markers point at. */
  #signs(dt) {
    const { game, walker } = this;
    const goal = game.tutorial.goal();
    if (goal) return { goal: goal.target, target: goal.target };
    if (this.guide >= 0) {
      if (game.sphere.angleBetween(walker.tile, this.guide) > game.sphere.spacing * 1.5) return { goal: this.guide, target: this.guide };
      this.guide = -1;
    }
    this.markTimer -= dt;
    if (this.markTimer <= 0) {
      this.markTimer = 0.4;
      const near = (test, steps) => game.nearest(walker.tile, test, steps);
      this.target = near((t) => game.state[t] === STATE.READY, 5) ?? near((t) => game.canChange(t), 12) ?? -1;
    }
    return { target: walker.flying ? -1 : this.target };
  }

  frame(dt) {
    const { game, walker, view } = this;
    const paused = !this.playing || this.panels.name === 'settings';
    if (!paused) {
      this.input.update(dt);
      const want = view.rig.globe ? { x: 0, y: 0 } : this.input.read();
      for (let i = 0; i < this.speed; i++) {
        walker.update(dt, want);
        game.update(dt, { tile: walker.tile, touching: walker.touching(), flying: walker.flying, autoWalking: walker.auto && walker.moving });
      }
      game.clock.ahead += (this.speed - 1) * dt * 1000; // nature keeps up with the test tool
      this.#travel(dt);
      this.sinceSave += dt;
      if (this.sinceSave > AUTOSAVE) this.save();
    }
    if (this.panels.name) view.rig.shake = 0; // the world keeps still behind a menu
    view.update(dt, walker, this.playing ? this.#signs(dt) : {});
    const { globe } = view.rig;
    this.hud.el.classList.toggle('away', !this.playing);
    this.hud.el.classList.toggle('globe', globe);
    show(this.labels.el, this.playing);
    show(this.back, this.playing && globe && !this.hints.reveal && !this.trip);
    show(this.anywhere, game.tutorial.done);
    this.pins.update();
    if (!this.playing) return;
    this.hud.update(dt);
    this.labels.update(dt);
    this.panels.update(dt);
    this.hints.update(dt);
  }
}

const root = document.getElementById('ui');
try {
  const app = new App(root, document.getElementById('world'), await loadEarth());
  document.getElementById('boot')?.remove();
  window.fieldOfTiles = app; // handy in the browser console
  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    if (app.settings.quality === 'auto' && !document.hidden) app.pace.add(ms);
    app.frame(Math.min(0.05, Math.max(0, ms / 1000)));
  };
  requestAnimationFrame(loop);
} catch (error) {
  console.error(error);
  const boot = document.getElementById('boot');
  if (boot) boot.textContent = 'The planet could not be drawn. This game needs WebGL 2 and an internet connection for three.js.';
}
