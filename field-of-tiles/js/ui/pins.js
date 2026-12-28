/** On the globe: the faces of the farmers, and the place where you started. Tap one to go there. */
import { h, show } from './dom.js';
import { icon } from './icons.js';
import { portrait, closeStudio } from '../view/portraits.js';

const SIZE = 46; // pixels, as in style.css

export class Pins {
  constructor(app) {
    this.app = app;
    this.el = h('div.pins', { hidden: true, 'aria-hidden': 'true' }); // the menu "Farmers" says the same
  }

  attach(game) {
    this.game = game;
    this.pins = null; // made when you first look at the globe
    this.wait = 0;
    this.el.replaceChildren();
  }

  #make() {
    const { app, game } = this;
    const { view } = app;
    const pin = (tile, title, content, who) => {
      const el = h('button.pin', { type: 'button', tabindex: '-1', title, onclick: () => app.visit(tile) }, content);
      this.el.append(el);
      return { el, who, point: view.place.position(tile) };
    };
    return [
      ...game.talks.farmers.map((who) => pin(who.tile, `${who.name}, ${who.place}`, h('img', { alt: '' }), who)),
      pin(game.tutorial.home, 'Home', icon('home')),
    ];
  }

  update() {
    const { app, game } = this;
    const { view } = app;
    const visible = app.playing && view.rig.overview > 0.85 && game.tutorial.done && !app.hints.reveal && !app.trip && !view.compareWanted;
    show(this.el, visible);
    if (!visible) return;
    this.pins ??= this.#make();
    // One picture per frame, so the globe keeps turning.
    const blank = this.pins.find(({ el, who }) => who && !el.firstChild.src);
    if (blank) blank.el.firstChild.src = portrait('person', blank.who.look);
    else if (!this.pins.ready) {
      this.pins.ready = true;
      closeStudio();
    }
    // Where they are too close together you see the one who still wants to talk.
    if (this.wait-- <= 0) {
      this.wait = 30; // frames
      this.menu = app.hud.menu.getBoundingClientRect(); // hidden, it has no size
    }
    const { menu } = this;
    const under = ({ x, y }) => menu.width > 0 && x > menu.left - SIZE / 2 && x < menu.right + SIZE / 2 && y > menu.top - SIZE / 2 && y < menu.bottom + SIZE / 2;
    const taken = [];
    for (const pin of [...this.pins].sort((a, b) => Boolean(a.who?.done) - Boolean(b.who?.done))) {
      const { el, who, point } = pin;
      const at = view.project(point);
      const gap = pin.visible ? SIZE : SIZE + 8; // a hidden one needs some room to come back, so it never flickers
      const free = at.visible && !under(at) && !taken.some((o) => Math.hypot(o.x - at.x, o.y - at.y) < gap);
      if (pin.visible !== free) {
        pin.visible = free;
        el.style.visibility = free ? '' : 'hidden';
      }
      if (!free) continue;
      taken.push(at);
      if (who && pin.done !== who.done) el.classList.toggle('done', (pin.done = who.done));
      el.style.transform = `translate(${(at.x - SIZE / 2).toFixed(1)}px, ${(at.y - SIZE / 2).toFixed(1)}px)`;
    }
  }
}
