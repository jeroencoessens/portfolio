/** Where the arrow and the golden edge on the ground point to. */
import { STATE } from '../../sim/planet/states.js';

const READY = 5, FARM = 12; // steps
const EVERY = 0.4; // seconds between two looks around
const THERE = 1.5; // steps

export class Compass {
  constructor(app) {
    this.app = app;
  }

  attach(game) {
    this.game = game;
    this.guide = -1;
    this.nearest = -1;
    this.wait = 0;
  }

  /** Show the way to this tile, until you are there. */
  lead(tile) {
    this.guide = tile;
  }
  stop(tile = this.guide) {
    if (this.guide === tile) this.guide = -1;
  }

  /** @returns {{goal?:number, target:number}} the arrow points at `goal`, the edge is around `target` */
  read(dt) {
    const { game, app: { trip, walker } } = this;
    const goal = (game.tutorial.goal() ?? game.guide.goal)?.target ?? this.guide;
    if (goal >= 0) {
      if (goal !== this.guide || trip.steps(goal) > THERE) return { goal, target: goal };
      this.stop();
    }
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = EVERY;
      const near = (test, steps) => game.nearest(walker.tile, test, steps);
      this.nearest = near((t) => game.state[t] === STATE.READY, READY) ??
        near((t) => game.farms.canChange(t), FARM) ?? -1;
    }
    return { target: walker.flying ? -1 : this.nearest };
  }
}
