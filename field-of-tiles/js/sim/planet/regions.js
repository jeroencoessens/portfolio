/** The red land of every region: how much it began with, and how much of it is free. */
import { REGIONS } from '../../config/regions.js';
import { KIND } from './worldgen.js';
import { STATE } from './states.js';
import { add, dot, length, unit } from './vector.js';

const MOST = 0.9; // part of the farms that `view` keeps in sight

export class Regions {
  constructor(game) {
    this.game = game;
    /** region -> tiles that were a farm or a hub */
    this.tiles = Object.fromEntries(REGIONS.filter((r) => r.land).map((r) => [r.id, []]));
    const { kind } = game.world;
    kind.forEach((k, tile) => (k === KIND.FARM || k === KIND.HUB) && this.tiles[this.of(tile)].push(tile));
    /** region -> how many of them are free */
    this.freed = {};
    this.count();
    game.on('freed', ({ tile }) => { this.freed[this.of(tile)]++; });
  }

  /** After loading. */
  count() {
    for (const [id, tiles] of Object.entries(this.tiles)) {
      this.freed[id] = tiles.filter((t) => this.game.state[t] >= STATE.FREED).length;
    }
  }

  get ids() {
    return Object.keys(this.tiles);
  }
  /** The region of a tile. */
  of(tile) {
    return this.game.wildlife.regionOf(tile).region.id;
  }
  /** How many farms it began with. */
  farms(id) {
    return this.tiles[id].length;
  }

  /** The middle of all land you freed, or where you began. */
  get middle() {
    const { sphere, state, tutorial } = this.game;
    const freed = Object.values(this.tiles).flat().filter((t) => state[t] >= STATE.FREED);
    const sum = freed.reduce((at, t) => add(at, sphere.centerOf(t)), [0, 0, 0]);
    return length(sum) > 0.01 ? unit(sum) : sphere.centerOf(tutorial.home);
  }
  /** Where to look to see a region from space. @returns {{at:number[], angle:number}} in radians around `at` */
  view(id) {
    const { sphere } = this.game;
    const places = this.tiles[id].map((t) => sphere.centerOf(t));
    const at = unit(places.reduce((sum, p) => add(sum, p), [0, 0, 0]));
    const away = places.map((p) => Math.acos(Math.min(1, dot(p, at)))).sort((a, b) => a - b);
    return { at, angle: away[Math.floor(away.length * MOST)] };
  }
}
