/**
 * The map on the globe. While you play: you, and who and what you can go to. During a trip only where you are and
 * where you go. On the title screen the cities to begin in. What does not fit becomes a dot, so there is more to see
 * when you zoom in.
 */
import { h, show } from '../kit/dom.js';
import { icon } from '../kit/icons.js';
import { picture } from '../kit/pictures.js';
import { VEHICLES } from '../../config/guardians.js';

const PARTNERS = 30; // the largest ones. The travel menu lists them per region
const CLOSER = 1.2; // times larger. From here the title screen shows the cities
const DOT = 14; // pixels, also in world.css
const ROUND = 0.87; // two round ones may come this close, because their corners are empty
const EDGE = -0.12; // radians. Closer to the edge of the globe you would not see what a name belongs to
const GAP = 5, ROOM = 8; // pixels between two pins, and extra before one changes, so it never flickers
const EVERY = 30; // frames between two looks at where the menus are

export class Pins {
  constructor(app) {
    this.app = app;
    this.el = h('div.pins', { hidden: true, 'aria-hidden': 'true' }); // the travel menu says the same
    this.pins = null;
    /** False while you look at the planet alone. */
    this.on = true;
    /** What it is for right now: 'choose' or 'look' on the title screen, 'trip …', 'play', or '' for nothing. */
    this.map = '';
  }

  attach(game) {
    this.game = game;
    this.#clear();
  }
  /** They are made when you look at the globe, so they are always up to date. */
  #clear() {
    this.pins = null;
    this.el.replaceChildren();
  }

  #purpose() {
    const { game, app: { globe, playing, reveal, start, trip, view } } = this;
    const { overview, closerNow } = view.rig;
    if (globe.comparing || view.farmland || overview < (trip.open ? 0.6 : 0.85)) return '';
    if (!this.on && !trip.open) return '';
    if (!playing) return start.choosing ? 'choose' : closerNow > CLOSER ? 'look' : '';
    if (trip.open) return `trip ${trip.tile}`;
    return game.tutorial.done && !reveal.el ? 'play' : '';
  }

  // ── What there is to see ──────────────────────────────────────────────

  /** @param {{go?:(() => void)|null, dot?:boolean}} o what a tap does, and whether it may become a dot */
  #pin(kind, tile, title, content, { go = () => this.app.trip.goTo(tile), dot = false } = {}) {
    const style = { visibility: 'hidden' };
    const el = h(`button.pin.${kind}`, { tabindex: '-1', title, onclick: go, style }, content);
    return { el, dot, shape: '', point: this.app.view.place.position(tile) };
  }

  /** The most important first: where they are too close together you see those. */
  #list(map) {
    const { game: { atlas, guardians, levels, talks, tutorial }, app: { globe, start, trip, walker } } = this;
    const face = [picture('player', 'wolfer'), h('span', {}, 'You')];
    const you = () => this.#pin('wolfer', walker.tile, 'You are here', face, { go: () => trip.open || globe.leave() });
    const home = (o) => this.#pin('home', tutorial.home, 'Home', icon('home'), o);
    const city = (go) => (c) => this.#pin('city', c.tile, c.name, c.name, { dot: true, go: go && (() => go(c)) });
    const starts = atlas.cities.filter((c) => c.start);
    const waits = (who) => talks.waits(who);
    const person = (who) => this.#pin(
      waits(who) ? 'face' : 'face.done',
      who.tile,
      `${who.name}, ${who.place}`,
      picture('person', who.look),
      { dot: true },
    );
    if (map === 'choose') return [home({ go: null }), ...starts.map(city((c) => start.choose(c)))];
    if (map === 'look') return starts.map(city((c) => start.from(c)));
    if (trip.open) {
      const { image, sign, where } = trip.place;
      return [this.#pin('there', trip.tile, where, image ? picture(...image) : icon(sign), { go: null }), you()];
    }
    if (!levels.has('travel')) return [you(), home()];
    return [
      you(),
      ...talks.people.filter(waits).map(person),
      home(),
      ...guardians.list.filter((g) => levels.has('guardians') && !g.claimed).map((g) =>
        this.#pin('gift', g.tile, `${g.name}: ${VEHICLES[g.vehicle].name}`, icon(g.kind))),
      ...talks.people.filter((who) => !waits(who)).map(person),
      ...atlas.cities.map(city()),
      ...atlas.partners.slice(0, PARTNERS).map((p) =>
        this.#pin('partner', p.tile, `Your Partner, ${atlas.where(p.tile)}`, icon('partner'))),
    ];
  }

  #make(map) {
    this.pins = this.#list(map);
    this.el.append(...this.pins.map((p) => p.el));
    for (const p of this.pins) {
      const round = p.el.classList.contains('city') ? 1 : ROUND;
      [p.width, p.height] = [p.el.offsetWidth * round, p.el.offsetHeight * round];
      p.below = p.el.querySelector('span')?.offsetHeight ?? 0; // its name
    }
    this.wait = 0;
  }

  // ── Where it is ───────────────────────────────────────────────────────

  update() {
    const map = this.#purpose();
    show(this.el, map !== '');
    if (map !== this.map) this.#clear();
    this.map = map;
    if (!map) return;
    if (!this.pins) this.#make(map);
    if (this.wait-- <= 0) {
      this.wait = EVERY;
      this.menus = this.#menus().map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
    }
    this.taken = [];
    for (const pin of this.pins) this.#place(pin);
  }

  /** What covers a part of the globe. */
  #menus() {
    const { globe, hud, playing, start, trip, view } = this.app;
    if (trip.open) return [];
    if (playing) return [...globe.el.children, hud.resources.el, hud.quest.missions, hud.tools.rail];
    // beside the globe the title takes the whole side
    return [...globe.el.children, ...(view.width < view.height ? start.el.children : [start.el])];
  }

  #place(pin) {
    const { el, dot, point, below, width, height } = pin;
    const at = this.app.view.project(point, pin.shape ? EDGE : EDGE * 1.3);
    const room = (shape, extra) => GAP + (pin.shape === shape ? 0 : extra);
    let shape = '';
    if (at.visible && this.#fits(at, width, height, room('full', ROOM))) shape = 'full';
    else if (at.visible && dot && this.#fits(at, DOT, DOT, room('dot', ROOM / 2))) shape = 'dot';
    if (shape !== pin.shape) {
      pin.shape = shape;
      el.style.visibility = shape ? '' : 'hidden';
      el.classList.toggle('dot', shape === 'dot');
    }
    if (!shape) return;
    const size = shape === 'dot' ? { width: DOT, height: DOT } : { width, height };
    this.taken.push({ x: at.x, y: at.y, ...size });
    if (below) this.taken.push({ x: at.x, y: at.y + (height + below) / 2, width, height: below });
    const place = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
    if (place !== pin.place) el.style.transform = pin.place = place;
  }

  #fits({ x, y }, width, height, gap) {
    const { view } = this.app;
    const w = width / 2, t = height / 2;
    return x > w && x < view.width - w && y > t && y < view.height - t &&
      !this.menus.some((r) => x > r.left - w && x < r.right + w && y > r.top - t && y < r.bottom + t) &&
      !this.taken.some((o) => Math.abs(o.x - x) < w + o.width / 2 + gap && Math.abs(o.y - y) < t + o.height / 2 + gap);
  }
}
