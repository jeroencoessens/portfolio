/** Looking at the whole planet: zooming, the way back, and all farmland as one block. */
import { h, button, show } from './dom.js';
import { icon } from './icons.js';

const TURNING = -0.05; // on the title screen, in radians per second
const STEP = 0.6; // of the buttons
const AROUND = 0.3; // radians. Zooming in this close to Wolfer brings you back to the ground
const AMERICAS = [8, -84]; // all farmland together is about as large
const DEGREES = 180 / Math.PI;

export class Globe {
  constructor(app) {
    this.app = app;
    this.tip = h('p.bar');
    this.back = button('Back to Wolfer', { tone: 'go', icon: 'back', onclick: () => this.leave() });
    this.eye = button('', { icon: 'eye', tone: 'plain', onclick: () => this.showPins(!app.pins.on) });
    this.el = h(
      'div.orbit',
      { hidden: true },
      h('div.back', {}, this.tip, this.back),
      h(
        'div.tools',
        { role: 'group', 'aria-label': 'View' },
        this.eye,
        button('', { icon: 'plus', tone: 'plain', 'aria-label': 'Zoom in', onclick: () => this.zoom(STEP) }),
        button('', { icon: 'minus', tone: 'plain', 'aria-label': 'Zoom out', onclick: () => this.zoom(1 / STEP) }),
      ),
    );
  }

  get open() {
    return this.app.view.rig.globe;
  }

  look() {
    const { rig } = this.app.view;
    rig.globe = true;
    rig.closer = 1;
  }
  leave() {
    const { panels, reveal, view } = this.app;
    view.rig.globe = false;
    this.compare(false);
    this.showPins(true);
    reveal.close();
    if (panels.name === 'data') panels.close();
  }
  toggle() {
    const { game, panels, walker } = this.app;
    if (this.open) this.leave();
    else panels.open('data', { part: game.tutorial.done && game.laws.waiting(walker.tile) ? 'laws' : 'mine' });
  }

  /** People and places on the globe, or only the planet. */
  showPins(on) {
    this.app.pins.on = on;
    this.eye.replaceChildren(icon(on ? 'eye' : 'eyeOff'));
    this.eye.title = on ? 'Hide people and places' : 'Show people and places';
    this.eye.setAttribute('aria-label', this.eye.title);
  }

  /** All farmland as one block, or every farm where it is. */
  compare(on) {
    const { playing, sphere, start, view, walker } = this.app;
    const { rig } = view;
    view.compareWanted = on ? 1 : 0;
    if (on) {
      rig.closer = 1;
      rig.face(...AMERICAS);
    } else if (playing) rig.face(...sphere.latLon(walker.tile));
    rig.idleSpin = on || playing || start.choosing ? 0 : TURNING;
  }
  get comparing() {
    return this.app.view.compareWanted > 0.5;
  }

  /**
   * Zoom around a point of the screen. Far enough out you see the globe, close to Wolfer you land again.
   * @param {number} factor below 1 comes closer
   */
  zoom(factor, x, y) {
    const { playing, sphere, view, walker } = this.app;
    const { rig } = view;
    if (!this.open) {
      if (!playing) return;
      rig.zoom(factor);
      if (this.open) this.look();
      return;
    }
    const tile = x === undefined
      ? sphere.tileAtLatLon(rig.lat * DEGREES, rig.lon * DEGREES)
      : view.pick(x, y);
    const home = playing && !this.comparing && tile >= 0 && sphere.angleBetween(tile, walker.tile) < AROUND;
    const at = home ? walker.tile : tile;
    const moved = rig.closeIn(factor, at < 0 ? undefined : sphere.latLon(at));
    if (!moved && factor < 1 && home) this.leave();
  }

  update() {
    const { game, layout, pins, playing, reveal, settings, trip } = this.app;
    show(this.el, this.open && !reveal.el && !trip.open && !layout.cramped);
    this.el.classList.toggle('title', !playing);
    show(this.back, playing);
    const learning = game.tutorial.done && !settings.hints.includes('globe');
    show(this.tip, pins.on && (playing ? learning : pins.map === 'look'));
    show(this.eye, !pins.on || pins.map !== '');
    const text = playing ? 'Tap a face or place to visit' : 'Tap a city to begin there';
    if (this.tip.textContent !== text) this.tip.textContent = text;
  }
}
