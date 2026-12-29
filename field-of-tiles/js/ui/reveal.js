/** The end of the tutorial: one look at the whole planet. */
import { h, button } from './dom.js';
import { approx } from './format.js';
import { sourceLine } from './parts.js';
import { LIVESTOCK } from '../config/facts.js';

const ENJOY = 2.3; // seconds for the moment itself

export class Reveal {
  constructor(app) {
    this.app = app;
    this.el = null;
    this.wait = 0; // seconds until it opens
  }

  attach(game) {
    this.close();
    this.wait = 0;
    game.on('tutorial', ({ done, skipped }) => {
      if (done && !skipped) this.wait = ENJOY;
    });
  }

  update(dt) {
    if (this.wait <= 0) return;
    this.wait -= dt;
    if (this.wait <= 0) this.#show();
  }

  #show() {
    const { app } = this;
    app.panels.close();
    app.hud.notes.clear();
    app.globe.look();
    let block = false;
    const go = button('Keep playing', { tone: 'go', icon: 'play', onclick: () => app.globe.leave() });
    const compare = button('Show it as one block', { onclick: () => {
      block = !block;
      app.globe.compare(block);
      compare.lastChild.textContent = block ? 'Show where it is' : 'Show it as one block';
    } });
    this.el = h(
      'div.card.reveal',
      { role: 'dialog', 'aria-label': 'The whole planet' },
      h('h2', {}, 'This is what is left'),
      h(
        'p',
        {},
        `Red is land we use for farmed animals: ${approx(LIVESTOCK.km2)} km², ` +
          'about as large as North and South America together.',
      ),
      sourceLine('land'),
      h('div.row', {}, go, compare),
    );
    app.root.append(this.el);
    app.layout.update();
    go.focus({ preventScroll: true });
  }

  close() {
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    this.app.layout.update();
  }
}
