/** The models on the tiles around the player, and how they change. */
import { hash01 } from '../../sim/planet/rng.js';
import { STATE } from '../../sim/planet/states.js';
import { KIND } from '../../sim/planet/worldgen.js';
import { ALL, Batch, GONE } from '../materials.js';
import { modelGeometry } from '../models/models.js';
import { PENNANTS } from '../models/towns.js';
import { calm } from '../motion.js';
import { DETAIL } from '../models/shapes.js';

const CAPACITY = 1700; // copies of one model: more than there are tiles in sight
const DETAILED = 9; // steps around the player: further away models are simple and have no shadow
/** Change per second of each value of a look, see materials.js. */
const SPEED = [16, 1.6, 1.4, 5];
const GROWN = [ALL, 1, 1, 1];
/** A farmer who joined you still lives there, so that building is small and at the back. */
const SMALL = { x: -0.5, z: -0.62, scale: 0.7 };
/** A little jump: how much smaller, and how fast it swings and fades. */
const POP = { size: 0.3, swing: 15, fade: 8, seconds: 0.6 };

/** What grows on wild land, by its climate: [chance up to, model]. */
const NATURE = {
  ice: [[0.22, 'ice']],
  tundra: [[0.3, 'moss'], [0.42, 'rocks'], [0.5, 'ice']],
  taiga: [[0.48, 'firs'], [0.6, 'grass'], [0.66, 'rocks']],
  meadow: [[0.34, 'grass'], [0.5, 'grove'], [0.58, 'flowers'], [0.64, 'rocks']],
  jungle: [[0.42, 'palms'], [0.62, 'ferns'], [0.68, 'flowers']],
  savanna: [[0.34, 'grass'], [0.5, 'acacia'], [0.58, 'rocks']],
  steppe: [[0.4, 'grass'], [0.52, 'rocks'], [0.58, 'flowers']],
  desert: [[0.16, 'cactus'], [0.4, 'rocks']],
};

export class Props {
  constructor(scene) {
    this.scene = scene;
    /** Model -> { near, far }. */
    this.batches = new Map();
    /** Tile -> list of { model, near, batch, slot, look, goal, matrix }. */
    this.tiles = new Map();
    this.moving = new Set();
    this.popping = new Map(); // entry -> seconds
    this.centre = -1;
    /** Something came, went or was finished: look again where lamps are. */
    this.changed = true;
  }

  attach(game, ground, place) {
    for (const list of this.tiles.values()) for (const entry of list) entry.batch.remove(entry);
    for (const all of [this.tiles, this.moving, this.popping]) all.clear();
    Object.assign(this, { game, ground, place, centre: -1 });
  }

  /** Hidden in the globe view. */
  show(visible) {
    for (const { near, far } of this.batches.values()) near.mesh.visible = far.mesh.visible = visible;
  }

