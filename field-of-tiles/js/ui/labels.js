/** Names and numbers that stick to places in the world. What is far away, or one too many, is only a small sign. */
import { h, bounce, setText, show } from './dom.js';
import { duration, plural, short } from './format.js';
import { icon } from './icons.js';
import { amount, meter, setMeter } from './parts.js';
import { RESOURCES } from '../config/content.js';
import { MOMENTS } from '../config/photos.js';

const FAR = 20, SEEN = 12; // steps from which there is a sign: of somebody, and of a Partner
const NEAR = 6, BESIDE = 3; // and from which there is a label: of most things, and of a guardian
const LABELS = 4; // at most, the others stay a sign
const PARTNERS = 8; // at most, the closest ones
const FLOATS = 8; // at most
const EVERY = 0.2; // seconds between two looks around
const LEAVING = 0.3; // part of the globe view from which the labels are gone
const GAP = 8, BACK = 12; // pixels around a label, and extra before a hidden one returns, so it never flickers
const FLOATING = new Set(['gather', 'learn', 'liberate', 'action', 'levelup', 'wild']);

const nudge = () => (Math.random() - 0.5) * 0.9;

/** Something to tap. @param {boolean} calls somebody waits for you */
const tag = (sign, text, onclick, calls = true) => h(
  `button.label${calls ? '.call' : ''}`,
  { type: 'button', tabindex: '-1', onclick },
  icon(sign),
  h('span', {}, text),
);

export class Labels {
  constructor(app) {
    this.app = app;
    this.el = h('div.labels', { 'aria-hidden': 'true' });
    this.labels = new Map(); // key -> { el, point, update, width, height, full, visible }
    this.floats = new Set(); // { el, point, big, left }
    this.sums = new Map(); // what flies up in the next frame: one number for everything that happens at once
  }

  attach(game) {
    this.game = game;
    this.labels.clear();
    this.floats.clear();
    this.sums.clear();
    this.el.replaceChildren();
    this.list = [];
    this.obstacles = [];
    this.wait = 0;
    game.on('resource', ({ type, tile, reason, amount: n }) => FLOATING.has(reason) && game.levels.has(type) &&
      this.#sum(`${type} ${reason}`, tile, n, (all) => all && amount(type, all, { sign: true })));
    game.on('levelup', ({ partner: { reach, tile }, quiet }) => !quiet &&
      this.#float(tile, h('b.level', {}, reach), { height: 3, seconds: 2.2, big: true }));
    const kinds = new Set();
    const free = (all) => {
      const [kind] = kinds.size > 1 ? ['animal'] : kinds;
      kinds.clear();
      return `${plural(all, kind)} free!`;
    };
    game.on('freed', ({ tile, animal, amount: n }) => {
      kinds.add(animal);
      this.#sum('freed', tile, n, free, { height: 1.8, delay: 0.35 });
    });
  }

  // ── What flies up ─────────────────────────────────────────────────────

  /** Add up what happens in one frame. It flies up from the first tile. */
  #sum(key, tile, n, make, options) {
    const sum = this.sums.get(key);
    if (sum) sum.n += n;
    else this.sums.set(key, { tile, n, make, options });
  }
  #flush() {
    for (const { tile, n, make, options } of this.sums.values()) {
      const content = make(n);
      if (content) this.#float(tile, content, options);
    }
    this.sums.clear();
  }

