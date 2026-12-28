/**
 * Everything that can stand on a tile, built from primitives.
 *
 * To add a building: add a function here, give it the same key as in
 * config/economy.js and config/content.js, and it shows up in the game.
 * A tile is about 4 units wide, so stay within 1.8 of the centre.
 */
import { Shape, PLANT, FLOAT } from './shapes.js';
import { addAnimal } from './animals.js';

const WOOD = '#9c5a3a', WOOD_DARK = '#7a4530', ROOF = '#dc5a4d', STONE = '#dccdae', MARBLE = '#dedad2', GOLD = '#d9b32c';

/** Ring of fence pieces. They disappear one by one while the residents are won over. */
function fence(s, radius, from, to, count, color) {
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * (i + 0.5)) / count;
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius;
    const half = (radius * (to - from) * 0.42) / count;
    const at = (along, y = 0) => ({ at: [x + Math.cos(a) * along, y, z - Math.sin(a) * along], turn: [0, a, 0] });
    s.piece(i + 1, [x, 0, z])
      .box(0.1, 0.36, 0.1, color, at(-half)).box(0.1, 0.36, 0.1, color, at(half))
      .box(half * 2, 0.07, 0.05, color, at(0, 0.11)).box(half * 2, 0.07, 0.05, color, at(0, 0.24));
  }
  return s.piece(0);
}

const PLANT_SPOTS = [[0, 0.1], [0.62, -0.12], [-0.6, 0.02], [0.3, 0.7], [-0.36, 0.68], [0.34, -0.62], [-0.38, -0.56]];
function plants(s) {
  PLANT_SPOTS.forEach(([x, z], i) => s.piece(PLANT + i, [x, 0, z]).spikes(x, z, 0.46, '#ffffff', 6, i));
  return s.piece(0);
}

function pond(s, x, z, r) {
  return s.tube(r * 1.16, r * 1.2, 0.03, '#cdbf8e', { at: [x, 0, z], sides: 11 }).tube(r, r, 0.05, '#5f95bd', { at: [x, 0, z], sides: 11, vary: 0.02 });
}

function house(s, x, z, turn, wall, roof, size = 1) {
  const c = Math.cos(turn), n = Math.sin(turn);
  const at = (dx, y, dz) => ({ at: [x + (dx * c + dz * n) * size, y * size, z + (-dx * n + dz * c) * size], turn: [0, turn, 0], size });
  return s.next([x, 0, z])
    .box(0.8, 0.52, 0.66, wall, at(0, 0, 0)).roof(0.98, 0.42, 0.8, roof, at(0, 0.52, 0))
    .box(0.16, 0.3, 0.03, WOOD_DARK, at(0, 0, 0.34)).box(0.13, 0.14, 0.03, '#bfe0f2', at(0.25, 0.24, 0.34)).box(0.13, 0.14, 0.03, '#bfe0f2', at(-0.25, 0.24, 0.34))
    .box(0.12, 0.3, 0.12, roof, at(0.24, 0.66, -0.12));
}

/** The white columned building from the Unity game. */
function hall(s, advisor) {
  s.next([0, 0, 0]).box(2.7, 0.12, 2.1, MARBLE).box(2.45, 0.12, 1.9, '#e9e5dd', { at: [0, 0.12, 0] });
  s.next([0, 0.2, 0]).box(1.7, 0.95, 1.15, '#b9b1a5', { at: [0, 0.24, -0.15] }).box(0.38, 0.66, 0.05, '#7f3038', { at: [0, 0.24, 0.44] });
  s.next([0, 0.2, 0]);
  for (let i = 0; i < 6; i++) s.tube(0.075, 0.09, 0.95, '#f3efe7', { at: [-0.95 + i * 0.38, 0.24, 0.72], sides: 8 });
  for (const x of [-1.02, 1.02]) for (const z of [-0.75, -0.26, 0.23]) s.tube(0.075, 0.09, 0.95, '#f3efe7', { at: [x, 0.24, z], sides: 8 });
  s.next([0, 1.1, 0]).box(2.36, 0.15, 1.8, MARBLE, { at: [0, 1.19, 0] }).roof(2.55, 0.56, 1.95, '#c9c5bd', { at: [0, 1.34, 0] })
    .roof(1.75, 0.36, 0.06, advisor ? '#7d55c0' : '#3f6fae', { at: [0, 1.4, 0.97] });
  s.next([0, 1.5, 0]);
  if (advisor) {
    s.tube(0.42, 0.46, 0.3, MARBLE, { at: [0, 1.7, -0.1], sides: 12 }).ball(0.44, GOLD, { at: [0, 2.0, -0.1], size: [1, 0.85, 1] }).tube(0.03, 0.04, 0.35, GOLD, { at: [0, 2.32, -0.1] });
  }
  for (const x of advisor ? [-1.35, 1.35] : [1.35]) {
    s.tube(0.03, 0.04, 2.0, '#f3efe7', { at: [x, 0, 0.95], sides: 5 }).box(0.55, 0.34, 0.03, advisor ? '#8f64d8' : GOLD, { at: [x + 0.28, 1.6, 0.95], sway: 0.5 });
  }
  return s;
}

