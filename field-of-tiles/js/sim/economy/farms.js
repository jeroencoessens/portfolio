/** Winning over farms step by step, and freeing the land once everybody there agrees. */
import { KIND } from '../planet/worldgen.js';
import { STATE } from '../planet/states.js';
import { hash01 } from '../planet/rng.js';
import { RESCUED } from '../../config/regions.js';

export class Farms {
  constructor(game) {
    this.game = game;
    /** Steps left on farms you worked on. */
    this.hits = new Map();
  }

  /** The animals kept here, fixed per tile. */
  animal(tile) {
    return this.game.talks.animals.get(tile) ?? RESCUED[Math.floor(hash01(tile, 5) * RESCUED.length)];
  }

  // ── Winning over ──────────────────────────────────────────────────────

  /** Can the residents here be won over right now? */
  canChange(tile) {
    const { advisorReach, laws, reach, state, world } = this.game;
    return state[tile] === STATE.FARMED && reach[tile] > 0 &&
      (world.kind[tile] !== KIND.HUB || advisorReach[tile] === 1 || laws.has('hubs', tile));
  }
  /** Farms you are winning over right now. */
  workingOn() {
    return this.game.touch.find((t) => this.canChange(t));
  }

  hitsLeft(tile) {
    const { econ, state } = this.game;
    return state[tile] === STATE.FARMED ? Math.min(this.hits.get(tile) ?? Infinity, econ.farm.hits) : 0;
  }
  /** Steps it still takes. Power skips a few on a fresh farm. */
  #stepsLeft(tile) {
    const { econ: { farm: { hits, maxFirstHitBonus } }, partners } = this.game, left = this.hitsLeft(tile);
    if (left !== hits) return left;
    return Math.max(1, left - Math.min(Math.max(partners.powerAt(tile).SIGNUPS, 0), maxFirstHitBonus));
  }
  /** What a step brings in, on the land of a Partner at this level. */
  perStep(level) {
    return this.game.econ.farm.signupsPerHit + this.game.partners.power(level).SIGNUPS;
  }

  /** How many tiles away they hear what you do here. */
  hearing(tile) {
    const { econ, partners, reach, tutorial } = this.game;
    return tutorial.done ? econ.stages[partners.stageOf(reach[tile])].tiles : 0;
  }
  /** Those tiles. */
  wave(tile) {
    const steps = this.hearing(tile);
    return steps > 0 ? this.game.sphere.within(tile, steps) : [];
  }
  /** The tiles you touch that pass `test`, and those that hear the closest of them. */
  #inReach(test) {
    const near = this.game.touch.find(test);
    return near.length ? [...new Set([...near, ...this.wave(near[0]).filter(test)])] : near;
  }
  /** Farms that take a step when you do. */
  listening() {
    return this.#inReach((t) => this.canChange(t));
  }

  /** One step on a farm. @param {boolean} wide the farms around take it too */
  work(tile, wide = false) {
    const { laws, state, touch } = this.game;
    if (state[tile] !== STATE.FARMED) return;
    if (!this.canChange(tile)) return this.refuse(tile);
    touch.time.set(tile, 0);
    const touching = new Set(touch.tiles.map((c) => c.tile)); // those take their own steps
    const others = wide ? this.wave(tile).filter((t) => this.canChange(t) && !touching.has(t)) : [];
    if (others.length) this.game.emit('heard', { tile, steps: this.hearing(tile) });
    this.#advance([tile, ...others], tile, (t) => 1 + laws.headStart(t));
  }
  /** This farm does not listen yet. */
  refuse(tile) {
    this.game.emit('blocked', { hub: this.game.reach[tile] > 0 });
  }

  /** Farms that agree at once. The signups of the skipped steps are paid too. @returns {number} how many */
  convince(tiles) {
    const willing = tiles.filter((t) => this.canChange(t) && !this.game.isHub(t));
    this.#advance(willing, tiles[0], () => Infinity);
    return willing.length;
  }

  /** Steps on several farms at once. @param {number} from where it starts @param {(tile:number) => number} steps */
  #advance(tiles, from, steps) {
    const { game } = this, { econ, laws, partners, state, touch } = game;
    let signups = 0;
    for (const tile of tiles) {
      const { signupsPerHit, signupsWhenReady } = game.isHub(tile) ? econ.hub : econ.farm;
      const before = this.#stepsLeft(tile), taken = Math.min(before, steps(tile)), left = before - taken;
      const each = signupsPerHit + partners.powerAt(tile).SIGNUPS;
      const gathered = taken * each + (left ? 0 : signupsWhenReady - signupsPerHit);
      signups += Math.round(gathered * laws.support(tile));
      if (left) this.hits.set(tile, left);
      else {
        this.hits.delete(tile);
        touch.time.delete(tile);
        state[tile] = STATE.READY;
      }
      game.emit(left ? 'worked' : 'ready', { tile, from, left });
    }
    game.give('SIGNUPS', signups, from, 'gather');
  }

  // ── Freeing ───────────────────────────────────────────────────────────

  /** Tiles you can free from here. */
  readyNear() {
    return this.#inReach((t) => this.game.state[t] === STATE.READY);
  }
  /** Those your insight pays for, but at least one. */
  payable() {
    const { econ: { liberation: { allowDebt, pityCost } }, resources, tutorial } = this.game, ready = this.readyNear();
    if (allowDebt || !tutorial.done || !(pityCost > 0)) return ready;
    return ready.slice(0, Math.max(1, Math.floor(resources.PITY / pityCost)));
  }

  /** @param {'now'|'gift'} how now = it costs insight */
  canLiberate(tiles, how = 'now') {
    const { econ: { liberation: { allowDebt, pityCost } }, resources, tutorial } = this.game;
    if (!tiles.length) return false;
    return how !== 'now' || allowDebt || !tutorial.done || resources.PITY >= pityCost * tiles.length;
  }

  liberate(tiles, how = 'now') {
    const { game } = this, ready = tiles.filter((t) => game.state[t] === STATE.READY);
    if (!this.canLiberate(ready, how)) {
      if (ready.length) game.emit('short');
      return 0;
    }
    for (const tile of ready) this.#free(tile, how, ready[0]);
    game.guardians.onFreed();
    return ready.length;
  }

  /** @param {number} from where it starts */
  #free(tile, how, from) {
    const { game } = this, { econ: { liberation: rules }, tutorial } = game;
    const hub = game.isHub(tile), animal = this.animal(tile), amount = hub ? rules.hubAnimals : rules.animals;
    game.state[tile] = STATE.FREED;
    game.freed++;
    game.rescued[animal] += amount;
    if (tutorial.done) {
      if (how === 'now') game.give('PITY', -rules.pityCost, tile, 'liberate');
      const votes = (hub ? rules.hubVotes : rules.votes) + game.partners.powerAt(tile).VOTES;
      game.give('VOTES', votes, tile, 'liberate');
    }
    game.emit('freed', { tile, from, animal, amount, hub });
    game.missions.progress('LIBERATE');
    if (tutorial.done) game.wildlife.onFreed(tile);
  }
}