  #batches(model) {
    let both = this.batches.get(model);
    if (!both) {
      both = {
        near: new Batch(modelGeometry(model), CAPACITY),
        far: new Batch(modelGeometry(model, DETAIL.FAR), CAPACITY, { shadow: false }),
      };
      this.batches.set(model, both);
      this.scene.add(both.near.mesh, both.far.mesh);
    }
    return both;
  }
  #pieces(model) {
    return this.#batches(model).near.pieces;
  }

  // ── What stands on a tile: a list of { model, look, ...options of Place.matrix } ──

  #wanted(t) {
    const { game } = this;
    const kind = game.world.kind[t], state = game.state[t];
    if (kind === KIND.WATER) return [];
    if (state === STATE.BUILT) return this.#building(t);
    if (state === STATE.FARMED || state === STATE.READY || kind >= KIND.FARM) return this.#farm(t, kind, state);
    if (game.atlas.at(t)) return [{ model: 'city', look: GROWN, spin: this.place.spin(t, { vary: false }) }];
    return this.#nature(t);
  }

  #farm(t, kind, state) {
    const { game } = this;
    const hub = kind === KIND.HUB, freed = state === STATE.FREED, model = hub ? 'hub' : 'farm';
    const spin = this.place.spin(t, { vary: !game.talks.animals.has(t) });
    if (hub && freed) { // the building stays, and nature moves in around it
      return [
        { model: 'hub', look: [0, 0, 0, 1], spin },
        { model: 'overgrown', look: [this.#pieces('overgrown') + 1, 1, 1, 1], spin },
      ];
    }
    const left = state === STATE.FARMED ? game.farms.hitsLeft(t) / game.econ.farm.hits : 0;
    const green = hash01(t, 7) * 0.3; // where the plants start
    const pieces = freed ? GONE : Math.ceil(left * this.#pieces(model));
    const list = [{ model, spin, look: [pieces, green + (1 - left) * (1 - green), freed ? 1 : 0, 1] }];
    if (freed) list.push({ model: 'sprout', look: GROWN, spin });
    else list.push({ model: `herd-${game.farms.animal(t)}`, look: [ALL, 0, 1, 1], spin: spin + 1 });
    if (state === STATE.READY) list.push({ model: 'arrow', look: [ALL, 0, 1, 1], spin });
    return list;
  }

  #building(t) {
    const { game, place } = this;
    const model = game.buildings.styleAt(t);
    const grown = Math.max(0.12, game.wild.progress(t)); // only wild places take their time
    const look = [(this.#pieces(model) + 1) * grown, 1, 1, 1], partner = game.partners.get(t);
    if (!partner) return [{ model, look, spin: place.spin(t, { corner: true }) }];
    const spin = place.spin(t, { vary: false });
    look[0] -= Math.max(0, PENNANTS + 1 - game.partners.stageOf(partner.reach));
    if (!game.talks.animals.has(t)) return [{ model, look, spin, scale: 1.12 }];
    return [{ model, look, spin, ...SMALL }, { model: 'garden', look: GROWN, spin }];
  }

  #nature(t) {
    const found = NATURE[this.ground.climate(t)].find(([chance]) => hash01(t, 8) < chance);
    if (!found) return [];
    const look = [ALL, 1, 1 - this.ground.dirt(t), 1];
    return [{ model: found[1], look, spin: hash01(t, 9) * Math.PI * 2, scale: 0.8 + hash01(t, 10) * 0.45 }];
  }

  // ── Changes ───────────────────────────────────────────────────────────

  /** Something changed on a tile: new models grow in, others change step by step. */
  touch(t) {
    const old = this.tiles.get(t);
    if (!old) return;
    const kept = this.#wanted(t).map((wanted) => {
      const entry = old.find((e) => e.model === wanted.model);
      if (!entry) return this.#add(t, wanted, { growing: true });
      old.splice(old.indexOf(entry), 1);
      entry.goal = wanted.look;
      this.moving.add(entry);
      return entry;
    });
    for (const entry of old) this.#remove(entry);
    this.tiles.set(t, kept);
  }

  /** What stands on a tile gives way, and comes back up. */
  pop(t) {
    if (!calm()) for (const entry of this.tiles.get(t) ?? []) this.popping.set(entry, 0);
  }
  #jump(entry, time) {
    const { size, swing, fade, seconds } = POP;
    const over = time > seconds;
    const smaller = over ? 0 : size * Math.sin(swing * time) * Math.exp(-fade * time);
    const [pieces, growth, fresh, scale] = entry.look;
    entry.batch.setLook(entry, [pieces, growth, fresh, scale * (1 - smaller)]);
    if (over) this.popping.delete(entry);
    else this.popping.set(entry, time);
  }

  #add(tile, { model, look, ...options }, { growing = false } = {}) {
    const near = this.near.has(tile);
    const entry = { model, near, goal: look, look: [...look], matrix: this.place.matrix(tile, options) };
    if (growing) {
      entry.look[0] = 0;
      entry.look[3] = this.#pieces(model) ? 1 : 0;
      this.moving.add(entry);
    }
    this.#draw(entry);
    return entry;
  }
  #draw(entry) {
    this.changed = true;
    entry.batch = this.#batches(entry.model)[entry.near ? 'near' : 'far'];
    entry.batch.add(entry, entry.matrix, entry.look);
  }
  #remove(entry) {
    this.changed = true;
    this.moving.delete(entry);
    this.popping.delete(entry);
    entry.batch.remove(entry);
  }

  /** Show the tiles around the player. */
  #surround(tile, steps) {
    const { sphere } = this.game;
    this.centre = tile;
    this.steps = steps;
    this.near = new Set([tile, ...sphere.within(tile, DETAILED)]);
    const visible = new Set([tile, ...sphere.within(tile, steps)]);
    for (const [t, list] of this.tiles) {
      if (!visible.has(t)) {
        for (const entry of list) this.#remove(entry);
        this.tiles.delete(t);
        continue;
      }
      const near = this.near.has(t);
      for (const entry of list) {
        if (entry.near === near) continue;
        entry.batch.remove(entry);
        entry.near = near;
        this.#draw(entry);
      }
    }
    for (const t of visible) {
      if (!this.tiles.has(t)) this.tiles.set(t, this.#wanted(t).map((wanted) => this.#add(t, wanted)));
    }
  }

  /** Everything with lamps. What is still being built has none. */
  *lit() {
    for (const list of this.tiles.values()) for (const entry of list) {
      const { matrix, look: [pieces], batch: { lamps } } = entry;
      if (!lamps.length || this.moving.has(entry)) continue;
      yield { matrix, lamps: lamps.filter(({ piece }) => piece <= pieces) };
    }
  }

  /** @returns {boolean} false when it is finished */
  #change(entry, dt) {
    let busy = false;
    entry.goal.forEach((goal, i) => {
      const gap = goal - entry.look[i], step = SPEED[i] * dt;
      entry.look[i] = Math.abs(gap) <= step ? goal : entry.look[i] + Math.sign(gap) * step;
      busy ||= entry.look[i] !== goal;
    });
    entry.batch.setLook(entry, entry.look);
    return busy;
  }

  /** @param {number} tile the player's @param {number} steps how far props are shown */
  update(dt, tile, steps) {
    if (tile !== this.centre || steps !== this.steps) this.#surround(tile, steps);
    for (const entry of this.moving) {
      if (this.#change(entry, dt)) continue;
      this.moving.delete(entry);
      this.changed = true;
    }
    for (const [entry, time] of this.popping) this.#jump(entry, time + dt);
  }
}
