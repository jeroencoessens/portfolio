/** The colour of every tile. */
import { KIND, tilePixel } from '../sim/worldgen.js';
import { STATE } from '../sim/states.js';
import { hash01 } from '../sim/rng.js';
import { CLIMATES, LAND, SEA, TILES } from '../config/look.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const read = (colors) => Object.fromEntries(Object.entries(colors).map(([k, v]) =>
  [k, typeof v === 'string' ? rgb(v) : v]));
const C = read({ ...TILES, deep: SEA.deep, dirt: LAND.dirt.color, meadow: CLIMATES.meadow.land });
const climates = Object.entries(CLIMATES).map(([name, colors]) => ({ name, ...read(colors) }));
const LEAFY = new Set(['taiga', 'meadow', 'jungle', 'savanna']);
const BORDER = 6; // degrees over which one climate turns into the next, tile by tile

/** Bits of the alpha byte, read by the planet shader. */
export const FLAG = { LAND: 1, FARM: 2, FREED: 4, LEAF: 8, AMERICAS: 16, BARREN: 32 };

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lightness = ([r, g, b]) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
/** The same colour, as light as this. */
const lit = (color, light) => color.map((v) => Math.min(255, (v * light) / Math.max(0.05, lightness(color))));

/** The palest sand is almost as light, but yellow. */
const isIce = ([r, g, b]) => b > 170 && r - b < 35;

/**
 * Forests in the far north and at the equator look the same from space, so it also counts how far away the equator is.
 * @param {number[]} color from space @param {number} degrees from the equator @param {number} chance 0 to 1
 * @returns {keyof typeof CLIMATES}
 */
function climateOf(color, degrees, chance) {
  const [r, g] = color, green = g - r;
  if (isIce(color)) return 'ice';
  if (degrees > 67 || (degrees > 61 && green < 8)) return chance < (degrees - 62) / 16 ? 'ice' : 'tundra';
  if (degrees > 56) return 'taiga';
  if (green < -20 || lightness(color) > 0.65) return 'desert';
  if (degrees < 17 && green > 12) return 'jungle';
  if (green < 4) return degrees < 27 ? 'savanna' : 'steppe';
  return 'meadow';
}

const USUAL = lightness(C.meadow);
/** The colour of a farm: lighter on sand and snow, darker in the jungle. So it stands out everywhere. */
function farmed(color, land, { tint, light }) {
  return lit(mix(color, land, tint), lightness(color) * (1 + light * (lightness(land) - USUAL)));
}

/** From the picture taken in space to ground in daylight. */
function daylight(color, { land, lean }) {
  const light = lightness(color), dark = (1 - light) ** 2;
  return mix(lit(color, light + LAND.lift * dark), land, lean);
}

/** Browner and darker. @param {number} dirt 0 to 1 */
function spoiled(color, dirt) {
  const { tint, dark } = LAND.dirt;
  return dirt ? lit(mix(color, C.dirt, tint * dirt), lightness(color) * (1 - dark * dirt)) : color;
}

export class Ground {
  /**
   * @param {import('../sim/hexasphere.js').Hexasphere} sphere
   * @param {object} world from generateWorld()
   * @param {{width:number, height:number, data:Uint8ClampedArray}} earth equirectangular colour map
   */
  constructor(sphere, world, earth) {
    this.sphere = sphere;
    this.world = world;
    this.picture = earth;
    const n = sphere.count;
    /** Land and sea without a game. */
    this.earth = new Uint8Array(n * 4);
    /** What the player sees. */
    this.tiles = new Uint8Array(n * 4);
    this.climates = Array(n);
    for (let i = 0; i < n; i++) {
      const land = world.kind[i] !== KIND.WATER, color = this.#fromSpace(i);
      const degrees = Math.abs(Math.asin(sphere.centers[i * 3 + 1])) * (180 / Math.PI) + (hash01(i, 21) - 0.5) * BORDER;
      const climate = climateOf(color, degrees, hash01(i, 22));
      this.climates[i] = climates.find(({ name }) => name === climate);
      this.earth.set(land ? daylight(color, this.climates[i]) : isIce(color) ? color : C.deep, i * 4);
      this.earth[i * 4 + 3] = (land ? FLAG.LAND : 0) | (world.americas[i] ? FLAG.AMERICAS : 0) |
        (world.kind[i] === KIND.BARREN ? FLAG.BARREN : 0);
    }
    /** 1 where a freed tile nearby brought the colours back. */
    this.healed = new Uint8Array(n);
    this.game = null;
    this.repaintAll();
  }

