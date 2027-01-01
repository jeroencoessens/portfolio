/** Film rolls, on the whole screen: tear one open, see what it asks for, and develop it. The game waits. */
import { h, button } from './dom.js';
import { plural } from './format.js';
import { Develop } from './film/develop.js';
import { Table } from './film/table.js';
import { Tear } from './film/tear.js';
import { Wishes } from './film/wishes.js';
import { icon } from './icons.js';
import { going } from './menus/cards.js';

const LIGHT = { night: 'Wait for the night', golden: 'Wait for golden light' };

export class Film {
  constructor(app) {
    this.app = app;
    this.title = h('h2', { tabindex: '-1' });
    this.note = h('p.small');
    this.room = h('div.stage');
    this.foot = h('footer');
    this.shut = button('', { icon: 'close', tone: 'plain', 'aria-label': 'Close', onclick: () => this.close() });
    this.el = h(
      'section.film',
      { hidden: true, role: 'dialog', 'aria-modal': 'true' },
      h('header', {}, h('div', {}, this.title, this.note), this.shut),
      this.room,
      this.foot,
    );
    this.scene = null;
  }

  get open() {
    return Boolean(this.scene);
  }

  /** @param {string} kind for the style sheet @param {any[]} buttons */
  #show(kind, scene, buttons = []) {
    if (!this.scene) this.before = document.activeElement;
    this.scene = scene;
    for (const el of this.app.root.children) el.inert = el !== this.el; // nothing else reacts
    this.el.className = `film ${kind}`;
    this.el.hidden = false;
    this.title.textContent = scene.title;
    this.note.replaceChildren(...[scene.note].flat().filter(Boolean));
    this.room.replaceChildren(scene.body);
    this.foot.replaceChildren(...[scene.foot, ...buttons.flat()].filter(Boolean));
    scene.resize?.();
    scene.update(0);
    (this.foot.querySelector('.btn.go') ?? this.title).focus({ preventScroll: true });
  }

  // ── What you can do ───────────────────────────────────────────────────

  /** The next one from your bag. */
  tear() {
    const { app } = this, { game, sound, haptics } = app;
    if (!game.rolls.canOpen) return;
    this.#show('pouched', new Tear({ sound, haptics, done: () => {
      game.rolls.open();
      app.save();
      this.look(true);
    } }));
  }

  /** The one in your camera. @param {boolean} [fresh] you just opened it */
  look(fresh = false) {
    const { rolls } = this.app.game;
    if (!rolls.current) return;
    const back = () => {
      rolls.putBack();
      this.close();
    };
    this.#show('wishes', new Wishes(this.app.game, fresh), [
      rolls.full ? button('Develop', { icon: 'film', tone: 'go', onclick: () => this.develop() }) : this.#goOn(),
      !rolls.full && button('Put it back', { tone: 'quiet', onclick: back }),
    ]);
  }

  /** Where and when it goes on. */
  #goOn() {
    const { app } = this, { game: { partners, rolls, sphere, wildlife }, view, walker } = app;
    const { region } = wildlife.regions.get(rolls.current.region), { waitsFor } = rolls;
    const play = (run) => () => {
      this.close({ play: true });
      run?.();
    };
    if (wildlife.regionOf(walker.tile).region !== region) {
      const [there] = [...partners.keys()].filter((t) => wildlife.regionOf(t).region === region)
        .sort((a, b) => sphere.steps(walker.tile, a) - sphere.steps(walker.tile, b));
      const { onclick, sign, title } = going(app, there, region.name);
      return button(title, { icon: sign, tone: 'go', onclick: play(onclick) });
    }
    if (waitsFor) {
      const wait = play(() => { view.daytime.until = waitsFor; });
      return button(LIGHT[waitsFor], { icon: waitsFor, tone: 'go', onclick: wait });
    }
    const next = h('p.small', {}, icon('liberate'), `Free ${plural(rolls.next, 'tile')} and one of them comes by`);
    return [!wildlife.subject && next, button('Take photos', { icon: 'photo', tone: 'go', onclick: play() })];
  }

  /** All photos are taken. They are in your album from now on, whatever happens here. */
  develop() {
    const { app } = this, { game, sound, haptics } = app, { levels, rolls, wildlife } = game;
    const roll = rolls.develop();
    if (!roll) return;
    app.save();
    const reward = Object.fromEntries(Object.entries(roll.reward).filter(([type, n]) => n > 0 && levels.has(type)));
    const area = wildlife.regions.get(roll.region), nameOf = (id) => area.species.find((s) => s.id === id).name;
    const album = { name: area.region.name, ...wildlife.totals([area]) };
    const next = rolls.canOpen
      ? button('Next roll', { tone: 'go', onclick: () => this.tear() })
      : button('Continue', { tone: 'go', onclick: () => this.close() });
    const done = () => this.#show('table', new Table({ ...roll, reward }, nameOf, album, { sound, haptics }), [next]);
    const all = button('Show all', { tone: 'quiet', onclick: done });
    this.#show('dark', new Develop(roll, nameOf, { sound, haptics, done }), [all]);
  }

  /** @param {{play?:boolean}} [o] go back to the world, not to the menu you came from */
  close({ play = false } = {}) {
    if (!this.scene) return;
    const { panels, root } = this.app;
    this.scene = null;
    for (const el of root.children) el.inert = false;
    this.el.hidden = true;
    this.room.replaceChildren();
    this.foot.replaceChildren();
    if (play) panels.close({ keepFocus: true });
    else if (panels.name === 'animals') panels.open('animals', { tab: 'photos' });
    else if (this.before?.isConnected) this.before.focus({ preventScroll: true });
  }

  // ── While it is open ──────────────────────────────────────────────────

  update(dt) {
    this.scene.update(dt);
  }
  resize() {
    this.scene?.resize?.();
  }

  /** @param {string} code of the key @returns {boolean} true when it means something */
  key(code) {
    const { scene } = this, go = this.foot.querySelector('.btn.go');
    const next = () => (scene.next ? scene.next() : go?.click());
    const keys = {
      Space: next, Enter: next, KeyE: next, ArrowUp: next, ArrowRight: next,
      ArrowDown: () => scene.previous?.(), ArrowLeft: () => scene.previous?.(),
      Escape: () => scene.putDown?.() || this.close(),
    };
    keys[code]?.();
    return code in keys;
  }
}
