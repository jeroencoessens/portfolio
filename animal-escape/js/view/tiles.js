/** The route: wooden slabs that give way a bit when somebody lands on them. */
import * as THREE from 'three';
import { BOARD } from '../config/economy.js';
import { ICONS } from '../config/icons.js';
import { TILES } from '../config/look.js';
import { Copies } from './copies.js';
import { material } from './materials.js';
import { alongOf, heading, lane } from './route.js';
import { model } from './shapes.js';
import { signShapes } from './signs.js';

const WIDE = 3.3, THICK = 0.42;
/** How high you stand on a tile. */
export const TOP = 0.36;

function slab(kind) {
  const { tile, sign, edge } = TILES[kind];
  return model((s) => {
    s.box(WIDE, THICK - 0.06, WIDE, edge, { at: [0, -0.06, 0], edge: 0.11 });
    s.box(WIDE - 0.16, 0.2, WIDE - 0.16, tile, { at: [0, THICK - 0.26, 0], edge: 0.1, vary: 0.02 });
    if (sign) s.flat(signShapes(ICONS[kind === 'watch' ? 'lantern' : kind === 'surprise' ? 'butterfly' : kind], 2.2), 0.07, sign, { at: [0, THICK - 0.07, 0] });
    else {
      // A frame and a flower, in the wood itself.
      s.flat(signShapes(ICONS.flower, 1.5), 0.02, '#e0c48c', { at: [0, THICK - 0.07, 0] });
      for (const side of [-1, 1]) {
        s.box(0.06, 0.014, WIDE - 0.62, '#dcc088', { at: [side * 1.31, THICK - 0.064, 0], edge: 0.002, vary: 0 });
        s.box(WIDE - 0.62, 0.014, 0.06, '#dcc088', { at: [0, THICK - 0.064, side * 1.31], edge: 0.002, vary: 0 });
      }
    }
  });
}

export class Tiles {
  constructor() {
    this.group = new THREE.Group();
    this.material = material(['MANY']);
    this.where = BOARD.map(() => null);
    const kinds = [...new Set(BOARD)];
    for (const kind of kinds) {
      const tiles = BOARD.flatMap((own, i) => (own === kind ? [i] : []));
      const copies = new Copies(slab(kind), this.material, tiles.length);
      tiles.forEach((tile, i) => {
        this.where[tile] = { copies, i };
        copies.show(i, 1);
      });
      this.group.add(copies.object);
    }
    this.dips = new Map(); // tile -> how far down, and how fast
    BOARD.forEach((_, tile) => this.#put(tile, 0, 0));
  }

  #put(tile, down, lean) {
    const { copies, i } = this.where[tile], along = alongOf(tile);
    copies.put(i, { x: lane(along), h: -down, along, turn: -heading(along), tilt: lean });
  }

  /** Somebody lands there. */
  press(tile, hard = 1) {
    this.dips.set(tile, { down: this.dips.get(tile)?.down ?? 0, speed: 2.6 * hard });
  }

  update(dt) {
    for (const [tile, dip] of this.dips) {
      // A spring.
      for (let left = dt; left > 0; left -= 1 / 120) {
        const step = Math.min(left, 1 / 120);
        dip.speed += (-320 * dip.down - 17 * dip.speed) * step;
        dip.down += dip.speed * step;
      }
      const still = Math.abs(dip.down) < 0.002 && Math.abs(dip.speed) < 0.02;
      this.#put(tile, still ? 0 : dip.down, still ? 0 : dip.down * 0.12);
      if (still) this.dips.delete(tile);
    }
  }
}