  /**
   * @param {{height?:number, delay?:number, seconds?:number, big?:boolean}} o
   *   height above the ground, big = nothing else flies up meanwhile
   */
  #float(tile, content, { height = 1.2, delay = 0, seconds = 1, big = false } = {}) {
    const { panels, view, walker } = this.app;
    const full = this.floats.size >= FLOATS || (!big && [...this.floats].some((f) => f.big));
    if (full || panels.name || view.rig.overview > LEAVING) return;
    const point = view.place.position(tile < 0 ? walker.tile : tile, height);
    point.set(point.x + nudge(), point.y + nudge(), point.z + nudge());
    const style = { 'animation-delay': `${delay}s`, 'animation-duration': `${seconds}s` };
    const el = h('div.float', {}, h('span', { style }, content));
    this.el.append(el);
    this.floats.add({ el, point, big, left: seconds + delay });
  }

  // ── Which labels there are ────────────────────────────────────────────

  /** The most important first: those get their place first. */
  #choose() {
    const { app, game } = this;
    const { atlas, guardians, levels, partners, talks, tutorial, wild, wildlife: { subject } } = game;
    const steps = (tile) => app.trip.steps(tile);
    const list = [];
    /** `sign` and `near` are the steps from which there is a sign, and a label. */
    const add = (key, tile, height, make, { sign = 0, near = NEAR, who = null } = {}) => {
      const away = steps(tile);
      if (away < Math.max(sign, near)) {
        list.push({ key, tile, height, make, who, sign: away < sign, full: away < near });
      }
    };

    if (subject) {
      const { species, tile } = subject, take = () => app.act('photo');
      add(`subject ${tile}`, tile, 2.6, () => this.#animal(species, tile, take), { near: FAR });
    }
    const beside = app.hud.actions.has('talk') && talks.near(app.walker.tile); // the button is enough
    const people = app.panels.name === 'talk' ? [] : talks.people.filter((who) => who !== beside);
    for (const who of people) {
      if (talks.waits(who)) add(who.id, who.tile, 3.3, () => this.#person(who), { sign: FAR, who });
    }
    for (const place of wild.places.values()) {
      const { guest, tile } = place, take = () => app.meet(tile);
      if (guest) add(`guest ${tile}`, tile, 4, () => this.#animal(guest, tile, take), { sign: FAR });
      else add(`wild ${place.tile}`, place.tile, 2.2, () => this.#growing(place));
    }
    if (tutorial.done || tutorial.current === 'invest') {
      const closest = [...partners.values()].sort((a, b) => steps(a.tile) - steps(b.tile)).slice(0, PARTNERS);
      for (const p of closest) {
        add(`partner ${p.tile}`, p.tile, p.advisor ? 3.6 : 3, () => this.#partner(p), { sign: SEEN });
      }
    }
    for (const g of levels.has('guardians') ? guardians.list : []) {
      if (!g.claimed) add(g.id, g.tile, 3.5, () => this.#guardian(g), { sign: g.left ? 0 : FAR, near: BESIDE });
    }
    for (const c of atlas.cities) {
      if (atlas.at(c.tile)) add(c.name, c.tile, 4.2, () => ({ el: h('div.label', {}, c.name) }));
    }
    const busy = game.partnerNear()?.tile; // where you bring support right now
    list.sort((a, b) => (b.tile === busy) - (a.tile === busy));
    let room = LABELS;
    this.list = list.filter((label) => {
      label.full &&= room-- > 0;
      return label.full || label.sign;
    });
  }

  /** Who it is. Is it on your film roll, then also what it still has to do. */
  #animal({ id, name }, tile, take) {
    const { rolls, wildlife } = this.game, area = wildlife.regionOf(tile), wish = h('small');
    const el = tag('photo', name, take);
    el.append(wish);
    let shown = '';
    const update = () => {
      const moment = rolls.wanted(area, id);
      if (moment === shown) return;
      shown = moment;
      el.firstChild.replaceWith(icon(moment ? 'film' : 'photo'));
      wish.replaceChildren(...(moment ? [icon(MOMENTS[moment].icon)] : []));
      show(wish, Boolean(moment));
      this.wait = 0; // measure it again
    };
    return { el, update };
  }
  #person(who) {
    return { el: tag('talk', who.name, () => this.app.talk(who)) };
  }
  #growing(place) {
    const left = h('span');
    return {
      el: h('div.label', {}, icon('clock'), left),
      update: () => setText(left, duration(this.game.wild.left(place))),
    };
  }
  #guardian(g) {
    const left = h('small', {}, icon('liberate'), h('span'));
    const el = h('div.label', {}, icon('gift'), h('span', {}, g.name, left));
    const update = () => {
      show(left, g.left > 0);
      setText(left.lastChild, String(g.left));
      el.classList.toggle('call', !g.left);
    };
    return { el, update };
  }
  /** Its level, and what the next one still takes. Green: you have enough for it. */
  #partner(p) {
    const { game } = this;
    const level = h('b.level'), left = amount(p.resource, p.left), bar = meter();
    const tint = { '--tint': RESOURCES[p.resource].color };
    return {
      el: h('div.label.partner', {}, level, h('span', { style: tint }, left, bar)),
      update: () => {
        if (level.textContent && level.textContent !== String(p.reach)) bounce(level, 1.4);
        setText(level, String(p.reach));
        level.classList.toggle('go', game.resources[p.resource] >= p.left);
        setText(left.lastChild, short(p.left));
        setMeter(bar, 1 - p.left / game.levelCost(p.reach, p.tile));
      },
    };
  }

  // ── Where they are ────────────────────────────────────────────────────

  update(dt) {
    const { layout, panels, view: { rig } } = this.app;
    const visible = rig.overview < LEAVING && !layout.cramped;
    this.#flush();
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = EVERY;
      this.#choose();
      this.#measure();
    }
    this.#placeLabels(visible && rig.look.part < 0.2); // not while you look at what a Partner grew into
    // Never underneath a menu: every one that comes or goes makes the browser build up the menu again.
    this.#placeFloats(dt, visible && !panels.name);
  }

  /** The labels, and the parts of the screen they stay away from. */
  #measure() {
    const { hud: { actions, notes, quest, questions, tools, top }, panels } = this.app;
    const box = (el) => el.getBoundingClientRect();
    this.top = box(top).bottom + GAP;
    this.rail = box(tools.rail);
    this.obstacles = [
      quest.goal, notes.el, actions.status, ...actions.row.children, tools.dock, questions.el, panels.el,
    ].filter(Boolean).map(box);
    for (const l of this.labels.values()) [l.width, l.height] = [l.el.offsetWidth, l.el.offsetHeight];
  }

  #placeLabels(visible) {
    const { characters, place } = this.app.view;
    const list = visible ? this.list : [];
    const keys = new Set(list.map((l) => l.key));
    for (const [key, { el }] of this.labels) {
      if (keys.has(key)) continue;
      el.remove();
      this.labels.delete(key);
    }
    const taken = [];
    for (const { key, tile, height, who, full, make } of list) {
      let label = this.labels.get(key);
      if (!label) {
        label = make();
        this.labels.set(key, label);
        this.el.append(label.el);
      }
      if (label.full !== full) {
        label.full = full;
        label.el.classList.toggle('small', !full);
        this.wait = 0; // measure it in the next frame
      }
      if (who || !label.point) label.point = who ? characters.at(who, height) : place.position(tile, height);
      label.update?.();
      this.#fit(label, taken);
    }
  }

  /** Inside the free part of the screen, and only where nothing more important is. */
  #fit(label, taken) {
    const { view } = this.app;
    const { width, height } = label;
    let { x, y, visible } = view.project(label.point);
    if (visible && width) {
      const half = width / 2 + GAP, gap = label.visible ? 0 : BACK;
      y = Math.max(y, this.top + height);
      const right = Math.min(
        view.width - view.rig.covered.right,
        y - height < this.rail.bottom ? this.rail.left : Infinity,
      );
      x = Math.max(half, Math.min(right - half, x));
      const mine = { left: x - width / 2 - gap, right: x + width / 2 + gap, top: y - height - gap, bottom: y + gap };
      const hits = (r) => r.left < mine.right && r.right > mine.left && r.top < mine.bottom && r.bottom > mine.top;
      visible = y < view.height - gap && ![...taken, ...this.obstacles].some(hits);
      if (visible) taken.push({ left: x - width / 2, right: x + width / 2, top: y - height, bottom: y });
    }
    this.#put(label, x, y, visible, -100);
  }

  #placeFloats(dt, visible) {
    for (const float of this.floats) {
      float.left -= dt;
      if (visible && float.left > 0) {
        const at = this.app.view.project(float.point);
        this.#put(float, at.x, at.y, at.visible, -50);
      } else {
        float.el.remove();
        this.floats.delete(float);
      }
    }
  }

  /** @param {number} up percent of its height that is above the point */
  #put(label, x, y, visible, up) {
    const { style } = label.el;
    if (label.visible !== visible) {
      label.visible = visible;
      style.visibility = visible ? '' : 'hidden';
    }
    if (!visible) return;
    const place = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${up}%)`;
    if (place !== label.place) style.transform = label.place = place;
  }
}
