/** One look at the whole planet, after the tutorial. */
import { h, button } from '../kit/dom.js';
import { approx } from '../kit/format.js';
import { sourceLine, toggle } from '../kit/parts.js';
import { LIVESTOCK } from '../../config/facts.js';

const ENJOY = 2.3; // seconds for the moment itself, when there is no level that shows it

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
      if (done && !skipped && !game.levels.on) this.wait = ENJOY;
    });
  }

  update(dt) {
    if (this.wait <= 0) return;
    this.wait -= dt;
    if (this.wait <= 0) this.show();
  }

  show() {
    const { app } = this;
    app.panels.close();
    app.hud.notes.clear();
    app.globe.look();
    const go = button('Keep playing', { tone: 'go', icon: 'play', onclick: () => app.globe.leave() });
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
      toggle('Show all farmland together', false, (on) => app.globe.compare(on)),
      go,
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
    this.app.hud.tools.bounce('planet'); // where you find it again
  }
}
