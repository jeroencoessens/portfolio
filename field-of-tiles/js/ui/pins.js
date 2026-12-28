/**
 * The map on the globe. While you play it shows you, and who and what you can go to: farmers, your own
 * places, guardians and big cities. While a trip is on (see trip.js) it shows only where you are and where
 * you go. Before a game it shows the cities to begin in. Names and faces that do not fit become a dot, so
 * there is more to see when you zoom in.
 */
import { h, show } from './dom.js';
import { icon } from './icons.js';
import { picture } from './pictures.js';
import { VEHICLES } from '../config/content.js';

const PARTNERS = 30; // the largest ones. The menu "People and places" lists them per region
const CLOSER = 1.2; // times larger. From here the title screen shows the cities
const DOT = 14; // pixels
const ROUND = 0.87; // two round ones may come this close, because their corners are empty
const EDGE = -0.12; // radians. Closer to the edge of the globe you would not see what a name belongs to

export class Pins {
  constructor(app) {
    this.app = app;
    this.el = h('div.pins', { hidden: true, 'aria-hidden': 'true' }); // the menu "People and places" says the same
    this.pins = null;
    this.map = '';
  }

  attach(game) {
    this.game = game;
    this.#clear();
  }

  #clear() {
    if (!this.pins) return;
    this.pins = null; // made when you look at the globe, so they are always up to date
    this.el.replaceChildren();
  }

  /** What the map is for right now, or nothing. */
  #purpose() {
    const { game, app: { hints, playing, start, trip, view } } = this;
    const { overview, closerNow } = view.rig;
    if (view.compareWanted || overview < (trip.open ? 0.6 : 0.85)) return '';
    if (!playing) return start.choosing ? 'choose' : closerNow > CLOSER ? 'look' : '';
    if (trip.open) return `trip ${trip.tile}`;
    return game.tutorial.done && !hints.reveal ? 'play' : '';
  }

  /** The most important ones first: where they are too close together you see those. */
  #make(map) {
    const { app, game } = this;
    const { atlas, guardians, talks, tutorial } = game;
    const { start, trip, walker } = app;
    const pin = (kind, tile, title, content, { go = () => app.goTo(tile), dot = false } = {}) => {
      const el = h(`button.pin${kind}`, { type: 'button', tabindex: '-1', title, onclick: go, style: { visibility: 'hidden' } }, content);
      this.el.append(el);
      return { el, dot, shape: '', point: app.view.place.position(tile) };
    };
    const you = () => pin('.wolfer', walker.tile, 'You are here', [picture('player', 'wolfer'), h('span', {}, 'You')], { go: () => !trip.open && app.globe(false) });
    const home = (o) => pin('.small.home', tutorial.home, 'Home', icon('home'), o);
    const cities = (go) => atlas.cities.map((c) => pin('.city', c.tile, c.name, c.name, { go: go && (() => go(c)), dot: true }));
    const face = (who) => pin(`.face${who.done ? '.done' : ''}`, who.tile, `${who.name}, ${who.place}`, picture('person', who.look), { dot: true });
    let list;
    if (map === 'choose') list = [home({ go: null }), ...cities((c) => start.choose(c))];
    else if (map === 'look') list = cities((c) => start.from(c));
    else if (trip.open) {
      const { image, sign, where } = trip.place;
      list = [pin('.goal', trip.tile, where, image ? picture(...image) : icon(sign), { go: null }), you()];
    } else {
      list = [
        you(), ...talks.people.filter((who) => !who.done).map(face), home(),
        ...guardians.list.filter((g) => !g.claimed).map((g) => pin(`.small.${g.kind}`, g.tile, `${g.name}: ${VEHICLES[g.vehicle].name}`, icon(g.kind))),
        ...talks.people.filter((who) => who.done).map(face), ...cities(),
        ...atlas.partners.slice(0, PARTNERS).map((p) => pin('.small', p.tile, `Your Partner, ${atlas.where(p.tile)}`, icon('partner'))),
      ];
    }
    // Measure them all together, so the browser lays out the page once.
    for (const p of list) {
      const round = p.el.classList.contains('city') ? 1 : ROUND;
      [p.width, p.height] = [p.el.offsetWidth * round, p.el.offsetHeight * round];
      p.below = p.el.querySelector('span')?.offsetHeight ?? 0; // its name
    }
    return list;
  }

  update() {
    const { app } = this;
    const { view } = app;
    const map = this.#purpose();
    show(this.el, map !== '');
    if (map !== this.map) this.#clear();
    this.map = map;
    if (!map) return;
    if (!this.pins) {
      this.pins = this.#make(map);
      this.wait = 0;
    }
    if (this.wait-- <= 0) {
      this.wait = 30; // frames
      const { hud, back, start, trip, zoomer } = app;
      const title = view.width < view.height ? start.el.children : [start.el]; // beside the globe it takes the whole side
      const menus = trip.open ? [] : [zoomer, ...(app.playing ? [...hud.stats.children, hud.menu, ...back.children] : title)];
      this.menus = menus.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
    }
    const taken = [];
    const fits = ({ x, y }, width, height, gap) => x > width / 2 && x < view.width - width / 2 && y > height / 2 && y < view.height - height / 2
      && !this.menus.some((r) => x > r.left - width / 2 && x < r.right + width / 2 && y > r.top - height / 2 && y < r.bottom + height / 2)
      && !taken.some((o) => Math.abs(o.x - x) < (o.width + width) / 2 + gap && Math.abs(o.y - y) < (o.height + height) / 2 + gap);
    for (const pin of this.pins) {
      const { el, point, width, height } = pin;
      const at = view.project(point, pin.shape ? EDGE : EDGE * 1.3);
      const gap = (shape) => (pin.shape === shape ? 0 : 8); // it needs some room to change, so it never flickers
      const shape = !at.visible ? '' : fits(at, width, height, gap('full')) ? 'full' : pin.dot && fits(at, DOT, DOT, gap('dot') / 2) ? 'dot' : '';
      if (pin.shape !== shape) {
        pin.shape = shape;
        el.style.visibility = shape ? '' : 'hidden';
        el.classList.toggle('dot', shape === 'dot');
      }
      if (!shape) continue;
      taken.push({ x: at.x, y: at.y, width: shape === 'dot' ? DOT : width, height: shape === 'dot' ? DOT : height });
      if (pin.below) taken.push({ x: at.x, y: at.y + height / 2 + pin.below / 2, width, height: pin.below });
      const place = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
      if (place !== pin.place) el.style.transform = pin.place = place;
    }
  }
}