/** Spots around the middle of a tile, evenly spread and slowly further out. */
const spiral = (i, from, step) => [Math.sin(i * 2.4) * (from + i * step), Math.cos(i * 2.4) * (from + i * step)];

/** For models that stand on many tiles at once. */
const simple = () => Object.assign(new Shape(), { simple: true });

/** Name → shape. Farms and hubs also use the "plants" value, see materials.js. */
export const MODELS = {
  farm() {
    const s = new Shape().piece(0, [0, 0, -1.4], true);
    s.box(1.3, 0.42, 0.52, STONE, { at: [0, 0, -1.4] }).roof(0.72, 0.36, 1.46, ROOF, { at: [0, 0.42, -1.4], turn: [0, Math.PI / 2, 0] })
      .box(0.46, 0.52, 0.62, STONE, { at: [0, 0, -1.37] }).roof(0.6, 0.32, 0.76, ROOF, { at: [0, 0.52, -1.37] })
      .box(0.22, 0.3, 0.03, WOOD_DARK, { at: [0, 0, -1.05] }).box(0.13, 0.13, 0.03, WOOD_DARK, { at: [-0.44, 0.17, -1.13] }).box(0.13, 0.13, 0.03, WOOD_DARK, { at: [0.44, 0.17, -1.13] });
    fence(s, 1.36, Math.PI + 0.66, Math.PI * 3 - 0.66, 7, WOOD);
    return plants(s);
  },

  hub() {
    const s = new Shape();
    s.box(3.0, 0.05, 2.5, '#8f8b86', { at: [0, 0, -0.1] });
    for (const x of [-0.78, 0.3]) {
      s.box(0.95, 0.5, 2.0, '#d2ccc2', { at: [x, 0.04, -0.25] }).roof(1.06, 0.24, 2.08, '#9a4b47', { at: [x, 0.54, -0.25] }).box(0.5, 0.34, 0.03, '#5b5652', { at: [x, 0.04, 0.76] });
      for (const z of [-0.85, -0.25, 0.35]) s.tube(0.1, 0.12, 0.2, '#a5a099', { at: [x, 0.7, z], sides: 6 });
    }
    s.tube(0.24, 0.24, 1.0, '#e4e0d8', { at: [1.22, 0.04, -0.85], sides: 10 }).cone(0.27, 0.2, '#b5afa6', { at: [1.22, 1.04, -0.85], sides: 10 })
      .tube(0.24, 0.24, 1.0, '#e4e0d8', { at: [1.22, 0.04, -0.3], sides: 10 }).cone(0.27, 0.2, '#b5afa6', { at: [1.22, 1.04, -0.3], sides: 10 })
      .tube(0.11, 0.16, 1.7, '#8d433e', { at: [1.2, 0.04, 0.35], sides: 8 }).tube(0.125, 0.13, 0.18, '#efe9df', { at: [1.2, 1.42, 0.35], sides: 8 })
      .box(0.7, 0.3, 0.34, '#efe9df', { at: [-0.4, 0.05, 1.2] }).box(0.26, 0.26, 0.34, '#c2121f', { at: [0.1, 0.05, 1.2] });
    fence(s, 1.72, 0.35, Math.PI * 2 - 0.35, 7, '#5d5a59');
    return plants(s);
  },

  /** Floats over tiles that are ready to be liberated. */
  arrow() {
    return new Shape().piece(FLOAT).box(0.3, 0.95, 0.3, '#ffe6ff', { at: [0, 2.0, 0] }).cone(0.56, 0.8, '#ffd0ff', { at: [0, 2.05, 0], turn: [Math.PI, Math.PI / 4, 0], sides: 4 });
  },

  /** Freed land that waits for a plan. It tells building sites apart from wild land. */
  sprout() {
    const leaf = (side) => ({ at: [side * 0.33, 0.98, 0], size: [1, 0.3, 0.62], turn: [0, 0, side * 0.5], sway: 0.35, vary: 0.08 });
    return new Shape().piece(1, [0, 0, 0], true)
      .ball(0.62, '#6e4a32', { size: [1, 0.36, 1], vary: 0.1 }).tube(0.045, 0.06, 0.72, '#6fae3c', { at: [0, 0.18, 0], sides: 5, sway: 0.2 })
      .ball(0.4, '#a4e04e', leaf(1)).ball(0.4, '#8fd23f', leaf(-1));
  },

  CROPS() {
    const s = simple();
    for (const [i, color] of ['#e8842c', '#7fb03a', '#d8443a'].entries()) {
      const x = -1.02 + i * 1.02;
      s.next([x, 0, 0]).box(0.8, 0.2, 2.3, WOOD, { at: [x, 0, 0] }).box(0.66, 0.05, 2.16, '#5b4030', { at: [x, 0.17, 0] });
      for (let k = 0; k < 5; k++) {
        const z = -0.86 + k * 0.43;
        s.ball(0.17, '#6f9a36', { at: [x - 0.14, 0.3, z], size: [1, 0.8, 1], sway: 0.2 }).ball(0.11, color, { at: [x + 0.15, 0.28, z + 0.1] });
        s.cone(0.07, 0.26, '#8fbf45', { at: [x + 0.12, 0.26, z + 0.08], turn: [0.3, k, 0.2], sides: 4, sway: 0.4 });
      }
    }
    return s;
  },

  FOREST() {
    const s = new Shape();
    const trees = [[0.1, 0.05, 1.7], [0.95, 0.35, 1.45], [-0.85, 0.4, 1.55], [0.35, -0.95, 1.5], [-0.6, -0.75, 1.65], [0.3, 1.05, 1.3], [1.25, -0.5, 1.25], [-1.4, -0.25, 1.2], [-0.35, 1.35, 1.15], [1.0, 1.15, 1.1]];
    const firs = [[-1.15, 1.0, 1.55], [1.5, 0.35, 1.35], [-0.15, -1.55, 1.45], [-1.35, -1.05, 1.3], [0.95, -1.35, 1.2]];
    const greens = ['#86a447', '#97b04b', '#789a43', '#a3b553'];
    trees.forEach(([x, z, h], i) => s.next([x, 0, z], true).tree(x, z, h, greens[i % 4]));
    firs.forEach(([x, z, h]) => s.next([x, 0, z], true).fir(x, z, h));
    return s;
  },

  RESERVE() {
    const s = new Shape();
    pond(s.next([0.2, 0, 0.35]), 0.2, 0.35, 0.8);
    for (const [x, z, h] of [[-1.0, -0.7, 1.6], [-0.2, -1.3, 1.45], [1.3, -0.7, 1.3], [-1.45, 0.3, 1.2]]) s.next([x, 0, z], true).tree(x, z, h, '#8aa84a');
    for (const [x, z, h] of [[0.7, -1.15, 1.5], [-0.75, -1.5, 1.25]]) s.next([x, 0, z], true).fir(x, z, h);
    for (const [x, z, h] of [[-0.95, 0.95, 1.5], [1.35, 0.6, 1.35]]) s.next([x, 0, z], true).palm(x, z, h);
    for (const [x, z] of [[-0.55, 0.75], [0.95, 1.0], [0.15, 1.35], [0.95, -0.1]]) s.next([x, 0, z], true).spikes(x, z, 0.42, '#a9b94c', 5);
    return s.next([0.45, 0, 0.5]).tube(0.13, 0.13, 0.03, '#7fb04a', { at: [0.45, 0.05, 0.5] }).tube(0.1, 0.1, 0.03, '#7fb04a', { at: [0.1, 0.05, 0.1] });
  },

  SANCTUARY() {
    const s = new Shape();
    s.next([-0.75, 0, -0.65]).ball(1.0, '#93b04c', { at: [-0.75, -0.05, -0.65], size: [1, 0.42, 0.85], vary: 0.1 });
    pond(s.next([0.75, 0, 0.75]), 0.75, 0.75, 0.55);
    // An open shelter with hay.
    s.next([0.85, 0, -0.75]).box(0.08, 0.6, 0.08, WOOD, { at: [0.4, 0, -0.4] }).box(0.08, 0.6, 0.08, WOOD, { at: [1.3, 0, -0.4] }).box(0.08, 0.6, 0.08, WOOD, { at: [0.4, 0, -1.1] }).box(0.08, 0.6, 0.08, WOOD, { at: [1.3, 0, -1.1] })
      .roof(0.95, 0.34, 1.15, '#c9a24a', { at: [0.85, 0.58, -0.75], turn: [0, Math.PI / 2, 0] }).box(0.42, 0.22, 0.28, '#e2c15a', { at: [0.85, 0, -0.85] });
    s.next([-1.1, 0, 0.75], true).bush(-1.1, 0.75, 0.34, '#e08a3a');
    s.next([-0.7, 0, -0.6], true).tree(-0.7, -0.6, 1.25, '#9db54e');
    for (const [x, z] of [[-0.2, 0.55], [-0.55, 1.3], [0.2, 1.4], [1.5, 0.15], [-1.5, 0.05], [0.05, -1.4]]) s.next([x, 0, z], true).spikes(x, z, 0.4, '#dcc458', 5);
    return s;
  },

  TOWNSHIP() {
    const s = new Shape();
    s.next([0, 0, 0]).tube(0.55, 0.58, 0.04, '#d8c9a4', { at: [0, 0, 0.1], sides: 10 });
    house(s, -0.85, -0.65, 0.6, '#f6cdb0', '#ee5f40', 1.15);
    house(s, 0.9, -0.55, -0.55, '#f7ead2', '#8a4140', 1.2);
    house(s, 0.05, 1.15, 3.14, '#f3c4a6', '#4c7fa8', 1.05);
    for (const [x, z, h] of [[-1.35, 0.5, 1.1], [1.4, 0.65, 1.2], [0.05, -1.45, 1.15]]) s.next([x, 0, z], true).tree(x, z, h);
    return s.next([0, 0, 0.1]).tube(0.16, 0.2, 0.22, '#cfc8ba', { at: [0, 0.03, 0.1], sides: 8 }).tube(0.14, 0.14, 0.03, '#6fa9d0', { at: [0, 0.25, 0.1], sides: 8 });
  },

  NEW_TECH() {
    const s = new Shape();
    s.next([0, 0, 0]).tube(1.65, 1.7, 0.06, '#cfd6d4', { sides: 12 });
    s.next([-0.45, 0, -0.2]).ball(0.92, '#f2f6f5', { at: [-0.45, 0.02, -0.2], size: [1, 0.88, 1], detail: 2, vary: 0.03 }).box(0.36, 0.5, 0.2, '#5fb39a', { at: [-0.45, 0.05, 0.66] })
      .ball(0.3, '#8fdcc4', { at: [-0.45, 0.76, -0.2], detail: 1 });
    for (const [i, z] of [-0.95, -0.35, 0.25].entries()) {
      s.next([0.95, 0, z]).tube(0.24, 0.24, 0.8, '#dfe5e6', { at: [0.95, 0.06, z], sides: 12 }).tube(0.25, 0.25, 0.13, ['#8dc63f', '#f0a13a', '#d98a86'][i], { at: [0.95, 0.42, z], sides: 12 }).ball(0.24, '#c4cccd', { at: [0.95, 0.86, z], size: [1, 0.45, 1] });
    }
    for (const x of [-0.3, 0.35, 1.0]) s.next([x, 0, 1.15]).box(0.05, 0.24, 0.05, '#8c9698', { at: [x, 0.05, 1.15] }).box(0.56, 0.04, 0.48, '#2f4f8a', { at: [x, 0.28, 1.15], turn: [0.5, 0, 0] });
    return s;
  },

  // Wild places. The pieces come up one by one while they grow. The middle stays free for the animal that moves in.
  MEADOW() {
    const s = new Shape();
    const colors = ['#f6e27a', '#e98fbd', '#f4f1e8', '#f2a04a', '#b79be8'];
    for (let i = 0; i < 20; i++) {
      const [x, z] = spiral(i, 0.75, 0.053);
      s.next([x, 0, z], true).spikes(x, z, 0.42 + (i % 3) * 0.07, i % 2 ? '#a9c25a' : '#8fb04c', 4, i);
      for (const [dx, dz, tall] of [[0.16, 0.1, 0.42], [-0.14, 0.17, 0.34]]) {
        s.cone(0.03, tall, '#7f9c48', { at: [x + dx, 0, z + dz], sides: 4, sway: 0.4 }).ball(0.085, colors[(i + (dx > 0 ? 0 : 2)) % 5], { at: [x + dx, tall, z + dz], detail: 0, sway: 0.4 });
      }
    }
    return s;
  },
  THICKET() {
    const s = new Shape();
    const greens = ['#7f9c3f', '#96ad47', '#6d8f42'];
    for (let i = 0; i < 15; i++) {
      const [x, z] = spiral(i, 0.95, 0.055);
      s.next([x, 0, z], true);
      if (i % 3 === 1) s.spikes(x, z, 0.55, '#a9b94c', 5, i);
      else if (i === 6 || i === 12) s.tree(x, z, 1.15, '#8fa845');
      else {
        const r = 0.32 + (i % 4) * 0.05;
        s.bush(x, z, r, greens[i % 3]);
        for (const a of [0.4, 1.7, 3.1, 4.6]) s.ball(0.055, i % 2 ? '#c93a4b' : '#4a4a8c', { at: [x + Math.sin(a) * r * 0.85, r * 0.85, z + Math.cos(a) * r * 0.85], detail: 0 });
      }
    }
    return s;
  },
  WOODLAND() {
    const s = new Shape();
    const greens = ['#6f9440', '#83a546', '#5f8a45', '#95ab4c'];
    for (let i = 0; i < 8; i++) {
      const [x, z] = spiral(i, 0.9, 0.09);
      s.next([x, 0, z], true);
      if (i % 2) s.bush(x, z, 0.24, '#7f9c3f');
      else s.spikes(x, z, 0.42, '#8fae48', 5, i);
    }
    s.next([-0.75, 0, 0.75]).limb([-1.05, 0.12, 0.55], [-0.45, 0.12, 0.95], 0.13, 0.11, '#7a5a42').ball(0.09, '#d9563f', { at: [-0.72, 0.28, 0.76], size: [1, 0.6, 1] });
    const trees = [[1.3, 0.2, 2.1], [-1.3, -0.25, 2.3], [0.3, -1.35, 2.4], [-0.5, 1.4, 1.75], [0.95, 1.05, 1.9], [-0.95, -1.15, 2.0], [1.15, -0.95, 2.2]];
    trees.forEach(([x, z, h], i) => (i === 2 || i === 5 ? s.next([x, 0, z], true).fir(x, z, h * 0.95, '#48724a') : s.next([x, 0, z], true).tree(x, z, h, greens[i % 4])));
    return s;
  },

  PARTNER: () => hall(new Shape(), false),
  ADVISOR: () => hall(new Shape(), true),

  /** Not something you build: one of the big cities you can fly to. */
  city() {
    const s = new Shape();
    s.next([0, 0, 0]).tube(1.72, 1.8, 0.05, '#c4c2ba', { sides: 6 });
    const tower = (x, z, w, h, wall, top) => {
      s.next([x, 0, z]).box(w, h, w, wall, { at: [x, 0.05, z], vary: 0.03 });
      for (let y = 0.3; y < h - 0.12; y += 0.36) s.box(w + 0.03, 0.15, w + 0.03, '#6f9dbb', { at: [x, y, z], vary: 0.08 });
      return s.box(w * 0.75, 0.09, w * 0.75, top, { at: [x, h + 0.05, z] });
    };
    tower(-0.3, -0.62, 0.78, 3.1, '#efe9dc', '#cfc8ba').tube(0.02, 0.035, 0.55, '#8c9698', { at: [-0.3, 3.2, -0.62], sides: 5 });
    tower(0.68, -0.42, 0.7, 2.25, '#dca083', '#b8775c');
    tower(-0.95, 0.22, 0.6, 1.7, '#f1d9a2', '#7fa045'); // a garden on the roof
    tower(0.02, 0.42, 0.66, 1.25, '#c7d2d6', '#9fb0b6');
    tower(1.02, 0.5, 0.5, 0.95, '#f0c7b0', '#c9744f');
    for (const [x, z, h] of [[-0.5, 1.15, 0.95], [0.55, 1.2, 0.85]]) s.next([x, 0, z], true).tree(x, z, h);
    return s;
  },

  // ── Small decoration on wild land ───────────────────────────────────────
  grass() {
    const s = new Shape();
    for (const [x, z, h] of [[0.7, 0.5, 0.26], [-0.8, 0.3, 0.3], [0.1, -0.9, 0.24], [-0.4, 1.0, 0.22]]) s.next([x, 0, z], true).spikes(x, z, h, '#93a852', 5, x * 9);
    return s;
  },
  flowers() {
    const s = new Shape();
    const colors = ['#f6e27a', '#f2f0ea', '#e79bc0', '#f2b04a'];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 0.35 + (i % 4) * 0.33, x = Math.sin(a) * r, z = Math.cos(a) * r;
      s.next([x, 0, z], true).cone(0.05, 0.2, '#7f9c48', { at: [x, 0, z], sides: 4 }).ball(0.075, colors[i % 4], { at: [x, 0.22, z], detail: 0, sway: 0.5 });
    }
    return s;
  },
  grove() {
    const s = new Shape();
    s.next([0.5, 0, -0.5], true).tree(0.5, -0.5, 1.15);
    s.next([-0.6, 0, 0.35], true).fir(-0.6, 0.35, 1.05);
    return s.next([0.75, 0, 0.7], true).bush(0.75, 0.7, 0.22);
  },
  rocks() {
    return new Shape().ball(0.32, '#a59d90', { at: [0.5, 0.08, 0.2], size: [1.2, 0.7, 1], vary: 0.12, detail: 0 }).ball(0.2, '#b5ac9e', { at: [0.05, 0.05, 0.6], size: [1, 0.7, 1.2], vary: 0.12, detail: 0 })
      .ball(0.15, '#968e82', { at: [-0.7, 0.04, -0.5], vary: 0.12, detail: 0 });
  },
  cactus() {
    const s = new Shape();
    s.next([0.4, 0, -0.3], true).tube(0.1, 0.12, 0.8, '#6d9a55', { at: [0.4, 0, -0.3], sides: 7 }).ball(0.1, '#6d9a55', { at: [0.4, 0.8, -0.3] })
      .limb([0.4, 0.35, -0.3], [0.68, 0.42, -0.3], 0.06, 0.06, '#6d9a55').limb([0.68, 0.4, -0.3], [0.7, 0.68, -0.3], 0.06, 0.05, '#6d9a55');
    s.next([-0.6, 0, 0.5], true).spikes(-0.6, 0.5, 0.26, '#c2a865', 6);
    return s.piece(0).ball(0.18, '#c6ad82', { at: [-0.2, 0.04, -0.8], vary: 0.12, detail: 0 });
  },
  ice() {
    return new Shape().ball(0.42, '#eaf5fb', { at: [0.4, 0.1, -0.2], size: [1, 1.1, 0.9], vary: 0.06, detail: 0 }).ball(0.26, '#d5e9f4', { at: [-0.3, 0.05, 0.4], vary: 0.06, detail: 0 }).ball(0.18, '#f6fbfd', { at: [0.75, 0.04, 0.5], vary: 0.06, detail: 0 });
  },

  // ── Animals kept on farms ───────────────────────────────────────────────
  'herd-cow'() {
    const s = simple();
    addAnimal(s, 'cow', { x: -0.45, z: 0.35, spin: 0.7, size: 0.62 });
    return addAnimal(s, 'cow', { x: 0.5, z: -0.25, spin: -1.2, size: 0.55 });
  },
  'herd-pig'() {
    const s = simple();
    addAnimal(s, 'pig', { x: -0.5, z: 0.3, spin: 1.2, size: 0.6 });
    addAnimal(s, 'pig', { x: 0.45, z: 0.45, spin: -0.6, size: 0.55 });
    return addAnimal(s, 'pig', { x: 0.2, z: -0.5, spin: 2.6, size: 0.5 });
  },
  'herd-chicken'() {
    const s = simple();
    [[-0.5, 0.3, 1], [0.1, 0.6, -0.5], [0.55, 0.05, 2.4], [-0.15, -0.35, -2], [0.45, -0.55, 0.3]].forEach(([x, z, spin]) => addAnimal(s, 'chicken', { x, z, spin, size: 0.5 }));
    return s;
  },
};
