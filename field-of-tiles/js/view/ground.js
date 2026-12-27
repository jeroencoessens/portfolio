/** Decides the colour of every tile. Works on plain numbers so it stays fast for a whole planet. */
import { KIND, tilePixel } from '../sim/worldgen.js';
import { STATE } from '../sim/states.js';
import { hash01 } from '../sim/rng.js';
import { TILES } from '../config/look.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const C = Object.fromEntries(Object.entries(TILES).map(([k, v]) => [k, rgb(v)]));

/** Meaning of the alpha byte. The planet shader reads these. */
export const FLAG = { LAND: 1, FARM: 2, FREED: 4, LEAF: 8, AMERICAS: 16 };

/** Unity darkens wild land next to farms with a brown soft-light blend. */
const brown = ([r, g, b]) => [r * 0.95, g * 0.76, b * 0.64]; // same tint as Unity, a little lighter

export class Ground {
  /**
   * @param {import('../sim/hexasphere.js').Hexasphere} sphere
   * @param {object} world from generateWorld()
   * @param {{width:number, height:number, data:Uint8ClampedArray}} earth equirectangular colour map
   */
  constructor(sphere, world, earth) {
    this.sphere = sphere;
    this.world = world;
    const n = sphere.count;
    /** Natural colours, never changes. */
    this.earth = new Uint8Array(n * 4);
    /** What the player sees. */
    this.tiles = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const p = tilePixel(sphere, i, earth.width, earth.height) * 4;
      const land = world.kind[i] !== KIND.WATER;
      this.earth[i * 4] = earth.data[p];
      this.earth[i * 4 + 1] = earth.data[p + 1];
      this.earth[i * 4 + 2] = earth.data[p + 2];
      this.earth[i * 4 + 3] = (land ? FLAG.LAND : 0) | (world.americas[i] ? FLAG.AMERICAS : 0);
    }
    /** 1 where a freed tile nearby has brought the colours back. */
    this.healed = new Uint8Array(n);
    this.game = null;
    for (let i = 0; i < n; i++) this.paint(i);
  }

  /** Start showing the state of a game. */
  attach(game) {
    this.game = game;
    this.healed.fill(0);
    for (let i = 0; i < this.sphere.count; i++) if (this.#wasFreed(i)) this.#heal(i);
    this.paintAll();
  }

  #wasFreed(i) {
    return this.world.kind[i] >= KIND.FARM && this.game.state[i] >= STATE.FREED;
  }

  #heal(tile) {
    this.healed[tile] = 1;
    for (const t of this.sphere.within(tile, 2)) this.healed[t] = 1;
  }

  /** A tile was freed: colours return within two steps. */
  freed(tile) {
    this.#heal(tile);
    this.repaint(tile, 2);
  }

  paintAll() {
    for (let i = 0; i < this.sphere.count; i++) this.paint(i);
  }
  repaint(tile, steps) {
    this.paint(tile);
    for (const t of this.sphere.within(tile, steps)) this.paint(t);
  }

  #nextToFarm(i) {
    const { neighbours } = this.sphere;
    for (let k = i * 6; k < i * 6 + 6; k++) {
      const m = neighbours[k];
      if (m < 0 || this.world.kind[m] < KIND.FARM) continue;
      if (!this.game || this.game.state[m] < STATE.FREED) return true;
    }
    return false;
  }

  paint(i) {
    const { earth, tiles, world, game } = this;
    const o = i * 4;
    const kind = world.kind[i];
    let color = [earth[o], earth[o + 1], earth[o + 2]];
    let flags = earth[o + 3];
    if (kind !== KIND.WATER) {
      const farm = kind >= KIND.FARM;
      const state = game ? game.state[i] : farm ? STATE.FARMED : kind === KIND.CROPS ? STATE.BUILT : STATE.NONE;
      const reach = game ? game.reach[i] > 0 : false;
      if (state === STATE.FARMED || state === STATE.READY) flags |= FLAG.FARM;
      else if (farm) flags |= FLAG.FREED;

      if (state === STATE.FARMED) {
        if (kind === KIND.HUB) color = !reach ? C.hubOutside : game.advisorReach[i] ? C.hub : C.hubLocked;
        else color = reach ? C.farm : C.farmOutside;
      } else if (state === STATE.READY) color = C.ready;
      else if (game?.partners.has(i)) color = C.partner;
      else if (state === STATE.BUILT) color = mix(color, game?.typeAt(i) === 'CROPS' || !game ? C.crops : C.grown, 0.55);
      else {
        if (kind !== KIND.BARREN && !this.healed[i] && this.#nextToFarm(i)) color = brown(color);
        else if (this.healed[i]) color = lift(color, 1.18);
        if (reach) color = mix(color, C.reachTint, 0.16);
        if (kind !== KIND.BARREN && state === STATE.NONE && hash01(i, 1) < 0.2) flags |= FLAG.LEAF;
      }
    }
    tiles[o] = color[0];
    tiles[o + 1] = color[1];
    tiles[o + 2] = color[2];
    tiles[o + 3] = flags;
  }
}

const mix = (a, b, t, k = 1) => [0, 1, 2].map((i) => (a[i] + (b[i] - a[i]) * t) * k);
const lift = (a, k) => a.map((v) => Math.min(255, v * k));
