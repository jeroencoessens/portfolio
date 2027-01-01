/** Standing on tiles. Every so often one takes a step: a farm that listens, or something to learn. */
import { STATE } from '../planet/states.js';

export class Touch {
  constructor(game) {
    this.game = game;
    this.tiles = []; // [{ tile, distance }], nearest first. Distance 1 is the edge of the tile
    this.time = new Map(); // tile -> seconds since its last step
  }

  /** The ones close enough that pass `test`, nearest first. */
  find(test) {
    return this.tiles.filter((c) => c.distance <= this.game.econ.farm.contact && test(c.tile)).map((c) => c.tile);
  }

  /** @param {boolean} auto auto-walk steers */
  update(dt, auto) {
    const { econ: { farm, partner, pity }, farms, partners } = this.game;
    const [closest] = farms.workingOn();
    for (const { tile, distance } of this.tiles) {
      if (partners.has(tile)) {
        if (distance <= partner.contact) partners.invest(partners.get(tile), dt);
      } else if (distance <= farm.contact) {
        // The first step on a farm comes sooner.
        if (farms.canChange(tile)) {
          this.#step(tile, dt, farm.hitInterval, farm.hitInterval - farm.firstHitDelay, tile === closest);
        } else if (this.teaches(tile) && (pity.whileAutoWalking || !auto)) this.#step(tile, dt, this.learnEvery);
      }
    }
  }

  /**
   * Time on a tile, with a step every `interval` seconds.
   * @param {number} start the time it begins with @param {boolean} wide the farms around hear it too
   */
  #step(tile, dt, interval, start = 0, wide = false) {
    const { farms, state } = this.game, before = state[tile];
    let time = (this.time.get(tile) ?? start) + dt;
    for (let guard = 0; time >= interval - 1e-9 && state[tile] === before && guard < 20; guard++) {
      time -= Math.max(0.01, interval);
      if (farms.canChange(tile)) farms.work(tile, wide);
      else this.#learn(tile);
    }
    if (state[tile] === before) this.time.set(tile, time);
    else this.time.delete(tile);
  }

  /** Is there something to learn here? At what was built, and at farms that do not listen yet. */
  teaches(tile) {
    const { farms, partners, state } = this.game;
    return !partners.has(tile) &&
      (state[tile] === STATE.BUILT || (state[tile] === STATE.FARMED && !farms.canChange(tile)));
  }
  /** Seconds until the next insight here. Shorter while you have few signups, so a new Partner is close. */
  get learnEvery() {
    const { interval, lowSignups, lowInterval } = this.game.econ.pity;
    return this.game.resources.SIGNUPS < lowSignups ? Math.min(interval, lowInterval) : interval;
  }
  /** How much insight a step here brings. */
  insightAt(tile) {
    const { buildings, econ, lessons } = this.game;
    return econ.pity.perTick + (buildings.typeAt(tile) === 'CROPS' ? lessons.value('eastasia') : 0);
  }
  #learn(tile) {
    const { farms, state } = this.game;
    this.game.give('PITY', this.insightAt(tile), tile, 'learn');
    if (state[tile] === STATE.FARMED) farms.refuse(tile);
  }
}
