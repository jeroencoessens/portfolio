/**
 * Everything that can stand on a tile. The keys are the types in config/economy.js and config/content.js.
 * A tile is about 4 units wide.
 */
import { hash01 } from '../sim/rng.js';
import { addAnimal } from './animals.js';
import { FLOAT, Shape } from './shapes.js';

const WOOD = '#9c5a3a', WOOD_DARK = '#7a4530', ROOF = '#dc5a4d', STONE = '#dccdae';
const MARBLE = '#dedad2', COLUMN = '#f3efe7', GOLD = '#d9b32c', WINDOW = '#bfe0f2', FULL_TURN = Math.PI * 2;
// At night: who is at home, and the light of plants, laboratories and factories.
const HOME = '#ffbd5c', EMBER = '#c8621e', PINK = '#d857b8', TEAL = '#35c9a6', VIOLET = '#b48cff', COLD = '#b9d4ff';

// ── Parts ───────────────────────────────────────────────────────────────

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

function pond(s, x, z, r) {
  s.next([x, 0, z])
    .tube(r * 1.16, r * 1.2, 0.03, '#cdbf8e', { at: [x, 0, z], sides: 11 })
    .tube(r, r, 0.05, '#5f95bd', { at: [x, 0, z], sides: 11, vary: 0.02 });
}

const lily = (s, x, z, r = 0.12) => s.tube(r, r, 0.03, '#7fb04a', { at: [x, 0.05, z] });

function house(s, x, z, turn, wall, roof, size = 1) {
  const c = Math.cos(turn), n = Math.sin(turn);
  const at = (dx, y, dz) => ({
    at: [x + (dx * c + dz * n) * size, y * size, z + (-dx * n + dz * c) * size], turn: [0, turn, 0], size,
  });
  s.next([x, 0, z])
    .box(0.8, 0.52, 0.66, wall, at(0, 0, 0))
    .roof(0.98, 0.42, 0.8, roof, at(0, 0.52, 0))
    .box(0.16, 0.3, 0.03, WOOD_DARK, at(0, 0, 0.34))
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(0.25, 0.24, 0.34), glow: HOME })
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(-0.25, 0.24, 0.34), glow: HOME })
    .box(0.13, 0.14, 0.03, WINDOW, { ...at(0, 0.24, -0.34), glow: HOME })
    .box(0.12, 0.3, 0.12, roof, at(0.24, 0.66, -0.12))
    .lamp(at(0.13, 0.36, 0.38).at, { size: 0.045 * size, pool: 2.8 * size });
}

/** A street lamp. */
const post = (s, x, z, { h = 0.8, pool = 4, color } = {}) => s
  .tube(0.022, 0.032, h, '#5b5047', { at: [x, 0, z], sides: 5 })
  .lamp([x, h + 0.05, z], { size: 0.075, pool, color });

/** Little lamps on a line between two points. */
function string(s, from, to, count, colors = [undefined]) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1), sag = Math.sin(t * Math.PI) * 0.16;
    const [x, y, z] = from.map((v, k) => v + (to[k] - v) * t);
    s.lamp([x, y - sag, z], { size: 0.04, color: colors[i % colors.length] });
  }
}

/** Plants that duck for the player, from a list of [x, z, height]. */
const trees = (s, places, color) => places.forEach(([x, z, h]) => s.next([x, 0, z], true).tree(x, z, h, color));
const firs = (s, places) => places.forEach(([x, z, h]) => s.next([x, 0, z], true).fir(x, z, h));

/** Spots around the middle of a tile, slowly further out. */
const spiral = (i, from, step) => [Math.sin(i * 2.4) * (from + i * step), Math.cos(i * 2.4) * (from + i * step)];

/** Petals or leaves on the grass. */
function scatter(s, colors, count, from = 0.3, step = 0.07) {
  s.next([0, 0, 0]);
  for (let i = 0; i < count; i++) {
    const [x, z] = spiral(i, from, step);
    s.cone(0.09, 0.03, colors[i % colors.length], { at: [x, 0, z], turn: [0, i, 0], sides: 4, open: true });
  }
}

function reeds(s, places) {
  places.forEach(([x, z], i) => {
    s.next([x, 0, z], true).spikes(x, z, 0.62, i % 2 ? '#8fa845' : '#a3b553', 5, i);
    for (const [dx, h] of [[-0.07, 0.62], [0.09, 0.74]]) {
      s.cone(0.02, h, '#8a9a4a', { at: [x + dx, 0, z], sides: 3, open: true, sway: 0.4 })
        .tube(0.04, 0.04, 0.17, '#7a4a2c', { at: [x + dx, h - 0.06, z], sides: 5, sway: 0.4 });
    }
  });
}

/** A white building with columns, for Partners and Advisors. */
function hall(s, { banner, gable, light = HOME }) {
  s.next([0, 0, 0]).box(2.7, 0.12, 2.1, MARBLE).box(2.45, 0.12, 1.9, '#e9e5dd', { at: [0, 0.12, 0] });
  s.next([0, 0.2, 0])
    .box(1.7, 0.95, 1.15, '#b9b1a5', { at: [0, 0.24, -0.15] })
    .box(0.38, 0.66, 0.05, '#7f3038', { at: [0, 0.24, 0.44], glow: light });
  for (const x of [-0.56, 0.56]) s.box(0.26, 0.34, 0.03, WINDOW, { at: [x, 0.52, 0.43], glow: light });
  for (const x of [-0.86, 0.86]) for (const z of [-0.45, 0.15]) {
    s.box(0.03, 0.34, 0.26, WINDOW, { at: [x, 0.52, z], glow: light });
  }
  s.next([0, 0.2, 0]);
  for (const x of [-1.15, 1.15]) s.lamp([x, 0.42, 0.95], { size: 0.1, pool: 6, color: light });
  const column = (x, z) => s.tube(0.075, 0.09, 0.95, COLUMN, { at: [x, 0.24, z], sides: 8 });
  for (let i = 0; i < 6; i++) column(-0.95 + i * 0.38, 0.72);
  for (const x of [-1.02, 1.02]) for (const z of [-0.75, -0.26, 0.23]) column(x, z);
  s.next([0, 1.1, 0])
    .box(2.36, 0.15, 1.8, MARBLE, { at: [0, 1.19, 0] })
    .roof(2.55, 0.56, 1.95, '#c9c5bd', { at: [0, 1.34, 0] })
    .roof(1.75, 0.36, 0.06, gable, { at: [0, 1.4, 0.97] });
  for (const side of [-1, 1]) for (const z of [-0.42, 0.3]) {
    s.box(0.5, 0.03, 0.34, WINDOW, { at: [side * 0.62, 1.62, z], turn: [0, 0, side * -0.414], glow: light });
  }
  s.next([0, 1.5, 0]);
  return (x) => s.tube(0.03, 0.04, 2.0, COLUMN, { at: [x, 0, 0.95], sides: 5 })
    .box(0.55, 0.34, 0.03, banner, { at: [x + 0.28, 1.6, 0.95], sway: 0.5 });
}

