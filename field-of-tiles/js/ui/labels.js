/** Labels and floating numbers that stick to places in the world. */
import * as THREE from 'three';
import { h, amount, setText, plural } from './dom.js';
import { icon } from './icons.js';

const FAR = 20; // steps
const MAX_PARTNERS = 8;
const MAX_FLOATS = 26;
const PHONE = { width: 720, menu: 330, edge: 66 }; // there the menu is a column on the right
const FLOATING = ['gather', 'pity', 'peace', 'liberate', 'action', 'levelup'];

export class Labels {
  constructor(app) {
    this.app = app;
    this.el = h('div.labels', { 'aria-hidden': 'true' });
    this.labels = new Map(); // key -> { el, point, seen }
    this.floats = [];
    this.timer = 0;
    this.list = [];
    this.top = 0; // labels stay below the resources and the mission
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
    game.on('levelup', live(({ partner, quiet }) => !quiet && this.#float(partner.tile, h('span', {}, `Level ${partner.reach}!`), 3)));
    game.on('freed', live(({ tile, animal, amount: n }) => this.#float(tile, h('span', {}, `${n === 1 ? 1 : n} ${n === 1 ? animal : `${animal}s`} free!`), 1.8, 0.35)));
  }

  /** @param {number} tile @param {Element} content @param {number} height above the ground */
  #float(tile, content, height = 1.2, delay = 0) {
    if (this.floats.length >= MAX_FLOATS || this.app.view.rig.overview > 0.3) return;
    const point = this.app.view.place.position(tile < 0 ? this.app.walker.tile : tile, height);
    point.addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), 0.9);
    const el = h('div.float', {}, h('span', { style: { 'animation-delay': `${delay}s`, ...(delay ? { opacity: '0' } : {}) } }, content));
    this.el.append(el);
    this.floats.push({ el, point, left: 1 + delay });
  }

  /** Which labels belong on screen. Checked a few times per second. */
  #choose() {
    const { game, app } = this;
    const { sphere } = game;
    const here = app.walker.tile;
    const steps = (t) => sphere.angleBetween(here, t) / sphere.spacing;
    const list = [];
    if (game.tutorial.done || game.tutorial.current === 'invest') {
      for (const p of [...game.partners.values()].filter((q) => steps(q.tile) < FAR).sort((a, b) => steps(a.tile) - steps(b.tile)).slice(0, MAX_PARTNERS)) {
        list.push({ key: `p${p.tile}`, tile: p.tile, height: p.advisor ? 3.6 : 3, partner: p });
      }
    }
    if (game.tutorial.done) for (const g of game.guardians.list) if (!g.claimed && steps(g.tile) < FAR) list.push({ key: `g${g.id}`, tile: g.tile, height: 3.5, guardian: g });
    if (game.wildlife.subject) list.push({ key: `s${game.wildlife.subject.tile}`, tile: game.wildlife.subject.tile, height: 2.6, subject: game.wildlife.subject });
    this.list = list;
  }

  #make(item) {
    if (item.partner) {
      const level = h('em');
      const cost = h('span');
      const mark = h('div.mark', {}, 'MISSION AVAILABLE');
      const el = h('div.label', {}, mark, h('div.plate', {}, cost, level));
      return { el, level, cost, mark, costKey: '' };
    }
    if (item.guardian) {
      const text = h('em');
      return { el: h('div.label', {}, h('div.plate.two', {}, h('b', {}, item.guardian.name), text)), text };
    }
    return { el: h('div.label', {}, h('button', { type: 'button', tabindex: '-1', onclick: () => this.app.act('photo') }, icon('photo'), item.subject.species.name)) };
  }

  update(dt) {
    const { app, game } = this;
    if (!game) return;
    const { view } = app;
    const visible = view.rig.overview < 0.3 && !(app.panels.name && view.width < PHONE.width);
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.2;
      this.#choose();
      this.top = app.hud.edge + 8;
      for (const l of this.labels.values()) [l.width, l.height] = [l.el.offsetWidth, l.el.offsetHeight];
    }
    const wanted = new Set();
    if (visible) {
      for (const item of this.list) {
        wanted.add(item.key);
        let l = this.labels.get(item.key);
        if (!l) {
          l = this.#make(item);
          l.point = view.place.position(item.tile, item.height);
          this.labels.set(item.key, l);
          this.el.append(l.el);
        }
        if (item.partner) {
          const p = item.partner;
          setText(l.level, `to level ${p.reach + 1}`);
          const key = `${p.resource}${p.left}`;
          if (key !== l.costKey) {
            l.costKey = key;
            l.cost.replaceChildren(amount(p.resource, p.left));
          }
          l.mark.hidden = p.hadMission || !game.tutorial.done;
        } else if (item.guardian) setText(l.text, item.guardian.left ? `${plural(item.guardian.left, 'farm')} left` : 'has a gift for you');
        this.#put(l.el, l.point, 1, l);
      }
    }
    for (const [key, l] of this.labels) {
      if (wanted.has(key)) continue;
      l.el.remove();
      this.labels.delete(key);
    }
    this.floats = this.floats.filter((f) => {
      f.left -= dt;
      if (f.left > 0 && visible) {
        this.#put(f.el, f.point, 0.5);
        return true;
      }
      f.el.remove();
      return false;
    });
  }

  /**
   * @param {number} anchor 1 = the label stands on the point, 0.5 = centred on it
   * @param {{width:number, height:number}} [size] given for labels that must stay readable
   */
  #put(el, point, anchor, size) {
    const { view } = this.app;
    const at = view.project(point);
    el.style.visibility = at.visible ? '' : 'hidden';
    if (!at.visible) return;
    let { x, y } = at;
    if (size?.width) {
      y = Math.max(y, this.top + size.height);
      const besideMenu = view.width < PHONE.width && y - size.height < PHONE.menu;
      const half = size.width / 2 + 8;
      x = Math.max(half, Math.min(view.width - view.rig.covered.right - (besideMenu ? PHONE.edge : 0) - half, x));
    }
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${-100 * anchor}%)`;
  }
}
