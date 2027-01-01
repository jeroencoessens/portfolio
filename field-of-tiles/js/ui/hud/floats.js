/** What flies up from a tile: what you get, what a Partner learned, and who is free. */
import { h } from '../kit/dom.js';
import { plural } from '../kit/format.js';
import { amount } from '../kit/parts.js';

/** Part of the globe view from which nothing in the world has a name or a number. */
export const LEAVING = 0.3;
const MOST = 8;
const REASONS = new Set(['gather', 'learn', 'liberate', 'levelup', 'wild']); // of an amount

const nudge = () => (Math.random() - 0.5) * 0.9;

/** Move something that sticks to a place. @param {number} up percent of its height that is above the point */
export function moveTo(thing, x, y, visible, up) {
  const { style } = thing.el;
  if (thing.visible !== visible) {
    thing.visible = visible;
    style.visibility = visible ? '' : 'hidden';
  }
  if (!visible) return;
  const place = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${up}%)`;
  if (place !== thing.place) style.transform = thing.place = place;
}

export class Floats {
  /** @param {Element} el where they go */
  constructor(app, el) {
    Object.assign(this, { app, el });
    this.list = new Set(); // { el, point, big, left }
    this.sums = new Map(); // what flies up in the next frame: one number for everything that happens at once
  }

  attach(game) {
    this.list.clear();
    this.sums.clear();
    game.on('resource', ({ type, tile, reason, amount: n }) => REASONS.has(reason) && game.levels.has(type) &&
      this.#sum(`${type} ${reason}`, tile, n, (all) => all && amount(type, all, { sign: true })));
    game.on('levelup', ({ partner: { reach, tile }, quiet }) => !quiet && this.#add(
      tile,
      [
        h('b.level', {}, reach),
        game.partners.isStage(reach) && amount('SIGNUPS', game.farms.perStep(reach), { sign: true }),
      ],
      { height: 3, seconds: 2.2, big: true },
    ));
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

  /** Add up what happens in one frame. It flies up from the first tile. */
  #sum(key, tile, n, make, options) {
    const sum = this.sums.get(key);
    if (sum) sum.n += n;
    else this.sums.set(key, { tile, n, make, options });
  }

  /**
   * @param {{height?:number, delay?:number, seconds?:number, big?:boolean}} o
   *   height above the ground, big = nothing else flies up meanwhile
   */
  #add(tile, content, { height = 1.2, delay = 0, seconds = 1, big = false } = {}) {
    const { panels, view, walker } = this.app;
    const full = this.list.size >= MOST || (!big && [...this.list].some((one) => one.big));
    if (full || panels.name || view.rig.overview > LEAVING) return;
    const point = view.place.position(tile < 0 ? walker.tile : tile, height);
    point.set(point.x + nudge(), point.y + nudge(), point.z + nudge());
    const style = { 'animation-delay': `${delay}s`, 'animation-duration': `${seconds}s` };
    const el = h('div.float', {}, h('span', { style }, content));
    this.el.append(el);
    this.list.add({ el, point, big, left: seconds + delay });
  }

  update(dt, visible) {
    for (const { tile, n, make, options } of this.sums.values()) {
      const content = make(n);
      if (content) this.#add(tile, content, options);
    }
    this.sums.clear();
    for (const one of this.list) {
      one.left -= dt;
      if (visible && one.left > 0) {
        const at = this.app.view.project(one.point);
        moveTo(one, at.x, at.y, at.visible, -50);
      } else {
        one.el.remove();
        this.list.delete(one);
      }
    }
  }
}
