/** Each guardian hands over a vehicle once the farms around them are free. */
import { GUARDIANS, VEHICLES } from '../config/content.js';
import { STATE } from './states.js';

export class Guardians {
  constructor(game) {
    this.game = game;
    this.list = GUARDIANS.map((g) => ({
      ...g,
      kind: VEHICLES[g.vehicle].kind,
      tile: this.#home(g),
      claimed: false,
      left: 0,
    }));
    this.looks = {}; // kind -> the vehicle in use
    this.refresh();
    game.levels.onOpen('guardians', () => this.list.forEach((g) => g.claimed || g.left || this.#ready(g)));
  }

  /** Nearest dry tile without a farm. */
  #home({ lat, lon }) {
    const { sphere, state } = this.game;
    const at = sphere.tileAtLatLon(lat, lon);
    return [at, ...sphere.within(at, 5)].find((t) => this.game.isLand(t) && state[t] === STATE.NONE) ?? at;
  }

  /** Whoever stands on this tile. */
  at(tile) {
    return this.list.find((g) => g.tile === tile);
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
      if (!g.left && this.game.levels.has('guardians')) this.#ready(g);
    }
  }
  #ready(guardian) {
    this.game.emit('guardian', { guardian, change: 'ready' });
  }

  /** The guardian on this tile who has something to give, if any. */
  readyAt(tile) {
    const { levels, sphere } = this.game;
    const beside = (g) => g.tile === tile || sphere.neighboursOf(g.tile).includes(tile);
    return levels.has('guardians') ? this.list.find((g) => !g.claimed && !g.left && beside(g)) : undefined;
  }

  claim(guardian) {
    if (guardian.claimed || guardian.left) return false;
    guardian.claimed = true;
    this.game.vehicles.add(guardian.kind);
    this.looks[guardian.kind] = guardian.vehicle;
    this.game.emit('guardian', { guardian, change: 'claimed' });
    return true;
  }

  /** Names of your vehicles, see VEHICLES. */
  get mine() {
    return this.list.filter((g) => g.claimed).map((g) => g.vehicle);
  }
  /** The one you use of this kind. */
  look(kind) {
    return this.looks[kind] ?? Object.keys(VEHICLES).find((id) => VEHICLES[id].kind === kind);
  }
  choose(id) {
    if (this.mine.includes(id)) this.looks[VEHICLES[id].kind] = id;
  }

  toSave() {
    return this.list.filter((g) => g.claimed).map((g) => g.id);
  }

  load(ids = [], looks = {}) {
    for (const g of this.list) {
      g.claimed = ids.includes(g.id);
      if (g.claimed) this.game.vehicles.add(g.kind);
    }
    for (const id of this.mine) this.looks[VEHICLES[id].kind] ??= id;
    for (const id of Object.values(looks)) this.choose(id);
    this.refresh();
  }
}
