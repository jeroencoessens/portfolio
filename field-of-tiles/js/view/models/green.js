/** What grows: fields, woods, homes for animals, and wild places. */
import { firs, HOME, house, post, trees, tufts, WOOD } from './pieces.js';

function pond(s, x, z, r) {
  s.next([x, 0, z])
    .tube(r * 1.16, r * 1.2, 0.03, '#cdbf8e', { at: [x, 0, z], sides: 11 })
    .tube(r, r, 0.05, '#5f95bd', { at: [x, 0, z], sides: 11, vary: 0.02 });
}

const lily = (s, x, z, r = 0.12) => s.tube(r, r, 0.03, '#7fb04a', { at: [x, 0.05, z] });

/** Spots around the middle of a tile, slowly further out. */
const spiral = (i, from, step) => [Math.sin(i * 2.4) * (from + i * step), Math.cos(i * 2.4) * (from + i * step)];

/** Petals or leaves on the grass. */
function scatter(s, colors) {
  s.next([0, 0, 0]);
  for (let i = 0; i < 22; i++) {
    const [x, z] = spiral(i, 0.3, 0.07);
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

export const GREEN = {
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

  FOREST(s) {
    const greens = ['#86a447', '#97b04b', '#789a43', '#a3b553'];
    const places = [
      [0.1, 0.05, 1.7], [0.95, 0.35, 1.45], [-0.85, 0.4, 1.55], [0.35, -0.95, 1.5], [-0.6, -0.75, 1.65],
      [0.3, 1.05, 1.3], [1.25, -0.5, 1.25], [-1.4, -0.25, 1.2], [-0.35, 1.35, 1.15], [1.0, 1.15, 1.1],
    ];
    places.forEach((place, i) => trees(s, [place], greens[i % 4]));
    firs(s, [[-1.15, 1.0, 1.55], [1.5, 0.35, 1.35], [-0.15, -1.55, 1.45], [-1.35, -1.05, 1.3], [0.95, -1.35, 1.2]]);
  },

  BLOSSOM(s) {
    const pinks = ['#f3a9c3', '#fbd3df', '#ee93b4', '#fde9ee'];
    const places = [
      [0.1, -0.1, 1.8], [-1.05, 0.3, 1.5], [1.15, 0.35, 1.5], [-0.6, -1.15, 1.5], [0.75, -1.15, 1.6], [-0.35, 1.2, 1.3],
      [0.8, 1.3, 1.2],
    ];
    places.forEach(([x, z, h], i) => s.next([x, 0, z], true).tree(x, z, h, pinks[i % 4], '#6b4a3e'));
    scatter(s, pinks);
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
    scatter(s, colors);
    s.next([0, 0, 0])
      .lamp([0.5, 0.1, 0.45], { size: 0.09, pool: 3.2 })
      .lamp([-0.55, 0.1, 0.2], { size: 0.075, pool: 2.4 });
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
    tufts(s, [[-0.2, 0.55], [-0.55, 1.3], [0.2, 1.4], [1.5, 0.15], [-1.5, 0.05], [0.05, -1.4]], 0.4, '#dcc458');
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
    tufts(s, [[-0.75, 1.4], [0.6, 1.5], [1.5, 0.35]], 0.38, '#dcc458');
  },

  RESERVE(s) {
    pond(s, 0.2, 0.35, 0.8);
    trees(s, [[-1.0, -0.7, 1.6], [-0.2, -1.3, 1.45], [1.3, -0.7, 1.3], [-1.45, 0.3, 1.2]], '#8aa84a');
    firs(s, [[0.7, -1.15, 1.5], [-0.75, -1.5, 1.25]]);
    for (const [x, z, h] of [[-0.95, 0.95, 1.5], [1.35, 0.6, 1.35]]) s.next([x, 0, z], true).palm(x, z, h);
    tufts(s, [[-0.55, 0.75], [0.95, 1.0], [0.15, 1.35], [0.95, -0.1]], 0.42, '#a9b94c');
    s.next([0.45, 0, 0.5]);
    lily(s, 0.45, 0.5);
    lily(s, 0.1, 0.1, 0.1);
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
};
