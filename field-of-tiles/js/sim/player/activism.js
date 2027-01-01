/** What you did in real life. It frees land as insight does, but it brings something instead of costing it. */
import { ACTIONS } from '../../config/activism.js';
import { list } from '../save.js';
import { STATE } from '../planet/states.js';

const CLOSE = 12; // steps to a farm that hears about it

export class Activism {
  constructor(game) {
    this.game = game;
    this.last = new Map(); // id of ACTIONS -> the last day you did it
    this.count = 0; // everything you did
    this.tiles = 0; // and what it freed
  }

  /** It counted today already. */
  done(id) {
    return this.last.get(id) === this.game.today;
  }
  /** Can it count now? In Unity as often as you like, for the purple tiles around you. */
  can(id) {
    const { econ: { activism }, tutorial } = this.game;
    return tutorial.done && (activism.perTile ? this.game.farms.readyNear().length > 0 : !this.done(id));
  }

  /** What takes longer counts for more. */
  #weight(id) {
    return ACTIONS.find((action) => action.id === id).long ? this.game.econ.activism.long : 1;
  }
  /** What these bring together, the rarest first. @param {string[]} ids of ACTIONS */
  reward(ids) {
    const { game } = this, { credits, perTile, pity, steps, votes } = game.econ.activism;
    const n = perTile ? game.farms.readyNear().length : ids.reduce((sum, id) => sum + this.#weight(id), 0);
    const first = ACTIONS.every(({ id }) => !this.done(id)); // of this day
    return {
      CREDITS: credits * (perTile ? n : Number(first)), VOTES: n * Math.max(votes, game.income.worth(steps, 'VOTES')),
      PITY: n * pity,
    };
  }

  /** You did these. @param {string[]} ids of ACTIONS @returns {number} how many tiles that freed */
  act(ids) {
    const { game } = this, mine = ids.filter((id) => this.can(id));
    if (!mine.length) return 0;
    for (const [type, n] of Object.entries(this.reward(mine))) game.give(type, n, -1, 'action');
    let tiles = 0;
    for (const id of mine) {
      for (let i = this.#weight(id); i > 0; i--) tiles += this.#free();
      this.last.set(id, game.today);
      game.emit('acted');
    }
    this.count += mine.length;
    this.tiles += tiles;
    return tiles;
  }
  /** The purple tiles around you, or else the closest farm. */
  #free() {
    const { game } = this, ready = game.farms.readyNear();
    if (ready.length || game.econ.activism.perTile) return game.farms.liberate(ready, 'gift');
    const willing = (t) => game.state[t] === STATE.READY || (game.farms.canChange(t) && !game.isHub(t));
    const farm = game.nearest(game.here, willing, CLOSE);
    if (farm === undefined) return 0;
    if (game.state[farm] !== STATE.READY) game.farms.convince([farm]);
    return game.farms.liberate([farm], 'gift');
  }

  toSave() {
    return { last: [...this.last], count: this.count, tiles: this.tiles };
  }
  load(data) {
    this.last = new Map(list(data?.last).filter(([id]) => ACTIONS.some((action) => action.id === id)));
    this.count = Number(data?.count) || 0;
    this.tiles = Number(data?.tiles) || 0;
  }
}
