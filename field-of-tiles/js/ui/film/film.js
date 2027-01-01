/** Film rolls, on the whole screen: tear one open, pull out the film, and see it in your photobook. The game waits. */
import { h, button, plainButton, put } from '../kit/dom.js';
import { Book } from './book.js';
import { Develop } from './develop.js';
import { Tear } from './tear.js';

export class Film {
  constructor(app) {
    this.app = app;
    this.title = h('h2', { tabindex: '-1' });
    this.note = h('p.small');
    this.room = h('div.stage');
    this.foot = h('footer');
    this.el = h(
      'section.film',
      { hidden: true, role: 'dialog', 'aria-modal': 'true' },
      h('header', {}, h('div', {}, this.title, this.note), plainButton('close', 'Close', () => this.close())),
      this.room,
      this.foot,
    );
    this.scene = null;
    this.last = null; // who was on the last photo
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
    put(this.note, scene.note);
    this.room.replaceChildren(scene.body);
    put(this.foot, scene.foot, buttons);
    scene.resize?.();
    scene.update(0);
    (this.foot.querySelector('.btn.go') ?? this.title).focus({ preventScroll: true });
  }

  // ── What you can do ───────────────────────────────────────────────────

  /** Open one from your bag. Its photos are yours as soon as it is torn, whatever happens after that. */
  tear(roll) {
    const { app } = this, { game: { rolls }, haptics, sound } = app, what = rolls.look(roll);
    if (!what) return;
    this.#show('pouched', new Tear(what, { sound, haptics, done: () => {
      const opened = rolls.open(what);
      app.save();
      this.#develop(opened);
    } }));
  }

  #develop(roll) {
    const { haptics, sound } = this.app, done = () => this.#stick(roll);
    this.last = roll.photos.at(-1).species.id;
    this.#show('dark', new Develop(roll, { sound, haptics, done }),
      [button('Show all', { tone: 'quiet', onclick: done })]);
  }

  #stick(roll) {
    const { game: { levels, rolls, wildlife }, haptics, panels, sound } = this.app;
    const album = wildlife.totals([wildlife.regions.get(roll.region)]), reward = levels.known(roll.reward);
    const more = rolls.bag.length > 0, inside = panels.name === 'animals';
    this.#show('book', new Book({ ...roll, reward }, album, { sound, haptics }), [
      more
        ? button('Next roll', { icon: 'film', tone: 'go', onclick: () => this.tear() })
        : button('Continue', { tone: 'go', onclick: () => this.close() }),
      !inside && button('See your photobook', { tone: 'quiet', onclick: () => this.#browse() }),
    ]);
  }

  #browse() {
    this.close();
    this.app.panels.open('animals', { tab: 'photos', at: this.last });
  }

  /** @param {{play?:boolean}} [o] go back to the world, not to the menu you came from */
  close({ play = false } = {}) {
    if (!this.scene) return;
    const { hud, panels, root } = this.app;
    this.scene = null;
    for (const el of root.children) el.inert = false;
    this.el.hidden = true;
    this.room.replaceChildren();
    this.foot.replaceChildren();
    if (play) panels.close({ keepFocus: true });
    else if (panels.name === 'animals') panels.open('animals', { tab: 'photos', at: this.last });
    else if (this.before?.isConnected) this.before.focus({ preventScroll: true });
    if (!panels.name) hud.tools.bounce('animals'); // where the photos are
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
