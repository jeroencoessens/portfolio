/**
 * The map on the globe. While you play it shows who and what you can fly to: farmers, your own places,
 * guardians and big cities. Before a new game it shows the cities to begin in, and a flag at the start.
 */
import { h, show } from './dom.js';
import { icon } from './icons.js';
import { portrait, closeStudio } from '../view/portraits.js';
import { VEHICLES } from '../config/content.js';

const PARTNERS = 30; // the largest ones. The menu "Go anywhere" lists them per region
const ROUND = 0.87; // two round ones may come this close, because their corners are empty
const EDGE = -0.12; // radians. Closer to the edge of the globe you would not see what a name belongs to

export class Pins {
  constructor(app) {
    this.app = app;
    this.el = h('div.pins', { hidden: true, 'aria-hidden': 'true' }); // the menu "Go anywhere" says the same
  }

  attach(game) {
    this.game = game;
    this.#clear();
  }

  #clear() {
    this.pins = null; // made when you look at the globe, so they are always up to date
    this.wait = 0;
    this.el.replaceChildren();
  }

  /** The most important ones first: where they are too close together you see those. */
  #make() {
    const { app, game } = this;
    const { atlas, guardians, talks, tutorial } = game;
    const pin = (kind, tile, title, content, { go = () => app.visit(tile), who } = {}) => {
      const el = h(`button.pin${kind}`, { type: 'button', tabindex: '-1', title, onclick: go }, content);
      this.el.append(el);
      return { el, who, point: app.view.place.position(tile) };
    };
    const home = (o) => pin('', tutorial.home, 'Home', icon('home'), o);
    const city = (c, o) => pin('.city', c.tile, c.name, c.name, o);
    const face = (who) => pin(who.done ? '.done' : '', who.tile, `${who.name}, ${who.place}`, h('img', { alt: '' }), { who });
    const list = app.start.choosing ? [home({ go: null }), ...atlas.cities.map((c) => city(c, { go: () => app.start.choose(c) }))] : [
      ...talks.farmers.filter((f) => !f.done).map(face), home(),
      ...guardians.list.filter((g) => !g.claimed).map((g) => pin(`.small.${g.kind}`, g.tile, `${g.name}: ${VEHICLES[g.vehicle].name}`, icon(g.kind))),
      ...talks.farmers.filter((f) => f.done).map(face),
      ...atlas.cities.map((c) => city(c)),
      ...atlas.partners.slice(0, PARTNERS).map((p) => pin('.small', p.tile, `Your Partner, ${atlas.where(p.tile)}`, icon('partner'))),
    ];
    // Measure them all together, so the browser lays out the page once.
    for (const p of list) [p.width, p.height] = p.el.classList.contains('city') ? [p.el.offsetWidth, p.el.offsetHeight] : [p.el.offsetWidth * ROUND, p.el.offsetHeight * ROUND];
    return list;
  }

  update() {
    const { app, game } = this;
    const { view, start } = app;
    const visible = view.rig.overview > 0.85 && !view.compareWanted && (app.playing ? game.tutorial.done && !app.hints.reveal && !app.trip : start.choosing);
    show(this.el, visible);
    if (!visible) {
      if (this.pins) this.#clear();
      return;
    }
    this.pins ??= this.#make();
    // One picture per frame, so the globe keeps turning.
    const blank = this.pins.find(({ el, who }) => who && !el.firstChild.src);
    if (blank) blank.el.firstChild.src = portrait('person', blank.who.look);
    else if (!this.pins.ready) {
      this.pins.ready = true;
      closeStudio();
    }
    if (this.wait-- <= 0) {
      this.wait = 30; // frames
      const { hud, back, start } = app;
      this.menus = [...(app.playing ? [...hud.stats.children, hud.menu, ...back.children] : start.el.children)].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
    }
    const covered = ({ x, y }, { width, height }) => x < width / 2 || x > view.width - width / 2
      || this.menus.some((r) => x > r.left - width / 2 && x < r.right + width / 2 && y > r.top - height / 2 && y < r.bottom + height / 2);
    const taken = [];
    for (const pin of this.pins) {
      const { el, point, width, height } = pin;
      const at = view.project(point, pin.visible ? EDGE : EDGE * 1.3);
      const gap = pin.visible ? 0 : 8; // a hidden one needs some room to come back, so it never flickers
      const free = at.visible && !covered(at, pin)
        && !taken.some((o) => Math.abs(o.x - at.x) < (o.width + width) / 2 + gap && Math.abs(o.y - at.y) < (o.height + height) / 2 + gap);
      if (pin.visible !== free) {
        pin.visible = free;
        el.style.visibility = free ? '' : 'hidden';
      }
      if (!free) continue;
      taken.push({ x: at.x, y: at.y, width, height });
      const place = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
      if (place !== pin.place) el.style.transform = pin.place = place;
    }
  }
}