// ── Models ──────────────────────────────────────────────────────────────

/** Each draws into a shape. Farms and hubs also use the "plants" value, see materials.js. */
export const MODELS = {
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

  CROPS(s) {
    s.many();
    ['#e8842c', '#7fb03a', '#d8443a'].forEach((color, i) => {
      const x = -1.02 + i * 1.02;
      s.next([x, 0, 0])
        .box(0.8, 0.2, 2.3, WOOD, { at: [x, 0, 0] })
        .box(0.66, 0.05, 2.16, '#5b4030', { at: [x, 0.17, 0] });
      for (let k = 0; k < 5; k++) {
        const z = -0.86 + k * 0.43;
        s.ball(0.17, '#6f9a36', { at: [x - 0.14, 0.3, z], size: [1, 0.8, 1], sway: 0.2 })
          .ball(0.11, color, { at: [x + 0.15, 0.28, z + 0.1] })
          .cone(0.07, 0.26, '#8fbf45', { at: [x + 0.12, 0.26, z + 0.08], turn: [0.3, k, 0.2], sides: 4, sway: 0.4 });
      }
    });
  },

  FOREST(s) {
    const greens = ['#86a447', '#97b04b', '#789a43', '#a3b553'];
    const places = [
      [0.1, 0.05, 1.7], [0.95, 0.35, 1.45], [-0.85, 0.4, 1.55], [0.35, -0.95, 1.5], [-0.6, -0.75, 1.65],
      [0.3, 1.05, 1.3], [1.25, -0.5, 1.25], [-1.4, -0.25, 1.2], [-0.35, 1.35, 1.15], [1.0, 1.15, 1.1],
    ];
    places.forEach((place, i) => trees(s, [place], greens[i % 4]));
    firs(s, [[-1.15, 1.0, 1.55], [1.5, 0.35, 1.35], [-0.15, -1.55, 1.45], [-1.35, -1.05, 1.3], [0.95, -1.35, 1.2]]);
  },

  RESERVE(s) {
    pond(s, 0.2, 0.35, 0.8);
    trees(s, [[-1.0, -0.7, 1.6], [-0.2, -1.3, 1.45], [1.3, -0.7, 1.3], [-1.45, 0.3, 1.2]], '#8aa84a');
    firs(s, [[0.7, -1.15, 1.5], [-0.75, -1.5, 1.25]]);
    for (const [x, z, h] of [[-0.95, 0.95, 1.5], [1.35, 0.6, 1.35]]) s.next([x, 0, z], true).palm(x, z, h);
    for (const [x, z] of [[-0.55, 0.75], [0.95, 1.0], [0.15, 1.35], [0.95, -0.1]]) {
      s.next([x, 0, z], true).spikes(x, z, 0.42, '#a9b94c', 5);
    }
    s.next([0.45, 0, 0.5]);
    lily(s, 0.45, 0.5);
    lily(s, 0.1, 0.1, 0.1);
  },

  SANCTUARY(s) {
    s.next([-0.75, 0, -0.65]).ball(1.0, '#93b04c', { at: [-0.75, -0.05, -0.65], size: [1, 0.42, 0.85], vary: 0.1 });
    pond(s, 0.75, 0.75, 0.55);
    // An open shelter with hay.
    s.next([0.85, 0, -0.75]);
    for (const z of [-0.4, -1.1]) for (const x of [0.4, 1.3]) s.box(0.08, 0.6, 0.08, WOOD, { at: [x, 0, z] });
    s.roof(0.95, 0.34, 1.15, '#c9a24a', { at: [0.85, 0.58, -0.75], turn: [0, Math.PI / 2, 0] })
      .box(0.42, 0.22, 0.28, '#e2c15a', { at: [0.85, 0, -0.85] })
      .lamp([0.85, 0.5, -0.4], { pool: 4.4 });
    s.next([-1.1, 0, 0.75], true).bush(-1.1, 0.75, 0.34, '#e08a3a');
    trees(s, [[-0.7, -0.6, 1.25]], '#9db54e');
    for (const [x, z] of [[-0.2, 0.55], [-0.55, 1.3], [0.2, 1.4], [1.5, 0.15], [-1.5, 0.05], [0.05, -1.4]]) {
      s.next([x, 0, z], true).spikes(x, z, 0.4, '#dcc458', 5);
    }
  },

  TOWNSHIP(s) {
    s.next([0, 0, 0]).tube(0.55, 0.58, 0.04, '#d8c9a4', { at: [0, 0, 0.1], sides: 10 });
    house(s, -0.85, -0.65, 0.6, '#f6cdb0', '#ee5f40', 1.15);
    house(s, 0.9, -0.55, -0.55, '#f7ead2', '#8a4140', 1.2);
    house(s, 0.05, 1.15, 3.14, '#f3c4a6', '#4c7fa8', 1.05);
    trees(s, [[-1.35, 0.5, 1.1], [1.4, 0.65, 1.2], [0.05, -1.45, 1.15]]);
    s.next([0, 0, 0.1])
      .tube(0.16, 0.2, 0.22, '#cfc8ba', { at: [0, 0.03, 0.1], sides: 8 })
      .tube(0.14, 0.14, 0.03, '#6fa9d0', { at: [0, 0.25, 0.1], sides: 8 });
    post(s, 0.62, 0.42);
  },

  NEW_TECH(s) {
    s.next([0, 0, 0]).tube(1.65, 1.7, 0.06, '#cfd6d4', { sides: 12 });
    s.next([-0.45, 0, -0.2])
      .ball(0.92, '#f2f6f5', { at: [-0.45, 0.02, -0.2], size: [1, 0.88, 1], detail: 2, vary: 0.03 })
      .box(0.36, 0.5, 0.2, '#5fb39a', { at: [-0.45, 0.05, 0.66], glow: TEAL })
      .ball(0.3, '#8fdcc4', { at: [-0.45, 0.76, -0.2], glow: TEAL })
      .lamp([-0.45, 0.68, 0.72], { size: 0.06, pool: 4.6, color: '#5fe3c4' });
    for (const [z, band] of [[-0.95, '#8dc63f'], [-0.35, '#f0a13a'], [0.25, '#d98a86']]) {
      s.next([0.95, 0, z])
        .tube(0.24, 0.24, 0.8, '#dfe5e6', { at: [0.95, 0.06, z], sides: 12 })
        .tube(0.25, 0.25, 0.13, band, { at: [0.95, 0.42, z], sides: 12, glow: band })
        .ball(0.24, '#c4cccd', { at: [0.95, 0.86, z], size: [1, 0.45, 1] });
    }
    for (const x of [-0.3, 0.35, 1.0]) {
      s.next([x, 0, 1.15])
        .box(0.05, 0.24, 0.05, '#8c9698', { at: [x, 0.05, 1.15] })
        .box(0.56, 0.04, 0.48, '#2f4f8a', { at: [x, 0.28, 1.15], turn: [0.5, 0, 0] });
    }
  },

  // ── The same buildings in another style, see STYLES in config/content.js ──
  BLOSSOM(s) {
    const pinks = ['#f3a9c3', '#fbd3df', '#ee93b4', '#fde9ee'];
    const places = [
      [0.1, -0.1, 1.8], [-1.05, 0.3, 1.5], [1.15, 0.35, 1.5], [-0.6, -1.15, 1.5], [0.75, -1.15, 1.6], [-0.35, 1.2, 1.3],
      [0.8, 1.3, 1.2],
    ];
    places.forEach(([x, z, h], i) => s.next([x, 0, z], true).tree(x, z, h, pinks[i % 4], '#6b4a3e'));
    scatter(s, pinks, 22);
    s.next([0, 0, 0]);
    const lanterns = [[0.45, 0.72, 0.3, 3], [-0.7, 0.62, 0.62, 3], [0.85, 0.62, -0.5, 0], [-0.3, 0.66, -0.75, 0]];
    for (const [x, y, z, pool] of lanterns) s.lamp([x, y, z], { size: 0.085, pool, color: '#ff9f9a' });
  },
  AUTUMN(s) {
    const colors = ['#e58a2e', '#efb33a', '#d2652c', '#f0c552'];
    const maples = [
      [0.05, 0.05, 1.75], [-1.0, -0.6, 1.5], [0.95, -0.8, 1.55], [-1.0, 0.75, 1.35], [1.3, 0.35, 1.25],
      [-0.1, -1.45, 1.35],
    ];
    maples.forEach(([x, z, h], i) => s.next([x, 0, z], true).tree(x, z, h, colors[i % 4]));
    for (const [x, z, h] of [[0.45, 0.95, 1.75], [-0.35, 1.35, 1.5], [-1.55, 0.05, 1.45], [0.5, -1.35, 1.7]]) {
      s.next([x, 0, z], true)
        .tube(h * 0.025, h * 0.04, h * 0.6, '#f1ece1', { at: [x, 0, z], sides: 5 })
        .ball(h * 0.19, '#f3d567', { at: [x, h * 0.68, z], size: [1, 1.6, 1], vary: 0.13, sway: 0.5 });
    }
    scatter(s, colors, 22);
    s.next([0, 0, 0])
      .lamp([0.5, 0.1, 0.45], { size: 0.09, pool: 3.2 })
      .lamp([-0.55, 0.1, 0.2], { size: 0.075, pool: 2.4 });
  },

  SUNFLOWERS(s) {
    for (const [row, x] of [-1.05, 0, 1.05].entries()) {
      s.next([x, 0, 0]).box(0.62, 0.06, 2.5, '#6b4a33', { at: [x, 0, 0] });
      for (let i = 0; i < 5; i++) {
        const z = -1.0 + i * 0.5, dx = (i % 2 ? 0.13 : -0.13), h = 0.95 + ((row + i * 2) % 3) * 0.14;
        const face = { at: [x + dx, h - 0.05, z], turn: [0.45, 0, 0], sides: 8, sway: 0.3 };
        const leaf = (side, y) => s.cone(0.07, 0.26, '#8fb545', {
          at: [x + dx, h * y, z], turn: [0, 0, side * 1.15], size: [1, 1, 0.5], sides: 4, open: true, sway: 0.3,
        });
        s.next([x + dx, 0, z], true)
          .cone(0.035, h, '#7c9f3f', { at: [x + dx, 0, z], sides: 4, open: true, sway: 0.3 })
          .cone(0.29, 0.07, '#f8c62e', { ...face, vary: 0.1 })
          .cone(0.21, 0.15, '#6b4426', { ...face, open: true });
        leaf(1, 0.4);
        leaf(-1, 0.52);
      }
    }
  },
  RICE(s) {
    const WATER = '#6aa9ba', field = (x, z, w, y) => {
      s.next([x, 0, z])
        .box(w, y + 0.08, 1.02, '#a08450', { at: [x, 0, z] })
        .box(w - 0.18, 0.02, 0.84, WATER, { at: [x, y + 0.07, z], vary: 0.03 });
      const across = Math.round(w / 0.32) - 1;
      for (let i = 0; i < across * 3; i++) {
        const at = [x + (i % across - (across - 1) / 2) * 0.32, y + 0.07, z + (Math.floor(i / across) - 1) * 0.27];
        for (const [lean, spin] of [[0.3, i], [0.75, i + 2.5]]) {
          s.cone(0.08, 0.32, i % 3 ? '#b5dd55' : '#d3ea77', {
            at, turn: [lean, spin, 0], size: [1, 1, 0.5], sides: 4, open: true, sway: 0.4,
          });
        }
      }
    };
    // From high at the back to low at the front.
    field(0, -1.05, 1.9, 0.2);
    field(-0.62, 0, 1.6, 0.12);
    field(0.87, 0, 1.36, 0.07);
    field(0, 1.05, 1.9, 0.02);
    s.next([0, 0, 0]);
    for (const [x, y, z] of [[-0.98, 0.42, -1.5], [1.6, 0.26, 0.5], [-1.02, 0.2, 1.5]]) {
      s.lamp([x, y, z], { size: 0.06, pool: 2.2 });
    }
  },

  SCHOOL(s) {
    s.next([0, 0, 0]).tube(1.6, 1.64, 0.04, '#d8c9a4', { sides: 6 });
    s.next([-0.1, 0, -0.55])
      .box(2.1, 0.72, 0.8, '#f3d483', { at: [-0.1, 0.03, -0.6] })
      .roof(0.98, 0.4, 2.3, '#4c7fa8', { at: [-0.1, 0.75, -0.6], turn: [0, Math.PI / 2, 0] });
    for (const x of [-0.95, -0.6, 0.4, 0.75]) s.box(0.22, 0.28, 0.86, WINDOW, { at: [x, 0.28, -0.6], glow: HOME });
    // The entrance has a small tower with a clock.
    s.next([-0.1, 0, -0.3])
      .box(0.52, 1.25, 0.5, '#f7e3ad', { at: [-0.1, 0.03, -0.36] })
      .cone(0.46, 0.42, '#3f6d92', { at: [-0.1, 1.28, -0.36], turn: [0, Math.PI / 4, 0], sides: 4 })
      .box(0.24, 0.4, 0.03, WOOD_DARK, { at: [-0.1, 0.03, -0.1] })
      .tube(0.13, 0.13, 0.03, '#fffdf6', {
        at: [-0.1, 0.98, -0.11], turn: [Math.PI / 2, 0, 0], sides: 10, glow: '#e8c98a',
      })
      .box(0.02, 0.09, 0.02, WOOD_DARK, { at: [-0.1, 0.98, -0.07] });
    // The playground: a slide, sand and stepping stones.
    s.next([0.95, 0, 0.6])
      .box(0.05, 0.55, 0.05, '#e58a2e', { at: [1.2, 0, 0.35] })
      .box(0.05, 0.55, 0.05, '#e58a2e', { at: [0.95, 0, 0.35] })
      .box(0.32, 0.05, 0.28, '#f0b23a', { at: [1.08, 0.5, 0.4] })
      .box(0.28, 0.04, 0.85, '#5fb39a', { at: [1.08, 0.24, 0.86], turn: [0.62, 0, 0] });
    s.next([-0.95, 0, 0.7]).tube(0.42, 0.44, 0.07, '#ecd9a0', { at: [-0.95, 0.03, 0.7], sides: 8 })
      .ball(0.13, '#5f9dc9', { at: [-0.85, 0.2, 0.62] });
    ['#efb33a', '#5fb39a', '#e58a2e', '#5f9dc9'].forEach((color, i) => {
      s.box(0.2, 0.03, 0.2, color, { at: [0.1, 0.03, 0.15 + i * 0.27] });
    });
    trees(s, [[-1.45, -0.2, 1.1], [1.35, -0.45, 1.25]]);
    s.next([0, 0, 0]);
    post(s, 0.42, 0.62);
    post(s, -0.55, 0.15, { pool: 3 });
  },
  MARKET(s) {
    s.next([0, 0, 0]).tube(1.62, 1.66, 0.04, '#d9cbaa', { sides: 10 });
    const stall = (x, z, turn, color, goods) => {
      const c = Math.cos(turn), n = Math.sin(turn);
      const at = (dx, y, dz, tilt = 0) => ({
        at: [x + dx * c + dz * n, y, z - dx * n + dz * c], turn: [tilt, turn, 0],
      });
      s.next([x, 0, z]);
      for (const dx of [-0.42, 0.42]) {
        s.box(0.05, 0.86, 0.05, WOOD, at(dx, 0.03, -0.22)).box(0.05, 0.7, 0.05, WOOD, at(dx, 0.03, 0.24));
      }
      for (let i = 0; i < 5; i++) {
        s.box(0.2, 0.04, 0.72, i % 2 ? '#fbf6ea' : color, at(-0.4 + i * 0.2, 0.78, 0.02, 0.3));
      }
      s.box(0.9, 0.3, 0.3, '#b98352', at(0, 0.03, 0.08));
      goods.forEach((fruit, i) => s.ball(0.1, fruit, { ...at(-0.3 + i * 0.2, 0.39, 0.08), detail: 0 }));
    };
    stall(-0.95, -0.65, 0.95, '#5fa84a', ['#e58a2e', '#efc53a', '#8fc23f', '#c94f3f']);
    stall(0.1, -1.1, 0, '#efb33a', ['#8fc23f', '#5f8f3a', '#c94f3f', '#e58a2e']);
    stall(1.05, -0.4, -1.15, '#4c8fb5', ['#efc53a', '#e58a2e', '#9a5fa8', '#8fc23f']);
    stall(-0.85, 0.75, 2.2, '#e07b4a', ['#8fc23f', '#efc53a', '#5f8f3a', '#e58a2e']);
    s.next([0.15, 0, 0]).tube(0.4, 0.44, 0.16, '#c9b88f', { at: [0.15, 0.02, 0.02], sides: 8 });
    trees(s, [[0.15, 0.02, 1.5]]);
    s.next([0, 0, 0]);
    const lines = [[[-0.95, 0.92, -0.65], [0.1, 0.92, -1.1]], [[0.1, 0.92, -1.1], [1.05, 0.92, -0.4]],
      [[-0.95, 0.92, -0.65], [-0.85, 0.92, 0.75]]];
    for (const [from, to] of lines) string(s, from, to, 4, ['#ffbd5c', '#ff8f6b', '#ffe08a']);
    s.lamp([0.15, 0.5, 0.62], { size: 0.08, pool: 5.4 });
    s.next([0.85, 0, 0.9])
      .tube(0.3, 0.3, 0.04, '#b98352', { at: [0.85, 0.36, 0.9], sides: 8 })
      .tube(0.05, 0.07, 0.34, WOOD_DARK, { at: [0.85, 0.03, 0.9], sides: 5 });
    for (const a of [0.4, 2.5, 4.6]) {
      const at = [0.85 + Math.sin(a) * 0.45, 0.03, 0.9 + Math.cos(a) * 0.45];
      s.tube(0.11, 0.11, 0.22, '#c98f5a', { at, sides: 6 });
    }
  },

  DUCK_POND(s) {
    pond(s, 0.05, 0.1, 1.15);
    // A house on a small island.
    s.next([-0.2, 0, -0.2]).ball(0.42, '#93b04c', { at: [-0.2, 0, -0.15], size: [1, 0.3, 0.9], vary: 0.1 });
    house(s, -0.2, -0.2, 0.35, '#c98f5a', '#e0a63a', 0.62);
    s.next([0.95, 0, 0.95]);
    for (let i = 0; i < 4; i++) {
      s.box(0.42, 0.05, 0.15, '#b98352', { at: [1.12 - i * 0.13, 0.12, 1.12 - i * 0.13], turn: [0, Math.PI / 4, 0] });
    }
    post(s, 1.32, 1.12, { h: 0.55, pool: 3.6 });
    s.next([0.6, 0, -0.35]);
    lily(s, 0.6, -0.35, 0.14);
    lily(s, 0.75, 0.05, 0.1);
    lily(s, -0.65, 0.5, 0.12);
    reeds(s, [[-1.2, -0.45], [-0.95, 0.95], [1.3, -0.35], [0.35, 1.4]]);
    trees(s, [[-1.0, -1.15, 1.7], [1.05, -1.2, 1.4]], '#9db54e');
    s.next([1.5, 0, 0.35], true).bush(1.5, 0.35, 0.22);
  },
  MUD_BATH(s) {
    s.next([0.3, 0, 0.35])
      .tube(1.0, 1.06, 0.05, '#8a5f42', { at: [0.3, 0, 0.35], sides: 10 })
      .tube(0.82, 0.84, 0.07, '#6b4630', { at: [0.32, 0, 0.33], sides: 9, vary: 0.02 })
      .tube(0.3, 0.3, 0.08, '#8d6a56', { at: [0.55, 0, 0.12], sides: 7 })
      .ball(0.12, '#6b4630', { at: [-0.25, 0.06, 0.6], size: [1.4, 0.5, 1] })
      .ball(0.1, '#6b4630', { at: [0.9, 0.06, 0.75], size: [1.2, 0.5, 1] });
    // A round hut with straw inside.
    const turn = 0.5, front = (d) => [-1.0 + Math.sin(turn) * d, 0.08, -0.95 + Math.cos(turn) * d];
    const lying = { turn: [Math.PI / 2, turn, 0], sides: 12 };
    s.next([-1.0, 0, -0.95])
      .tube(0.55, 0.55, 0.95, '#d98a4a', { at: front(-0.45), ...lying })
      .tube(0.43, 0.43, 0.02, '#4a3226', { at: front(0.5), ...lying, glow: '#b8691f' })
      .lamp([-0.62, 0.66, -0.36], { size: 0.06, pool: 3.6 })
      .ball(0.34, '#e2c15a', { at: front(0.52), size: [1.1, 0.42, 0.7], vary: 0.12 });
    s.next([1.1, 0, -0.95])
      .tube(0.3, 0.3, 0.46, '#e2c15a', { at: [0.85, 0.3, -1.05], turn: [Math.PI / 2, 0.4, 0], sides: 9 })
      .tube(0.3, 0.3, 0.46, '#d9b54c', { at: [1.42, 0.3, -0.75], turn: [Math.PI / 2, 0.9, 0], sides: 9 });
    s.next([-0.9, 0, 0.85]).ball(0.17, '#e58a2e', { at: [-0.9, 0.17, 0.85] });
    trees(s, [[0.05, -1.35, 1.8], [-1.45, 0.35, 1.3]]);
    for (const [x, z] of [[-0.75, 1.4], [0.6, 1.5], [1.5, 0.35]]) {
      s.next([x, 0, z], true).spikes(x, z, 0.38, '#dcc458', 5);
    }
  },

  WETLAND(s) {
    pond(s, -0.55, -0.55, 0.85);
    pond(s, 0.7, 0.55, 0.8);
    pond(s, 0.95, -0.95, 0.42);
    // Planks to walk on.
    s.next([0, 0, 0]);
    for (let i = 0; i < 9; i++) {
      const d = 1.4 - i * 0.35;
      s.box(0.29, 0.05, 0.52, i % 2 ? '#b98352' : '#a97546', { at: [-d * 0.62, 0.13, d * 0.78], turn: [0, 0.9, 0] });
    }
    post(s, -0.5, 0.95, { h: 0.42, pool: 3 });
    post(s, 0.62, -0.5, { h: 0.42, pool: 3 });
    s.next([0.8, 0, 0.7]);
    const lilies = [[1.0, 0.75, 0.13], [0.6, 0.95, 0.1], [-0.85, -0.7, 0.13], [-0.45, -0.95, 0.1]];
    for (const [x, z, r] of lilies) lily(s, x, z, r);
    s.ball(0.07, '#f3a9c3', { at: [1.0, 0.13, 0.75] }).ball(0.07, '#fde9ee', { at: [-0.85, 0.13, -0.7] });
    reeds(s, [
      [-1.45, -0.55], [-0.95, -1.35], [0.15, -1.1], [1.55, 0.35], [0.2, 1.35], [1.0, 1.4], [1.45, -0.9], [-1.0, 0.35],
    ]);
    s.next([-1.35, 0, 1.0], true).bush(-1.35, 1.0, 0.24);
  },
  OLD_TREE(s) {
    const BARK = '#7d5a43', greens = ['#7f9f45', '#93ae4b', '#6f9440', '#a0b653'];
    s.next([0, 0, 0], true).tube(0.24, 0.36, 1.35, BARK, { sides: 8, vary: 0.09 });
    for (const a of [0.3, 1.6, 2.9, 4.2, 5.4]) {
      const out = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      s.limb(out(0.2, 0.32), out(0.72, 0.02), 0.13, 0.05, BARK, { sides: 5 });
    }
    for (const [a, up] of [[0.5, 1.9], [2.2, 2.0], [3.6, 1.85], [5.2, 2.05]]) {
      s.limb([0, 1.1, 0], [Math.sin(a) * 0.85, up, Math.cos(a) * 0.85], 0.17, 0.08, BARK, { sides: 6 });
    }
    s.ball(0.12, '#3f2c22', { at: [0.02, 0.8, 0.27], size: [0.8, 1.2, 0.5], glow: HOME }); // somebody's front door
    for (const [x, y, z, pool] of [[0.72, 1.42, 0.62, 4], [-0.8, 1.36, 0.42, 4], [-0.1, 1.38, 0.98, 0]]) {
      s.lamp([x, y, z], { size: 0.075, pool });
    }
    const crown = [
      [0, 2.55, 0, 0.78], [1.0, 2.05, 0.5, 0.56], [0.75, 2.1, -0.75, 0.58], [-0.65, 2.1, -0.8, 0.56],
      [-1.05, 2.0, 0.35, 0.56],
      [-0.1, 2.05, 0.95, 0.56],
    ];
    crown.forEach(([x, y, z, r], i) => {
      s.ball(r, greens[i % 4], { at: [x, y, z], size: [1.1, 0.85, 1.1], turn: [0, i, 0], vary: 0.13, sway: 0.35 });
    });
    s.next([0.95, 0, 0.95])
      .tube(0.03, 0.04, 0.13, '#f1ece1', { at: [0.95, 0, 0.95], sides: 5 })
      .cone(0.12, 0.1, '#d9762f', { at: [0.95, 0.12, 0.95], sides: 7 })
      .tube(0.025, 0.03, 0.09, '#f1ece1', { at: [1.12, 0, 0.82], sides: 5 })
      .cone(0.09, 0.08, '#d9762f', { at: [1.12, 0.08, 0.82], sides: 7 });
    for (const [x, z] of [[-1.2, 0.95], [1.4, -0.35], [-1.35, -0.5], [0.25, -1.45], [0.1, 1.5]]) {
      s.next([x, 0, z], true).spikes(x, z, 0.5, '#8fae48', 6, x);
    }
  },

  VERTICAL_FARM(s) {
    s.next([0, 0, 0]).tube(1.45, 1.5, 0.06, '#cfd6d4', { sides: 12 });
    const greens = ['#8fc23f', '#6fa83a', '#a9d04e'], tall = 0.55;
    for (let i = 0; i < 5; i++) {
      const y = 0.06 + i * tall;
      s.next([0, y, 0])
        .tube(0.74, 0.74, tall, '#a9d3d6', { at: [0, y, 0], sides: 8, vary: 0.06, glow: PINK })
        .tube(0.92, 0.88, 0.1, '#f4f7f5', { at: [0, y + tall - 0.1, 0], sides: 8 });
      for (let k = 0; k < 8; k++) {
        const a = (k + 0.5) * (Math.PI / 4), at = [Math.sin(a) * 0.76, y + tall + 0.02, Math.cos(a) * 0.76];
        if (i > 3) continue;
        s.ball(0.2, greens[(k + i) % 3], { at, size: [1.25, 0.6, 0.8], turn: [0, a, 0], detail: 0, vary: 0.1 });
      }
    }
    s.next([0, 2.8, 0]);
    for (const x of [-0.36, 0.36]) s.box(0.6, 0.04, 0.95, '#2f4f8a', { at: [x, 2.9, 0], turn: [0.25, 0, 0] });
    s.next([0, 0, 0.75]).box(0.4, 0.38, 0.16, '#5fb39a', { at: [0, 0.05, 0.7], glow: '#e58fd0' })
      .lamp([0, 0.54, 0.86], { size: 0.05, pool: 6.4, color: '#e58fd0' });
    for (const [x, z, color] of [[1.1, 0.55, '#8fc23f'], [0.8, 1.0, '#6fa83a'], [-1.05, 0.75, '#a9d04e']]) {
      s.next([x, 0, z]).box(0.36, 0.18, 0.28, '#b98352', { at: [x, 0.05, z], turn: [0, x, 0] })
        .ball(0.13, color, { at: [x, 0.27, z], size: [1.2, 0.8, 1], detail: 0 });
    }
  },
  FERMENTERS(s) {
    const COPPER = '#c9793f', PIPE = '#dfe5e6';
    s.next([0, 0, 0]).tube(1.55, 1.6, 0.06, '#cfd6d4', { sides: 12 });
    s.next([0, 0, -0.8])
      .box(2.1, 0.75, 0.75, '#efe6d6', { at: [0, 0.05, -0.85] })
      .roof(0.9, 0.3, 2.2, '#4a8f7e', { at: [0, 0.8, -0.85], turn: [0, Math.PI / 2, 0] });
    for (const x of [-0.8, -0.4, 0.4, 0.8]) s.box(0.2, 0.26, 0.03, WINDOW, { at: [x, 0.3, -0.47], glow: HOME });
    s.box(0.26, 0.42, 0.03, '#7a5136', { at: [0, 0.05, -0.47] }).lamp([0, 0.56, -0.42], { size: 0.06, pool: 5 });
    for (const [x, z, r] of [[-0.85, 0.3, 0.44], [0.1, 0.55, 0.5], [1.0, 0.2, 0.4]]) {
      s.next([x, 0, z])
        .tube(r * 0.98, r, 0.12, '#8c9698', { at: [x, 0.05, z], sides: 12 })
        .tube(r, r, r * 1.1, COPPER, { at: [x, 0.17, z], sides: 12, vary: 0.04 })
        .ball(r, '#d98b4f', { at: [x, 0.17 + r * 1.1, z], size: [1, 0.75, 1], detail: 2, vary: 0.04 })
        .tube(r * 0.13, r * 0.22, r * 0.75, COPPER, { at: [x, 0.17 + r * 1.75, z], sides: 7 })
        .box(r * 0.5, r * 0.32, 0.04, '#7fd0c0', { at: [x, 0.35, z + r], glow: TEAL });
    }
    s.next([0, 0.6, 0])
      .limb([-0.85, 1.25, 0.3], [0.1, 1.4, 0.55], 0.045, 0.045, PIPE)
      .limb([0.1, 1.4, 0.55], [1.0, 1.15, 0.2], 0.045, 0.045, PIPE)
      .limb([1.0, 1.15, 0.2], [0.95, 0.95, -0.6], 0.045, 0.045, PIPE);
  },

  PARTNER(s) {
    const flag = hall(s, { banner: GOLD, gable: '#3f6fae' });
    flag(1.35);
  },
  ADVISOR(s) {
    const flag = hall(s, { banner: '#8f64d8', gable: '#7d55c0', light: VIOLET });
    s.tube(0.42, 0.46, 0.3, MARBLE, { at: [0, 1.7, -0.1], sides: 12 })
      .ball(0.44, GOLD, { at: [0, 2.0, -0.1], size: [1, 0.85, 1], glow: '#8a5a12' })
      .tube(0.03, 0.04, 0.35, GOLD, { at: [0, 2.32, -0.1] });
    flag(-1.35);
    flag(1.35);
  },

  /** Around the small Partner building of a farmer: a path to the gate, and vegetables where the animals were kept. */
  garden(s) {
    s.next([0, 0, 0.5]);
    [[-0.45, 0.3], [-0.15, 0.6], [0.24, 0.78], [0.66, 0.86]].forEach(([x, z], i) => {
      s.tube(0.15, 0.17, 0.035, i % 2 ? '#d8c9a4' : '#cbb98f', { at: [x, 0, z], turn: [0, i, 0], sides: 7 });
    });
    [[-1.12, 0.62, '#e8842c'], [-0.62, 1.22, '#d8443a']].forEach(([x, z, color]) => {
      s.next([x, 0, z])
        .box(0.72, 0.17, 0.42, WOOD, { at: [x, 0, z], turn: [0, 0.5, 0] })
        .box(0.6, 0.05, 0.3, '#5b4030', { at: [x, 0.14, z], turn: [0, 0.5, 0] });
      for (const along of [-0.2, 0, 0.2]) {
        const at = [x + along * 0.88, 0.25, z - along * 0.48];
        s.ball(0.12, '#6f9a36', { at, size: [1, 0.85, 1], sway: 0.2 })
          .ball(0.07, color, { at: [at[0] + 0.08, 0.27, at[2] + 0.1] });
      }
    });
    trees(s, [[1.25, -0.95, 1.35]], '#8fb04c');
    for (const at of [[1.08, 0.86, -0.72], [1.45, 0.98, -0.72], [1.3, 0.7, -0.62]]) s.ball(0.06, '#d8443a', { at });
    s.next([0.25, 0, 0.3]);
    post(s, 0.32, 0.32, { h: 0.6, pool: 3.4 });
  },

  /** One of the big cities. */
  city(s) {
    s.next([0, 0, 0]).tube(1.72, 1.8, 0.05, '#c4c2ba', { sides: 6 });
    // Behind some of the windows somebody is awake.
    const panes = (x, y, z, w, floor) => {
      for (let i = 0; i < 12; i++) {
        if (hash01(i + floor * 12, Math.round(x * 10) + 40) > 0.5) continue;
        const along = ((i % 3) - 1) * w * 0.31, turn = Math.floor(i / 3) * (Math.PI / 2), out = w / 2 + 0.018;
        const [n, c] = [Math.sin(turn), Math.cos(turn)];
        const at = [x + n * out + c * along, y + 0.02, z + c * out - n * along];
        s.box(w * 0.24, 0.11, 0.01, '#7fa9c4', { at, turn: [0, turn, 0], glow: HOME });
      }
    };
    const tower = (x, z, w, h, wall, top) => {
      s.next([x, 0, z]).box(w, h, w, wall, { at: [x, 0.05, z], vary: 0.03 });
      for (let y = 0.3, floor = 0; y < h - 0.12; y += 0.36, floor++) {
        s.box(w + 0.03, 0.15, w + 0.03, '#6f9dbb', { at: [x, y, z], vary: 0.08 });
        panes(x, y, z, w, floor);
      }
      s.box(w * 0.75, 0.09, w * 0.75, top, { at: [x, h + 0.05, z] });
    };
    tower(-0.3, -0.62, 0.78, 3.1, '#efe9dc', '#cfc8ba');
    s.tube(0.02, 0.035, 0.55, '#8c9698', { at: [-0.3, 3.2, -0.62], sides: 5 });
    tower(0.68, -0.42, 0.7, 2.25, '#dca083', '#b8775c');
    tower(-0.95, 0.22, 0.6, 1.7, '#f1d9a2', '#7fa045'); // a garden on the roof
    tower(0.02, 0.42, 0.66, 1.25, '#c7d2d6', '#9fb0b6');
    tower(1.02, 0.5, 0.5, 0.95, '#f0c7b0', '#c9744f');
    s.lamp([-0.3, 3.78, -0.62], { size: 0.045, color: '#ff4a3a' });
    post(s, -0.95, 0.95, { pool: 5 });
    post(s, 1.15, 1.05, { pool: 5 });
    post(s, 0.2, -1.4, { pool: 5 });
    trees(s, [[-0.5, 1.15, 0.95], [0.55, 1.2, 0.85]]);
  },

  // ── Wild places: they grow piece by piece, the middle stays free for the animal ──
  MEADOW(s) {
    const colors = ['#f6e27a', '#e98fbd', '#f4f1e8', '#f2a04a', '#b79be8'];
    const flower = (x, z, tall, color) => s.cone(0.03, tall, '#7f9c48', { at: [x, 0, z], sides: 4, sway: 0.4 })
      .ball(0.085, color, { at: [x, tall, z], detail: 0, sway: 0.4 });
    for (let i = 0; i < 20; i++) {
      const [x, z] = spiral(i, 0.75, 0.053);
      s.next([x, 0, z], true).spikes(x, z, 0.42 + (i % 3) * 0.07, i % 2 ? '#a9c25a' : '#8fb04c', 4, i);
      flower(x + 0.16, z + 0.1, 0.42, colors[i % 5]);
      flower(x - 0.14, z + 0.17, 0.34, colors[(i + 2) % 5]);
    }
  },
  THICKET(s) {
    const greens = ['#7f9c3f', '#96ad47', '#6d8f42'];
    const berries = (x, z, r, color) => {
      for (const a of [0.4, 1.7, 3.1, 4.6]) {
        s.ball(0.055, color, { at: [x + Math.sin(a) * r * 0.85, r * 0.85, z + Math.cos(a) * r * 0.85], detail: 0 });
      }
    };
    for (let i = 0; i < 15; i++) {
      const [x, z] = spiral(i, 0.95, 0.055);
      s.next([x, 0, z], true);
      if (i % 3 === 1) s.spikes(x, z, 0.55, '#a9b94c', 5, i);
      else if (i === 6 || i === 12) s.tree(x, z, 1.15, '#8fa845');
      else {
        const r = 0.32 + (i % 4) * 0.05;
        s.bush(x, z, r, greens[i % 3]);
        berries(x, z, r, i % 2 ? '#c93a4b' : '#4a4a8c');
      }
    }
  },
  WOODLAND(s) {
    for (let i = 0; i < 8; i++) {
      const [x, z] = spiral(i, 0.9, 0.09);
      s.next([x, 0, z], true);
      if (i % 2) s.bush(x, z, 0.24, '#7f9c3f');
      else s.spikes(x, z, 0.42, '#8fae48', 5, i);
    }
    // A fallen trunk with a mushroom.
    s.next([-0.75, 0, 0.75])
      .limb([-1.05, 0.12, 0.55], [-0.45, 0.12, 0.95], 0.13, 0.11, '#7a5a42')
      .ball(0.09, '#d9563f', { at: [-0.72, 0.28, 0.76], size: [1, 0.6, 1] });
    trees(s, [[1.3, 0.2, 2.1]], '#6f9440');
    trees(s, [[-1.3, -0.25, 2.3]], '#83a546');
    s.next([0.3, 0, -1.35], true).fir(0.3, -1.35, 2.28, '#48724a');
    trees(s, [[-0.5, 1.4, 1.75]], '#95ab4c');
    trees(s, [[0.95, 1.05, 1.9]], '#6f9440');
    s.next([-0.95, 0, -1.15], true).fir(-0.95, -1.15, 1.9, '#48724a');
    trees(s, [[1.15, -0.95, 2.2]], '#5f8a45');
  },

  // ── Nature on wild land ───────────────────────────────────────────────
  grass(s) {
    for (const [x, z, h] of [[0.7, 0.5, 0.26], [-0.8, 0.3, 0.3], [0.1, -0.9, 0.24], [-0.4, 1.0, 0.22]]) {
      s.next([x, 0, z], true).spikes(x, z, h, '#93a852', 5, x * 9);
    }
  },
  flowers(s) {
    const colors = ['#f6e27a', '#f2f0ea', '#e79bc0', '#f2b04a'];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.35 + (i % 4) * 0.33, x = Math.sin(a) * r, z = Math.cos(a) * r;
      s.next([x, 0, z], true)
        .cone(0.05, 0.2, '#7f9c48', { at: [x, 0, z], sides: 4 })
        .ball(0.075, colors[i % 4], { at: [x, 0.22, z], detail: 0, sway: 0.5 });
    }
  },
  grove(s) {
    trees(s, [[0.5, -0.5, 1.15]]);
    firs(s, [[-0.6, 0.35, 1.05]]);
    s.next([0.75, 0, 0.7], true).bush(0.75, 0.7, 0.22);
  },
  firs(s) {
    firs(s, [[0.5, -0.5, 1.35], [-0.6, 0.25, 1.1], [0.3, 0.8, 0.85]]);
  },
  palms(s) {
    s.next([0.5, 0, -0.5], true).palm(0.5, -0.5, 1.5, '#5f9a3c');
    s.next([-0.65, 0, 0.3], true).palm(-0.65, 0.3, 1.1, '#6fa843');
    s.next([0.45, 0, 0.75], true).spikes(0.45, 0.75, 0.42, '#5a9a45', 6);
  },
  ferns(s) {
    const ferns = [[0.6, -0.4, 0.5, '#4f9142'], [-0.55, 0.15, 0.56, '#5f9f45'], [0.2, 0.85, 0.42, '#6fab4a']];
    for (const [x, z, h, color] of ferns) {
      s.next([x, 0, z], true).spikes(x, z, h, color, 7, x * 9);
    }
  },
  acacia(s) {
    s.next([0.35, 0, -0.3], true)
      .limb([0.35, 0, -0.3], [0.45, 0.75, -0.25], 0.07, 0.05, '#7d5f43', { sides: 5 })
      .limb([0.45, 0.72, -0.25], [0.05, 1.05, -0.4], 0.04, 0.03, '#7d5f43', { sides: 5 })
      .limb([0.45, 0.72, -0.25], [0.85, 1.05, -0.1], 0.04, 0.03, '#7d5f43', { sides: 5 })
      .ball(0.6, '#75873c', { at: [0.42, 1.16, -0.25], size: [1.3, 0.24, 1.05], vary: 0.12, sway: 0.3 })
      .ball(0.34, '#829444', { at: [0.62, 1.3, -0.15], size: [1.2, 0.3, 1], vary: 0.12, sway: 0.3 });
    s.next([-0.65, 0, 0.55], true).spikes(-0.65, 0.55, 0.32, '#c9b45c', 6);
  },
  /** Low cushions of moss, with the last snow. */
  moss(s) {
    for (const [x, z, r, color] of [
      [0.55, 0.3, 0.3, '#a3a263'], [0.15, -0.6, 0.24, '#b98f5c'], [-0.5, 0.55, 0.2, '#8f9a5c'],
      [-0.75, -0.3, 0.34, '#f4f8fb'],
    ]) s.next([x, 0, z], true).ball(r, color, { at: [x, 0, z], size: [1.3, 0.42, 1], turn: [0, x * 5, 0], vary: 0.1 });
  },
  rocks(s) {
    s.ball(0.32, '#a59d90', { at: [0.5, 0.08, 0.2], size: [1.2, 0.7, 1], vary: 0.12, detail: 0 })
      .ball(0.2, '#b5ac9e', { at: [0.05, 0.05, 0.6], size: [1, 0.7, 1.2], vary: 0.12, detail: 0 })
      .ball(0.15, '#968e82', { at: [-0.7, 0.04, -0.5], vary: 0.12, detail: 0 });
  },
  cactus(s) {
    s.next([0.4, 0, -0.3], true)
      .tube(0.1, 0.12, 0.8, '#6d9a55', { at: [0.4, 0, -0.3], sides: 7 })
      .ball(0.1, '#6d9a55', { at: [0.4, 0.8, -0.3] })
      .limb([0.4, 0.35, -0.3], [0.68, 0.42, -0.3], 0.06, 0.06, '#6d9a55')
      .limb([0.68, 0.4, -0.3], [0.7, 0.68, -0.3], 0.06, 0.05, '#6d9a55');
    s.next([-0.6, 0, 0.5], true).spikes(-0.6, 0.5, 0.26, '#c2a865', 6);
    s.piece(0).ball(0.18, '#c6ad82', { at: [-0.2, 0.04, -0.8], vary: 0.12, detail: 0 });
  },
  ice(s) {
    s.ball(0.42, '#eaf5fb', { at: [0.4, 0.1, -0.2], size: [1, 1.1, 0.9], vary: 0.06, detail: 0 })
      .ball(0.26, '#d5e9f4', { at: [-0.3, 0.05, 0.4], vary: 0.06, detail: 0 })
      .ball(0.18, '#f6fbfd', { at: [0.75, 0.04, 0.5], vary: 0.06, detail: 0 });
  },

  // ── Animals kept on farms ─────────────────────────────────────────────
  'herd-cow'(s) {
    s.many();
    addAnimal(s, 'cow', { x: -0.45, z: 0.35, spin: 0.7, size: 0.62 });
    addAnimal(s, 'cow', { x: 0.5, z: -0.25, spin: -1.2, size: 0.55 });
  },
  'herd-pig'(s) {
    s.many();
    addAnimal(s, 'pig', { x: -0.5, z: 0.3, spin: 1.2, size: 0.6 });
    addAnimal(s, 'pig', { x: 0.45, z: 0.45, spin: -0.6, size: 0.55 });
    addAnimal(s, 'pig', { x: 0.2, z: -0.5, spin: 2.6, size: 0.5 });
  },
  'herd-chicken'(s) {
    s.many();
    const places = [[-0.5, 0.3, 1], [0.1, 0.6, -0.5], [0.55, 0.05, 2.4], [-0.15, -0.35, -2], [0.45, -0.55, 0.3]];
    for (const [x, z, spin] of places) addAnimal(s, 'chicken', { x, z, spin, size: 0.5 });
  },
};

/** @param {string} id a key of MODELS @param {object} [detail] one of DETAIL in shapes.js */
export function modelGeometry(id, detail) {
  const shape = new Shape(detail);
  MODELS[id](shape);
  return shape.build();
}
