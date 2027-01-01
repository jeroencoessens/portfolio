/** What grows by itself on land that nobody uses. */
import { firs, trees } from './pieces.js';

export const WILDLAND = {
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
};