  #fromSpace(tile) {
    const { data, width, height } = this.picture, at = tilePixel(this.sphere, tile, width, height) * 4;
    return data.subarray(at, at + 3);
  }
  /** @returns {keyof typeof CLIMATES} */
  climate(tile) {
    return this.climates[tile].name;
  }

  /** Show the state of a game. */
  attach(game) {
    this.game = game;
    this.healed.fill(0);
    for (let i = 0; i < this.sphere.count; i++) if (this.#wasFreed(i)) this.#heal(i);
    this.repaintAll();
  }

  #wasFreed(i) {
    return this.world.kind[i] >= KIND.FARM && this.game.state[i] >= STATE.FREED;
  }

  #heal(tile) {
    this.healed[tile] = 1;
    for (const t of this.sphere.within(tile, 2)) this.healed[t] = 1;
  }

  /** Colours return within two steps, once these tiles are painted. @returns {number[]} */
  freed(tile) {
    this.#heal(tile);
    return [tile, ...this.sphere.within(tile, 2)];
  }

  /** A tile changed, and maybe the land around it. */
  repaint(tile, steps = 0) {
    this.repaintAll([tile, ...this.sphere.within(tile, steps)]);
  }
  repaintAll(tiles = Array(this.sphere.count).keys()) {
    for (const t of tiles) this.#paint(t);
    /** The planet has to show new colours. */
    this.changed = true;
  }

  /** How much a tile spoils the land around it. */
  #spoils(i) {
    const kind = i < 0 ? 0 : this.world.kind[i];
    if (kind < KIND.FARM || this.game?.state[i] >= STATE.FREED) return 0;
    return kind === KIND.HUB ? LAND.dirt.hub : 1;
  }
  /** How spoiled this land is, 0 to 1. Farms two steps away count for a third. */
  dirt(i) {
    const { neighbours } = this.sphere;
    let sum = 0;
    for (let k = i * 6; k < i * 6 + 6; k++) {
      const next = neighbours[k];
      if (next < 0) continue;
      sum += this.#spoils(next) / 2;
      for (let n = next * 6; n < next * 6 + 6; n++) sum += this.#spoils(neighbours[n]) / 4;
    }
    return Math.min(1, sum / LAND.dirt.full);
  }

  #paint(i) {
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
        const hub = kind === KIND.HUB, { outside, inReach } = LAND.farm, land = spoiled(color, 1);
        if (!reach) color = farmed(hub ? C.hubOutside : C.farmOutside, land, outside);
        else if (hub) color = game.advisorReach[i] ? C.hub : C.hubLocked;
        else color = farmed(C.farm, land, inReach);
      } else if (state === STATE.READY) {
        color = C.ready;
      } else if (game?.partners.has(i)) {
        color = C.partner;
      } else if (state === STATE.BUILT) {
        color = mix(color, game?.typeAt(i) === 'CROPS' || !game ? C.crops : C.grown, 0.55);
      } else {
        const dirt = this.dirt(i), care = (reach ? 0.35 : 0) + (this.healed[i] ? 0.35 : 0);
        color = spoiled(mix(color, this.climates[i].fresh, care * (1 - dirt / 2)), dirt);
        if (LEAFY.has(this.climate(i)) && state === STATE.NONE && hash01(i, 1) < 0.2) flags |= FLAG.LEAF;
      }
    }
    tiles[o] = color[0];
    tiles[o + 1] = color[1];
    tiles[o + 2] = color[2];
    tiles[o + 3] = flags;
  }
}

