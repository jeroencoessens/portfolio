/** Names and numbers that stick to places in the world. */
import { h, setText } from './dom.js';
import { duration, plural, short } from './format.js';
import { icon } from './icons.js';
import { amount } from './parts.js';

const FAR = 20, NEAR = 6; // steps. From near you see who lives in a wild place
const PARTNERS = 8; // at most, the closest ones
const FLOATS = 26; // at most
const EVERY = 0.2; // seconds between two looks around
const LEAVING = 0.3; // part of the globe view from which the labels are gone
const GAP = 8, BACK = 12; // pixels around a label, and extra before a hidden one returns, so it never flickers
const FLOATING = new Set(['gather', 'pity', 'peace', 'liberate', 'action', 'levelup', 'wild']);

const nudge = () => (Math.random() - 0.5) * 0.9;

/** Something to tap. @param {boolean} calls somebody waits for you */
const tag = (sign, text, onclick, calls = true) =>
  h(`button.label${calls ? '.call' : ''}`, { type: 'button', tabindex: '-1', onclick }, icon(sign), text);

export class Labels {
  constructor(app) {
    this.app = app;
    this.el = h('div.labels', { 'aria-hidden': 'true' });
    this.labels = new Map(); // key -> { el, point, update, width, height, visible }
    this.floats = new Set(); // { el, point, left }
  }

  attach(game) {
    this.game = game;
    this.labels.clear();
    this.floats.clear();
    this.el.replaceChildren();
    this.list = [];
    this.obstacles = [];
    this.wait = 0;
    game.on('resource', ({ type, tile, reason, amount: n }) =>
      FLOATING.has(reason) && n !== 0 && this.#float(tile, amount(type, n, { sign: true })));
    game.on('levelup', ({ partner, quiet }) => !quiet &&
      this.#float(partner.tile, h('strong', {}, `Level ${partner.reach}!`), { height: 3, seconds: 2.2 }));
    game.on('freed', ({ tile, animal, amount: n }) =>
      this.#float(tile, h('span', {}, `${plural(n, animal)} free!`), { height: 1.8, delay: 0.35 }));
  }

  /**
   * A number or a text that flies up.
   * @param {{height?:number, delay?:number, seconds?:number}} o height above the ground
   */
  #float(tile, content, { height = 1.2, delay = 0, seconds = 1 } = {}) {
    const { panels, view, walker } = this.app;
    if (panels.name || this.floats.size >= FLOATS || view.rig.overview > LEAVING) return;
    const point = view.place.position(tile < 0 ? walker.tile : tile, height);
    point.set(point.x + nudge(), point.y + nudge(), point.z + nudge());
    const style = { 'animation-delay': `${delay}s`, 'animation-duration': `${seconds}s` };
    const el = h('div.float', {}, h('span', { style }, content));
    this.el.append(el);
    this.floats.add({ el, point, left: seconds + delay });
  }

  // ── Which labels there are ────────────────────────────────────────────

  /** The most important first: those get their place first. */
  #choose() {
    const { app, game } = this;
    const { atlas, guardians, partners, talks, tutorial, wild, wildlife: { subject } } = game;
    const here = app.walker.tile;
    const steps = (tile) => app.trip.steps(tile);
    const near = ({ tile }) => steps(tile) < FAR;
    const beside = app.hud.actions.has('talk') && talks.near(here); // the button is enough
    const people = app.panels.name === 'talk' ? [] : talks.people.filter((who) => who !== beside && near(who));
    const list = [];
    const add = (key, tile, height, make, more) => list.push({ key, tile, height, make, ...more });

    if (subject) add(`subject ${subject.tile}`, subject.tile, 2.6, () => this.#animal(subject.species.name, 'photo'));
    for (const who of people) if (!who.done) add(who.id, who.tile, 3.3, () => this.#person(who), { person: true });
    for (const place of wild.places.values()) {
      const close = steps(place.tile) < NEAR;
      if (place.guest && near(place)) {
        add(`guest ${place.tile} ${close}`, place.tile, 4, () => this.#guest(place, close));
      } else if (!place.guest && close && place.tile !== here) { // where you stand, the status line tells you
        add(`wild ${place.tile}`, place.tile, 2.2, () => this.#growing(place));
      }
    }
    if (tutorial.done || tutorial.current === 'invest') {
      const close = [...partners.values()].filter(near).sort((a, b) => steps(a.tile) - steps(b.tile));
      for (const p of close.slice(0, PARTNERS)) {
        add(`partner ${p.tile}`, p.tile, p.advisor ? 3.6 : 3, () => this.#partner(p), { partner: p });
      }
    }
    if (tutorial.done) {
      for (const g of guardians.list) if (!g.claimed && near(g)) add(g.id, g.tile, 3.5, () => this.#guardian(g));
    }
    for (const c of atlas.cities) {
      if (near(c) && atlas.at(c.tile)) add(c.name, c.tile, 4.2, () => ({ el: h('div.label', {}, c.name) }));
    }
    for (const who of people) {
      if (!who.done || !app.canTalk(who)) continue;
      add(`${who.id} again`, who.tile, 3.1, () => this.#person(who), { person: true });
    }
    this.list = list;
  }

  #animal(name, action) {
    return { el: tag('photo', name, () => this.app.act(action)) };
  }
  #guest({ tile, guest }, close) {
    return { el: tag('photo', close ? guest.name : 'Someone moved in', () => this.app.meet(tile)) };
  }
  #person(who) {
    const { done, name } = who;
    return { el: tag('talk', done ? name : `${name} wants to talk`, () => this.app.talk(who), !done) };
  }
  #growing(place) {
    const left = h('span');
    return {
      el: h('div.label', {}, icon('clock'), left),
      update: () => setText(left, duration(this.game.wild.left(place))),
    };
  }
  #guardian(g) {
    const left = h('span.soft');
    return {
      el: h('div.label', {}, h('b', {}, g.name), left),
      update: () => setText(left, g.left ? `${plural(g.left, 'farm')} left` : 'has a gift for you'),
    };
  }
  /** What it takes to grow. The first time that brings a mission. */
  #partner(p) {
    const cost = amount(p.resource, p.left), next = h('span.soft');
    return {
      el: h('div.label', {}, cost, next),
      update: () => {
        setText(cost.lastChild, short(p.left));
        setText(next, p.hadMission || !this.game.tutorial.done ? `to level ${p.reach + 1}` : 'for a mission');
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
    const { hud, view: { place } } = this.app;
    const { growing } = hud.actions; // the status line says the same about this Partner
    const list = visible ? this.list.filter(({ partner: p }) => !(p?.hadMission && p.tile === growing)) : [];
    const keys = new Set(list.map((l) => l.key));
    for (const [key, { el }] of this.labels) {
      if (keys.has(key)) continue;
      el.remove();
      this.labels.delete(key);
    }
    const taken = [];
    for (const { key, tile, height, person, make } of list) {
      let label = this.labels.get(key);
      if (!label) {
        label = make();
        label.point = person ? place.doorstep(tile, height) : place.position(tile, height);
        this.labels.set(key, label);
        this.el.append(label.el);
        this.wait = 0; // measure it in the next frame
      }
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
