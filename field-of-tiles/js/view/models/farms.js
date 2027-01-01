/** Farms and factories, before and after you free them. */
import { addAnimal } from './animals.js';
import { string, trees, WOOD, WOOD_DARK } from './pieces.js';
import { FLOAT } from './shapes.js';

const ROOF = '#dc5a4d', STONE = '#dccdae', FULL_TURN = Math.PI * 2;
// At night.
const EMBER = '#c8621e', COLD = '#b9d4ff';

/** Seven pieces that disappear one by one while the farm is won over. */
function fence(s, radius, from, to, color) {
  const count = 7, arc = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const a = from + arc * (i + 0.5), x = Math.sin(a) * radius, z = Math.cos(a) * radius;
    const half = radius * arc * 0.42;
    const at = (along, y = 0) => ({ at: [x + Math.cos(a) * along, y, z - Math.sin(a) * along], turn: [0, a, 0] });
    s.piece(i + 1, [x, 0, z])
      .box(0.1, 0.36, 0.1, color, at(-half))
      .box(0.1, 0.36, 0.1, color, at(half))
      .box(half * 2, 0.07, 0.05, color, at(0, 0.11))
      .box(half * 2, 0.07, 0.05, color, at(0, 0.24));
  }
  s.piece(0);
}

/** Animals in the yard, each at [x, z, spin, size]. */
const herd = (id, places) => (s) => {
  s.many();
  for (const place of places) addAnimal(s, id, place);
};

