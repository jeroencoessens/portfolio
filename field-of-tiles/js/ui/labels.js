/** Labels and floating numbers that stick to places in the world. */
import * as THREE from 'three';
import { h, amount, setText, show, short, plural, duration } from './dom.js';
import { icon } from './icons.js';
import { doorstep } from '../view/creatures.js';

const FAR = 20; // steps
const NEAR = 6; // from here you see who lives in a wild place
const MAX_PARTNERS = 8;
const MAX_FLOATS = 26;
const PHONE = { menu: 313, edge: 66 }; // upright, the menu is a column on the right
const FLOATING = ['gather', 'pity', 'peace', 'liberate', 'action', 'levelup', 'wild'];

export class Labels {
  constructor(app) {
    this.app = app;
    this.el = h('div.labels', { 'aria-hidden': 'true' });
    this.labels = new Map(); // key -> { el, point, seen }
    this.floats = [];
    this.timer = 0;
    this.list = [];
    this.top = 0; // labels stay below the resources, the mission and a message
    this.buttons = [];
  }

  attach(game) {
    this.game = game;
    for (const { el } of this.labels.values()) el.remove();
    for (const { el } of this.floats) el.remove();
    this.labels.clear();
    this.floats = [];
    const live = (fn) => (e) => this.game === game && fn(e);
    game.on('resource', live((e) => {
      if (!FLOATING.includes(e.reason) || e.amount === 0) return;
      this.#float(e.tile, amount(e.type, e.amount, { sign: true }));
    }));
    game.on('levelup', live(({ partner, quiet }) => !quiet && this.#float(partner.tile, h('strong', {}, `Level ${partner.reach}!`), 3, 0, 2.2)));
    game.on('freed', live(({ tile, animal, amount: n }) => this.#float(tile, h('span', {}, `${n === 1 ? 1 : n} ${n === 1 ? animal : `${animal}s`} free!`), 1.8, 0.35)));
  }

  /** @param {number} tile @param {Element} content @param {number} height above the ground @param {number} delay @param {number} seconds */
  #float(tile, content, height = 1.2, delay = 0, seconds = 1) {
    const { panels, view, walker } = this.app;
    if (panels.name || this.floats.length >= MAX_FLOATS || view.rig.overview > 0.3) return;
    const point = view.place.position(tile < 0 ? walker.tile : tile, height);
    point.addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.9);
    const el = h('div.float', {}, h('span', { style: { 'animation-delay': `${delay}s`, 'animation-duration': `${seconds}s`, ...(delay ? { opacity: '0' } : {}) } }, content));
    this.el.append(el);
    this.floats.push({ el, point, left: seconds + delay });
  }

  /** Which labels belong on screen. Checked a few times per second. */
  #choose() {
    const { game, app } = this;
    const { sphere } = game;
    const here = app.walker.tile;
    const steps = (t) => sphere.angleBetween(here, t) / sphere.spacing;
    const list = []; // the most important first, see #put
    if (game.wildlife.subject) list.push({ key: `s${game.wildlife.subject.tile}`, tile: game.wildlife.subject.tile, height: 2.6, subject: game.wildlife.subject });
    const beside = app.hud.current?.some((b) => b.id === 'talk') && game.talks.near(here); // the button is enough
    const people = app.panels.name === 'talk' ? [] : game.talks.people.filter((who) => who !== beside && steps(who.tile) < FAR);
    for (const who of people) if (!who.done) list.push({ key: who.id, tile: who.tile, height: 3.3, who });
    for (const p of game.wild.places.values()) {
      if (p.tile === here && !p.guest) continue; // the status line tells you
      const near = steps(p.tile) < NEAR;
      if (near || (p.guest && steps(p.tile) < FAR)) list.push({ key: `w${p.tile}${p.guest ? near : ''}`, tile: p.tile, height: p.guest ? 4 : 2.2, place: p, near });
    }
    if (game.tutorial.done || game.tutorial.current === 'invest') {
      for (const p of [...game.partners.values()].filter((q) => steps(q.tile) < FAR).sort((a, b) => steps(a.tile) - steps(b.tile)).slice(0, MAX_PARTNERS)) {
        list.push({ key: `p${p.tile}`, tile: p.tile, height: p.advisor ? 3.6 : 3, partner: p });
      }
    }
    if (game.tutorial.done) for (const g of game.guardians.list) if (!g.claimed && steps(g.tile) < FAR) list.push({ key: `g${g.id}`, tile: g.tile, height: 3.5, guardian: g });
    for (const c of game.atlas.cities) if (steps(c.tile) < FAR && game.atlas.at(c.tile)) list.push({ key: c.name, tile: c.tile, height: 4.2, city: c });
    for (const who of people) if (who.done && app.canTalk(who)) list.push({ key: `${who.id} again`, tile: who.tile, height: 3.1, who });
    this.list = list;
  }

  #make(item) {
    if (item.partner) {
      const level = h('em');
      const cost = h('span');
      const mark = h('div.mark', {}, 'MISSION');
      const el = h('div.label', {}, mark, h('div.plate', {}, cost, level));
      return { el, level, cost, mark };
    }
    if (item.guardian) {
      const text = h('em');
      return { el: h('div.label', {}, h('div.plate.two', {}, h('b', {}, item.guardian.name), text)), text };
    }
    if (item.place && !item.place.guest) {
      const text = h('span');
      return { el: h('div.label', {}, h('div.plate', {}, icon('clock'), text)), text };
    }
    if (item.city) return { el: h('div.label', {}, h('div.plate.name', {}, item.city.name)) };
    if (item.who) return { el: h('div.label', {}, h('button', { type: 'button', tabindex: '-1', onclick: () => this.app.talk(item.who) }, icon('talk'), item.who.done ? item.who.name : `${item.who.name} wants to talk`)) };
    const act = () => (item.place ? this.app.meet(item.tile) : this.app.act('photo'));
    return { el: h('div.label', {}, h('button', { type: 'button', tabindex: '-1', onclick: act }, icon('photo'), item.subject?.species.name ?? (item.near ? item.place.guest.name : 'Someone moved in'))) };
  }

