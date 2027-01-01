/** Where people live, learn, trade and work. */
import { hash01 } from '../../sim/planet/rng.js';
import { HOME, house, post, string, trees, WINDOW, WOOD, WOOD_DARK } from './pieces.js';

const MARBLE = '#dedad2', COLUMN = '#f3efe7', GOLD = '#d9b32c';
// At night.
const PINK = '#d857b8', TEAL = '#35c9a6', VIOLET = '#b48cff';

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

/** One more flag along the front of the roof for every stage after the first. They are the last pieces. */
export const PENNANTS = 5;
function pennants(s, color) {
  for (let i = 0; i < PENNANTS; i++) {
    const x = (i - (PENNANTS - 1) / 2) * 0.5, y = 1.84 - Math.abs(x) * 0.44;
    s.next([x, y, 0.9])
      .tube(0.022, 0.03, 0.7, COLUMN, { at: [x, y, 0.9], sides: 5 })
      .box(0.32, 0.22, 0.03, color, { at: [x + 0.17, y + 0.46, 0.9], sway: 0.5 });
  }
}

export const TOWNS = {
  PARTNER(s) {
    const flag = hall(s, { banner: GOLD, gable: '#3f6fae' });
    flag(1.35);
    pennants(s, GOLD);
  },

  ADVISOR(s) {
    const flag = hall(s, { banner: '#8f64d8', gable: '#7d55c0', light: VIOLET });
    s.tube(0.42, 0.46, 0.3, MARBLE, { at: [0, 1.7, -0.1], sides: 12 })
      .ball(0.44, GOLD, { at: [0, 2.0, -0.1], size: [1, 0.85, 1], glow: '#8a5a12' })
      .tube(0.03, 0.04, 0.35, GOLD, { at: [0, 2.32, -0.1] });
    flag(-1.35);
    flag(1.35);
    pennants(s, '#8f64d8');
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
};
