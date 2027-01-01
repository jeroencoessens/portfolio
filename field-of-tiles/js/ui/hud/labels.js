/** Names that stick to places in the world. What is far away, or one too many, is only a small sign. */
import { h, bounce, setText, show } from '../kit/dom.js';
import { duration, short } from '../kit/format.js';
import { icon } from '../kit/icons.js';
import { amount, meter, setMeter } from '../kit/parts.js';
import { Floats, LEAVING, moveTo } from './floats.js';
import { RESOURCES } from '../../config/resources.js';

const FAR = 20, SEEN = 12; // steps from which there is a sign: of somebody, and of a Partner
const NEAR = 6, BESIDE = 3; // and from which there is a label: of most things, and of a guardian
const LABELS = 4; // at most, the others stay a sign
const PARTNERS = 8; // at most, the closest ones
const EVERY = 0.2; // seconds between two looks around
const GAP = 12, BACK = 12; // pixels around a label, and extra before a hidden one returns, so it never flickers
const BY = 40, LINE = 18; // pixels beside each other and in height within which two labels share a line
const SLIDE = 10; // how fast it gets there

/** Something to tap, where somebody waits for you. */
const tag = (sign, text, onclick) => ({
  el: h('button.label.call', { tabindex: '-1', onclick }, icon(sign), h('span', {}, text)),
});

export class Labels {
  constructor(app) {
    this.app = app;
    this.el = h('div.labels', { 'aria-hidden': 'true' });
    this.labels = new Map(); // key -> { el, point, update, width, height, full, visible }
    this.floats = new Floats(app, this.el);
  }

  attach(game) {
    this.game = game;
    this.labels.clear();
    this.el.replaceChildren();
    this.floats.attach(game);
    this.list = [];
    this.obstacles = [];
    this.wait = 0;
  }

  // ── Which ones there are ──────────────────────────────────────────────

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
      add(`subject ${tile}`, tile, 2.6, () => tag('photo', species.name, take), { near: FAR });
    }
    const beside = app.hud.actions.has('talk') && talks.near(app.walker.tile); // the button is enough
    const people = app.panels.name === 'talk' ? [] : talks.people.filter((who) => who !== beside && talks.waits(who));
    for (const who of people) {
      add(who.id, who.tile, 3.3, () => tag('talk', who.name, () => app.talk(who)), { sign: FAR, who });
    }
    for (const place of wild.places.values()) {
      const { guest, tile } = place, take = () => app.meet(tile);
      if (guest) add(`guest ${tile}`, tile, 4, () => tag('photo', guest.name, take), { sign: FAR });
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
    const busy = game.partners.near()?.tile; // where you bring support right now
    list.sort((a, b) => (b.tile === busy) - (a.tile === busy));
    let room = LABELS;
    this.list = list.filter((label) => {
      label.full &&= room-- > 0;
      return label.full || label.sign;
    });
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
  /** Its level, and what the next one still takes. Green: you have enough for it. A flag: that is a new stage. */
  #partner(p) {
    const { game } = this;
    const level = h('b.level'), left = amount(p.resource, p.left), bar = meter();
    const flag = h('small', {}, icon('partner'));
    const tint = { '--tint': RESOURCES[p.resource].color };
    return {
      el: h('div.label.partner', {}, level, h('span', { style: tint }, left, flag, bar)),
      update: () => {
        show(flag, game.partners.isStage(p.reach + 1));
        if (level.textContent && level.textContent !== String(p.reach)) bounce(level, 1.4);
        setText(level, String(p.reach));
        level.classList.toggle('go', game.resources[p.resource] >= p.left);
        setText(left.lastChild, short(p.left));
        setMeter(bar, 1 - p.left / game.partners.levelCost(p.reach, p.tile));
      },
    };
  }

  // ── Where they are ────────────────────────────────────────────────────

  update(dt) {
    const { layout, panels, view: { rig } } = this.app;
    const visible = rig.overview < LEAVING && !layout.cramped;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = EVERY;
      this.#choose();
      this.#measure();
    }
    this.#placeLabels(dt, visible && rig.look.part < 0.2); // not while you look at what a Partner grew into
    // Never underneath a menu: every one that comes or goes makes the browser build up the menu again.
    this.floats.update(dt, visible && !panels.name);
  }

  /** The labels, and the parts of the screen they stay away from. */
  #measure() {
    const { hud: { actions, notes, quest, questions, tools, top }, panels } = this.app;
    const box = (el) => el.getBoundingClientRect();
    this.top = box(top).bottom + GAP;
    this.rail = box(tools.rail);
    this.obstacles = [
      quest.goal, notes.el, actions.status, ...actions.row.children, ...actions.other.children, questions.box,
      tools.dock, panels.el,
    ].filter(Boolean).map(box);
    for (const l of this.labels.values()) [l.width, l.height] = [l.el.offsetWidth, l.el.offsetHeight];
  }

  #placeLabels(dt, visible) {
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
      this.#fit(dt, label, taken);
    }
  }

  /** Inside the free part of the screen, and only where nothing more important is. */
  #fit(dt, label, taken) {
    const { view } = this.app;
    const { width, height } = label;
    let { x, y, visible } = view.project(label.point);
    if (visible && width) {
      const half = width / 2 + GAP, gap = label.visible ? GAP : GAP + BACK;
      y = Math.max(y, this.top + height) + this.#toLine(dt, label, x, y - height / 2, taken);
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
    moveTo(label, x, y, visible, -100);
  }

  /** Labels next to each other share a line. @returns {number} pixels down */
  #toLine(dt, label, x, middle, taken) {
    const beside = (r) => Math.max(r.left - x, x - r.right) - label.width / 2 < BY;
    const away = taken.filter(beside).map((r) => (r.top + r.bottom) / 2 - middle).find((d) => Math.abs(d) < LINE) ?? 0;
    label.shift = label.visible ? label.shift + (away - label.shift) * Math.min(1, dt * SLIDE) : away;
    return label.shift;
  }
}