export const FARMS = {
  farm(s) {
    s.piece(0, [0, 0, -1.4], true)
      .box(1.3, 0.42, 0.52, STONE, { at: [0, 0, -1.4] })
      .roof(0.72, 0.36, 1.46, ROOF, { at: [0, 0.42, -1.4], turn: [0, Math.PI / 2, 0] })
      .box(0.46, 0.52, 0.62, STONE, { at: [0, 0, -1.37] })
      .roof(0.6, 0.32, 0.76, ROOF, { at: [0, 0.52, -1.37] })
      .box(0.22, 0.3, 0.03, WOOD_DARK, { at: [0, 0, -1.05] })
      .box(0.13, 0.13, 0.03, WOOD_DARK, { at: [-0.44, 0.17, -1.13], glow: EMBER })
      .box(0.13, 0.13, 0.03, WOOD_DARK, { at: [0.44, 0.17, -1.13], glow: EMBER });
    fence(s, 1.36, Math.PI + 0.66, Math.PI * 3 - 0.66, WOOD);
    s.plants();
  },

  hub(s) {
    s.box(3.0, 0.05, 2.5, '#8f8b86', { at: [0, 0, -0.1] });
    for (const x of [-0.78, 0.3]) {
      s.box(0.95, 0.5, 2.0, '#d2ccc2', { at: [x, 0.04, -0.25] })
        .roof(1.06, 0.24, 2.08, '#9a4b47', { at: [x, 0.54, -0.25] })
        .box(0.5, 0.34, 0.03, '#5b5652', { at: [x, 0.04, 0.76], glow: '#7f9cc4' })
        .lamp([x, 0.5, 0.8], { size: 0.05, pool: 3, color: COLD });
      for (const z of [-0.85, -0.25, 0.35]) s.tube(0.1, 0.12, 0.2, '#a5a099', { at: [x, 0.7, z], sides: 6 });
    }
    s.tube(0.24, 0.24, 1.0, '#e4e0d8', { at: [1.22, 0.04, -0.85], sides: 10 })
      .cone(0.27, 0.2, '#b5afa6', { at: [1.22, 1.04, -0.85], sides: 10 })
      .tube(0.24, 0.24, 1.0, '#e4e0d8', { at: [1.22, 0.04, -0.3], sides: 10 })
      .cone(0.27, 0.2, '#b5afa6', { at: [1.22, 1.04, -0.3], sides: 10 })
      .tube(0.11, 0.16, 1.7, '#8d433e', { at: [1.2, 0.04, 0.35], sides: 8 })
      .tube(0.125, 0.13, 0.18, '#efe9df', { at: [1.2, 1.42, 0.35], sides: 8 });
    // This goes when everybody agrees.
    s.piece(1, [-0.4, 0, 1.2])
      .lamp([1.2, 1.76, 0.35], { size: 0.06, color: '#ff3b30' })
      .box(0.7, 0.3, 0.34, '#efe9df', { at: [-0.4, 0.05, 1.2] })
      .box(0.26, 0.26, 0.34, '#c2121f', { at: [0.1, 0.05, 1.2] });
    fence(s, 1.72, 0.35, FULL_TURN - 0.35, '#5d5a59');
    s.plants();
  },

  /** What grows around a freed hub, and a place to sit. */
  overgrown(s) {
    const GREENS = ['#7fa945', '#93b84f', '#6c9a40'];
    /** Leaves in one place, from the ground up. @param {number[][]} balls [x, y, z, radius] */
    const grow = (balls, i) => {
      const [[x, , z]] = balls;
      s.next([x, 0, z]);
      balls.forEach(([bx, y, bz, r], k) => s.ball(r, GREENS[(i + k) % 3], {
        at: [bx, y, bz], size: [1, 0.8, 1], turn: [0, bx * 9 + bz, 0], vary: 0.14, sway: 0.12,
      }));
    };
    [
      // up the walls, a silo and the chimney
      [[-1.38, 0.14, 0.42, 0.3], [-1.33, 0.38, 0.24, 0.2], [-1.28, 0.56, 0.12, 0.13]],
      [[-1.4, 0.14, -0.72, 0.31], [-1.33, 0.42, -0.86, 0.21]],
      [[-0.24, 0.14, 0.76, 0.18], [-0.24, 0.36, 0.62, 0.13]],
      [[-0.24, 0.16, -1.38, 0.24], [-0.24, 0.44, -1.26, 0.16]],
      [[0.76, 0.14, -1.4, 0.28], [0.7, 0.42, -1.28, 0.17]],
      [[1.5, 0.14, -0.2, 0.25], [1.46, 0.42, -0.18, 0.16], [1.42, 0.66, -0.14, 0.11]],
      [[1.06, 0.12, 0.58, 0.22], [1.08, 0.38, 0.5, 0.15], [1.32, 0.6, 0.44, 0.1]],
      // all around
      [[-1.52, 0.14, 1.02, 0.3], [-1.22, 0.1, 1.26, 0.2]],
      [[1.5, 0.14, 1.0, 0.3], [1.22, 0.1, 1.24, 0.2], [0.94, 0.08, 1.36, 0.13]],
      [[1.68, 0.12, 0.4, 0.24], [1.64, 0.1, 0.12, 0.17]],
      [[-0.24, 0.1, 1.3, 0.19], [-0.06, 0.08, 1.4, 0.12]],
      [[-0.92, 0.12, -1.54, 0.26], [-1.2, 0.1, -1.46, 0.2]],
      [[1.54, 0.12, -1.18, 0.27], [1.26, 0.1, -1.42, 0.19]],
    ].forEach(grow);
    trees(s, [[-1.7, -0.2, 1.3], [-0.55, -1.66, 1.6], [0.35, -1.74, 1.25], [1.74, -0.72, 1.4]], '#86ab47');
    for (const [x, z, color] of [[-0.78, 1.38, '#e6d9bd'], [0.3, 1.44, '#cf9a7e']]) {
      s.next([x, 0, z])
        .tube(0.015, 0.015, 0.38, '#e8e3d8', { at: [x, 0, z], sides: 5 })
        .cone(0.23, 0.11, color, { at: [x, 0.35, z], sides: 8 })
        .tube(0.09, 0.09, 0.02, WOOD, { at: [x, 0.15, z], sides: 7 });
    }
    s.next([0, 0, 0.9]);
    string(s, [-1.2, 0.66, 0.8], [0.76, 0.66, 0.8], 7);
  },

  /** Floats over tiles that are ready. */
  arrow(s) {
    s.piece(FLOAT)
      .box(0.3, 0.95, 0.3, '#ffe6ff', { at: [0, 2.0, 0], glow: '#c79be0' })
      .cone(0.56, 0.8, '#ffd0ff', { at: [0, 2.05, 0], turn: [Math.PI, Math.PI / 4, 0], sides: 4, glow: '#c48ade' });
  },

  /** Freed land. */
  sprout(s) {
    const leaf = (side, color) => s.ball(0.4, color, {
      at: [side * 0.33, 0.98, 0], size: [1, 0.3, 0.62], turn: [0, 0, side * 0.5], sway: 0.35, vary: 0.08,
    });
    s.piece(1, [0, 0, 0], true)
      .ball(0.62, '#6e4a32', { size: [1, 0.36, 1], vary: 0.1 })
      .tube(0.045, 0.06, 0.72, '#6fae3c', { at: [0, 0.18, 0], sides: 5, sway: 0.2 });
    leaf(1, '#a4e04e');
    leaf(-1, '#8fd23f');
  },

  'herd-cow': herd('cow', [[-0.45, 0.35, 0.7, 0.62], [0.5, -0.25, -1.2, 0.55]]),
  'herd-pig': herd('pig', [[-0.5, 0.3, 1.2, 0.6], [0.45, 0.45, -0.6, 0.55], [0.2, -0.5, 2.6, 0.5]]),
  'herd-chicken': herd('chicken', [
    [-0.5, 0.3, 1, 0.5], [0.1, 0.6, -0.5, 0.5], [0.55, 0.05, 2.4, 0.5], [-0.15, -0.35, -2, 0.5],
    [0.45, -0.55, 0.3, 0.5],
  ]),
};
