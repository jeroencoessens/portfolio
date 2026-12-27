/** Guardians watch over an area. Free every farm around one and it hands over a vehicle. */
import { GUARDIANS } from '../config/content.js';
import { STATE } from './states.js';

export class Guardians {
  constructor(game) {
    this.game = game;
    this.list = GUARDIANS.map((g) => ({ ...g, tile: this.#home(g), claimed: false, left: 0 }));
    this.refresh();
  }

  /** Nearest dry tile without a farm, so the guardian has somewhere to stand. */
  #home({ lat, lon }) {
    const { sphere, state } = this.game;
    const at = sphere.tileAtLatLon(lat, lon);
    return [at, ...sphere.within(at, 5)].find((t) => this.game.isLand(t) && state[t] === STATE.NONE) ?? at;
  }

  farmsLeft(guardian) {
    const { sphere, state, econ } = this.game;
    return sphere.within(guardian.tile, econ.guardians.radius)
      .filter((t) => state[t] === STATE.FARMED || state[t] === STATE.READY);
  }

  refresh() {
    for (const g of this.list) g.left = g.claimed ? 0 : this.farmsLeft(g).length;
  }

  onFreed() {
    for (const g of this.list) {
      if (g.claimed || !g.left) continue;
      g.left = this.farmsLeft(g).length;
      if (!g.left) this.game.emit('guardian', { guardian: g, change: 'ready' });
    }
  }

  /** The guardian on this tile that has something to give, if any. */
  readyAt(tile) {
    return this.list.find((g) => !g.claimed && !g.left && (g.tile === tile || this.game.sphere.neighboursOf(g.tile).includes(tile)));
  }

  claim(guardian) {
    if (guardian.claimed || guardian.left) return false;
    guardian.claimed = true;
    this.game.vehicles.add(guardian.reward);
    this.game.emit('guardian', { guardian, change: 'claimed' });
    return true;
  }

  toSave() {
    return this.list.filter((g) => g.claimed).map((g) => g.id);
  }

  load(ids = []) {
    for (const g of this.list) {
      g.claimed = ids.includes(g.id);
      if (g.claimed) this.game.vehicles.add(g.reward);
    }
    this.refresh();
  }
}
