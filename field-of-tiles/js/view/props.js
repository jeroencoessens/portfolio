/** Shows the right models on the tiles around the player and animates their changes. */
import { Batch } from './materials.js';
import { MODELS } from './models.js';
import { Place } from './place.js';
import { KIND } from '../sim/worldgen.js';
import { STATE } from '../sim/states.js';
import { hash01 } from '../sim/rng.js';

const CAPACITY = 1700;
const GONE = -5; // see look.x in materials.js
/** How fast each "look" value changes per second: pieces, plants, freshness, size. */
const SPEED = [16, 1.6, 1.4, 5];
const SIXTH = Math.PI / 3;

export class Props {
  constructor(scene) {
    this.scene = scene;
    this.batches = new Map();
    /** tile -> list of { model, batch, slot, look, goal } */
    this.tiles = new Map();
    this.moving = new Set();
    this.steps = 0;
    this.centre = -1;
  }

  attach(game, ground) {
    this.clear();
    this.game = game;
    this.ground = ground;
    this.place = new Place(game.sphere);
  }

  clear() {
    for (const list of this.tiles.values()) for (const e of list) e.batch.remove(e);
    this.tiles.clear();
    this.moving.clear();
    this.centre = -1;
  }

  #batch(model) {
    let b = this.batches.get(model);
    if (!b) {
      b = new Batch(MODELS[model]().build(), CAPACITY);
      this.batches.set(model, b);
      this.scene.add(b.mesh);
    }
    return b;
  }

  /** Models that belong on a tile right now: [name, look, options]. */
  #wanted(t) {
    const { game } = this;
    const kind = game.world.kind[t];
    if (kind === KIND.WATER) return [];
    const state = game.state[t];
    const spin = Math.floor(hash01(t, 6) * 6) * SIXTH;
    if (state === STATE.FARMED || state === STATE.READY || (state === STATE.FREED && kind >= KIND.FARM)) {
      const all = game.econ.farm.hits;
      const left = state === STATE.FARMED ? game.hitsLeft(t) / all : 0;
      const start = hash01(t, 7) * 0.3;
      // A freed farm loses its barn. The halls of a hub stay until something else is built there, as in Unity.
      const pieces = state === STATE.FREED && kind !== KIND.HUB ? GONE : Math.ceil(left * 7);
      const list = [[kind === KIND.HUB ? 'hub' : 'farm', [pieces, start + (1 - left) * (1 - start), state === STATE.FREED ? 1 : 0, 1], { spin }]];
      if (state !== STATE.FREED) list.push([`herd-${game.farmAnimal(t)}`, [99, 0, 0, 1], { spin: spin + 1 }]);
      if (state === STATE.READY) list.push(['arrow', [99, 0, 0, 1], { spin }]);
      if (state === STATE.FREED) list.push(['sprout', [99, 1, 1, 1], kind === KIND.HUB ? { spin, x: -0.24, y: 0.42, z: -0.25 } : { spin }]); // between the roofs of a hub, so it shows from every side
      return list;
    }
    if (state === STATE.BUILT) {
      const type = game.typeAt(t);
      const model = MODELS[type] ? type : 'PARTNER';
      const big = game.partners.has(t);
      const grown = Math.max(0.12, game.wild.progress(t)); // wild places take their time, everything else stands at once
      return [[model, [(this.#batch(model).pieces + 1) * grown, 1, 1, 1], { spin: big ? 0 : spin + SIXTH / 2, scale: big ? 1.12 : 1 }]];
    }
    if (game.atlas.at(t)) return [['city', [99, 1, 1, 1], { spin }]];
    // Wild land: a little life here and there, matching the colour of the ground.
    const { earth } = this.ground;
    const [r, g, b] = [earth[t * 4], earth[t * 4 + 1], earth[t * 4 + 2]];
    const roll = hash01(t, 8);
    const o = { spin: hash01(t, 9) * 6.28, scale: 0.8 + hash01(t, 10) * 0.45 };
    const pick = (model) => [[model, [99, 1, 1, 1], o]];
    if (r + g + b > 640) return roll < 0.22 ? pick('ice') : [];
    if (r > g + 14 || r + g + b > 430) return roll < 0.16 ? pick('cactus') : roll < 0.4 ? pick('rocks') : [];
    if (roll < 0.34) return pick('grass');
    if (roll < 0.5) return pick('grove');
    if (roll < 0.58) return pick('flowers');
    return roll < 0.64 ? pick('rocks') : [];
  }

  /** Show a tile. With `animate`, new models grow in and changes play out. */
  touch(t, animate = true) {
    if (!this.tiles.has(t)) return;
    const wanted = this.#wanted(t);
    const kept = [];
    const old = this.tiles.get(t);
    for (const [model, look, options] of wanted) {
      const at = old.findIndex((e) => e.model === model);
      if (at >= 0) {
        const [entry] = old.splice(at, 1);
        entry.goal = look;
        this.moving.add(entry);
        kept.push(entry);
      } else kept.push(this.#add(t, model, look, options, animate));
    }
    for (const entry of old) this.#remove(entry);
    this.tiles.set(t, kept.filter(Boolean));
  }

  #add(tile, model, look, options, animate) {
    const batch = this.#batch(model);
    const entry = { model, batch, slot: -1, goal: look, look: animate ? [0, look[1], look[2], batch.pieces ? 1 : 0] : [...look] };
    if (!batch.add(entry, this.place.matrix(tile, options), entry.look)) return null;
    if (animate) this.moving.add(entry);
    return entry;
  }

  #remove(entry) {
    this.moving.delete(entry);
    entry.batch.remove(entry);
  }

  /** @param {number} tile the player's tile @param {number} steps how far props are shown */
  update(dt, tile, steps) {
    if (tile !== this.centre || steps !== this.steps) {
      this.centre = tile;
      this.steps = steps;
      const visible = new Set(this.game.sphere.within(tile, steps));
      visible.add(tile);
      for (const [t, list] of this.tiles) {
        if (visible.has(t)) continue;
        for (const e of list) this.#remove(e);
        this.tiles.delete(t);
      }
      for (const t of visible) {
        if (this.tiles.has(t)) continue;
        this.tiles.set(t, this.#wanted(t).map(([model, look, o]) => this.#add(t, model, look, o, false)).filter(Boolean));
      }
    }
    for (const entry of this.moving) {
      let busy = false;
      for (let i = 0; i < 4; i++) {
        const gap = entry.goal[i] - entry.look[i];
        const step = SPEED[i] * dt;
        entry.look[i] = Math.abs(gap) <= step ? entry.goal[i] : entry.look[i] + Math.sign(gap) * step;
        if (entry.look[i] !== entry.goal[i]) busy = true;
      }
      entry.batch.setLook(entry, entry.look);
      if (!busy) this.moving.delete(entry);
    }
  }

  /** Everything disappears in the globe view. */
  show(visible) {
    for (const b of this.batches.values()) b.mesh.visible = visible;
  }
}
