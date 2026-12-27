// Film boxes: stops of our own, for wherever the map has none. Seeded, so the same for everyone and there for good: at most one in each cell of a grid
// of their own, beside a path or a street. Salts: 50 is there one, 51 and 52 what it's nearest to, 53 which side of the way.

import { haversineM } from '../base/geo.js';
import { hash32, unit } from '../base/hash.js';
import { alongLine } from '../base/maths.js';
import { rowSteps, spotIn } from './grid.js';
import { pixelsPerMetre, tilePixelToLatLng, tileXY } from './tile-math.js';

const INSIDE = 0.4; // this share of a cell's width from its middle at most: neighbours never stand next to each other

/** Can one stand beside it? A line of the tiles' `transportation`: nothing private, in the air or underground, no driveway or row of parked cars. */
export const isOpenWay = (is, { BESIDE_M }) => !!BESIDE_M[is.class] && !is.brunnel && !is.access && !is.indoor && !is.service;

/** Finds the boxes of one tile. First give it every open way (addWay), then ask for them (found). */
export class BoxFinder {
  /** @param {{z:number, x:number, y:number, extent:number}} tile  @param {object} rules  CONFIG.BOXES, and `seed`: hashString(WORLD_SEED) */
  constructor(tile, rules) {
    this.tile = tile;
    this.rules = rules;
    const { z, x, y, extent } = tile;
    this.metre = pixelsPerMetre(z, x, y, extent);
    this.reach = INSIDE * rules.CELL_M * this.metre;
    this.cells = [...this.#cells()];
  }

  /** Those that aim at a point in this tile, so each cell is in one tile only. cx, cy: its middle; d, way: the nearest way so far. */
  *#cells() {
    const { tile: { z, x, y, extent }, rules: { seed, CELL_M } } = this;
    const pixel = ({ lat, lng }) => {
      const at = tileXY(lat, lng, z);
      return [(at.x - x) * extent, (at.y - y) * extent];
    };
    const [northWest, southEast] = [tilePixelToLatLng(z, x, y, 0, 0, extent), tilePixelToLatLng(z, x, y, extent, extent, extent)];
    const { dLat } = rowSteps(0, CELL_M);
    for (let iy = Math.floor(southEast.lat / dLat); iy <= Math.floor(northWest.lat / dLat); iy++) {
      const { dLng } = rowSteps(iy, CELL_M);
      for (let ix = Math.floor(northWest.lng / dLng); ix <= Math.floor(southEast.lng / dLng); ix++) {
        const [ax, ay] = pixel(spotIn(iy, ix, CELL_M, unit(hash32(seed, iy, ix, 51)), unit(hash32(seed, iy, ix, 52))));
        if (ax < 0 || ax >= extent || ay < 0 || ay >= extent) continue;
        const [cx, cy] = pixel(spotIn(iy, ix, CELL_M, 0.5, 0.5));
        yield { iy, ix, ax, ay, cx, cy, d: Infinity, way: null };
      }
    }
  }

  /** @param {{x:number, y:number}[]} line  in pixels of the tile */
  addWay(line, { class: kind }) {
    const { cells, reach, tile: { extent } } = this;
    const beside = this.rules.BESIDE_M[kind] * this.metre;
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1], line[k]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      for (const c of cells) {
        if (Math.min(a.x, b.x) > c.cx + reach || Math.max(a.x, b.x) < c.cx - reach || Math.min(a.y, b.y) > c.cy + reach || Math.max(a.y, b.y) < c.cy - reach) continue;
        const t = alongLine(a, b, c.ax, c.ay);
        const [x, y] = [a.x + t * dx, a.y + t * dy];
        const d = (x - c.ax) ** 2 + (y - c.ay) ** 2;
        if (d >= c.d || Math.abs(x - c.cx) > reach || Math.abs(y - c.cy) > reach || x < 0 || x >= extent || y < 0 || y >= extent) continue;
        c.d = d;
        c.way = { x, y, right: { x: (-dy / length) * beside, y: (dx / length) * beside } };
      }
    }
  }

  /**
   * @param {(lat:number, lng:number) => string|null} biomeAt  null: nothing can stand there
   * @param {{lat:number, lng:number}[]} places  what the map has: no box close to one
   * @returns {{id:string, kind:string, name:string, source:string, lat:number, lng:number}[]}
   */
  found(biomeAt, places) {
    const { tile: { z, x, y, extent }, rules: { seed, NAME, SHARE, FREE_M } } = this;
    const out = [];
    for (const { iy, ix, way } of this.cells) {
      if (!way) continue;
      const side = unit(hash32(seed, iy, ix, 53)) < 0.5 ? 1 : -1;
      // Beside it, on one side or the other; in a narrow street closer to its middle.
      for (const k of [side, -side, side / 2, -side / 2]) {
        const at = tilePixelToLatLng(z, x, y, way.x + k * way.right.x, way.y + k * way.right.y, extent);
        const biome = biomeAt(at.lat, at.lng);
        if (!biome || biome === 'water') continue;
        const free = () => places.every((p) => haversineM(at.lat, at.lng, p.lat, p.lng) >= FREE_M);
        if (unit(hash32(seed, iy, ix, 50)) < SHARE[biome] && free()) out.push({ id: `box:${iy}_${ix}`, kind: 'box', name: NAME, source: 'seed', ...at });
        break;
      }
    }
    return out;
  }
}
