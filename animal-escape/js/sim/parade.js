/**
 * The rules of a parade: a short run over a planet that is free, just for fun. It takes no dice. You throw two, and choose
 * whether you go with one of them, the other, or both. Every tile counts once for everybody who walks, so the sooner your
 * friends are along, the better. As in game.js nothing here draws or waits.
 */
import { BOARD, FRIENDS, PARADE } from '../config/economy.js';
import { shuffle } from './random.js';

const LAP = BOARD.length;

export class Parade {
  /** @param {{random?:() => number}} [o] */
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.at = 0;
    this.throws = PARADE.throws;
    this.steps = 0; // of everybody together: what it is all about
    this.along = []; // numbers of the friends that walk with you, in the order they came
    this.options = null; // where you can go now
    const free = BOARD.map((kind, tile) => tile).filter((tile) => tile >= PARADE.from && BOARD[tile] !== 'surprise');
    this.waiting = new Map(shuffle(free, random).slice(0, FRIENDS.planet).map((tile, n) => [tile, n])); // tile -> who stands there
  }

  get over() {
    return !this.throws && !this.options;
  }
  /** How many walk. */
  get size() {
    return 1 + this.along.length;
  }
  /** What lies there. @returns {{steps:number, tile:number, friend?:number, again:boolean}} */
  #option(steps) {
    const tile = (this.at + steps) % LAP;
    return { steps, tile, friend: this.waiting.get(tile), again: BOARD[tile] === 'surprise' };
  }

  /** @returns {{dice:number[], double:boolean, options:object[]}} where you can go: with the lowest, the highest, and both */
  throw() {
    if (this.options || !this.throws) return null;
    const dice = [this.#die(), this.#die()], [low, high] = [...dice].sort((a, b) => a - b), double = low === high;
    this.throws--;
    if (double) this.throws++; // and once more
    this.options = [...new Set([low, high, low + high])].map((steps) => this.#option(steps));
    return { dice, double, options: this.options };
  }
  #die() {
    return 1 + Math.floor(this.random() * 6);
  }

  /** @param {number} i which one @returns {{run:{tile:number, steps:number}[], friend?:number, again:boolean, over:boolean}} steps: what you had there */
  go(i) {
    const option = this.options?.[i];
    if (!option) return null;
    const run = Array.from({ length: option.steps }, (_, k) => ({ tile: (this.at + k + 1) % LAP, steps: (this.steps += this.size) }));
    this.at = option.tile;
    this.options = null;
    if (option.friend !== undefined) {
      this.waiting.delete(option.tile);
      this.along.push(option.friend);
    }
    if (option.again) this.throws++;
    return { run, friend: option.friend, again: option.again, over: this.over };
  }
}
/** How many stars so many steps are. */
export const starsFor = (steps) => PARADE.stars.filter((least) => steps >= least).length;