  update(dt) {
    const { app, game } = this;
    if (!game) return;
    const { view } = app;
    const visible = view.rig.overview < 0.3 && !app.cramped;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.2;
      this.#choose();
      this.top = app.hud.edge + 8;
      this.buttons = [...app.hud.actions.children, ...app.hud.corner.children, app.hud.side].map((b) => b.getBoundingClientRect()); // labels make room for these
      for (const l of this.labels.values()) [l.width, l.height] = [l.el.offsetWidth, l.el.offsetHeight];
    }
    const wanted = new Set(), taken = [];
    if (visible && view.rig.look.part < 0.2) { // not while you look at what a Partner grew into
      for (const item of this.list) {
        if (item.partner?.hadMission && item.partner.tile === app.hud.growing) continue;
        wanted.add(item.key);
        let l = this.labels.get(item.key);
        if (!l) {
          l = this.#make(item);
          l.point = item.who ? doorstep(view.place, item.tile, item.height) : view.place.position(item.tile, item.height);
          this.labels.set(item.key, l);
          this.el.append(l.el);
          this.timer = 0; // measure it in the next frame, so it stays on screen
        }
        if (item.partner) {
          const p = item.partner;
          setText(l.level, `to level ${p.reach + 1}`);
          if (l.resource !== p.resource) {
            l.resource = p.resource;
            l.cost.replaceChildren(amount(p.resource, p.left));
          }
          setText(l.cost.querySelector('b'), short(p.left));
          show(l.mark, !p.hadMission && game.tutorial.done);
        } else if (item.place && !item.place.guest) setText(l.text, duration(game.wild.left(item.place)));
        else if (item.guardian) setText(l.text, item.guardian.left ? `${plural(item.guardian.left, 'farm')} left` : 'has a gift for you');
        this.#put(l, 1, taken);
      }
    }
    for (const [key, l] of this.labels) {
      if (wanted.has(key)) continue;
      l.el.remove();
      this.labels.delete(key);
    }
    this.floats = this.floats.filter((f) => {
      f.left -= dt;
      // Never underneath a menu: every one that comes or goes makes the browser build up the menu again.
      if (f.left > 0 && visible && !app.panels.name) {
        this.#put(f, 0.5);
        return true;
      }
      f.el.remove();
      return false;
    });
  }

  /**
   * @param {{el:HTMLElement, point:THREE.Vector3}} label
   * @param {number} anchor 1 = the label stands on the point, 0.5 = centred on it
   * @param {object[]} [taken] given for labels that must stay readable: where the more important ones are
   */
  #put(label, anchor, taken) {
    const { view } = this.app;
    const { style } = label.el;
    const { width, height } = label;
    let { x, y, visible } = view.project(label.point);
    if (visible && taken && width) {
      y = Math.max(y, this.top + height);
      const besideMenu = !this.app.wide && y - height < PHONE.menu;
      const half = width / 2 + 8;
      x = Math.max(half, Math.min(view.width - view.rig.covered.right - (besideMenu ? PHONE.edge : 0) - half, x));
      const gap = label.visible ? 0 : 12; // a hidden one needs some room to come back, so it never flickers
      visible = y < view.height - gap && !taken.some((o) => Math.abs(o.x - x) < (o.width + width) / 2 + gap && y - height < o.y + gap && o.y - o.height < y + gap)
        && !this.buttons.some((b) => b.left - gap < x + width / 2 && x - width / 2 < b.right + gap && b.top - gap < y && y - height < b.bottom + gap);
      if (visible) taken.push({ x, y, width, height });
    }
    if (label.visible !== visible) {
      label.visible = visible;
      style.visibility = visible ? '' : 'hidden';
    }
    if (!visible) return;
    const place = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${-100 * anchor}%)`;
    if (place !== label.place) style.transform = label.place = place;
  }
}
